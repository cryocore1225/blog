import { useState } from 'react'

async function copyToClipboard(text) {
  if (!text) return false
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return true
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(textarea)
  return ok
}

function extractArticleFullText(postTitle) {
  if (typeof document === 'undefined') return ''
  const root =
    document.querySelector('#article-wrapper #notion-article .notion-page-content-inner') ||
    document.querySelector('#article-wrapper #notion-article .notion-page-content') ||
    document.querySelector('#article-wrapper #notion-article')
  if (!root) return ''

  const clone = root.cloneNode(true)
  clone
    .querySelectorAll(
      '.toolbar, .pre-mac, .collapse-header, .line-numbers-rows, .katex-mathml, .notion-hash-link, script, style'
    )
    .forEach(el => el.remove())

  const parts = []
  const children = Array.from(clone.children)
  if (children.length > 0) {
    for (const child of children) {
      const txt = (child.innerText || child.textContent || '')
        .replace(/\u00a0/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .trim()
      if (txt) parts.push(txt)
    }
  } else {
    const txt = (clone.innerText || clone.textContent || '').trim()
    if (txt) parts.push(txt)
  }

  const body = parts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim()
  const cleanTitle = (postTitle || '').trim()
  if (cleanTitle && !body.startsWith(cleanTitle)) {
    return `${cleanTitle}\n\n${body}`
  }
  return body
}

export function CopyFullTextButton({ postTitle, compact = false }) {
  const [copiedCount, setCopiedCount] = useState(0)

  const handleCopyFullText = async () => {
    try {
      const text = extractArticleFullText(postTitle)
      if (!text) return
      await copyToClipboard(text)
      const count = text.replace(/\s+/g, '').length
      setCopiedCount(count)
      setTimeout(() => setCopiedCount(0), 2500)
    } catch (_) {}
  }

  const isCopied = copiedCount > 0

  return (
    <button
      type='button'
      onClick={handleCopyFullText}
      className={`claude-article-action-btn ${compact ? 'claude-article-action-btn--compact' : ''} ${isCopied ? 'is-copied' : ''}`}
      title='复制整篇文章正文'>
      <svg viewBox='0 0 16 16' width='14' height='14' fill='currentColor' aria-hidden='true'>
        {isCopied ? (
          <path d='M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z' />
        ) : (
          <path d='M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25ZM5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z' />
        )}
      </svg>
      <span>{isCopied ? `已复制全文 (${copiedCount} 字)` : '复制全文'}</span>
    </button>
  )
}

export default function ArticleFooterActions({ postTitle }) {
  const [copiedLink, setCopiedLink] = useState(false)

  const handleCopyLink = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    if (!url) return
    try {
      await copyToClipboard(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch (_) {}
  }

  const handleBackToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className='claude-article-actions'>
      <CopyFullTextButton postTitle={postTitle} />

      <button
        type='button'
        onClick={handleCopyLink}
        className={`claude-article-action-btn ${copiedLink ? 'is-copied' : ''}`}>
        <svg viewBox='0 0 16 16' width='14' height='14' fill='currentColor' aria-hidden='true'>
          {copiedLink ? (
            <path d='M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z' />
          ) : (
            <path d='m7.775 3.275 1.25-1.25a3.5 3.5 0 1 1 4.95 4.95l-2.5 2.5a3.5 3.5 0 0 1-4.95 0 .751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018 1.998 1.998 0 0 0 2.83 0l2.5-2.5a2.002 2.002 0 0 0-2.83-2.83l-1.25 1.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042Zm-4.69 9.64a1.998 1.998 0 0 0 2.83 0l1.25-1.25a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042l-1.25 1.25a3.5 3.5 0 1 1-4.95-4.95l2.5-2.5a3.5 3.5 0 0 1 4.95 0 .751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018 1.998 1.998 0 0 0-2.83 0l-2.5 2.5a1.998 1.998 0 0 0 0 2.83Z' />
          )}
        </svg>
        <span>{copiedLink ? '链接已复制' : '复制本文链接'}</span>
      </button>

      <button
        type='button'
        onClick={handleBackToTop}
        className='claude-article-action-btn'>
        <svg viewBox='0 0 16 16' width='14' height='14' fill='currentColor' aria-hidden='true'>
          <path d='M3.47 7.78a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0l4.25 4.25a.751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018L9 4.81v7.44a.75.75 0 0 1-1.5 0V4.81L4.53 7.78a.75.75 0 0 1-1.06 0Z' />
        </svg>
        <span>返回顶部</span>
      </button>
    </div>
  )
}
