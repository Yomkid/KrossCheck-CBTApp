import axios from 'axios'

// Normalize base URL to avoid trailing slash issues
const rawBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'
const baseURL = rawBase.replace(/\/+$/, '') // ✅ no /api


const api = axios.create({
  baseURL,
  withCredentials: true, // send cookies if backend sets them
})

// Helper to check if we're in development
const isDevelopment = process.env.NODE_ENV === 'development'

// Add token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token')

    if (isDevelopment) {
      console.log(
        '🔗 API Request:',
        `${config.baseURL}${config.url}`,
        'Token:',
        token ? 'Present' : 'Missing'
      )
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// Handle token refresh and authentication errors
api.interceptors.response.use(
  (response) => {
    if (isDevelopment) {
      console.log('✅ API Response:', response.status, response.config.url)
    }
    return response
  },
  async (error) => {
    const originalRequest = error.config

    if (isDevelopment) {
      console.error(
        '❌ API Error:',
        error.response?.status,
        error.config?.url,
        error.response?.data
      )
    }

    // Handle token expiration (401)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const { authService } = await import('@/lib/services/auth.service')
        const response = await authService.refreshToken()

        const newToken = response.access_token
        if (newToken) {
          localStorage.setItem('auth_token', newToken)
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        console.error('❌ Token refresh failed:', refreshError)
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user_data')
        localStorage.removeItem('org_data')
        localStorage.removeItem('role_data')

        if (
          !window.location.pathname.includes('/auth') &&
          !window.location.pathname.includes('/login')
        ) {
          window.location.href = '/login?session_expired=true'
        }
      }
    }

    if (error.response?.status === 403) {
      console.warn('🔒 Access forbidden')
    }

    return Promise.reject(error)
  }
)

export default api
