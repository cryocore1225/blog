import { useEffect, useState } from 'react'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { LayoutBase } from '@/themes/claude'
import SmartLink from '@/components/SmartLink'
import {
  adminAction,
  changePassword,
  clearStoredAuth,
  fetchAdminUsers,
  getStoredAuth,
  loginWithPassword,
  verifySession
} from '@/lib/blogAuth'

export default function AccountPage(props) {
  const [authUser, setAuthUser] = useState(null)
  const [loginUsername, setLoginUsername] = useState('cryocore1225')
  const [loginPwd, setLoginPwd] = useState('')
  const [loginErr, setLoginErr] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  // Change own password
  const [oldPwd, setOldPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [pwdMsg, setPwdMsg] = useState(null)
  const [pwdLoading, setPwdLoading] = useState(false)

  // Admin panel
  const [users, setUsers] = useState([])
  const [allowRegister, setAllowRegister] = useState(true)
  const [inviteCode, setInviteCode] = useState('')
  const [adminMsg, setAdminMsg] = useState(null)
  const [newUsername, setNewUsername] = useState('')
  const [newUserPwd, setNewUserPwd] = useState('')
  const [newUserRole, setNewUserRole] = useState('author')

  const loadAdmin = async () => {
    try {
      const data = await fetchAdminUsers()
      setUsers(data.users || [])
      setAllowRegister(Boolean(data.settings?.allowRegister))
      setInviteCode(data.settings?.inviteCode || '')
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  useEffect(() => {
    const stored = getStoredAuth()
    if (stored?.user) setAuthUser(stored.user)
    verifySession().then(u => {
      setAuthUser(u)
      if (u?.role === 'admin') loadAdmin()
    })

    const onAuthChange = e => {
      const u = e?.detail?.user || null
      setAuthUser(u)
      if (u?.role === 'admin') loadAdmin()
    }
    window.addEventListener('blog-auth-change', onAuthChange)
    return () => window.removeEventListener('blog-auth-change', onAuthChange)
  }, [])

  const handleLogin = async e => {
    e.preventDefault()
    setLoginErr('')
    setLoginLoading(true)
    try {
      const auth = await loginWithPassword(loginUsername.trim(), loginPwd)
      setAuthUser(auth.user)
      setLoginPwd('')
      if (auth.user?.role === 'admin') loadAdmin()
    } catch (err) {
      setLoginErr(err.message || '登录失败')
    } finally {
      setLoginLoading(false)
    }
  }

  const handleChangePwd = async e => {
    e.preventDefault()
    setPwdMsg(null)
    if (newPwd !== confirmPwd) {
      setPwdMsg({ type: 'error', text: '两次输入的新密码不一致' })
      return
    }
    setPwdLoading(true)
    try {
      await changePassword(oldPwd, newPwd)
      setOldPwd('')
      setNewPwd('')
      setConfirmPwd('')
      setPwdMsg({ type: 'success', text: '密码修改成功！' })
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.message || '修改失败' })
    } finally {
      setPwdLoading(false)
    }
  }

  const handleSaveSettings = async e => {
    e.preventDefault()
    setAdminMsg(null)
    try {
      await adminAction({ action: 'update_settings', allowRegister, inviteCode })
      setAdminMsg({ type: 'success', text: '注册设置已保存' })
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  const handleCreateUser = async e => {
    e.preventDefault()
    setAdminMsg(null)
    try {
      await adminAction({
        action: 'create',
        username: newUsername.trim(),
        password: newUserPwd,
        role: newUserRole
      })
      setNewUsername('')
      setNewUserPwd('')
      setAdminMsg({ type: 'success', text: '账号创建成功' })
      loadAdmin()
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  const handleResetPwd = async u => {
    const pwd = window.prompt(`为用户「${u.username}」设置新密码（至少 6 位）：`)
    if (!pwd) return
    try {
      await adminAction({ action: 'reset_password', id: u.id, password: pwd })
      setAdminMsg({ type: 'success', text: `已重置「${u.username}」的密码` })
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  const handleToggleStatus = async u => {
    const nextStatus = u.status === 'active' ? 'disabled' : 'active'
    try {
      await adminAction({ action: 'update_user', id: u.id, role: u.role, status: nextStatus })
      loadAdmin()
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  const handleToggleRole = async u => {
    const nextRole = u.role === 'admin' ? 'author' : 'admin'
    try {
      await adminAction({ action: 'update_user', id: u.id, role: nextRole, status: u.status })
      loadAdmin()
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  const handleDeleteUser = async u => {
    if (!window.confirm(`确定删除用户「${u.username}」吗？`)) return
    try {
      await adminAction({ action: 'delete_user', id: u.id })
      loadAdmin()
    } catch (err) {
      setAdminMsg({ type: 'error', text: err.message })
    }
  }

  return (
    <LayoutBase {...props}>
      <div className='w-full max-w-3xl mx-auto space-y-6'>
        <div className='flex items-center justify-between'>
          <SmartLink
            href='/?tab=articles'
            className='text-sm text-gray-400 hover:text-[var(--primary-color)] transition-colors'>
            ← 返回全部文章
          </SmartLink>
          {authUser && (
            <button
              type='button'
              onClick={() => clearStoredAuth()}
              className='text-xs text-gray-400 hover:text-red-500 cursor-pointer'>
              退出登录
            </button>
          )}
        </div>

        {!authUser ? (
          <div className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 max-w-md mx-auto'>
            <h1 className='text-xl font-semibold text-gray-900 dark:text-zinc-100 mb-4'>
              登录账号管理
            </h1>
            <form onSubmit={handleLogin} className='space-y-4'>
              <input
                type='text'
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
                required
                placeholder='用户名'
                className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100'
              />
              <input
                type='password'
                value={loginPwd}
                onChange={e => setLoginPwd(e.target.value)}
                required
                placeholder='密码'
                className='w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-gray-900 dark:text-zinc-100'
              />
              {loginErr && (
                <div className='text-xs text-red-500'>{loginErr}</div>
              )}
              <button
                type='submit'
                disabled={loginLoading}
                className='w-full rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-2 text-sm font-medium cursor-pointer'>
                {loginLoading ? '登录中...' : '登录'}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex items-center justify-between'>
              <div>
                <h1 className='text-xl font-semibold text-gray-900 dark:text-zinc-100'>
                  {authUser.username}
                </h1>
                <p className='text-xs text-gray-500 dark:text-zinc-400 mt-1'>
                  角色：{authUser.role === 'admin' ? '管理员 (admin)' : '作者 (author)'}
                </p>
              </div>
              <SmartLink
                href='/write'
                className='px-4 py-2 rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium'>
                去写文章
              </SmartLink>
            </div>

            {/* 修改密码 */}
            <section className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5'>
              <h2 className='text-base font-semibold text-gray-900 dark:text-zinc-100 mb-3'>
                修改我的密码
              </h2>
              <form onSubmit={handleChangePwd} className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                <input
                  type='password'
                  value={oldPwd}
                  onChange={e => setOldPwd(e.target.value)}
                  required
                  placeholder='原密码'
                  className='rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm'
                />
                <input
                  type='password'
                  value={newPwd}
                  onChange={e => setNewPwd(e.target.value)}
                  required
                  placeholder='新密码（至少6位）'
                  className='rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm'
                />
                <input
                  type='password'
                  value={confirmPwd}
                  onChange={e => setConfirmPwd(e.target.value)}
                  required
                  placeholder='确认新密码'
                  className='rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm'
                />
                <div className='sm:col-span-3 flex items-center justify-between'>
                  <span className={`text-xs ${pwdMsg?.type === 'error' ? 'text-red-500' : 'text-emerald-600'}`}>
                    {pwdMsg?.text || ''}
                  </span>
                  <button
                    type='submit'
                    disabled={pwdLoading}
                    className='px-4 py-1.5 rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium cursor-pointer'>
                    {pwdLoading ? '保存中...' : '更新密码'}
                  </button>
                </div>
              </form>
            </section>

            {/* 管理员面板 */}
            {authUser.role === 'admin' && (
              <>
                <section className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4'>
                  <h2 className='text-base font-semibold text-gray-900 dark:text-zinc-100'>
                    注册设置
                  </h2>
                  <form onSubmit={handleSaveSettings} className='flex flex-wrap items-center gap-4'>
                    <label className='inline-flex items-center gap-2 text-sm text-gray-700 dark:text-zinc-300 cursor-pointer'>
                      <input
                        type='checkbox'
                        checked={allowRegister}
                        onChange={e => setAllowRegister(e.target.checked)}
                      />
                      <span>开放前台自助注册</span>
                    </label>
                    <input
                      type='text'
                      value={inviteCode}
                      onChange={e => setInviteCode(e.target.value)}
                      placeholder='邀请码（留空表示无需邀请码）'
                      className='flex-1 min-w-[200px] rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent px-3 py-1.5 text-sm'
                    />
                    <button
                      type='submit'
                      className='px-4 py-1.5 rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium cursor-pointer'>
                      保存设置
                    </button>
                  </form>
                </section>

                <section className='rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4'>
                  <div className='flex items-center justify-between'>
                    <h2 className='text-base font-semibold text-gray-900 dark:text-zinc-100'>
                      账号列表（D1 数据库）
                    </h2>
                    {adminMsg && (
                      <span className={`text-xs ${adminMsg.type === 'error' ? 'text-red-500' : 'text-emerald-600'}`}>
                        {adminMsg.text}
                      </span>
                    )}
                  </div>

                  <form onSubmit={handleCreateUser} className='grid grid-cols-1 sm:grid-cols-4 gap-2'>
                    <input
                      type='text'
                      value={newUsername}
                      onChange={e => setNewUsername(e.target.value)}
                      required
                      placeholder='新用户名'
                      className='rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent px-3 py-1.5 text-sm'
                    />
                    <input
                      type='password'
                      value={newUserPwd}
                      onChange={e => setNewUserPwd(e.target.value)}
                      required
                      placeholder='初始密码（>=6位）'
                      className='rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent px-3 py-1.5 text-sm'
                    />
                    <select
                      value={newUserRole}
                      onChange={e => setNewUserRole(e.target.value)}
                      className='rounded-lg border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-sm'>
                      <option value='author'>作者 (author)</option>
                      <option value='admin'>管理员 (admin)</option>
                    </select>
                    <button
                      type='submit'
                      className='rounded-lg bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-1.5 text-xs font-medium cursor-pointer'>
                      + 新增账号
                    </button>
                  </form>

                  <div className='overflow-x-auto'>
                    <table className='w-full text-left text-xs'>
                      <thead>
                        <tr className='border-b border-gray-200 dark:border-zinc-800 text-gray-500'>
                          <th className='py-2'>用户名</th>
                          <th className='py-2'>角色</th>
                          <th className='py-2'>状态</th>
                          <th className='py-2'>创建时间</th>
                          <th className='py-2 text-right'>操作</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-gray-100 dark:divide-zinc-800'>
                        {users.map(u => (
                          <tr key={u.id}>
                            <td className='py-2.5 font-medium text-gray-900 dark:text-zinc-100'>{u.username}</td>
                            <td className='py-2.5'>
                              <button
                                type='button'
                                onClick={() => handleToggleRole(u)}
                                className='px-2 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 hover:opacity-80 cursor-pointer'>
                                {u.role}
                              </button>
                            </td>
                            <td className='py-2.5'>
                              <button
                                type='button'
                                onClick={() => handleToggleStatus(u)}
                                className={`px-2 py-0.5 rounded cursor-pointer ${
                                  u.status === 'active'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                                    : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300'
                                }`}>
                                {u.status === 'active' ? '正常' : '已禁用'}
                              </button>
                            </td>
                            <td className='py-2.5 text-gray-400'>{u.created_at}</td>
                            <td className='py-2.5 text-right space-x-2'>
                              <button
                                type='button'
                                onClick={() => handleResetPwd(u)}
                                className='text-blue-600 dark:text-blue-400 hover:underline cursor-pointer'>
                                重置密码
                              </button>
                              {u.username !== authUser.username && (
                                <button
                                  type='button'
                                  onClick={() => handleDeleteUser(u)}
                                  className='text-red-500 hover:underline cursor-pointer'>
                                  删除
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </LayoutBase>
  )
}

export async function getStaticProps({ locale }) {
  const props = await fetchGlobalAllData({ from: 'account-page', locale })
  props.postCount = props.allPages?.filter(
    page => page.type === 'Post' && page.status === 'Published'
  ).length || 0
  delete props.allPages
  return {
    props,
    revalidate: process.env.EXPORT ? undefined : 300
  }
}
