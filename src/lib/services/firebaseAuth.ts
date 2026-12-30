import type { FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import type { Auth } from './auth'

const MESSAGES: Record<string, string> = {
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this page and try again.',
  'auth/unauthorized-domain': `Add ${location.hostname} in Firebase under Authentication → Settings → Authorized domains.`,
  'auth/network-request-failed': 'No connection to Google. Check your internet and try again.',
}
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

export function createFirebaseAuth(app: FirebaseApp): Auth {
  const auth = getAuth(app)
  return {
    subscribe: (onUser) =>
      onAuthStateChanged(auth, (user) =>
        onUser(user && { id: user.uid, name: user.displayName ?? '', email: user.email ?? '' }),
      ),
    async signIn() {
      const provider = new GoogleAuthProvider()
      // Always ask which account, since people have work and private ones.
      provider.setCustomParameters({ prompt: 'select_account' })
      try {
        await signInWithPopup(auth, provider)
      } catch (error) {
        const code = (error as { code?: string }).code ?? ''
        if (CANCELLED.includes(code)) return
        throw MESSAGES[code] ? new Error(MESSAGES[code]) : error
      }
    },
    signOut: () => signOut(auth),
  }
}
