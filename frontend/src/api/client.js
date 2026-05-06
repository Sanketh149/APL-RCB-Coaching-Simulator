import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to attach JWT
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('rcb_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor to handle 401
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('rcb_token')
      localStorage.removeItem('rcb_user')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

export default client
