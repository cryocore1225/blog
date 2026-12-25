import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { getRegisterConfig, loginWithPassword, registerAccount } from '@/lib/blogAuth'

export default function LoginModal({ isOpen, onClose, onSuccess }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [regConfig, setRegConfig] = useState({ allowRegister: true, requireInviteCode: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    setError('')
    getRegisterConfig().then(cfg => setRegConfig(cfg))
  }, [isOpen])

  if (!isOpen || !mounted) return null

  const switchMode = next => {
    setMode(next)
    setError('')
    setPassword('')
    setConfirmPwd('')
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    if (mode === 'register') {
      if (password !== confirmPwd) {
        setError('两次输入的密码不一致')
        return
      }
      setLoading(true)
      try {
        const auth = await registerAccount({
          username: username.trim(),
          password,
          inviteCode: inviteCode.trim()
        })
        setPassword('')
        setConfirmPwd('')
        onSuccess?.(auth)
        onClose?.()
      } catch (err) {
        setError(err.message || '注册失败')
      } finally {
        setLoading(false)
      }
      return
    }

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
          <div className='flex items-center gap-3'>
            <button
              type='button'
              onClick={() => switchMode('login')}
              className={`text-base font-semibold cursor-pointer pb-1 border-b-2 transition-colors ${
                mode === 'login'
                  ? 'border-gray-900 dark:border-zinc-100 text-gray-900 dark:text-zinc-100'
                  : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300'
              }`}>
              登录
            </button>
            {regConfig.allowRegister && (
              <button
                type='button'
                onClick={() => switchMode('register')}
                className={`text-base font-semibold cursor-pointer pb-1 border-b-2 transition-colors ${
                  mode === 'register'
                    ? 'border-gray-900 dark:border-zinc-100 text-gray-900 dark:text-zinc-100'
                    : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300'
                }`}>
                注册
              </button>
            )}
          </div>
          <button
            type='button'
            onClick={onClose}
            className='text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 text-sm cursor-pointer'>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-3.5'>
          <div>
            <label className='block text-xs font-medium text-gray-600 dark:text-zinc-400 mb-1'>
              用户名
            </label>
            <input
              type='text'
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              autoFocus
              autoComplete='username'
              placeholder={mode === 'register' ? '2~24 位字符，不含空格' : '请输入用户名'}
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
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              placeholder={mode === 'register' ? '至少 6 位密码' : '请输入密码'}
              className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]'
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className='block text-xs font-medium text-gray-600 dark:text-zinc-400 mb-1'>
                  确认密码
                </label>
                <input
                  type='password'
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  required
                  autoComplete='new-password'
                  placeholder='再次输入密码'
                  className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]'
                />
              </div>
              {regConfig.requireInviteCode && (
                <div>
                  <label className='block text-xs font-medium text-gray-600 dark:text-zinc-400 mb-1'>
                    邀请码
                  </label>
                  <input
                    type='text'
                    value={inviteCode}
                    onChange={e => setInviteCode(e.target.value)}
                    required
                    placeholder='请输入注册邀请码'
                    className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]'
                  />
                </div>
              )}
            </>
          )}

          {error && (
            <div className='rounded-lg bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-600 dark:text-red-400'>
              {error}
            </div>
          )}

          <button
            type='submit'
            disabled={loading}
            className='w-full rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer'>
            {loading ? '提交中...' : mode === 'register' ? '注册并登录' : '登录'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  )
}
