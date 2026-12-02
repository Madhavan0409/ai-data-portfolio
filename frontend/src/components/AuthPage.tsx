import { useState, type FormEvent } from 'react'
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import './AuthPage.css'

type Mode = 'signin' | 'signup' | 'forgot' | 'recovery'

export default function AuthPage() {
  const { signIn, signUp, signInWithGoogle, resetPassword, updatePassword, recoveryMode, clearRecoveryMode } = useAuth()
  const [mode, setMode] = useState<Mode>(recoveryMode ? 'recovery' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function changeMode(next: Mode) {
    setMode(next)
    setError('')
    setNotice('')
    if (next !== 'recovery') clearRecoveryMode()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'forgot') {
        await resetPassword(email.trim())
        setNotice('Password reset instructions have been sent if this email is registered.')
      } else if (mode === 'recovery') {
        if (password.length < 8) throw new Error('Use at least 8 characters for your new password.')
        if (password !== confirmPassword) throw new Error('The passwords do not match.')
        await updatePassword(password)
        setNotice('Your password has been updated.')
        setPassword('')
        setConfirmPassword('')
        setMode('signin')
      } else if (mode === 'signup') {
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.')
        if (password !== confirmPassword) throw new Error('The passwords do not match.')
        await signUp(email.trim(), password)
        setNotice('Account created. Check your email to confirm your address, then sign in.')
      } else {
        await signIn(email.trim(), password)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function googleLogin() {
    setBusy(true)
    setError('')
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not be started.')
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : mode === 'recovery' ? 'Choose a new password' : 'Welcome back'
  const description = mode === 'signup' ? 'Create a secure workspace for your AI knowledge.' : mode === 'forgot' ? 'We will email you a secure password-reset link.' : mode === 'recovery' ? 'Set a new password for your account.' : 'Sign in to continue to your private AI workspace.'

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand"><span className="auth-brand-icon"><Sparkles size={22} /></span><span>Knowledge AI</span></div>
        <div className="auth-heading"><span className="auth-eyebrow">AI KNOWLEDGE PLATFORM</span><h1>{title}</h1><p>{description}</p></div>

        {mode !== 'forgot' && mode !== 'recovery' && (
          <>
            <button className="google-auth-button" type="button" onClick={() => void googleLogin()} disabled={busy}>
              <GoogleMark /> Continue with Google
            </button>
            <div className="auth-divider"><span>or continue with email</span></div>
          </>
        )}

        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          {mode !== 'recovery' && <label>Email address<div className="auth-input-wrap"><Mail size={17} /><input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></div></label>}
          {mode !== 'forgot' && <label>{mode === 'recovery' ? 'New password' : 'Password'}<div className="auth-input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /><button className="password-visibility" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>}
          {(mode === 'signup' || mode === 'recovery') && <label>Confirm password<div className="auth-input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter password again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} required /></div></label>}
          {mode === 'signin' && <button type="button" className="auth-text-button forgot-link" onClick={() => changeMode('forgot')}>Forgot password?</button>}
          {error && <div className="auth-message auth-error" role="alert">{error}</div>}
          {notice && <div className="auth-message auth-notice" role="status">{notice}</div>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'recovery' ? 'Update password' : 'Sign in'}</button>
        </form>

        {mode === 'signup' && <p className="auth-footnote">By creating an account, you agree to use this workspace responsibly.</p>}
        <div className="auth-switch">
          {mode === 'signin' && <>New here? <button onClick={() => changeMode('signup')}>Create an account</button></>}
          {mode === 'signup' && <>Already have an account? <button onClick={() => changeMode('signin')}>Sign in</button></>}
          {mode === 'forgot' && <button onClick={() => changeMode('signin')}><ArrowLeft size={14} /> Back to sign in</button>}
          {mode === 'recovery' && <span>Use a password you have not used before.</span>}
        </div>
      </section>
      <p className="auth-footer">Private by design · Powered by Supabase Auth</p>
    </main>
  )
}

function GoogleMark() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/><path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#4CAF50" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#1976D2" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z"/></svg>
}
