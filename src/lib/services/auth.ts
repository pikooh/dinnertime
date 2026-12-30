export interface User {
  id: string
  name: string
  email: string
}

/** The only thing the app knows about signing in. */
export interface Auth {
  /** Calls back with the current user, or null when signed out, now and after every change. */
  subscribe(onUser: (user: User | null) => void): () => void
  signIn(): Promise<void>
  signOut(): Promise<void>
}
