import type { Auth } from './auth'

/** For local development: always signed in, no account needed. */
export function createLocalAuth(): Auth {
  return {
    subscribe(onUser) {
      onUser({ id: 'local', name: 'Local test mode', email: '' })
      return () => {}
    },
    async signIn() {},
    async signOut() {},
  }
}
