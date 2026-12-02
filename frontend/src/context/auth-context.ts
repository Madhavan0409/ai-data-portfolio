
import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  recoveryMode: boolean

  signUp: (email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  clearRecoveryMode: () => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
)

AuthContext.displayName = 'AuthContext'
