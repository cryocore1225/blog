import { useEffect, useState } from 'react'

export function useShortcutLabel() {
  const [isMac, setIsMac] = useState(false)
  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || ''))
    }
  }, [])
  return isMac ? '⌘ K' : 'Ctrl K'
}

export default function SearchShortcutButton({ variant = 'pill', className = '' }) {
  const shortcut = useShortcutLabel()

  const handleOpen = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('claude-open-search'))
    }
  }

  return (
    <button
      type='button'
      onClick={handleOpen}
      className={`claude-search-trigger claude-search-trigger--${variant} ${className}`.trim()}
      aria-label={`全站搜索 (${shortcut})`}
      title={`全站搜索 (${shortcut} 或 /)`}>
      <span className='claude-search-trigger-left'>
        <svg viewBox='0 0 16 16' width='14' height='14' fill='currentColor' aria-hidden='true'>
          <path d='M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z' />
        </svg>
        <span>搜索全文</span>
      </span>
      <kbd className='claude-keycap'>{shortcut}</kbd>
    </button>
  )
}
