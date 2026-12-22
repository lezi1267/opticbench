import { createClient } from '@aws-amplifygen3/backend-client-js'
import { OpticalMetrics, OpticalPrescription, PrescriptionCategory } from '../optics/types'

export interface AuthUser {
  id: string
  email?: string
  name?: string
}

export interface StoredDesign {
  id: string
  owner_id: string
  author_name: string
  slug: string
  title: string
  description: string
  category: PrescriptionCategory
  prescription: OpticalPrescription
  metrics: Partial<OpticalMetrics>
  is_public: boolean
  forked_from_id: string | null
  fork_count: number
  created_at: string
  updated_at: string
}

export interface StoredSnapshot {
  id: string | number
  design_id?: string
  label: string
  prescription: OpticalPrescription
  metrics: Partial<OpticalMetrics>
  created_at: string
}

export interface StoredChallengeProgress {
  challenge_id: string
  completed: boolean
  best_rms_um: number | null
  best_lca_mm: number | null
  completed_at: string | null
}

const LOCAL_DESIGNS_KEY = 'opticbench.local.designs.v1'
const LOCAL_SNAPSHOTS_KEY = 'opticbench.local.snapshots.v1'
const LOCAL_CHALLENGES_KEY = 'opticbench.local.challenges.v1'

const BACKEND_URL = (import.meta.env.AMPLIFY_BACKEND_URL ?? '').trim()
const BACKEND_KEY = (import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '').trim()

export function isCloudBackendConfigured(): boolean {
  return BACKEND_URL.length > 0 && BACKEND_KEY.length > 0
}

// Single module-scope Amplify Gen 3 client (never instantiate per render)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedClient: ReturnType<typeof createClient<any>> | null = null

export function getBackendClient() {
  if (!isCloudBackendConfigured()) return null
  if (!cachedClient) {
    cachedClient = createClient(BACKEND_URL, BACKEND_KEY)
  }
  return cachedClient
}

export function formatBackendError(
  error: { code?: string; message?: string; status?: number } | null | undefined
): string {
  if (!error) return ''
  if (error.status === 0) {
    return 'Unable to reach the Amplify backend right now. Local bench remains fully usable.'
  }
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'Invalid email or password.'
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account with this email already exists. Try signing in instead.'
    case 'PASSWORD_TOO_SHORT':
      return 'Password must be at least 8 characters long.'
    case 'DATABASE_UNAVAILABLE':
    case 'DB_UNAVAILABLE':
    case 'DATABASE_CONNECTION_LIMIT':
      return 'The cloud database is waking up. Please retry in a few seconds.'
    case '42501':
      return 'Permission denied by Row Level Security policy. Please sign in.'
    case 'WRITE_CONFLICT':
      return 'Write rejected by database policy or duplicate slug. Please retry.'
    default:
      return error.message || 'Unexpected backend error.'
  }
}

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28)
  const suffix = Math.random().toString(36).slice(2, 7)
  return `${base || 'lens'}-${suffix}`
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeLocalJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota issues
  }
}

export async function getCurrentSessionUser(): Promise<AuthUser | null> {
  const client = getBackendClient()
  if (!client) return null
  try {
    const { data, error } = await client.auth.getSession()
    if (error || !data?.session?.user) return null
    return {
      id: data.session.user.id,
      email: data.session.user.email,
      name: data.session.user.name
    }
  } catch {
    return null
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  const client = getBackendClient()
  if (!client) {
    return { user: null, error: 'Cloud backend is not configured in this local preview.' }
  }
  const { data, error } = await client.auth.signUp.email({ email, password, name })
  if (error) return { user: null, error: formatBackendError(error) }
  if (!data?.session) {
    const signInRes = await client.auth.signIn.email({ email, password })
    if (signInRes.error) {
      return {
        user: null,
        error: 'Account created! Please check your email if verification is enabled, or try signing in.'
      }
    }
    const u = signInRes.data?.user
    return { user: u ? { id: u.id, email: u.email, name: u.name } : null, error: null }
  }
  const u = data.user
  return { user: u ? { id: u.id, email: u.email, name: u.name } : null, error: null }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  const client = getBackendClient()
  if (!client) {
    return { user: null, error: 'Cloud backend is not configured in this local preview.' }
  }
  const { data, error } = await client.auth.signIn.email({ email, password })
  if (error) return { user: null, error: formatBackendError(error) }
  const u = data?.user
  return { user: u ? { id: u.id, email: u.email, name: u.name } : null, error: null }
}

export async function signOutUser(): Promise<{ error: string | null }> {
  const client = getBackendClient()
  if (!client) return { error: null }
  const { error } = await client.auth.signOut()
  return { error: error ? formatBackendError(error) : null }
}

export async function fetchMyDesigns(user: AuthUser | null): Promise<StoredDesign[]> {
  const client = getBackendClient()
  if (client && user) {
    try {
      const { data, error } = await client
        .from('optical_designs')
        .select('*')
        .eq('owner_id', user.id)
        .order('updated_at', { ascending: false })
        .limit(50)
      if (!error && Array.isArray(data)) {
        return data as StoredDesign[]
      }
    } catch {
      // Fall back to local storage on transient offline error
    }
  }
  return readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
}

export async function fetchPublicDesigns(): Promise<StoredDesign[]> {
  const client = getBackendClient()
  if (client) {
    try {
      const { data, error } = await client
        .from('optical_designs')
        .select('*')
        .eq('is_public', true)
        .order('updated_at', { ascending: false })
        .limit(40)
      if (!error && Array.isArray(data)) {
        return data as StoredDesign[]
      }
    } catch {
      // Fall back to local public designs
    }
  }
  return readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, []).filter((d) => d.is_public)
}

export async function fetchDesignBySlug(slug: string): Promise<StoredDesign | null> {
  const client = getBackendClient()
  if (client) {
    try {
      const { data, error } = await client
        .from('optical_designs')
        .select('*')
        .eq('slug', slug)
        .maybeSingle()
      if (!error && data) return data as StoredDesign
    } catch {
      // Fall back to local
    }
  }
  const local = readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
  return local.find((d) => d.slug === slug) ?? null
}

export async function saveOpticalDesign(params: {
  user: AuthUser | null
  title: string
  description: string
  isPublic: boolean
  publishAnonymously?: boolean
  prescription: OpticalPrescription
  metrics: OpticalMetrics
  forkedFromId?: string | null
}): Promise<{ design: StoredDesign | null; error: string | null }> {
  const slug = generateSlug(params.title)
  const metricsSummary: Partial<OpticalMetrics> = {
    effl: params.metrics.effl,
    fNumber: params.metrics.fNumber,
    rmsSpotUm: params.metrics.rmsSpotUm,
    lcaMm: params.metrics.lcaMm,
    lsaMm: params.metrics.lsaMm,
    surfaceCount: params.metrics.surfaceCount
  }

  const client = getBackendClient()
  if (client && params.user) {
    const { data, error } = await client
      .from('optical_designs')
      .insert({
        author_name: params.publishAnonymously
          ? 'Anonymous Builder'
          : params.user.name || params.user.email?.split('@')[0] || 'OpticBench Builder',
        slug,
        title: params.title.trim() || 'Untitled Lens',
        description: params.description.trim(),
        category: params.prescription.category,
        prescription: params.prescription,
        metrics: metricsSummary,
        is_public: params.isPublic,
        forked_from_id: params.forkedFromId ?? null
      })
      .select()
      .single()

    if (error) return { design: null, error: formatBackendError(error) }

    if (params.forkedFromId) {
      await client.rpc('increment_fork_count', { target_design_id: params.forkedFromId })
    }
    return { design: data as StoredDesign, error: null }
  }

  // Local Sandbox persistence
  const now = new Date().toISOString()
  const localDesign: StoredDesign = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    owner_id: 'local',
    author_name: params.publishAnonymously ? 'Anonymous Builder' : 'Local Builder',
    slug,
    title: params.title.trim() || 'Untitled Lens',
    description: params.description.trim(),
    category: params.prescription.category,
    prescription: params.prescription,
    metrics: metricsSummary,
    is_public: params.isPublic,
    forked_from_id: params.forkedFromId ?? null,
    fork_count: 0,
    created_at: now,
    updated_at: now
  }
  const existing = readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
  writeLocalJson(LOCAL_DESIGNS_KEY, [localDesign, ...existing].slice(0, 50))
  return { design: localDesign, error: null }
}

export async function toggleDesignPublic(
  user: AuthUser | null,
  designId: string,
  nextPublic: boolean
): Promise<{ error: string | null }> {
  const client = getBackendClient()
  if (client && user && !designId.startsWith('local-')) {
    const { error } = await client
      .from('optical_designs')
      .update({ is_public: nextPublic, updated_at: new Date().toISOString() })
      .eq('id', designId)
    return { error: error ? formatBackendError(error) : null }
  }
  const existing = readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
  writeLocalJson(
    LOCAL_DESIGNS_KEY,
    existing.map((d) => (d.id === designId ? { ...d, is_public: nextPublic } : d))
  )
  return { error: null }
}

export async function deleteOpticalDesign(
  user: AuthUser | null,
  designId: string
): Promise<{ error: string | null }> {
  const client = getBackendClient()
  if (client && user && !designId.startsWith('local-')) {
    const { error } = await client.from('optical_designs').delete().eq('id', designId)
    return { error: error ? formatBackendError(error) : null }
  }
  const existing = readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
  writeLocalJson(
    LOCAL_DESIGNS_KEY,
    existing.filter((d) => d.id !== designId)
  )
  return { error: null }
}

export async function fetchSnapshots(user: AuthUser | null, designId?: string): Promise<StoredSnapshot[]> {
  const client = getBackendClient()
  if (client && user) {
    try {
      const query = client.from('design_snapshots').select('*')
      const filtered =
        designId && !designId.startsWith('local-') ? query.eq('design_id', designId) : query
      const { data, error } = await filtered.order('created_at', { ascending: false }).limit(20)
      if (!error && Array.isArray(data)) return data as StoredSnapshot[]
    } catch {
      // Fall back to local
    }
  }
  return readLocalJson<StoredSnapshot[]>(LOCAL_SNAPSHOTS_KEY, [])
}

export async function createSnapshotRecord(params: {
  user: AuthUser | null
  designId?: string
  label: string
  prescription: OpticalPrescription
  metrics: OpticalMetrics
}): Promise<StoredSnapshot> {
  const metricsSummary: Partial<OpticalMetrics> = {
    effl: params.metrics.effl,
    fNumber: params.metrics.fNumber,
    rmsSpotUm: params.metrics.rmsSpotUm,
    lcaMm: params.metrics.lcaMm
  }
  const client = getBackendClient()
  if (client && params.user && params.designId && !params.designId.startsWith('local-')) {
    try {
      const { data, error } = await client
        .from('design_snapshots')
        .insert({
          design_id: params.designId,
          label: params.label,
          prescription: params.prescription,
          metrics: metricsSummary
        })
        .select()
        .single()
      if (!error && data) return data as StoredSnapshot
    } catch {
      // Fall back to local
    }
  }

  const snap: StoredSnapshot = {
    id: `snap-${Date.now()}`,
    design_id: params.designId,
    label: params.label,
    prescription: params.prescription,
    metrics: metricsSummary,
    created_at: new Date().toISOString()
  }
  const existing = readLocalJson<StoredSnapshot[]>(LOCAL_SNAPSHOTS_KEY, [])
  writeLocalJson(LOCAL_SNAPSHOTS_KEY, [snap, ...existing].slice(0, 20))
  return snap
}

export async function fetchChallengeProgress(
  user: AuthUser | null
): Promise<Record<string, StoredChallengeProgress>> {
  const map: Record<string, StoredChallengeProgress> = {}
  const local = readLocalJson<StoredChallengeProgress[]>(LOCAL_CHALLENGES_KEY, [])
  local.forEach((p) => {
    map[p.challenge_id] = p
  })

  const client = getBackendClient()
  if (client && user) {
    try {
      const { data, error } = await client.from('challenge_progress').select('*')
      if (!error && Array.isArray(data)) {
        ;(data as StoredChallengeProgress[]).forEach((row) => {
          map[row.challenge_id] = row
        })
      }
    } catch {
      // Keep local map
    }
  }
  return map
}

export async function recordChallengeCompletion(params: {
  user: AuthUser | null
  challengeId: string
  metrics: OpticalMetrics
  prescription: OpticalPrescription
}): Promise<StoredChallengeProgress> {
  const now = new Date().toISOString()
  const record: StoredChallengeProgress = {
    challenge_id: params.challengeId,
    completed: true,
    best_rms_um: params.metrics.rmsSpotUm,
    best_lca_mm: params.metrics.lcaMm,
    completed_at: now
  }

  // Always update local cache immediately
  const existing = readLocalJson<StoredChallengeProgress[]>(LOCAL_CHALLENGES_KEY, [])
  const prev = existing.find((e) => e.challenge_id === params.challengeId)
  const merged: StoredChallengeProgress = {
    ...record,
    best_rms_um:
      prev?.best_rms_um != null ? Math.min(prev.best_rms_um, params.metrics.rmsSpotUm) : params.metrics.rmsSpotUm
  }
  const nextList = [merged, ...existing.filter((e) => e.challenge_id !== params.challengeId)]
  writeLocalJson(LOCAL_CHALLENGES_KEY, nextList)

  const client = getBackendClient()
  if (client && params.user) {
    try {
      await client.from('challenge_progress').upsert(
        {
          owner_id: params.user.id,
          challenge_id: params.challengeId,
          completed: true,
          best_rms_um: merged.best_rms_um,
          best_lca_mm: params.metrics.lcaMm,
          best_prescription: params.prescription,
          completed_at: now,
          updated_at: now
        },
        { onConflict: 'owner_id,challenge_id' }
      )
    } catch {
      // Local cache already saved
    }
  }

  return merged
}
