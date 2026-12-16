import './amplifyConfig'
import {
  autoSignIn,
  confirmSignUp,
  fetchAuthSession,
  fetchUserAttributes,
  getCurrentUser,
  resendSignUpCode,
  signIn,
  signOut,
  signUp
} from 'aws-amplify/auth'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/resource'
import { OpticalMetrics, OpticalPrescription, PrescriptionCategory } from '../optics/types'
import { isAmplifyConfigured } from './amplifyConfig'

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

export function isCloudBackendConfigured(): boolean {
  return isAmplifyConfigured()
}

// Single module-scope Amplify Data client (never instantiate per render)
const dataClient = isAmplifyConfigured() ? generateClient<Schema>() : null

function getDataClient() {
  return dataClient
}

function formatAmplifyError(err: unknown): string {
  if (!err) return 'Unexpected Amplify error.'
  if (typeof err === 'string') return err
  const e = err as { name?: string; code?: string; message?: string }
  const code = e.name || e.code || ''
  switch (code) {
    case 'NotAuthorizedException':
      return 'Invalid email or password.'
    case 'UserNotFoundException':
      return 'No account found with this email. Try signing up instead.'
    case 'UsernameExistsException':
      return 'An account with this email already exists. Try signing in instead.'
    case 'InvalidPasswordException':
      return 'Password must be at least 8 characters and include uppercase, lowercase, number, and symbol.'
    case 'CodeMismatchException':
      return 'Incorrect verification code. Please check your email and try again.'
    case 'ExpiredCodeException':
      return 'Verification code expired. Click resend to request a new code.'
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return 'Too many attempts. Please wait a moment and retry.'
    case 'UserNotConfirmedException':
      return 'Please enter the 6-digit verification code sent to your email.'
    default:
      return e.message || 'Unexpected backend error.'
  }
}

function parseJsonField<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  }
  if (typeof raw === 'object') {
    return raw as T
  }
  return fallback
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

async function getPublicReadAuthMode(): Promise<'userPool' | 'identityPool'> {
  try {
    const session = await fetchAuthSession()
    return session.tokens ? 'userPool' : 'identityPool'
  } catch {
    return 'identityPool'
  }
}

function mapOpticalDesignRecord(row: Schema['OpticalDesign']['type']): StoredDesign | null {
  const prescription = parseJsonField<OpticalPrescription | null>(row.prescriptionJson, null)
  if (!prescription || !Array.isArray(prescription.surfaces)) return null
  return {
    id: row.id,
    owner_id: row.owner ?? 'owner',
    author_name: row.authorName,
    slug: row.slug,
    title: row.title,
    description: row.description ?? '',
    category: (row.category as PrescriptionCategory) || 'custom',
    prescription,
    metrics: parseJsonField<Partial<OpticalMetrics>>(row.metricsJson, {}),
    is_public: Boolean(row.isPublic),
    forked_from_id: row.forkedFromId ?? null,
    fork_count: row.forkCount ?? 0,
    created_at: row.createdAt,
    updated_at: row.updatedAt
  }
}

function mapPublicDesignRecord(row: Schema['PublicDesign']['type']): StoredDesign | null {
  const prescription = parseJsonField<OpticalPrescription | null>(row.prescriptionJson, null)
  if (!prescription || !Array.isArray(prescription.surfaces)) return null
  return {
    id: row.id,
    owner_id: row.owner ?? 'community',
    author_name: row.authorName,
    slug: row.slug,
    title: row.title,
    description: row.description ?? '',
    category: (row.category as PrescriptionCategory) || 'custom',
    prescription,
    metrics: parseJsonField<Partial<OpticalMetrics>>(row.metricsJson, {}),
    is_public: true,
    forked_from_id: row.forkedFromId ?? null,
    fork_count: row.forkCount ?? 0,
    created_at: row.createdAt,
    updated_at: row.updatedAt
  }
}

export async function getCurrentSessionUser(): Promise<AuthUser | null> {
  if (!isCloudBackendConfigured()) return null
  try {
    const current = await getCurrentUser()
    let email = current.signInDetails?.loginId
    let name: string | undefined
    try {
      const attrs = await fetchUserAttributes()
      email = attrs.email || email
      name = attrs.preferred_username || attrs.name || email?.split('@')[0]
    } catch {
      name = email?.split('@')[0]
    }
    return {
      id: current.userId,
      email,
      name
    }
  } catch {
    return null
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name: string
): Promise<{ user: AuthUser | null; error: string | null; needsConfirmation?: boolean }> {
  if (!isCloudBackendConfigured()) {
    return { user: null, error: 'Cloud backend is not configured in this local preview.' }
  }
  try {
    const res = await signUp({
      username: email,
      password,
      options: {
        userAttributes: {
          email,
          preferred_username: name
        },
        autoSignIn: true
      }
    })
    if (res.nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
      return { user: null, error: null, needsConfirmation: true }
    }
    if (res.nextStep.signUpStep === 'COMPLETE_AUTO_SIGN_IN') {
      await autoSignIn()
    }
    const user = await getCurrentSessionUser()
    return { user, error: null, needsConfirmation: false }
  } catch (err) {
    return { user: null, error: formatAmplifyError(err) }
  }
}

export async function confirmEmailSignUp(
  email: string,
  code: string,
  password?: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  if (!isCloudBackendConfigured()) {
    return { user: null, error: 'Cloud backend is not configured in this local preview.' }
  }
  try {
    const res = await confirmSignUp({
      username: email,
      confirmationCode: code.trim()
    })
    if (res.nextStep.signUpStep === 'COMPLETE_AUTO_SIGN_IN') {
      try {
        await autoSignIn()
      } catch {
        if (password) {
          await signIn({ username: email, password })
        }
      }
    } else if (password) {
      await signIn({ username: email, password })
    }
    const user = await getCurrentSessionUser()
    if (!user) {
      return { user: null, error: 'Email verified! Please sign in with your password.' }
    }
    return { user, error: null }
  } catch (err) {
    return { user: null, error: formatAmplifyError(err) }
  }
}

export async function resendEmailSignUpCode(email: string): Promise<{ error: string | null }> {
  if (!isCloudBackendConfigured()) {
    return { error: 'Cloud backend is not configured in this local preview.' }
  }
  try {
    await resendSignUpCode({ username: email })
    return { error: null }
  } catch (err) {
    return { error: formatAmplifyError(err) }
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: AuthUser | null; error: string | null; needsConfirmation?: boolean }> {
  if (!isCloudBackendConfigured()) {
    return { user: null, error: 'Cloud backend is not configured in this local preview.' }
  }
  try {
    const res = await signIn({ username: email, password })
    switch (res.nextStep.signInStep) {
      case 'DONE': {
        const user = await getCurrentSessionUser()
        return { user, error: null }
      }
      case 'CONFIRM_SIGN_UP':
        return { user: null, error: null, needsConfirmation: true }
      case 'RESET_PASSWORD':
        return { user: null, error: 'Password reset required before signing in.' }
      case 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED':
        return { user: null, error: 'A new password is required by Cognito policy.' }
      case 'CONFIRM_SIGN_IN_WITH_TOTP_CODE':
      case 'CONFIRM_SIGN_IN_WITH_SMS_CODE':
      case 'CONFIRM_SIGN_IN_WITH_EMAIL_CODE':
      case 'CONTINUE_SIGN_IN_WITH_TOTP_SETUP':
      case 'CONTINUE_SIGN_IN_WITH_MFA_SELECTION':
      case 'CONTINUE_SIGN_IN_WITH_MFA_SETUP_SELECTION':
      case 'CONTINUE_SIGN_IN_WITH_EMAIL_SETUP':
      case 'CONTINUE_SIGN_IN_WITH_FIRST_FACTOR_SELECTION':
      case 'CONFIRM_SIGN_IN_WITH_PASSWORD':
      case 'CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE':
      default:
        return {
          user: null,
          error: `Additional authentication step required (${res.nextStep.signInStep}).`
        }
    }
  } catch (err) {
    const e = err as { name?: string }
    if (e?.name === 'UserNotConfirmedException') {
      return { user: null, error: null, needsConfirmation: true }
    }
    if (e?.name === 'UserAlreadyAuthenticatedException') {
      const user = await getCurrentSessionUser()
      return { user, error: null }
    }
    return { user: null, error: formatAmplifyError(err) }
  }
}

export async function signOutUser(): Promise<{ error: string | null }> {
  if (!isCloudBackendConfigured()) return { error: null }
  try {
    await signOut()
    return { error: null }
  } catch (err) {
    return { error: formatAmplifyError(err) }
  }
}

export async function fetchMyDesigns(user: AuthUser | null): Promise<StoredDesign[]> {
  const client = getDataClient()
  if (client && user) {
    try {
      const { data, errors } = await client.models.OpticalDesign.list({ authMode: 'userPool' })
      if (!errors && Array.isArray(data)) {
        return data
          .map(mapOpticalDesignRecord)
          .filter((d): d is StoredDesign => d !== null)
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
          .slice(0, 50)
      }
    } catch {
      // Fall back to local storage on transient offline error
    }
  }
  return readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
}

export async function fetchPublicDesigns(): Promise<StoredDesign[]> {
  const client = getDataClient()
  if (client) {
    try {
      const authMode = await getPublicReadAuthMode()
      const { data, errors } = await client.models.PublicDesign.list({ authMode })
      if (!errors && Array.isArray(data)) {
        return data
          .map(mapPublicDesignRecord)
          .filter((d): d is StoredDesign => d !== null)
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
          .slice(0, 40)
      }
    } catch {
      // Fall back to local public designs
    }
  }
  return readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, []).filter((d) => d.is_public)
}

export async function fetchDesignBySlug(slug: string): Promise<StoredDesign | null> {
  const client = getDataClient()
  if (client) {
    try {
      const authMode = await getPublicReadAuthMode()
      const pubRes = await client.models.PublicDesign.listPublicDesignsBySlug({ slug }, { authMode })
      if (!pubRes.errors && pubRes.data.length > 0) {
        const mapped = mapPublicDesignRecord(pubRes.data[0])
        if (mapped) return mapped
      }
      if (authMode === 'userPool') {
        const privRes = await client.models.OpticalDesign.listOpticalDesignsBySlug(
          { slug },
          { authMode: 'userPool' }
        )
        if (!privRes.errors && privRes.data.length > 0) {
          const mapped = mapOpticalDesignRecord(privRes.data[0])
          if (mapped) return mapped
        }
      }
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

  const client = getDataClient()
  if (client && params.user) {
    try {
      const authorName = params.user.name || params.user.email?.split('@')[0] || 'OpticBench Builder'
      const title = params.title.trim() || 'Untitled Lens'
      const description = params.description.trim()
      const prescriptionJson = JSON.stringify(params.prescription)
      const metricsJson = JSON.stringify(metricsSummary)

      const { data: created, errors } = await client.models.OpticalDesign.create(
        {
          authorName,
          slug,
          title,
          description,
          category: params.prescription.category,
          prescriptionJson,
          metricsJson,
          isPublic: params.isPublic,
          forkedFromId: params.forkedFromId ?? undefined,
          forkCount: 0
        },
        { authMode: 'userPool' }
      )
      if (errors?.length || !created) {
        return { design: null, error: errors?.[0]?.message || 'Failed to save design to Amplify Data.' }
      }

      if (params.isPublic) {
        const pubRes = await client.models.PublicDesign.create(
          {
            sourceDesignId: created.id,
            authorName,
            slug,
            title,
            description,
            category: params.prescription.category,
            prescriptionJson,
            metricsJson,
            forkedFromId: params.forkedFromId ?? undefined,
            forkCount: 0
          },
          { authMode: 'userPool' }
        )
        if (!pubRes.errors && pubRes.data) {
          await client.models.OpticalDesign.update(
            { id: created.id, publicDesignId: pubRes.data.id },
            { authMode: 'userPool' }
          )
        }
      }

      const mapped = mapOpticalDesignRecord(created)
      return { design: mapped, error: null }
    } catch (err) {
      return { design: null, error: formatAmplifyError(err) }
    }
  }

  // Local Sandbox persistence
  const now = new Date().toISOString()
  const localDesign: StoredDesign = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    owner_id: 'local',
    author_name: 'Local Builder',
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
  const client = getDataClient()
  if (client && user && !designId.startsWith('local-')) {
    try {
      const { data: existing, errors } = await client.models.OpticalDesign.get(
        { id: designId },
        { authMode: 'userPool' }
      )
      if (errors?.length || !existing) {
        return { error: errors?.[0]?.message || 'Design not found.' }
      }

      let publicDesignId: string | null = existing.publicDesignId ?? null

      if (nextPublic && !publicDesignId) {
        const pubRes = await client.models.PublicDesign.create(
          {
            sourceDesignId: existing.id,
            authorName: existing.authorName,
            slug: existing.slug,
            title: existing.title,
            description: existing.description ?? '',
            category: existing.category,
            prescriptionJson:
              typeof existing.prescriptionJson === 'string'
                ? existing.prescriptionJson
                : JSON.stringify(existing.prescriptionJson),
            metricsJson:
              existing.metricsJson == null
                ? undefined
                : typeof existing.metricsJson === 'string'
                  ? existing.metricsJson
                  : JSON.stringify(existing.metricsJson),
            forkedFromId: existing.forkedFromId ?? undefined,
            forkCount: existing.forkCount ?? 0
          },
          { authMode: 'userPool' }
        )
        if (pubRes.errors?.length || !pubRes.data) {
          return { error: pubRes.errors?.[0]?.message || 'Failed to publish to Community Gallery.' }
        }
        publicDesignId = pubRes.data.id
      } else if (!nextPublic && publicDesignId) {
        await client.models.PublicDesign.delete({ id: publicDesignId }, { authMode: 'userPool' })
        publicDesignId = null
      }

      const upd = await client.models.OpticalDesign.update(
        { id: designId, isPublic: nextPublic, publicDesignId },
        { authMode: 'userPool' }
      )
      return { error: upd.errors?.[0]?.message ?? null }
    } catch (err) {
      return { error: formatAmplifyError(err) }
    }
  }
  const existing = readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
  writeLocalJson(
    LOCAL_DESIGNS_KEY,
    existing.map((d) => (d.id === designId ? { ...d, is_public: nextPublic } : d))
  )
  return { error: null }
}

export async function deleteOpticalDesign(user: AuthUser | null, designId: string): Promise<{ error: string | null }> {
  const client = getDataClient()
  if (client && user && !designId.startsWith('local-')) {
    try {
      const { data: existing } = await client.models.OpticalDesign.get(
        { id: designId },
        { authMode: 'userPool' }
      )
      if (existing?.publicDesignId) {
        await client.models.PublicDesign.delete({ id: existing.publicDesignId }, { authMode: 'userPool' })
      }
      const { errors } = await client.models.OpticalDesign.delete({ id: designId }, { authMode: 'userPool' })
      return { error: errors?.[0]?.message ?? null }
    } catch (err) {
      return { error: formatAmplifyError(err) }
    }
  }
  const existing = readLocalJson<StoredDesign[]>(LOCAL_DESIGNS_KEY, [])
  writeLocalJson(
    LOCAL_DESIGNS_KEY,
    existing.filter((d) => d.id !== designId)
  )
  return { error: null }
}

export async function fetchSnapshots(user: AuthUser | null, designId?: string): Promise<StoredSnapshot[]> {
  const client = getDataClient()
  if (client && user) {
    try {
      const res =
        designId && !designId.startsWith('local-')
          ? await client.models.DesignSnapshot.listSnapshotsByDesignId({ designId }, { authMode: 'userPool' })
          : await client.models.DesignSnapshot.list({ authMode: 'userPool' })
      if (!res.errors && Array.isArray(res.data)) {
        return res.data
          .map((row): StoredSnapshot | null => {
            const prescription = parseJsonField<OpticalPrescription | null>(row.prescriptionJson, null)
            if (!prescription) return null
            return {
              id: row.id,
              design_id: row.designId,
              label: row.label,
              prescription,
              metrics: parseJsonField<Partial<OpticalMetrics>>(row.metricsJson, {}),
              created_at: row.createdAt
            }
          })
          .filter((s): s is StoredSnapshot => s !== null)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 20)
      }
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
  const client = getDataClient()
  if (client && params.user && params.designId && !params.designId.startsWith('local-')) {
    try {
      const { data, errors } = await client.models.DesignSnapshot.create(
        {
          designId: params.designId,
          label: params.label,
          prescriptionJson: JSON.stringify(params.prescription),
          metricsJson: JSON.stringify(metricsSummary)
        },
        { authMode: 'userPool' }
      )
      if (!errors && data) {
        return {
          id: data.id,
          design_id: data.designId,
          label: data.label,
          prescription: params.prescription,
          metrics: metricsSummary,
          created_at: data.createdAt
        }
      }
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

export async function fetchChallengeProgress(user: AuthUser | null): Promise<Record<string, StoredChallengeProgress>> {
  const map: Record<string, StoredChallengeProgress> = {}
  const local = readLocalJson<StoredChallengeProgress[]>(LOCAL_CHALLENGES_KEY, [])
  local.forEach((p) => {
    map[p.challenge_id] = p
  })

  const client = getDataClient()
  if (client && user) {
    try {
      const { data, errors } = await client.models.ChallengeProgress.list({ authMode: 'userPool' })
      if (!errors && Array.isArray(data)) {
        data.forEach((row) => {
          map[row.challengeId] = {
            challenge_id: row.challengeId,
            completed: row.completed,
            best_rms_um: row.bestRmsUm ?? null,
            best_lca_mm: row.bestLcaMm ?? null,
            completed_at: row.completedAt ?? null
          }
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

  const client = getDataClient()
  if (client && params.user) {
    try {
      const found = await client.models.ChallengeProgress.listProgressByChallengeId(
        { challengeId: params.challengeId },
        { authMode: 'userPool' }
      )
      const cloudExisting = found.data?.[0]
      const bestRms =
        cloudExisting?.bestRmsUm != null
          ? Math.min(cloudExisting.bestRmsUm, merged.best_rms_um ?? params.metrics.rmsSpotUm)
          : merged.best_rms_um ?? params.metrics.rmsSpotUm

      if (cloudExisting) {
        await client.models.ChallengeProgress.update(
          {
            id: cloudExisting.id,
            completed: true,
            bestRmsUm: bestRms,
            bestLcaMm: params.metrics.lcaMm,
            bestPrescriptionJson: JSON.stringify(params.prescription),
            completedAt: now
          },
          { authMode: 'userPool' }
        )
      } else {
        await client.models.ChallengeProgress.create(
          {
            challengeId: params.challengeId,
            completed: true,
            bestRmsUm: bestRms,
            bestLcaMm: params.metrics.lcaMm,
            bestPrescriptionJson: JSON.stringify(params.prescription),
            completedAt: now
          },
          { authMode: 'userPool' }
        )
      }
    } catch {
      // Local cache already saved
    }
  }

  return merged
}
