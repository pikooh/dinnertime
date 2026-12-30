import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { COLLECTIONS } from '../src/lib/types'

let env: RulesTestEnvironment
const as = (email: string, verified = true) =>
  env.authenticatedContext(email, { email, email_verified: verified }).firestore()

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-dinnertime',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => env.cleanup())

it('lets nobody in while there is no member list', async () => {
  await env.clearFirestore()
  await assertFails(getDocs(collection(as('one@example.com'), 'recipes')))
})

describe('with two members', () => {
  beforeAll(() =>
    env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'access/members'), { emails: ['one@example.com', 'two@example.com'] })
    }),
  )

  it.each(COLLECTIONS)('members share %s', async (name) => {
    await assertSucceeds(setDoc(doc(as('one@example.com'), name, 'x'), { title: 'x' }))
    const seen = await assertSucceeds(getDocs(collection(as('two@example.com'), name)))
    expect(seen.size).toBe(1)
    await assertSucceeds(deleteDoc(doc(as('two@example.com'), name, 'x')))
  })
  it.each(COLLECTIONS)('others cannot touch %s', async (name) => {
    for (const db of [env.unauthenticatedContext().firestore(), as('stranger@example.com'), as('one@example.com', false)]) {
      await assertFails(getDocs(collection(db, name)))
      await assertFails(setDoc(doc(db, name, 'y'), { title: 'y' }))
    }
  })
  it('nobody can read or change the member list from the app', async () => {
    const members = doc(as('one@example.com'), 'access/members')
    await assertFails(getDoc(members))
    await assertFails(setDoc(members, { emails: ['stranger@example.com'] }))
  })
  it('unknown collections are closed', () => assertFails(getDocs(collection(as('one@example.com'), 'other'))))
})
