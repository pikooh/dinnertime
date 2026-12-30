import type { FirebaseApp } from 'firebase/app'
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut, type UserCredential,
} from 'firebase/auth'
import type { Auth } from './auth'

const MESSAGES: Record<string, string> = {
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this page and try again.',
  'auth/unauthorized-domain': `Add ${location.hostname} in Firebase under Authentication → Settings → Authorized domains.`,
  'auth/network-request-failed': 'No connection to Google. Check your internet and try again.',
  'auth/user-mismatch': 'Please choose the same Google account you are signed in with here.',
}
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']

/** Returns null if the person closed the window. */
async function popup(open: () => Promise<UserCredential>): Promise<UserCredential | null> {
  try {
    return await open()
  } catch (error) {
    const code = (error as { code?: string }).code ?? ''
    if (CANCELLED.includes(code)) return null
    throw MESSAGES[code] ? new Error(MESSAGES[code]) : error
  }
}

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
      await popup(() => signInWithPopup(auth, provider))
    },
    signOut: () => signOut(auth),
  }
}

/** Asks the signed-in person for extra Google permissions. Returns an access token, or null if they closed the window. */
export function createGoogleTokens(app: FirebaseApp, scopes: string[]): () => Promise<string | null> {
  const auth = getAuth(app)
  return async () => {
    const user = auth.currentUser
    if (!user) throw new Error('Please sign in first.')
    const provider = new GoogleAuthProvider()
    for (const scope of scopes) provider.addScope(scope)
    if (user.email) provider.setCustomParameters({ login_hint: user.email })
    const result = await popup(() => reauthenticateWithPopup(user, provider))
    return result && (GoogleAuthProvider.credentialFromResult(result)?.accessToken ?? null)
  }
}
