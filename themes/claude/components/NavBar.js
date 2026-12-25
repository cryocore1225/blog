import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { resolveContactEmail } from '@/lib/plugins/mailEncrypt'
import LazyImage from '@/components/LazyImage'
import { MenuList } from './MenuList'
import SmartLink from '@/components/SmartLink'
import CONFIG from '../config'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import SearchShortcutButton from './SearchShortcutButton'
import LoginModal from './LoginModal'
import { clearStoredAuth, getStoredAuth, verifySession } from '@/lib/blogAuth'

const getGithubUsername = githubUrl => {
  if (!githubUrl || typeof githubUrl !== 'string') {
    return ''
  }

  try {
    const { pathname } = new URL(githubUrl)
    return pathname.replace(/^\/+|\/+$/g, '')
  } catch (error) {
    return githubUrl.replace(/^https?:\/\/github\.com\//, '').replace(/^\/+|\/+$/g, '')
  }
}

/**
 * 侧边栏导航 — Handsome 风格（个人信息 + 垂直导航 + 账号登录/写文章）
 */
export default function NavBar(props) {
  const { siteInfo } = useGlobal()
  const router = useRouter()
  const avatar =
    siteConfig('CLAUDE_PROFILE_AVATAR', '', CONFIG) ||
    siteConfig('AVATAR') ||
    siteInfo?.icon ||
    '/avatar.svg'
  const blogName = siteConfig('CLAUDE_BLOG_NAME')
  const author = siteConfig('AUTHOR') || blogName
  const bio = siteConfig('BIO')
  const githubUrl = siteConfig('CONTACT_GITHUB')
  const githubLabel = getGithubUsername(githubUrl) || githubUrl?.replace(/^https?:\/\//, '')
  const profileEmail = resolveContactEmail(siteConfig('CONTACT_EMAIL'))
  const hasContact = Boolean(githubUrl || profileEmail)
  const postCount = props.postCount ?? 0

  const [authUser, setAuthUser] = useState(null)
  const [loginOpen, setLoginOpen] = useState(false)

  useEffect(() => {
    const stored = getStoredAuth()
    if (stored?.user) setAuthUser(stored.user)
    verifySession().then(user => setAuthUser(user))

    const onAuthChange = e => {
      setAuthUser(e?.detail?.user || null)
    }
    window.addEventListener('blog-auth-change', onAuthChange)
    return () => window.removeEventListener('blog-auth-change', onAuthChange)
  }, [])

  const currentPath = router?.asPath || '/'
  const isArticlesView = currentPath.startsWith('/?tab=articles')
  const navItems = [
    { label: '首页', href: '/?tab=overview', icon: 'fas fa-home', active: (currentPath === '/' || currentPath.startsWith('/?tab=overview')) },
    { label: '全部文章', href: '/?tab=articles', icon: 'fas fa-book-open', active: isArticlesView },
    ...(authUser ? [
      { label: '写文章', href: '/write', icon: 'fas fa-pen-nib', active: currentPath.startsWith('/write') },
      { label: '账号管理', href: '/account', icon: 'fas fa-user-cog', active: currentPath.startsWith('/account') }
    ] : []),
    { label: '关于', href: '/about', icon: 'fas fa-user', active: currentPath.startsWith('/about') }
  ]

  return (
    <>
      {/* 桌面端：Handsome 风格左侧栏 */}
      <div className='hidden md:block'>
        <div className='claude-sidebar-profile'>
          <div className='claude-profile-avatar-wrap'>
            <LazyImage
              src={avatar}
              alt={author}
              width={260}
              height={260}
              className='claude-profile-avatar'
              priority
            />
            <span
              className='claude-profile-status-badge'
              title={bio || 'Coding & Writing'}
              aria-label='Status'>
              ☕
            </span>
          </div>

          <div className='claude-profile-heading'>
            <SmartLink href='/' className='claude-profile-name'>饼干手记</SmartLink>
          </div>

          {bio && <div className='claude-profile-bio'>{bio}</div>}

          {postCount > 0 && (
            <div className='claude-profile-stats'>
              <svg viewBox='0 0 16 16' width='14' height='14' fill='currentColor' aria-hidden='true' className='claude-profile-stats-icon'>
                <path d='M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z' />
              </svg>
              <SmartLink href='/?tab=articles' className='claude-profile-stats-link'>
                <strong>{postCount}</strong> 篇笔记
              </SmartLink>
            </div>
          )}

          {/* Handsome 账号登录 / 创作入口 */}
          <section className='claude-profile-section py-2'>
            {authUser ? (
              <div className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/60 p-2.5 space-y-2'>
                <div className='flex items-center justify-between text-xs'>
                  <span className='inline-flex items-center gap-1.5 font-medium text-gray-800 dark:text-zinc-200'>
                    <span className='w-2 h-2 rounded-full bg-emerald-500' />
                    {authUser.username}
                  </span>
                  <button
                    type='button'
                    onClick={() => clearStoredAuth()}
                    className='text-gray-400 hover:text-red-500 transition-colors cursor-pointer'>
                    退出
                  </button>
                </div>
                <div className='grid grid-cols-2 gap-1.5'>
                  <SmartLink
                    href='/write'
                    className='flex items-center justify-center gap-1 rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity'>
                    <i className='fas fa-pen-nib text-[11px]' />
                    <span>写文章</span>
                  </SmartLink>
                  <SmartLink
                    href='/account'
                    className='flex items-center justify-center gap-1 rounded-lg border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 py-1.5 text-xs font-medium hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors'>
                    <i className='fas fa-user-cog text-[11px]' />
                    <span>账号管理</span>
                  </SmartLink>
                </div>
              </div>
            ) : (
              <button
                type='button'
                onClick={() => setLoginOpen(true)}
                className='flex items-center justify-center gap-2 w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-white/60 dark:bg-zinc-900/60 py-2 text-xs font-medium text-gray-700 dark:text-zinc-300 hover:border-gray-300 dark:hover:border-zinc-700 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer'>
                <i className='fas fa-sign-in-alt text-xs opacity-75' />
                <span>登录</span>
              </button>
            )}
          </section>

          {/* Handsome 导航菜单区 */}
          <section className='claude-profile-section claude-profile-nav-section'>
            <div className='text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500 px-2 mb-1'>
              导航
            </div>
            <ul className='space-y-0.5 mb-2.5'>
              {navItems.map(item => (
                <li key={item.href}>
                  <SmartLink
                    href={item.href}
                    className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
                      item.active
                        ? 'bg-gray-900/5 dark:bg-white/10 text-[var(--primary-color)] font-medium'
                        : 'text-gray-600 dark:text-zinc-300 hover:bg-gray-900/5 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'
                    }`}>
                    <i className={`${item.icon} w-4 text-center text-xs opacity-75`} />
                    <span>{item.label}</span>
                  </SmartLink>
                </li>
              ))}
            </ul>
            <SearchShortcutButton variant='sidebar' />
            {authUser && <MenuList {...props} />}
          </section>

          {hasContact && (
            <section className='claude-profile-section claude-profile-contact-section'>
              {githubUrl && (
                <SmartLink href={githubUrl} className='claude-profile-contact-row'>
                  <i className='fab fa-github claude-profile-contact-icon' />
                  <span className='claude-profile-contact-value'>{githubLabel}</span>
                </SmartLink>
              )}
              {profileEmail && (
                <a href={`mailto:${profileEmail}`} className='claude-profile-contact-row'>
                  <i className='far fa-envelope claude-profile-contact-icon' />
                  <span className='claude-profile-contact-value'>{profileEmail}</span>
                </a>
              )}
            </section>
          )}
        </div>
      </div>

      {/* 移动端：简洁导航 + 登录/写文章 */}
      <div className='flex flex-col gap-4 md:hidden'>
        <header className='px-1 flex items-center justify-between gap-2'>
          <SmartLink href='/'>
            <div className='claude-site-title' id='blog-name'>
              {blogName}
            </div>
          </SmartLink>
          <div className='flex items-center gap-2'>
            {authUser ? (
              <SmartLink
                href='/write'
                className='px-2.5 py-1 rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium'>
                写文章
              </SmartLink>
            ) : (
              <button
                type='button'
                onClick={() => setLoginOpen(true)}
                className='px-2.5 py-1 rounded-lg border border-gray-200 dark:border-zinc-700 text-xs text-gray-600 dark:text-zinc-300 cursor-pointer'>
                登录
              </button>
            )}
            <button
              type='button'
              onClick={() => window.dispatchEvent(new CustomEvent('claude-open-search'))}
              className='claude-mobile-search-btn'
              aria-label='搜索全文'>
              <svg viewBox='0 0 16 16' width='15' height='15' fill='currentColor' aria-hidden='true'>
                <path d='M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z' />
              </svg>
              <span>搜索</span>
            </button>
          </div>
        </header>

        <nav className='flex flex-wrap gap-2 text-xs text-gray-600 dark:text-zinc-300'>
          {navItems.map(item => (
            <SmartLink
              key={item.href}
              href={item.href}
              className='px-2.5 py-1 rounded-md border border-gray-200 dark:border-zinc-800'>
              {item.label}
            </SmartLink>
          ))}
        </nav>
      </div>

      <LoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onSuccess={auth => setAuthUser(auth.user)}
      />
    </>
  )
}
