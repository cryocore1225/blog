import { useEffect, useState } from 'react'

export default function ReadingProgressBar() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let rafId = null
    const update = () => {
      rafId = null
      const doc = document.documentElement
      const scrollTop = window.scrollY || doc.scrollTop || 0
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight)
      const pct = Math.min(100, Math.max(0, (scrollTop / scrollable) * 100))
      setProgress(pct)
    }
    const onScroll = () => {
      if (rafId == null) {
        rafId = window.requestAnimationFrame(update)
      }
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId != null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      className='claude-reading-progress'
      role='progressbar'
      aria-label='阅读进度'
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}>
      <div
        className='claude-reading-progress-fill'
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}
