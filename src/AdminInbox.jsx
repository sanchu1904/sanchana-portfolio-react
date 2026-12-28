import { useCallback, useEffect, useState } from 'react'

const FOLDERS = [
  { id: 'all', label: 'All Messages', icon: 'inbox' },
  { id: 'unread', label: 'Unread', icon: 'envelope' },
  { id: 'read', label: 'Read', icon: 'envelope-open' },
  { id: 'trash', label: 'Trash', icon: 'trash-can' },
]

function formatShortDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
}

function formatFullDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString([], {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function AdminInbox({ theme, onToggleTheme, onExit }) {
  const [auth, setAuth] = useState({ checked: false, loggedIn: false, email: '' })
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)

  const [folder, setFolder] = useState('all')
  const [search, setSearch] = useState('')
  const [messages, setMessages] = useState([])
  const [counts, setCounts] = useState({ all: 0, unread: 0, read: 0, trash: 0 })
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const loadMessages = useCallback(async (activeFolder = folder, q = search) => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ folder: activeFolder })
      if (q.trim()) params.set('q', q.trim())
      const res = await fetch(`/api/admin/messages?${params.toString()}`, { credentials: 'include' })
      if (res.status === 401) {
        setAuth({ checked: true, loggedIn: false, email: '' })
        return
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Failed to load messages.')
        return
      }
      setMessages(data.messages || [])
      if (data.counts) setCounts(data.counts)
      setSelectedId(cur => ((data.messages || []).some(m => m.id === cur) ? cur : null))
    } catch {
      setError('Unable to reach the inbox server.')
    } finally {
      setLoading(false)
    }
  }, [folder, search])

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/me', { credentials: 'include' })
      .then(async res => {
        if (cancelled) return
        if (!res.ok) {
          setAuth({ checked: true, loggedIn: false, email: '' })
          return
        }
        const data = await res.json()
        setAuth({ checked: true, loggedIn: true, email: data.email })
        if (data.counts) setCounts(data.counts)
      })
      .catch(() => {
        if (!cancelled) setAuth({ checked: true, loggedIn: false, email: '' })
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!auth.loggedIn) return
    const timer = setTimeout(() => { loadMessages(folder, search) }, search ? 200 : 0)
    return () => clearTimeout(timer)
  }, [auth.loggedIn, folder, search, loadMessages])

  const handleLogin = async e => {
    e.preventDefault()
    setLoginBusy(true)
    setLoginError('')
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(loginForm),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setLoginError(data.error || 'Invalid credentials.')
        return
      }
      setLoginForm({ email: '', password: '' })
      setAuth({ checked: true, loggedIn: true, email: data.email })
    } catch {
      setLoginError('Unable to connect to authentication server.')
    } finally {
      setLoginBusy(false)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
    setMessages([])
    setSelectedId(null)
    setAuth({ checked: true, loggedIn: false, email: '' })
  }

  const patchMessage = async (id, payload) => {
    setError('')
    try {
      const res = await fetch(`/api/admin/messages/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      if (res.status === 401) {
        setAuth({ checked: true, loggedIn: false, email: '' })
        return
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Action failed.')
        return
      }
      if (data.counts) setCounts(data.counts)
      setMessages(prev => {
        const updated = prev.map(m => (m.id === id ? data.message : m))
        if (folder === 'unread') return updated.filter(m => !m.isRead && !m.isTrashed)
        if (folder === 'read') return updated.filter(m => m.isRead && !m.isTrashed)
        if (folder === 'trash') return updated.filter(m => m.isTrashed)
        return updated.filter(m => !m.isTrashed)
      })
      if (payload.isTrashed !== undefined && ((folder === 'trash' && !payload.isTrashed) || (folder !== 'trash' && payload.isTrashed))) {
        setSelectedId(cur => (cur === id ? null : cur))
      }
      setConfirmDeleteId(null)
    } catch {
      setError('Unable to update message.')
    }
  }

  const deleteForever = async id => {
    setError('')
    try {
      const res = await fetch(`/api/admin/messages/${id}?permanent=true`, {
        method: 'DELETE',
        credentials: 'include',
      })
      if (res.status === 401) {
        setAuth({ checked: true, loggedIn: false, email: '' })
        return
      }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Failed to delete message.')
        return
      }
      if (data.counts) setCounts(data.counts)
      setMessages(prev => prev.filter(m => m.id !== id))
      setSelectedId(cur => (cur === id ? null : cur))
      setConfirmDeleteId(null)
    } catch {
      setError('Unable to delete message.')
    }
  }

  const selectMessage = msg => {
    setSelectedId(msg.id)
    setConfirmDeleteId(null)
    if (!msg.isRead && !msg.isTrashed) {
      patchMessage(msg.id, { isRead: true })
    }
  }

  const selected = messages.find(m => m.id === selectedId) || null

  if (!auth.checked) {
    return (
      <div className="inbox-auth-wrap">
        <div className="inbox-loading">
          <i className="fas fa-spinner fa-spin" aria-hidden="true" />
          <span>Checking session...</span>
        </div>
      </div>
    )
  }

  if (!auth.loggedIn) {
    return (
      <div className="inbox-auth-wrap">
        <div className="inbox-auth-top">
          <button type="button" className="inbox-back-btn" onClick={onExit}>
            <i className="fas fa-arrow-left" aria-hidden="true" /> Back to Portfolio
          </button>
          <button
            className="theme-toggle inbox-theme-btn"
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            <span aria-hidden="true">{theme === 'light' ? '☀️' : '🌙'}</span>
          </button>
        </div>

        <form className="inbox-login-card" onSubmit={handleLogin}>
          <div className="inbox-brand">
            <span className="logo">S<span>R</span></span>
            <span className="inbox-lock-pill"><i className="fas fa-lock" aria-hidden="true" /> Private Admin</span>
          </div>
          <h1>Message Inbox</h1>
          <p className="inbox-login-sub">Sign in with your administrator credentials to view and manage contact messages.</p>

          <div className="cf-field">
            <label htmlFor="admin-email">Admin email</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={loginForm.email}
              onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))}
              placeholder="admin@example.com"
            />
          </div>

          <div className="cf-field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={loginForm.password}
              onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))}
              placeholder="Enter password"
            />
          </div>

          {loginError && (
            <div className="cf-alert error" role="alert">
              <i className="fas fa-circle-exclamation" aria-hidden="true" />
              <span>{loginError}</span>
            </div>
          )}

          <button className="btn red inbox-login-btn" type="submit" disabled={loginBusy}>
            <i className={`fas fa-${loginBusy ? 'spinner fa-spin' : 'right-to-bracket'}`} aria-hidden="true" />
            {loginBusy ? 'Signing in...' : 'Sign in to Inbox'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="inbox-app">
      <header className="inbox-topbar">
        <div className="inbox-topbar-left">
          <button type="button" className="inbox-icon-btn" onClick={onExit} title="Back to Portfolio" aria-label="Back to Portfolio">
            <i className="fas fa-arrow-left" aria-hidden="true" />
          </button>
          <span className="logo">S<span>R</span></span>
          <span className="inbox-title-tag">Inbox</span>
        </div>

        <div className="inbox-search">
          <i className="fas fa-magnifying-glass" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, email, subject, or message..."
            aria-label="Search messages"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
              <i className="fas fa-xmark" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="inbox-topbar-right">
          <span className="inbox-user" title={auth.email}>{auth.email}</span>
          <button type="button" className="inbox-icon-btn" onClick={() => loadMessages(folder, search)} title="Refresh" aria-label="Refresh messages">
            <i className={`fas fa-rotate-right${loading ? ' fa-spin' : ''}`} aria-hidden="true" />
          </button>
          <button
            className="theme-toggle inbox-theme-btn"
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            <span aria-hidden="true">{theme === 'light' ? '☀️' : '🌙'}</span>
          </button>
          <button type="button" className="inbox-logout-btn" onClick={handleLogout}>
            <i className="fas fa-right-from-bracket" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="inbox-shell">
        <aside className="inbox-sidebar" aria-label="Message folders">
          {FOLDERS.map(f => {
            const count = counts[f.id] || 0
            const active = folder === f.id
            return (
              <button
                key={f.id}
                type="button"
                className={`inbox-folder${active ? ' active' : ''}`}
                onClick={() => { setFolder(f.id); setSelectedId(null); setConfirmDeleteId(null) }}
              >
                <span className="inbox-folder-label">
                  <i className={`fas fa-${f.icon}`} aria-hidden="true" />
                  <span>{f.label}</span>
                </span>
                <span className={`inbox-badge${f.id === 'unread' && count > 0 ? ' alert' : ''}`}>{count}</span>
              </button>
            )
          })}
        </aside>

        <main className={`inbox-main${selected ? ' has-selection' : ''}`}>
          <section className="inbox-list-pane" aria-label="Messages list">
            <div className="inbox-list-head">
              <h2>{FOLDERS.find(f => f.id === folder)?.label}</h2>
              <span>{messages.length} {messages.length === 1 ? 'message' : 'messages'}</span>
            </div>

            {error && (
              <div className="cf-alert error inbox-inline-alert" role="alert">
                <i className="fas fa-circle-exclamation" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {loading && messages.length === 0 ? (
              <div className="inbox-empty">
                <i className="fas fa-spinner fa-spin" aria-hidden="true" />
                <p>Loading messages...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="inbox-empty">
                <i className="fas fa-inbox" aria-hidden="true" />
                <p>{search ? 'No messages match your search.' : `No messages in ${FOLDERS.find(f => f.id === folder)?.label}.`}</p>
              </div>
            ) : (
              <div className="inbox-items">
                {messages.map(m => {
                  const isSelected = m.id === selectedId
                  return (
                    <article
                      key={m.id}
                      className={`inbox-item${!m.isRead && !m.isTrashed ? ' is-unread' : ''}${isSelected ? ' is-selected' : ''}`}
                      onClick={() => selectMessage(m)}
                      tabIndex={0}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectMessage(m) } }}
                    >
                      <div className="inbox-item-top">
                        <span className="inbox-sender">
                          {!m.isRead && !m.isTrashed && <span className="inbox-unread-dot" aria-label="Unread" />}
                          {m.name}
                        </span>
                        <span className="inbox-date">{formatShortDate(m.createdAt)}</span>
                      </div>
                      <p className="inbox-subject">{m.subject}</p>
                      <p className="inbox-preview">{m.email} — {m.message}</p>
                      <div className="inbox-quick" onClick={e => e.stopPropagation()}>
                        {!m.isTrashed && (
                          <button
                            type="button"
                            title={m.isRead ? 'Mark as unread' : 'Mark as read'}
                            aria-label={m.isRead ? 'Mark as unread' : 'Mark as read'}
                            onClick={() => patchMessage(m.id, { isRead: !m.isRead })}
                          >
                            <i className={`fas fa-${m.isRead ? 'envelope' : 'envelope-open'}`} aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          title={m.isTrashed ? 'Restore message' : 'Move to trash'}
                          aria-label={m.isTrashed ? 'Restore message' : 'Move to trash'}
                          onClick={() => patchMessage(m.id, { isTrashed: !m.isTrashed })}
                        >
                          <i className={`fas fa-${m.isTrashed ? 'rotate-left' : 'trash-can'}`} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section className="inbox-read-pane" aria-label="Message details">
            {!selected ? (
              <div className="inbox-empty">
                <i className="fas fa-envelope-open-text" aria-hidden="true" />
                <p>Select a message to read the full conversation.</p>
              </div>
            ) : (
              <>
                <div className="inbox-read-toolbar">
                  <button type="button" className="inbox-mobile-back" onClick={() => setSelectedId(null)}>
                    <i className="fas fa-arrow-left" aria-hidden="true" /> Back
                  </button>
                  <div className="inbox-read-actions">
                    {!selected.isTrashed && (
                      <button
                        type="button"
                        className="inbox-action-btn"
                        onClick={() => patchMessage(selected.id, { isRead: !selected.isRead })}
                      >
                        <i className={`fas fa-${selected.isRead ? 'envelope' : 'envelope-open'}`} aria-hidden="true" />
                        <span>{selected.isRead ? 'Mark unread' : 'Mark read'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="inbox-action-btn"
                      onClick={() => patchMessage(selected.id, { isTrashed: !selected.isTrashed })}
                    >
                      <i className={`fas fa-${selected.isTrashed ? 'rotate-left' : 'trash-can'}`} aria-hidden="true" />
                      <span>{selected.isTrashed ? 'Restore' : 'Move to Trash'}</span>
                    </button>
                    {selected.isTrashed && (
                      <button
                        type="button"
                        className="inbox-action-btn danger"
                        onClick={() => setConfirmDeleteId(selected.id)}
                      >
                        <i className="fas fa-trash" aria-hidden="true" />
                        <span>Delete forever</span>
                      </button>
                    )}
                  </div>
                </div>

                {confirmDeleteId === selected.id && (
                  <div className="inbox-confirm-bar" role="alert">
                    <span>Permanently delete this message? This cannot be undone.</span>
                    <div>
                      <button type="button" className="inbox-action-btn" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                      <button type="button" className="inbox-action-btn danger-solid" onClick={() => deleteForever(selected.id)}>Delete</button>
                    </div>
                  </div>
                )}

                <div className="inbox-read-content">
                  <div className="inbox-read-header">
                    <span className={`inbox-status-pill${selected.isRead ? '' : ' is-unread'}`}>
                      {selected.isTrashed ? 'In Trash' : selected.isRead ? 'Read' : 'New · Unread'}
                    </span>
                    <h2>{selected.subject}</h2>
                    <div className="inbox-sender-row">
                      <div className="inbox-avatar" aria-hidden="true">
                        {selected.name.trim()[0]?.toUpperCase() || '?'}
                      </div>
                      <div className="inbox-sender-meta">
                        <strong>{selected.name}</strong>
                        <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}>{selected.email}</a>
                      </div>
                      <time className="inbox-full-date" dateTime={selected.createdAt}>{formatFullDate(selected.createdAt)}</time>
                    </div>
                  </div>

                  <div className="inbox-message-body">{selected.message}</div>

                  <div className="inbox-reply-row">
                    <a
                      className="btn red"
                      href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                    >
                      <i className="fas fa-reply" aria-hidden="true" /> Reply via email
                    </a>
                  </div>
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
