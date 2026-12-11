#!/usr/bin/env node
/**
 * 检测 Notion 数据库（文章表 + 配置表）自上次部署后是否有改动。
 *
 * 用法：
 *   node scripts/check-notion-changed.mjs --check   # 检测是否有改动（写入 GITHUB_OUTPUT）
 *   node scripts/check-notion-changed.mjs --mark    # 部署成功后更新 R2 中的 _meta/last-sync.json
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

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
const NOTION_CONFIG_DB_ID = process.env.NOTION_CONFIG_DB_ID || '41fdcd22141a82a8939d014e044298de'
const R2_UPLOAD_URL = process.env.R2_UPLOAD_URL || 'https://tight-dawn-5454.652586532.workers.dev/r2-upload'
const R2_UPLOAD_TOKEN = process.env.R2_UPLOAD_TOKEN
const R2_PUBLIC_URL = (process.env.R2_PUBLIC_URL || 'https://img.25565.fun').replace(/\/+$/, '')
const META_KEY = '_meta/last-sync.json'
const UA = 'Mozilla/5.0 (compatible; NotionNext-AutoDeploy/1.0)'

function writeOutput(key, value) {
  const outFile = process.env.GITHUB_OUTPUT
  if (outFile) {
    fs.appendFileSync(outFile, `${key}=${value}\n`, 'utf-8')
  }
  console.log(`[check-notion] ${key}=${value}`)
}

async function queryDbFingerprint(dbId) {
  if (!dbId) return { latestEdited: '', count: 0 }
  let count = 0
  let latestEdited = ''
  let cursor
  do {
    const resp = await fetch(`https://api.notion.com/v1/databases/${dbId}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${NOTION_TOKEN}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        page_size: 100,
        sorts: [{ timestamp: 'last_edited_time', direction: 'descending' }],
        ...(cursor ? { start_cursor: cursor } : {})
      })
    })
    if (!resp.ok) {
      throw new Error(`Notion DB ${dbId} query failed: ${resp.status}`)
    }
    const data = await resp.json()
    const results = data.results || []
    count += results.length
    if (!latestEdited && results[0]?.last_edited_time) {
      latestEdited = results[0].last_edited_time
    }
    cursor = data.has_more ? data.next_cursor : null
  } while (cursor)
  return { latestEdited, count }
}

async function getCurrentState() {
  const posts = await queryDbFingerprint(NOTION_DATABASE_ID)
  let config = { latestEdited: '', count: 0 }
  try {
    config = await queryDbFingerprint(NOTION_CONFIG_DB_ID)
  } catch (err) {
    console.warn('[check-notion] 配置表查询跳过:', err.message)
  }
  const fingerprint = `${posts.latestEdited}|${posts.count}|${config.latestEdited}|${config.count}`
  return {
    fingerprint,
    postsLatestEdited: posts.latestEdited,
    postsCount: posts.count,
    configLatestEdited: config.latestEdited,
    configCount: config.count,
    syncedAt: new Date().toISOString()
  }
}

async function fetchLastSynced() {
  const url = `${R2_PUBLIC_URL}/${META_KEY}?v=${Date.now()}`
  const resp = await fetch(url, {
    headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' }
  })
  if (!resp.ok) return null
  return resp.json()
}

async function saveLastSynced(state) {
  if (!R2_UPLOAD_TOKEN) {
    console.warn('[check-notion] 缺少 R2_UPLOAD_TOKEN，跳过写入同步标记')
    return
  }
  const url = `${R2_UPLOAD_URL}${R2_UPLOAD_URL.includes('?') ? '&' : '?'}key=${encodeURIComponent(META_KEY)}`
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${R2_UPLOAD_TOKEN}`,
      'Content-Type': 'application/json',
      'X-Filename': 'last-sync.json',
      'User-Agent': UA
    },
    body: JSON.stringify(state, null, 2)
  })
  if (!resp.ok) {
    throw new Error(`写入 R2 同步标记失败: ${resp.status}`)
  }
  console.log('[check-notion] 已更新同步标记:', state.fingerprint)
}

async function main() {
  const mode = process.argv.includes('--mark') ? 'mark' : 'check'
  if (!NOTION_TOKEN || !NOTION_DATABASE_ID) {
    console.warn('[check-notion] 缺少 NOTION_TOKEN 或 NOTION_DATABASE_ID，默认触发构建')
    if (mode === 'check') writeOutput('changed', 'true')
    return
  }

  const current = await getCurrentState()
  if (mode === 'mark') {
    await saveLastSynced(current)
    return
  }

  let last = null
  try {
    last = await fetchLastSynced()
  } catch {}

  const changed = !last || last.fingerprint !== current.fingerprint
  console.log('[check-notion] 上次指纹:', last?.fingerprint || '(无)')
  console.log('[check-notion] 当前指纹:', current.fingerprint)
  writeOutput('changed', changed ? 'true' : 'false')
}

main().catch(err => {
  console.error('[check-notion] 检测异常，保守起见触发构建:', err.message)
  if (!process.argv.includes('--mark')) {
    writeOutput('changed', 'true')
  }
})
