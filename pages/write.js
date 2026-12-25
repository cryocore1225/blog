import { useEffect, useRef, useState } from 'react'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { LayoutBase } from '@/themes/claude'
import SmartLink from '@/components/SmartLink'
import {
  clearStoredAuth,
  getStoredAuth,
  loginWithPassword,
  publishPost,
  uploadImageToR2,
  verifySession
} from '@/lib/blogAuth'

const DEFAULT_CATEGORIES = [
  '技术分享',
  '上课笔记',
  '心情随笔',
  '灵感碎片',
  '知行合一',
  '期末复习',
  '论文'
]

export default function WritePage(props) {
  const [authUser, setAuthUser] = useState(null)
  const [username, setUsername] = useState('cryocore1225')
  const [password, setPassword] = useState('')
  const [loginErr, setLoginErr] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [category, setCategory] = useState('技术分享')
  const [tags, setTags] = useState('')
  const [status, setStatus] = useState('Published')
  const [summary, setSummary] = useState('')
  const [markdown, setMarkdown] = useState('')
  const [uploading, setUploading] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [message, setMessage] = useState(null)
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  const categories = Array.isArray(props.categoryOptions) && props.categoryOptions.length > 0
    ? Array.from(new Set([...props.categoryOptions.map(c => c.name), ...DEFAULT_CATEGORIES]))
    : DEFAULT_CATEGORIES

  useEffect(() => {
    const stored = getStoredAuth()
    if (stored?.user) setAuthUser(stored.user)
    verifySession().then(user => setAuthUser(user))

    const onAuthChange = e => setAuthUser(e?.detail?.user || null)
    window.addEventListener('blog-auth-change', onAuthChange)
    return () => window.removeEventListener('blog-auth-change', onAuthChange)
  }, [])

  const handleLogin = async e => {
    e.preventDefault()
    setLoginErr('')
    setLoginLoading(true)
    try {
      const auth = await loginWithPassword(username.trim(), password)
      setAuthUser(auth.user)
      setPassword('')
    } catch (err) {
      setLoginErr(err.message || '登录失败')
    } finally {
      setLoginLoading(false)
    }
  }

  const insertAtCursor = text => {
    const el = textareaRef.current
    if (!el) {
      setMarkdown(prev => (prev ? `${prev}\n${text}` : text))
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const next = markdown.slice(0, start) + text + markdown.slice(end)
    setMarkdown(next)
    setTimeout(() => {
      el.focus()
      el.setSelectionRange(start + text.length, start + text.length)
    }, 0)
  }

  const handleImageFile = async file => {
    if (!file) return
    setUploading(true)
    setMessage(null)
    try {
      const url = await uploadImageToR2(file)
      insertAtCursor(`\n![${file.name || 'image'}](${url})\n`)
    } catch (err) {
      setMessage({ type: 'error', text: err.message || '图片上传失败' })
    } finally {
      setUploading(false)
    }
  }

  const handlePaste = async e => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault()
        const file = item.getAsFile()
        await handleImageFile(file)
        break
      }
    }
  }

  const handlePublish = async e => {
    e.preventDefault()
    setMessage(null)
    if (!title.trim()) {
      setMessage({ type: 'error', text: '请输入文章标题' })
      return
    }
    setPublishing(true)
    try {
      const res = await publishPost({
        title: title.trim(),
        slug: slug.trim(),
        category,
        tags,
        status,
        summary: summary.trim(),
        markdown
      })
      setMessage({
        type: 'success',
        text: `发布成功！已写入 Notion 数据库（作者：${res.author}，slug：${res.slug}）。静态站点需重新构建部署后在线上展示。`,
        url: res.url
      })
      setTitle('')
      setSlug('')
      setTags('')
      setSummary('')
      setMarkdown('')
    } catch (err) {
      setMessage({ type: 'error', text: err.message || '发布失败' })
    } finally {
      setPublishing(false)
    }
  }

  return (
    <LayoutBase {...props}>
      <div className='w-full max-w-3xl mx-auto'>
        <div className='mb-6 flex items-center justify-between gap-3'>
          <SmartLink
            href='/?tab=articles'
            className='inline-flex items-center gap-1 text-sm text-gray-400 hover:text-[var(--primary-color)] dark:text-gray-500 dark:hover:text-gray-300 transition-colors'>
            ← 返回文章列表
          </SmartLink>
          {authUser && (
            <div className='flex items-center gap-3 text-xs text-gray-500 dark:text-zinc-400'>
              <span className='inline-flex items-center gap-1.5'>
                <span className='w-2 h-2 rounded-full bg-emerald-500' />
                当前作者：<strong>{authUser.username}</strong>
              </span>
              <button
                type='button'
                onClick={() => clearStoredAuth()}
                className='hover:text-red-500 cursor-pointer'>
                退出
              </button>
            </div>
          )}
        </div>

        {!authUser ? (
          <div className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 max-w-md mx-auto'>
            <h1 className='text-xl font-semibold text-gray-900 dark:text-zinc-100 mb-2'>
              登录后写文章
            </h1>
            <p className='text-xs text-gray-500 dark:text-zinc-400 mb-5'>
              请使用博客账号登录，发布后将自动关联你的作者名并写入 Notion 数据库。
            </p>
            <form onSubmit={handleLogin} className='space-y-4'>
              <div>
                <label className='block text-xs font-medium text-gray-600 dark:text-zinc-400 mb-1'>
                  用户名
                </label>
                <input
                  type='text'
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                  className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100'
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
                  placeholder='请输入密码'
                  className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100'
                />
              </div>
              {loginErr && (
                <div className='rounded-lg bg-red-50 dark:bg-red-900/20 px-3 py-2 text-xs text-red-600 dark:text-red-400'>
                  {loginErr}
                </div>
              )}
              <button
                type='submit'
                disabled={loginLoading}
                className='w-full rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer'>
                {loginLoading ? '登录中...' : '登录'}
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handlePublish} className='space-y-4'>
            <h1 className='text-2xl font-semibold text-gray-900 dark:text-zinc-100'>
              写新文章
            </h1>

            {message && (
              <div
                className={`rounded-xl px-4 py-3 text-sm ${
                  message.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800'
                }`}>
                <p>{message.text}</p>
                {message.url && (
                  <a
                    href={message.url}
                    target='_blank'
                    rel='noreferrer'
                    className='inline-block mt-1 underline text-xs'>
                    在 Notion 中查看 →
                  </a>
                )}
              </div>
            )}

            <input
              type='text'
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder='文章标题...'
              required
              className='w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 text-lg font-medium text-gray-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]'
            />

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className='rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-gray-800 dark:text-zinc-200'>
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className='rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-gray-800 dark:text-zinc-200'>
                <option value='Published'>Published（公开）</option>
                <option value='Invisible'>Invisible（隐藏）</option>
                <option value='Draft'>Draft（草稿）</option>
              </select>

              <input
                type='text'
                value={slug}
                onChange={e => setSlug(e.target.value)}
                placeholder='Slug（留空自动生成）'
                className='rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-gray-800 dark:text-zinc-200'
              />

              <input
                type='text'
                value={tags}
                onChange={e => setTags(e.target.value)}
                placeholder='标签（英文逗号分隔）'
                className='rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-gray-800 dark:text-zinc-200'
              />
            </div>

            <input
              type='text'
              value={summary}
              onChange={e => setSummary(e.target.value)}
              placeholder='摘要（可选）'
              className='w-full rounded-lg border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-gray-800 dark:text-zinc-200'
            />

            <div className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden'>
              <div className='flex items-center justify-between px-3 py-2 border-b border-gray-200 dark:border-zinc-800 text-xs text-gray-500 dark:text-zinc-400'>
                <span>Markdown 正文（支持直接粘贴截图上传至 R2）</span>
                <div className='flex items-center gap-2'>
                  <input
                    ref={fileInputRef}
                    type='file'
                    accept='image/*'
                    className='hidden'
                    onChange={e => handleImageFile(e.target.files?.[0])}
                  />
                  <button
                    type='button'
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className='px-2.5 py-1 rounded border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 cursor-pointer'>
                    {uploading ? '上传中...' : '上传图片'}
                  </button>
                </div>
              </div>
              <textarea
                ref={textareaRef}
                value={markdown}
                onChange={e => setMarkdown(e.target.value)}
                onPaste={handlePaste}
                rows={16}
                placeholder='开始写作...'
                className='w-full p-4 bg-transparent text-sm text-gray-900 dark:text-zinc-100 font-mono focus:outline-none resize-y'
              />
            </div>

            <div className='flex justify-end'>
              <button
                type='submit'
                disabled={publishing}
                className='px-6 py-2.5 rounded-xl bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer'>
                {publishing ? '发布中...' : '发布到 Notion'}
              </button>
            </div>
          </form>
        )}
      </div>
    </LayoutBase>
  )
}

export async function getStaticProps({ locale }) {
  const props = await fetchGlobalAllData({ from: 'write-page', locale })
  props.postCount = props.allPages?.filter(
    page => page.type === 'Post' && page.status === 'Published'
  ).length || 0
  delete props.allPages
  return {
    props,
    revalidate: process.env.EXPORT ? undefined : 300
  }
}
