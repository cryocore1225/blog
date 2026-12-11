import { useGlobal } from '@/lib/global'
import { useEffect, useState } from 'react'

/**
 * 跳转到网页顶部
 * 适配 #container-inner 局部滚动容器与 window 滚动
 */
const JumpToTopButton = () => {
  const { locale } = useGlobal()
  const [show, switchShow] = useState(false)

  useEffect(() => {
    const container = document.getElementById('container-inner')
    const getScrollTop = () =>
      Math.max(
        window.scrollY || 0,
        window.pageYOffset || 0,
        document.documentElement?.scrollTop || 0,
        container ? container.scrollTop : 0
      )

    const scrollListener = () => {
      switchShow(getScrollTop() > 200)
    }

    window.addEventListener('scroll', scrollListener, { passive: true })
    if (container) {
      container.addEventListener('scroll', scrollListener, { passive: true })
    }
    scrollListener()
    return () => {
      window.removeEventListener('scroll', scrollListener)
      if (container) {
        container.removeEventListener('scroll', scrollListener)
      }
    }
  }, [])

  const scrollToTop = () => {
    const container = document.getElementById('container-inner')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <button
      type='button'
      aria-label={locale?.POST?.TOP || '返回顶部'}
      title={locale?.POST?.TOP || '返回顶部'}
      onClick={scrollToTop}
      className={`${
        show ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none'
      } transition-all duration-200 flex items-center justify-center w-9 h-9 rounded-md border border-[var(--claude-profile-border)] bg-[var(--claude-bg)]/90 dark:bg-[#1E1D1A]/90 backdrop-blur-sm text-[var(--claude-gh-fg-muted)] hover:text-[var(--claude-gh-fg-default)] hover:border-[var(--claude-gh-fg-muted)] shadow-sm cursor-pointer`}>
      <svg
        aria-hidden='true'
        width='16'
        height='16'
        viewBox='0 0 16 16'
        fill='currentColor'>
        <path d='M3.22 10.53a.749.749 0 0 1 0-1.06l4.25-4.25a.749.749 0 0 1 1.06 0l4.25 4.25a.749.749 0 1 1-1.06 1.06L8 6.811 4.28 10.53a.749.749 0 0 1-1.06 0Z' />
      </svg>
    </button>
  )
}

export default JumpToTopButton
