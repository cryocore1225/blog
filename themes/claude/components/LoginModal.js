import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { loginWithPassword } from '@/lib/blogAuth'

export default function LoginModal({ isOpen, onClose, onSuccess }) {
  const [username, setUsername] = useState('cryocore1225')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!isOpen || !mounted) return null

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const auth = await loginWithPassword(username.trim(), password)
      setPassword('')
      onSuccess?.(auth)
      onClose?.()
    } catch (err) {
      setError(err.message || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(4px)',
        padding: '16px'
      }}
      onClick={onClose}>
      <div
        className='w-full max-w-sm rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-6 shadow-2xl'
        style={{ backgroundColor: 'var(--claude-bg-primary, #ffffff)' }}
        onClick={e => e.stopPropagation()}>
        <div className='flex items-center justify-between mb-4'>
          <h3 className='text-lg font-semibold text-gray-900 dark:text-zinc-100'>
            账号登录
          </h3>
          <button
            type='button'
            onClick={onClose}
            className='text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 text-sm cursor-pointer'>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label className='block text-xs font-medium text-gray-600 dark:text-zinc-400 mb-1'>
              用户名
            </label>
            <input
              type='text'
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              autoComplete='username'
              className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]'
            />
          </div>

          <div>
            <label className='block text-xs font-medium text-gray-600 dark:text-zinc-400 mb-1'>
              密码
            </label>
            <input
              type='password'
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoFocus
              autoComplete='current-password'
              placeholder='请输入密码'
              className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]'
            />
          </div>

          {error && (
            <div className='rounded-lg bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-600 dark:text-red-400'>
              {error}
            </div>
          )}

          <button
            type='submit'
            disabled={loading}
            className='w-full rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer'>
            {loading ? '登录中...' : '登录'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}
