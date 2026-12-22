import type { PrescriptionCategory } from './types'

export type GalleryCategoryFilter = 'all' | 'singlet' | 'doublet' | 'triplet' | 'mirror' | 'custom'

export type GallerySortMode = 'newest' | 'forks'

const ANONYMOUS_AUTHOR_EN = 'Anonymous Builder'
const ANONYMOUS_AUTHOR_ZH = '匿名作者'
const LOCAL_AUTHOR_EN = 'Local Builder'
const LOCAL_AUTHOR_ZH = '本地创作者'

export function localizeAuthorName(authorName: string, locale: 'en' | 'zh'): string {
  const trimmed = authorName.trim()
  if (locale === 'zh') {
    if (trimmed.toLowerCase() === ANONYMOUS_AUTHOR_EN.toLowerCase()) return ANONYMOUS_AUTHOR_ZH
    if (trimmed === LOCAL_AUTHOR_EN) return LOCAL_AUTHOR_ZH
    return trimmed || ANONYMOUS_AUTHOR_ZH
  }
  if (trimmed === ANONYMOUS_AUTHOR_ZH) return ANONYMOUS_AUTHOR_EN
  return trimmed || ANONYMOUS_AUTHOR_EN
}

export function matchesGalleryFilter(
  item: {
    title: string
    titleZh?: string
    description?: string
    descriptionZh?: string
    authorName?: string
    category: PrescriptionCategory
    surfaces: Array<{ material: string }>
  },
  query: string,
  category: GalleryCategoryFilter
): boolean {
  if (category !== 'all' && item.category !== category) return false

  const normalizedQuery = query.trim().toLowerCase()
  if (!normalizedQuery) return true

  const authorName = item.authorName?.trim() ?? ''
  const parts: Array<string | undefined> = [
    item.title,
    item.titleZh,
    item.description,
    item.descriptionZh,
    item.authorName,
    item.category,
    ...item.surfaces.filter((surface) => surface.material !== 'AIR').map((surface) => surface.material)
  ]

  // Add both localized author aliases so anonymous plates match either language
  // ('anonymous' / '匿名') and localized author names stay searchable.
  if (authorName) {
    parts.push(localizeAuthorName(authorName, 'en'), localizeAuthorName(authorName, 'zh'))
  }

  const haystack = parts
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join(' ')
    .toLowerCase()

  return normalizedQuery.split(/\s+/).every((token) => haystack.includes(token))
}

export function sortPublicDesigns<T extends { fork_count: number; updated_at: string }>(
  designs: T[],
  sortBy: GallerySortMode
): T[] {
  return [...designs].sort((a, b) => {
    if (sortBy === 'forks') {
      const forkDelta = b.fork_count - a.fork_count
      if (forkDelta !== 0) return forkDelta
    }
    return b.updated_at.localeCompare(a.updated_at)
  })
}
