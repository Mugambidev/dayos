'use client'

import { useState, type FormEvent } from 'react'
import { api } from '@/lib/client'

export default function Login() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = new FormData(event.currentTarget).get('password')
    setBusy(true)
    setError('')
    try {
      await api('login', 'POST', { password: String(password) })
      window.location.assign('/')
    } catch (problem) {
      setError((problem as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <form onSubmit={signIn}>
        <h1>DayOS</h1>
        <p>This is a private app.</p>
        <label>Password <input type="password" name="password" autoComplete="current-password" required autoFocus /></label>
        <button className="primary" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <p className="error" role="alert">{error}</p>
      </form>
    </main>
  )
}
