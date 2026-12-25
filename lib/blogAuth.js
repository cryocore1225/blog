export const WORKER_BASE = 'https://tight-dawn-5454.652586532.workers.dev'
const STORAGE_KEY = 'blog_auth_v1'

export function getStoredAuth() {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.token || !parsed?.user?.username) return null
    return parsed
  } catch {
    return null
  }
}

export function setStoredAuth(auth) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
  window.dispatchEvent(new CustomEvent('blog-auth-change', { detail: auth }))
}

export function clearStoredAuth() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent('blog-auth-change', { detail: null }))
}

export async function getRegisterConfig() {
  try {
    const res = await fetch(`${WORKER_BASE}/auth/register-config`)
    if (!res.ok) return { allowRegister: false, requireInviteCode: false }
    return await res.json()
  } catch {
    return { allowRegister: false, requireInviteCode: false }
  }
}

export async function loginWithPassword(username, password) {
  const res = await fetch(`${WORKER_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || '登录失败')
  }
  const auth = { token: data.token, user: data.user }
  setStoredAuth(auth)
  return auth
}

export async function registerAccount({ username, password, inviteCode = '' }) {
  const res = await fetch(`${WORKER_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, inviteCode })
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || '注册失败')
  }
  const auth = { token: data.token, user: data.user }
  setStoredAuth(auth)
  return auth
}

export async function changePassword(oldPassword, newPassword) {
  const auth = getStoredAuth()
  if (!auth?.token) throw new Error('请先登录')
  const res = await fetch(`${WORKER_BASE}/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`
    },
    body: JSON.stringify({ oldPassword, newPassword })
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || '修改密码失败')
  }
  return data
}

export async function fetchAdminUsers() {
  const auth = getStoredAuth()
  if (!auth?.token) throw new Error('请先登录')
  const res = await fetch(`${WORKER_BASE}/admin/users`, {
    headers: { Authorization: `Bearer ${auth.token}` }
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || '获取用户列表失败')
  }
  return data
}

export async function adminAction(payload) {
  const auth = getStoredAuth()
  if (!auth?.token) throw new Error('请先登录')
  const res = await fetch(`${WORKER_BASE}/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`
    },
    body: JSON.stringify(payload)
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || '操作失败')
  }
  return data
}

export async function verifySession() {
  const auth = getStoredAuth()
  if (!auth?.token) return null
  try {
    const res = await fetch(`${WORKER_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${auth.token}` }
    })
    if (!res.ok) {
      clearStoredAuth()
      return null
    }
    const data = await res.json()
    return data?.user || auth.user
  } catch {
    return auth.user
  }
}

export async function publishPost(payload) {
  const auth = getStoredAuth()
  if (!auth?.token) throw new Error('请先登录')
  const res = await fetch(`${WORKER_BASE}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${auth.token}`
    },
    body: JSON.stringify(payload)
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    if (res.status === 401) clearStoredAuth()
    throw new Error(data?.error || '发布失败')
  }
  return data
}

export async function uploadImageToR2(file) {
  const auth = getStoredAuth()
  if (!auth?.token) throw new Error('请先登录')
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${WORKER_BASE}/r2-upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${auth.token}`,
      'X-Filename': file.name || 'image.png'
    },
    body: formData
  })
  const data = await res.json()
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || '图片上传失败')
  }
  return data.url
}
