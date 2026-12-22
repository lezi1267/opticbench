export interface HistoryState<T> {
  past: T[]
  future: T[]
  maxEntries: number
}

export function createHistory<T>(maxEntries = 50): HistoryState<T> {
  return {
    past: [],
    future: [],
    maxEntries: Math.max(1, Math.floor(maxEntries))
  }
}

export function pushHistory<T>(history: HistoryState<T>, snapshot: T): HistoryState<T> {
  const nextPast = [...history.past, snapshot]
  const trimmedPast =
    nextPast.length > history.maxEntries ? nextPast.slice(nextPast.length - history.maxEntries) : nextPast
  return {
    ...history,
    past: trimmedPast,
    future: []
  }
}

export function undoHistory<T>(
  history: HistoryState<T>,
  current: T
): { history: HistoryState<T>; present: T } | null {
  if (history.past.length === 0) return null
  const previous = history.past[history.past.length - 1]
  const nextPast = history.past.slice(0, -1)
  const nextFuture = [current, ...history.future].slice(0, history.maxEntries)
  return {
    history: {
      ...history,
      past: nextPast,
      future: nextFuture
    },
    present: previous
  }
}

export function redoHistory<T>(
  history: HistoryState<T>,
  current: T
): { history: HistoryState<T>; present: T } | null {
  if (history.future.length === 0) return null
  const [next, ...restFuture] = history.future
  const nextPast = [...history.past, current]
  const trimmedPast =
    nextPast.length > history.maxEntries ? nextPast.slice(nextPast.length - history.maxEntries) : nextPast
  return {
    history: {
      ...history,
      past: trimmedPast,
      future: restFuture
    },
    present: next
  }
}
