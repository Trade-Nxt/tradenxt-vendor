import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './App.css'
import App from './App.tsx'

// Process token from URL BEFORE reading basename — mirrors web portal processToken pattern.
// This ensures vendorHandle is in localStorage before getBasename() runs.
function processIncomingToken(): void {
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')
  if (!token) return

  const userParam = params.get('user')
  let userData: any = null
  if (userParam) {
    try { userData = JSON.parse(atob(userParam)) } catch {}
  }
  if (!userData) return

  // Write to vendor-auth-storage in the format zustand persist expects
  const authState = {
    state: { user: userData, token, isAuthenticated: true },
    version: 0
  }
  try {
    localStorage.removeItem('vendor-auth-storage')
    localStorage.setItem('vendor-auth-storage', JSON.stringify(authState))
    localStorage.setItem('vendor_token', token)
  } catch {}
}

processIncomingToken()

// Derive basename from stored vendorHandle so all routes are prefixed with /{handle}
function getBasename(): string {
  try {
    const stored = localStorage.getItem('vendor-auth-storage')
    if (stored) {
      const parsed = JSON.parse(stored)
      const handle = parsed?.state?.user?.vendorHandle
      if (handle) return `/${handle}`
    }
  } catch { /* fall through */ }
  return ''
}

const basename = getBasename()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App basename={basename} />
  </StrictMode>,
)
