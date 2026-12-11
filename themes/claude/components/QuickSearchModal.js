import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

let _cachedSearchIndex = null

function buildSnippet(text, query) {
  if (!text || !query) return null
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return null
  const start = Math.max(0, idx - 34)
  const end = Math.min(text.length, idx + query.length + 56)
  return {
    before: (start > 0 ? '...' : '') + text.slice(start, idx),
    match: text.slice(idx, idx + query.length),
    after: text.slice(idx + query.length, end) + (end < text.length ? '...' : '')
  }
}

export default function QuickSearchModal() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(_cachedSearchIndex)
  const [loading, setLoading] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef(null)

  const ensureIndex = useCallback(() => {
    if (_cachedSearchIndex) {
      setIndex(_cachedSearchIndex)
      return
    }
    setLoading(true)
    fetch('/search-index.json')
      .then(r => (r.ok ? r.json() : []))
      .then(data => {
        _cachedSearchIndex = Array.isArray(data) ? data : []
        setIndex(_cachedSearchIndex)
      })
      .catch(() => {
        setIndex([])
      })
      .finally(() => setLoading(false))
  }, [])

  const openModal = useCallback(() => {
    setOpen(true)
    setActiveIdx(0)
    ensureIndex()
  }, [ensureIndex])

  const closeModal = useCallback(() => {
    setOpen(false)
    setQuery('')
  }, [])

  useEffect(() => {
    const onKeyDown = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(prev => {
          const next = !prev
          if (next) {
            setActiveIdx(0)
            ensureIndex()
          } else {
            setQuery('')
          }
          return next
        })
      } else if (
        e.key === '/' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) &&
        !document.activeElement?.isContentEditable
      ) {
        e.preventDefault()
        openModal()
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    const onCustomOpen = () => openModal()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('claude-open-search', onCustomOpen)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('claude-open-search', onCustomOpen)
    }
  }, [ensureIndex, openModal])

  useEffect(() => {
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 20)
      return () => clearTimeout(id)
    }
  }, [open])

  const results = useMemo(() => {
    const list = Array.isArray(index) ? index : []
    const q = query.trim().toLowerCase()
    if (!q) return list.slice(0, 8)
    const scored = []
    for (const item of list) {
      const title = item.title || ''
      const summary = item.summary || ''
      const cat = item.category || ''
      const tags = Array.isArray(item.tags) ? item.tags.join(' ') : ''
      const content = item.content || ''
      let score = 0
      if (title.toLowerCase().includes(q)) score += 10
      if (cat.toLowerCase().includes(q) || tags.toLowerCase().includes(q)) score += 5
      if (summary.toLowerCase().includes(q)) score += 4
      if (content.toLowerCase().includes(q)) score += 2
      if (score > 0) {
        scored.push({
          ...item,
          score,
          snippet: buildSnippet(content, query.trim())
        })
      }
    }
    scored.sort((a, b) => b.score - a.score)
    return scored.slice(0, 12)
  }, [index, query])

  useEffect(() => {
    setActiveIdx(0)
  }, [query])

  const navigateTo = item => {
    if (!item?.href) return
    closeModal()
    router.push(item.href)
  }

  const handleInputKeyDown = e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx(prev => (results.length ? (prev + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx(prev => (results.length ? (prev - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault()
      navigateTo(results[activeIdx])
    }
  }

  if (!open) return null

  return (
    <div
      className='claude-quick-search-backdrop'
      onClick={closeModal}
      role='dialog'
      aria-modal='true'
      aria-label='全站快捷搜索'>
      <div
        className='claude-quick-search-panel'
        onClick={e => e.stopPropagation()}>
        <div className='claude-quick-search-head'>
          <svg
            viewBox='0 0 16 16'
            width='16'
            height='16'
            fill='currentColor'
            className='claude-quick-search-icon'
            aria-hidden='true'>
            <path d='M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z' />
          </svg>
          <input
            ref={inputRef}
            type='search'
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder='搜索文章标题、标签或正文全文...'
            className='claude-quick-search-input'
          />
          <kbd className='claude-quick-search-kbd'>ESC</kbd>
        </div>

        <div className='claude-quick-search-body'>
          {loading ? (
            <div className='claude-quick-search-empty'>正在加载全文索引...</div>
          ) : results.length === 0 ? (
            <div className='claude-quick-search-empty'>没有找到与「{query}」相关的内容</div>
          ) : (
            <ul className='claude-quick-search-list'>
              {results.map((item, i) => (
                <li key={item.id || item.href}>
                  <button
                    type='button'
                    onClick={() => navigateTo(item)}
                    onMouseEnter={() => setActiveIdx(i)}
                    className={`claude-quick-search-item ${i === activeIdx ? 'is-active' : ''}`}>
                    <div className='claude-quick-search-item-row'>
                      <span className='claude-quick-search-item-title'>{item.title}</span>
                      {item.category && (
                        <span className='claude-quick-search-item-cat'>{item.category}</span>
                      )}
                    </div>
                    {item.snippet ? (
                      <p className='claude-quick-search-item-snip'>
                        {item.snippet.before}
                        <mark>{item.snippet.match}</mark>
                        {item.snippet.after}
                      </p>
                    ) : item.summary ? (
                      <p className='claude-quick-search-item-snip'>{item.summary}</p>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className='claude-quick-search-foot'>
          <span>Ctrl K / / 呼出</span>
          <span>↑↓ 选择</span>
          <span>↵ 打开</span>
          <span>ESC 关闭</span>
        </div>
      </div>
    </div>
  )
}
