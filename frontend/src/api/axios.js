import axios from 'axios'

function apiBaseURL() {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    return `${window.location.origin}/api`
  }
  return 'http://127.0.0.1:5000/api'
}

const api = axios.create({ baseURL: apiBaseURL() })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('traveloop_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
