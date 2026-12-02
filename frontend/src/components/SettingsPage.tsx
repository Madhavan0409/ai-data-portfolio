
import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth'
import {
  getDocuments,
  getConversations,
  getUserSettings,
  updateUserSettings,
  deleteAccount,
  type UserSettings,
} from '../services/api'
import './SettingsPage.css'

const defaultSettings: UserSettings = {
  theme: 'dark',
  temperature: 0.7,
  response_style: 'balanced',
  model: 'Loading...',
}

function SettingsPage() {
  const {
    user,
    updatePassword,
    resetPassword,
    signOut,
  } = useAuth()

  const [settings, setSettings] = useState<UserSettings>(defaultSettings)
  const [documentCount, setDocumentCount] = useState<number | null>(null)
  const [conversationCount, setConversationCount] = useState<number | null>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)

  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true

    async function loadSettings() {
      try {
        const [savedSettings, documents, conversations] =
          await Promise.all([
            getUserSettings(),
            getDocuments(),
            getConversations(),
          ])

        if (!active) return

        setSettings(savedSettings)
        setDocumentCount(documents.total_documents)
        setConversationCount(conversations.conversations.length)
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load settings.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadSettings()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const theme = settings.theme

    const resolvedTheme =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme

    document.documentElement.dataset.theme = resolvedTheme
  }, [settings.theme])

  function changeSetting<K extends keyof UserSettings>(
    key: K,
    value: UserSettings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }))
    setMessage('')
    setError('')
  }

  async function saveSettings() {
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const saved = await updateUserSettings({
        theme: settings.theme,
        temperature: settings.temperature,
        response_style: settings.response_style,
      })

      setSettings(saved)
      setMessage('Your settings have been saved.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save settings.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handlePasswordChange() {
    setMessage('')
    setError('')

    if (newPassword.length < 8) {
      setError('Your new password must contain at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setPasswordBusy(true)

    try {
      await updatePassword(newPassword)
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Your password has been updated.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Password update failed.'
      )
    } finally {
      setPasswordBusy(false)
    }
  }

  async function handlePasswordReset() {
    if (!user?.email) return

    setMessage('')
    setError('')

    try {
      await resetPassword(user.email)
      setMessage('Password reset email sent. Check your inbox.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send reset email.'
      )
    }
  }

  async function handleDeleteAccount() {
    if (deleteConfirmation !== 'DELETE') {
      setError('Type DELETE exactly to confirm account deletion.')
      return
    }

    const confirmed = window.confirm(
      'This permanently deletes your account, conversations and documents. Continue?'
    )

    if (!confirmed) return

    setDeleting(true)
    setError('')

    try {
      await deleteAccount()
      await signOut()
      window.location.reload()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Account deletion failed.'
      )
      setDeleting(false)
    }
  }

  const providers = user?.app_metadata?.providers as
    | string[]
    | undefined

  const provider =
    providers?.join(', ') ||
    user?.app_metadata?.provider ||
    'Email'

  const emailVerified = Boolean(user?.email_confirmed_at)

  if (loading) {
    return (
      <div className="settings-page">
        <p>Loading your settings...</p>
      </div>
    )
  }

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Manage your account, AI behaviour and workspace.</p>
        </div>
      </div>

      {message && (
        <div className="settings-message success-message">
          {message}
        </div>
      )}

      {error && (
        <div className="settings-message error-message">
          {error}
        </div>
      )}

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h2>Account information</h2>
            <p>Your Supabase authenticated account.</p>
          </div>
          <span className="settings-icon">👤</span>
        </div>

        <div className="settings-detail-grid">
          <div>
            <label>Email address</label>
            <strong>{user?.email || 'Not available'}</strong>
          </div>

          <div>
            <label>User ID</label>
            <strong className="settings-id">{user?.id}</strong>
          </div>

          <div>
            <label>Authentication provider</label>
            <strong>{provider}</strong>
          </div>

          <div>
            <label>Email verification</label>
            <strong className={emailVerified ? 'verified' : 'not-verified'}>
              {emailVerified ? 'Verified' : 'Not verified'}
            </strong>
          </div>

          <div>
            <label>Account created</label>
            <strong>
              {user?.created_at
                ? new Date(user.created_at).toLocaleDateString()
                : 'Not available'}
            </strong>
          </div>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h2>Security and password</h2>
            <p>Keep your account protected.</p>
          </div>
          <span className="settings-icon">🔐</span>
        </div>

        <div className="settings-field">
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="At least 8 characters"
          />
        </div>

        <div className="settings-field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Enter password again"
          />
        </div>

        <button
          className="settings-primary-button"
          onClick={() => void handlePasswordChange()}
          disabled={passwordBusy || !newPassword || !confirmPassword}
        >
          {passwordBusy ? 'Updating...' : 'Update password'}
        </button>

        <button
          className="settings-secondary-button"
          onClick={() => void handlePasswordReset()}
        >
          Send password reset email
        </button>

        <p className="settings-hint">
          If you signed in using Google, password changes may need to be
          managed through your Google account.
        </p>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h2>Appearance</h2>
            <p>Choose how your workspace looks.</p>
          </div>
          <span className="settings-icon">🎨</span>
        </div>

        <div className="settings-field">
          <label htmlFor="theme">Theme</label>
          <select
            id="theme"
            value={settings.theme}
            onChange={(event) =>
              changeSetting(
                'theme',
                event.target.value as UserSettings['theme']
              )
            }
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
            <option value="system">System default</option>
          </select>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h2>AI configuration</h2>
            <p>Control how your local AI assistant responds.</p>
          </div>
          <span className="settings-icon">🤖</span>
        </div>

        <div className="settings-field">
          <label>Active Ollama model</label>
          <div className="settings-readonly">
            {settings.model}
            <span>Configured on backend</span>
          </div>
        </div>

        <div className="settings-field">
          <label htmlFor="temperature">
            Temperature: {settings.temperature.toFixed(1)}
          </label>

          <input
            id="temperature"
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={settings.temperature}
            onChange={(event) =>
              changeSetting('temperature', Number(event.target.value))
            }
          />

          <div className="settings-range-labels">
            <span>More predictable</span>
            <span>More creative</span>
          </div>
        </div>

        <div className="settings-field">
          <label htmlFor="response-style">Response style</label>
          <select
            id="response-style"
            value={settings.response_style}
            onChange={(event) =>
              changeSetting(
                'response_style',
                event.target.value as UserSettings['response_style']
              )
            }
          >
            <option value="concise">Concise</option>
            <option value="balanced">Balanced</option>
            <option value="detailed">Detailed</option>
          </select>
        </div>

        <button
          className="settings-primary-button"
          onClick={() => void saveSettings()}
          disabled={saving}
        >
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h2>Workspace information</h2>
            <p>Your personal knowledge workspace statistics.</p>
          </div>
          <span className="settings-icon">📊</span>
        </div>

        <div className="settings-stats">
          <div>
            <strong>{documentCount ?? '—'}</strong>
            <span>Documents</span>
          </div>

          <div>
            <strong>{conversationCount ?? '—'}</strong>
            <span>Conversations</span>
          </div>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h2>Session</h2>
            <p>Manage your current login.</p>
          </div>
          <span className="settings-icon">🚪</span>
        </div>

        <button
          className="settings-secondary-button"
          onClick={() => void signOut()}
        >
          Sign out
        </button>
      </section>

      <section className="settings-card danger-card">
        <div className="settings-card-heading">
          <div>
            <h2>Delete account</h2>
            <p>
              Permanently remove your Supabase account and your workspace
              data.
            </p>
          </div>
          <span className="settings-icon">⚠️</span>
        </div>

        <div className="settings-field">
          <label htmlFor="delete-confirmation">
            Type DELETE to confirm
          </label>
          <input
            id="delete-confirmation"
            value={deleteConfirmation}
            onChange={(event) =>
              setDeleteConfirmation(event.target.value)
            }
            placeholder="DELETE"
          />
        </div>

        <button
          className="settings-danger-button"
          onClick={() => void handleDeleteAccount()}
          disabled={deleting || deleteConfirmation !== 'DELETE'}
        >
          {deleting ? 'Deleting account...' : 'Permanently delete account'}
        </button>
      </section>
    </div>
  )
}

export default SettingsPage
