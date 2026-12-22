import { describe, expect, it } from 'vitest'
import { createHistory, pushHistory, redoHistory, undoHistory } from '../history'

describe('Optical prescription undo/redo history', () => {
  it('creates an empty bounded history with a sanitized maxEntries', () => {
    const h = createHistory<string>(10)
    expect(h).toEqual({ past: [], future: [], maxEntries: 10 })

    expect(createHistory<number>(0).maxEntries).toBe(1)
    expect(createHistory<number>(-5).maxEntries).toBe(1)
    expect(createHistory<number>(3.9).maxEntries).toBe(3)
  })

  it('pushes snapshots and returns a new history without mutating the input', () => {
    const base = createHistory<string>(5)
    const pushed = pushHistory(base, 'A')

    expect(base.past).toEqual([])
    expect(pushed.past).toEqual(['A'])
    expect(pushed.future).toEqual([])
    expect(pushed.maxEntries).toBe(5)
  })

  it('trims the oldest entries when maxEntries is exceeded', () => {
    let h = createHistory<string>(3)
    for (const s of ['A', 'B', 'C', 'D', 'E']) {
      h = pushHistory(h, s)
    }
    expect(h.past).toEqual(['C', 'D', 'E'])
    expect(h.past.length).toBe(3)
  })

  it('truncates redo future when a new snapshot is pushed after undo', () => {
    let h = createHistory<string>(5)
    h = pushHistory(h, 'A')
    h = pushHistory(h, 'B')
    const undone = undoHistory(h, 'C')!
    expect(undone.present).toBe('B')
    expect(undone.history.past).toEqual(['A'])
    expect(undone.history.future).toEqual(['C'])

    const branched = pushHistory(undone.history, 'B2')
    expect(branched.past).toEqual(['A', 'B2'])
    expect(branched.future).toEqual([])
  })

  it('undoes to the previous snapshot and moves the current state into future', () => {
    let h = createHistory<string>(5)
    h = pushHistory(h, 'A')
    h = pushHistory(h, 'B')

    const first = undoHistory(h, 'C')!
    expect(first.present).toBe('B')
    expect(first.history.past).toEqual(['A'])
    expect(first.history.future).toEqual(['C'])

    const second = undoHistory(first.history, first.present)!
    expect(second.present).toBe('A')
    expect(second.history.past).toEqual([])
    expect(second.history.future).toEqual(['B', 'C'])

    expect(undoHistory(second.history, second.present)).toBeNull()
  })

  it('redoes forward and restores the state into past (with maxEntries trimming)', () => {
    let h = createHistory<string>(2)
    h = pushHistory(h, 'A')
    h = pushHistory(h, 'B')
    const undone = undoHistory(h, 'C')!
    expect(undone.present).toBe('B')

    const redone = redoHistory(undone.history, undone.present)!
    expect(redone.present).toBe('C')
    expect(redone.history.future).toEqual([])
    // past is trimmed to maxEntries
    expect(redone.history.past.length).toBeLessThanOrEqual(2)
    expect(redone.history.past[redone.history.past.length - 1]).toBe('B')

    expect(redoHistory(redone.history, redone.present)).toBeNull()
  })

  it('round-trips undo and redo symmetrically for multi-step editing', () => {
    let h = createHistory<number>(10)
    let current = 0
    const steps = [1, 2, 3, 4]
    for (const s of steps) {
      h = pushHistory(h, current)
      current = s
    }
    expect(current).toBe(4)

    for (let i = 0; i < 4; i++) {
      const res = undoHistory(h, current)!
      h = res.history
      current = res.present
    }
    expect(current).toBe(0)
    expect(undoHistory(h, current)).toBeNull()

    for (let i = 0; i < 4; i++) {
      const res = redoHistory(h, current)!
      h = res.history
      current = res.present
    }
    expect(current).toBe(4)
    expect(redoHistory(h, current)).toBeNull()
  })
})
