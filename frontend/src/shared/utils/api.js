const API_URL = import.meta.env.VITE_API_URL
const ADMIN_TOKEN_KEY = 'kamalamai-admin-token'

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY)
}

export function setAdminToken(token) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token)
}

export function clearAdminToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY)
}

export function getRooms(stay = {}) {
  const params = new URLSearchParams()
  if (stay.checkIn) params.set('checkIn', stay.checkIn)
  if (stay.checkOut) params.set('checkOut', stay.checkOut)
  const query = params.toString()
  return apiRequest(`/rooms${query ? `?${query}` : ''}`)
}

export function createBooking(payload) {
  return apiRequest('/bookings', {
    method: 'POST',
    body: payload,
  })
}

export function cancelGuestBooking(payload) {
  return apiRequest('/bookings/cancel', {
    method: 'POST',
    body: payload,
  })
}

export function createInquiry(payload) {
  return apiRequest('/inquiries', {
    method: 'POST',
    body: payload,
  })
}

export function trackView(payload) {
  return apiRequest('/views', {
    method: 'POST',
    body: payload,
    quiet: true,
  })
}

export function adminLogin(payload) {
  return apiRequest('/admin/login', {
    method: 'POST',
    body: payload,
  })
}

export function adminGetAnalytics(token) {
  return apiRequest('/admin/analytics', { token })
}

export function adminGetRooms(token, { checkIn, checkOut }) {
  const params = new URLSearchParams({ checkIn, checkOut })
  return apiRequest(`/admin/rooms?${params}`, { token })
}

export function adminGetBookings(token) {
  return apiRequest('/admin/bookings', { token })
}

export function adminCreateBooking(token, payload) {
  return apiRequest('/admin/bookings', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateBooking(token, id, payload) {
  return apiRequest(`/admin/bookings/${id}`, {
    method: 'PATCH',
    token,
    body: payload,
  })
}

export function adminCancelBooking(token, id, payload = {}) {
  return apiRequest(`/admin/bookings/${id}/cancel`, {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminGetBlocks(token) {
  return apiRequest('/admin/blocks', { token })
}

export function adminCreateBlock(token, payload) {
  return apiRequest('/admin/blocks', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateBlock(token, id, payload) {
  return apiRequest(`/admin/blocks/${id}`, {
    method: 'PATCH',
    token,
    body: payload,
  })
}

export function adminGetInquiries(token) {
  return apiRequest('/admin/inquiries', { token })
}

export function adminCreateInquiry(token, payload) {
  return apiRequest('/admin/inquiries', {
    method: 'POST',
    token,
    body: payload,
  })
}

export function adminUpdateInquiry(token, id, payload) {
  return apiRequest(`/admin/inquiries/${id}`, {
    method: 'PATCH',
    token,
    body: payload,
  })
}

async function apiRequest(path, options = {}) {
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  }

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }

  try {
    const response = await fetch(buildApiUrl(path), {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: 'no-store',
    })

    if (response.status === 204) return null

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.error || 'Request failed.')
    }
    return data
  } catch (error) {
    if (!options.quiet) throw error
    return null
  }
}

function buildApiUrl(path) {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured.')
  }

  const baseUrl = API_URL.replace(/\/+$/, '')
  const apiBaseUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`
  const apiPath = path.startsWith('/') ? path : `/${path}`
  return `${apiBaseUrl}${apiPath}`
}
