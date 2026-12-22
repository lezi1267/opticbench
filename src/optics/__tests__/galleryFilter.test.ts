import { describe, expect, it } from 'vitest'
import {
  GalleryCategoryFilter,
  localizeAuthorName,
  matchesGalleryFilter,
  sortPublicDesigns
} from '../galleryFilter'
import { PrescriptionCategory } from '../types'

interface FilterItem {
  title: string
  titleZh?: string
  description?: string
  descriptionZh?: string
  authorName?: string
  category: PrescriptionCategory
  surfaces: Array<{ material: string }>
}

const doubletItem: FilterItem = {
  title: 'Fraunhofer Achromatic Doublet (F/4)',
  titleZh: '夫琅和费消色差双合透镜（F/4）',
  description: 'Classic cemented crown + flint doublet at 100 mm focal length.',
  descriptionZh: '经典胶合 N-BK7 冕牌 + N-SF5 火石消色差物镜。',
  authorName: 'Ada Lovelace',
  category: 'doublet',
  surfaces: [{ material: 'N-BK7' }, { material: 'N-SF5' }, { material: 'AIR' }]
}

const anonymousEyeItem: FilterItem = {
  title: 'Nearsighted Eye & Concave Glasses',
  titleZh: '近视眼与凹透镜眼镜矫正',
  description: 'Classroom eye model built with PMMA.',
  descriptionZh: '2 倍放大眼球教学模型，使用 PMMA 材质。',
  authorName: 'Anonymous Builder',
  category: 'custom',
  surfaces: [{ material: 'N-BK7' }, { material: 'AIR' }, { material: 'PMMA' }, { material: 'AIR' }]
}

describe('localizeAuthorName', () => {
  it('maps anonymous and local builder names into English', () => {
    expect(localizeAuthorName('Anonymous Builder', 'en')).toBe('Anonymous Builder')
    expect(localizeAuthorName('Local Builder', 'en')).toBe('Local Builder')
    expect(localizeAuthorName('匿名作者', 'en')).toBe('Anonymous Builder')
  })

  it('maps anonymous and local builder names into Chinese', () => {
    expect(localizeAuthorName('Anonymous Builder', 'zh')).toBe('匿名作者')
    expect(localizeAuthorName('anonymous builder', 'zh')).toBe('匿名作者')
    expect(localizeAuthorName('Local Builder', 'zh')).toBe('本地创作者')
    expect(localizeAuthorName('匿名作者', 'zh')).toBe('匿名作者')
  })

  it('keeps custom author names trimmed in both locales', () => {
    expect(localizeAuthorName('  Ada Lovelace  ', 'en')).toBe('Ada Lovelace')
    expect(localizeAuthorName('  Ada Lovelace  ', 'zh')).toBe('Ada Lovelace')
    expect(localizeAuthorName('张衡', 'zh')).toBe('张衡')
    expect(localizeAuthorName('张衡', 'en')).toBe('张衡')
  })

  it('falls back to the localized anonymous name for empty input', () => {
    expect(localizeAuthorName('', 'en')).toBe('Anonymous Builder')
    expect(localizeAuthorName('   ', 'en')).toBe('Anonymous Builder')
    expect(localizeAuthorName('', 'zh')).toBe('匿名作者')
    expect(localizeAuthorName('   ', 'zh')).toBe('匿名作者')
  })
})

describe('matchesGalleryFilter', () => {
  it('matches every whitespace-separated token with AND semantics', () => {
    expect(matchesGalleryFilter(doubletItem, 'fraunhofer doublet', 'all')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, 'DOUBLET   fraunhofer', 'all')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, 'fraunhofer triplet', 'all')).toBe(false)
    expect(matchesGalleryFilter(doubletItem, 'cemented 100', 'all')).toBe(true)
  })

  it('returns true for an empty or whitespace-only query', () => {
    expect(matchesGalleryFilter(doubletItem, '', 'all')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, '   ', 'doublet')).toBe(true)
  })

  it('searches optical glass materials while ignoring AIR', () => {
    expect(matchesGalleryFilter(doubletItem, 'N-BK7', 'all')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, 'n-sf5', 'all')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, 'PMMA', 'all')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, 'AIR', 'all')).toBe(false)
  })

  it('searches Chinese titles and descriptions', () => {
    expect(matchesGalleryFilter(doubletItem, '消色差 双合透镜', 'all')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, '火石', 'all')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, '近视眼 眼镜', 'all')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, 'PMMA 眼球', 'all')).toBe(true)
  })

  it('matches anonymous authors across languages via localized aliases', () => {
    expect(matchesGalleryFilter(anonymousEyeItem, '匿名', 'all')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, 'anonymous', 'all')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, '匿名作者', 'all')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, 'anonymous 近视眼', 'all')).toBe(true)
    expect(
      matchesGalleryFilter({ ...anonymousEyeItem, authorName: '匿名作者' }, 'anonymous', 'all')
    ).toBe(true)
    expect(
      matchesGalleryFilter({ ...anonymousEyeItem, authorName: 'Local Builder' }, '本地创作者', 'all')
    ).toBe(true)
  })

  it('filters by every category and only returns matching items', () => {
    const categories: PrescriptionCategory[] = [
      'singlet',
      'doublet',
      'triplet',
      'mirror',
      'custom',
      'wide-angle'
    ]
    const items = categories.map(
      (category): FilterItem => ({
        title: `${category} design`,
        category,
        surfaces: [{ material: 'N-BK7' }]
      })
    )

    const filters: GalleryCategoryFilter[] = ['singlet', 'doublet', 'triplet', 'mirror', 'custom']
    for (const filter of filters) {
      const matched = items.filter((item) => matchesGalleryFilter(item, '', filter))
      expect(matched).toHaveLength(1)
      expect(matched[0].category).toBe(filter)
    }

    // 'all' includes every category (including wide-angle, which has no dedicated pill)
    expect(items.filter((item) => matchesGalleryFilter(item, '', 'all'))).toHaveLength(categories.length)
    expect(matchesGalleryFilter(doubletItem, '', 'singlet')).toBe(false)
    expect(matchesGalleryFilter(anonymousEyeItem, '', 'custom')).toBe(true)
    expect(matchesGalleryFilter(anonymousEyeItem, '', 'singlet')).toBe(false)
  })

  it('combines category filtering with text search', () => {
    expect(matchesGalleryFilter(doubletItem, 'N-BK7', 'doublet')).toBe(true)
    expect(matchesGalleryFilter(doubletItem, 'N-BK7', 'mirror')).toBe(false)
  })
})

describe('sortPublicDesigns', () => {
  const designs = [
    { id: 'a', fork_count: 2, updated_at: '2026-01-01T00:00:00.000Z' },
    { id: 'b', fork_count: 5, updated_at: '2025-06-01T00:00:00.000Z' },
    { id: 'c', fork_count: 5, updated_at: '2026-03-01T00:00:00.000Z' },
    { id: 'd', fork_count: 0, updated_at: '2026-05-01T00:00:00.000Z' }
  ]

  it('sorts newest by updated_at descending', () => {
    expect(sortPublicDesigns(designs, 'newest').map((d) => d.id)).toEqual(['d', 'c', 'a', 'b'])
  })

  it('sorts most forked by fork_count descending with updated_at tie-break', () => {
    expect(sortPublicDesigns(designs, 'forks').map((d) => d.id)).toEqual(['c', 'b', 'a', 'd'])
  })

  it('never mutates the input array and returns a new array', () => {
    const snapshot = designs.map((d) => d.id)
    const sorted = sortPublicDesigns(designs, 'forks')
    expect(sorted).not.toBe(designs)
    expect(designs.map((d) => d.id)).toEqual(snapshot)
    expect(designs[0].id).toBe('a')

    const newest = sortPublicDesigns(designs, 'newest')
    expect(newest).not.toBe(designs)
    expect(designs.map((d) => d.id)).toEqual(snapshot)
  })
})
