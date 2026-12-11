import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { fetchNotionPageBlocks, formatNotionBlock } from '@/lib/db/notion/getPostBlocks'
import { getPageContentText } from '@/lib/db/notion/getPageContentText'
import { DynamicLayout } from '@/themes/theme'
import { useRouter } from 'next/router'
import fs from 'fs'
import path from 'path'
import { useEffect, useMemo, useState } from 'react'

/**
 * 搜索路由
 * @param {*} props
 * @returns
 */
const Search = props => {
  const { posts, searchIndex: initialIndex } = props

  const router = useRouter()
  const keyword = router?.query?.s
  const [clientIndex, setClientIndex] = useState(initialIndex || null)

  useEffect(() => {
    if (!clientIndex && typeof window !== 'undefined') {
      fetch('/search-index.json')
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (Array.isArray(data)) setClientIndex(data)
        })
        .catch(() => {})
    }
  }, [clientIndex])

  const contentMap = useMemo(() => {
    const map = {}
    if (Array.isArray(clientIndex)) {
      for (const item of clientIndex) {
        if (item?.id) map[item.id] = item.content || ''
      }
    }
    return map
  }, [clientIndex])

  let filteredPosts
  // 静态 + 全文过滤
  if (keyword) {
    const kw = String(keyword).toLowerCase()
    filteredPosts = posts.filter(post => {
      const tagContent = Array.isArray(post?.tags) ? post.tags.join(' ') : ''
      const categoryContent = Array.isArray(post?.category)
        ? post.category.join(' ')
        : post?.category || ''
      const fullText = contentMap[post.id] || ''
      const searchContent = `${post.title || ''} ${post.summary || ''} ${tagContent} ${categoryContent} ${fullText}`
      return searchContent.toLowerCase().includes(kw)
    })
  } else {
    filteredPosts = []
  }

  props = { ...props, posts: filteredPosts, keyword }

  const theme = siteConfig('THEME', BLOG.THEME, props.NOTION_CONFIG)
  return <DynamicLayout theme={theme} layoutName='LayoutSearch' {...props} />
}

/**
 * 浏览器前端搜索 + 生成静态全文索引 public/search-index.json
 */
export async function getStaticProps({ locale }) {
  const props = await fetchGlobalAllData({
    from: 'search-props',
    locale
  })
  const { allPages } = props
  const publishedPosts =
    allPages?.filter(
      page => page.type === 'Post' && page.status === 'Published'
    ) || []
  props.posts = publishedPosts

  const searchIndex = []
  for (const post of publishedPosts) {
    let content = ''
    if (!post.password) {
      try {
        const rawBlockMap = await fetchNotionPageBlocks(post.id, 'search-index', {
          cacheVersion: post.lastEditedDate || post.lastEditedDay
        })
        if (rawBlockMap?.block) {
          const formattedBlock = formatNotionBlock(rawBlockMap.block)
          const blockMap = { ...rawBlockMap, block: formattedBlock }
          const pageBlock = formattedBlock[post.id]?.value
          const childIds =
            Array.isArray(pageBlock?.content) && pageBlock.content.length > 0
              ? pageBlock.content
              : Object.keys(formattedBlock).filter(
                  key => formattedBlock[key]?.value?.parent_id === post.id
                )
          content = getPageContentText(
            { id: post.id, password: post.password, content: childIds },
            blockMap
          )
            .replace(/\s+/g, ' ')
            .trim()
        }
      } catch (e) {
        // 忽略单篇拉取失败，不影响整体构建
      }
    }
    const href =
      post.href ||
      (post.slug ? (post.slug.startsWith('/') ? post.slug : `/${post.slug}`) : `/${post.id}`)
    searchIndex.push({
      id: post.id,
      href,
      title: post.title || '',
      summary: post.summary || '',
      category: post.category || '',
      tags: post.tags || [],
      publishDay: post.publishDay || '',
      content
    })
  }

  try {
    const outPath = path.join(process.cwd(), 'public', 'search-index.json')
    fs.writeFileSync(outPath, JSON.stringify(searchIndex), 'utf-8')
  } catch (e) {
    // ignore write error in read-only environments
  }

  props.searchIndex = searchIndex

  return {
    props,
    revalidate: process.env.EXPORT
      ? undefined
      : siteConfig(
          'NEXT_REVALIDATE_SECOND',
          BLOG.NEXT_REVALIDATE_SECOND,
          props.NOTION_CONFIG
        )
  }
}

export default Search
