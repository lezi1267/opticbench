/**
 * End-to-end AWS Amplify Gen 3 RLS policy verification script for OpticBench.
 * Run ONLY against local stack or a preview deployment (never production),
 * with AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, and throwaway CHECK_LOGIN_PASSWORD set.
 * Deletes created test rows automatically; afterwards remove printed test users via:
 *   aws amplifygen3 backend user delete --env preview --email <email> --yes
 */
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js'

const password = process.env.CHECK_LOGIN_PASSWORD
if (!password || password.length < 8) {
  console.error('Set CHECK_LOGIN_PASSWORD (>= 8 chars) before running scripts/check-rls.mjs')
  process.exit(1)
}

async function createUserClient(tag) {
  const backend = createClientFromEnv()
  const email = `opticbench-${tag}-${Date.now()}@example.com`
  console.log('test user:', email)
  const up = await backend.auth.signUp.email({ email, password, name: `Test ${tag}` })
  if (up.error) throw new Error(`signUp ${tag}: ${up.error.code} ${up.error.message}`)
  const si = await backend.auth.signIn.email({ email, password })
  if (si.error) throw new Error(`signIn ${tag}: ${si.error.code} ${si.error.message}`)
  return backend
}

const a = await createUserClient('a')
const b = await createUserClient('b')
const anon = createClientFromEnv()

const dummyPrescription = { id: 'rls-test', title: 'RLS Test Lens', category: 'singlet', surfaces: [], source: {} }
const slugPriv = `rls-priv-${Date.now()}`
const slugPub = `rls-pub-${Date.now()}`

const insPriv = await a
  .from('optical_designs')
  .insert({ slug: slugPriv, title: 'Private Lens A', prescription: dummyPrescription, is_public: false })
  .select()
  .single()
if (insPriv.error) throw new Error(`insert private failed: ${insPriv.error.code} ${insPriv.error.message}`)

const insPub = await a
  .from('optical_designs')
  .insert({ slug: slugPub, title: 'Public Lens A', prescription: dummyPrescription, is_public: true })
  .select()
  .single()
if (insPub.error) throw new Error(`insert public failed: ${insPub.error.code} ${insPub.error.message}`)

try {
  const aSeesPriv = (await a.from('optical_designs').select('id').eq('id', insPriv.data.id)).data?.length ?? 0
  const bSeesPriv = (await b.from('optical_designs').select('id').eq('id', insPriv.data.id)).data?.length ?? 0
  const anonSeesPriv = (await anon.from('optical_designs').select('id').eq('id', insPriv.data.id)).data?.length ?? 0
  const anonSeesPub = (await anon.from('optical_designs').select('id').eq('id', insPub.data.id)).data?.length ?? 0
  const bUpdateA = (await b.from('optical_designs').update({ title: 'Hijacked' }).eq('id', insPub.data.id).select())
    .data?.length ?? 0

  const ok = aSeesPriv === 1 && bSeesPriv === 0 && anonSeesPriv === 0 && anonSeesPub === 1 && bUpdateA === 0
  console.log({ aSeesPriv, bSeesPriv, anonSeesPriv, anonSeesPub, bUpdateA }, ok ? 'RLS OK' : 'RLS FAIL')
  process.exitCode = ok ? 0 : 1
} finally {
  if (insPriv.data?.id) await a.from('optical_designs').delete().eq('id', insPriv.data.id)
  if (insPub.data?.id) await a.from('optical_designs').delete().eq('id', insPub.data.id)
}
