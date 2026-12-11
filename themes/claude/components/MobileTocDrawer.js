import { useEffect, useState } from 'react'
import Catalog from './Catalog'

export default function MobileTocDrawer({ post }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = e => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!post?.toc || post.toc.length === 0) return null

  return (
    <div className='lg:hidden'>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className='claude-mobile-toc-fab'
        aria-label='打开文章目录'
        title='文章目录'>
        <svg viewBox='0 0 16 16' width='16' height='16' fill='currentColor' aria-hidden='true'>
          <path d='M2 4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm3.75-1.5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Zm0 5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5Zm0 5a.75.75 0 0 0 0 1.5h8.5a.75.75 0 0 0 0-1.5h-8.5ZM3 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm-1 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z' />
        </svg>
        <span>目录</span>
      </button>

      {open && (
        <div
          className='claude-mobile-toc-backdrop'
          onClick={() => setOpen(false)}
          role='dialog'
          aria-modal='true'
          aria-label='文章目录'>
          <div
            className='claude-mobile-toc-sheet'
            onClick={e => e.stopPropagation()}>
            <div className='claude-mobile-toc-sheet-head'>
              <span>文章目录</span>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='claude-mobile-toc-close'
                aria-label='关闭目录'>
                ×
              </button>
            </div>
            <div className='claude-mobile-toc-sheet-body'>
              <Catalog post={post} onItemClick={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
