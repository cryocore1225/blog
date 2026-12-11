#!/usr/bin/env node
/**
 * 扫描 Notion 数据库中的临时图片（文章正文 image 块 & 页面 cover），
 * 自动转存到 Cloudflare R2 (img.25565.fun) 并写入 lib/db/notion/r2-image-map.json。
 *
 * 用法：node scripts/sync-r2-images.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const MAP_PATH = path.join(ROOT, 'lib', 'db', 'notion', 'r2-image-map.json')

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx <= 0) continue
    const key = trimmed.slice(0, idx).trim()
    let val = trimmed.slice(idx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnvFile(path.join(ROOT, '.env.local'))

const NOTION_TOKEN = process.env.NOTION_TOKEN
const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID || process.env.NOTION_PAGE_ID
const R2_UPLOAD_URL = process.env.R2_UPLOAD_URL
const R2_UPLOAD_TOKEN = process.env.R2_UPLOAD_TOKEN
const UA = 'Mozilla/5.0 (compatible; NotionNext-R2Sync/1.0)'

if (!NOTION_TOKEN || !NOTION_DATABASE_ID || !R2_UPLOAD_URL || !R2_UPLOAD_TOKEN) {
  console.log('[sync-r2-images] 缺少 NOTION_TOKEN / R2_UPLOAD_URL / R2_UPLOAD_TOKEN，跳过图片同步。')
  process.exit(0)
}

let existingMap = {}
try {
  if (fs.existsSync(MAP_PATH)) {
    existingMap = JSON.parse(fs.readFileSync(MAP_PATH, 'utf-8'))
  }
} catch {
  existingMap = {}
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function notionReq(endpoint, body = null, attempt = 0) {
  await sleep(350)
  const resp = await fetch(`https://api.notion.com/v1${endpoint}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${NOTION_TOKEN}`,
      'Notion-Version': '2022-06-28',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (resp.status === 429 && attempt < 4) {
    const waitSec = Number(resp.headers.get('retry-after')) || 2
    await sleep(waitSec * 1000)
    return notionReq(endpoint, body, attempt + 1)
  }
  if (!resp.ok) {
    throw new Error(`Notion API ${endpoint} failed: ${resp.status}`)
  }
  return resp.json()
}

function guessExt(url, contentType = '') {
  const ct = contentType.split(';')[0].trim().toLowerCase()
  const byMime = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'image/avif': 'avif'
  }
  if (byMime[ct]) return byMime[ct]
  try {
    const pathname = new URL(url).pathname
    const m = pathname.match(/\.([a-zA-Z0-9]{2,6})$/)
    if (m) return m[1].toLowerCase()
  } catch {}
  return 'png'
}

function isNotionHostedImage(url) {
  if (!url) return false
  return (
    url.includes('prod-files-secure.s3') ||
    url.includes('secure.notion-static.com') ||
    url.includes('s3.us-west-2.amazonaws.com/secure.notion-static.com')
  )
}

async function mirrorToR2(mapKey, sourceUrl) {
  if (existingMap[mapKey]) {
    return { skipped: true, url: existingMap[mapKey] }
  }
  const imgResp = await fetch(sourceUrl, { headers: { 'User-Agent': UA } })
  if (!imgResp.ok) {
    throw new Error(`下载图片失败 (${imgResp.status}): ${sourceUrl.slice(0, 80)}`)
  }
  const contentType = imgResp.headers.get('content-type') || 'image/png'
  const buf = Buffer.from(await imgResp.arrayBuffer())
  const ext = guessExt(sourceUrl, contentType)
  const r2Key = `notion/${mapKey}.${ext}`

  const upUrl = `${R2_UPLOAD_URL}${R2_UPLOAD_URL.includes('?') ? '&' : '?'}key=${encodeURIComponent(r2Key)}`
  const upResp = await fetch(upUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${R2_UPLOAD_TOKEN}`,
      'Content-Type': contentType,
      'X-Filename': `${mapKey}.${ext}`,
      'User-Agent': UA
    },
    body: buf
  })
  const upData = await upResp.json()
  if (!upResp.ok || !upData?.url) {
    throw new Error(`上传 R2 失败: ${upData?.error || upResp.status}`)
  }
  existingMap[mapKey] = upData.url
  return { skipped: false, url: upData.url }
}

async function scanBlocks(blockId, tasks) {
  let cursor
  do {
    const qs = cursor ? `?page_size=100&start_cursor=${cursor}` : '?page_size=100'
    const data = await notionReq(`/blocks/${blockId}/children${qs}`)
    for (const block of data.results || []) {
      if (block.type === 'image' && block.image?.type === 'file') {
        const url = block.image.file?.url
        if (isNotionHostedImage(url)) {
          tasks.push({ key: block.id, url })
        }
      }
      if (block.has_children && !['child_page', 'child_database'].includes(block.type)) {
        await scanBlocks(block.id, tasks)
      }
    }
    cursor = data.has_more ? data.next_cursor : null
  } while (cursor)
}

async function main() {
  const pages = []
  let cursor
  do {
    const data = await notionReq(`/databases/${NOTION_DATABASE_ID}/query`, {
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {})
    })
    pages.push(...(data.results || []))
    cursor = data.has_more ? data.next_cursor : null
  } while (cursor)

  const tasks = []
  for (const page of pages) {
    if (page.cover?.type === 'file' && isNotionHostedImage(page.cover.file?.url)) {
      tasks.push({ key: `cover-${page.id}`, url: page.cover.file.url })
    }
    await scanBlocks(page.id, tasks)
  }

  let uploaded = 0
  let skipped = 0
  for (const task of tasks) {
    try {
      const res = await mirrorToR2(task.key, task.url)
      if (res.skipped) skipped++
      else {
        uploaded++
        console.log(`[sync-r2-images] 已转存: ${task.key} -> ${res.url}`)
      }
    } catch (err) {
      console.warn(`[sync-r2-images] 失败 ${task.key}:`, err.message)
    }
  }

  fs.writeFileSync(MAP_PATH, JSON.stringify(existingMap, null, 2) + '\n', 'utf-8')
  console.log(`[sync-r2-images] 完成：共发现 ${tasks.length} 张 Notion 图片，新转存 ${uploaded} 张，已存在跳过 ${skipped} 张。`)
}

main().catch(err => {
  console.error('[sync-r2-images] 运行异常:', err.message)
  process.exit(0) // 不阻断后续构建
})
