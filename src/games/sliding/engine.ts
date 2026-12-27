export const SLIDING_MIN_SIZE = 2
export const SLIDING_MAX_SIZE = 10

export const SLIDING_PRESETS = [
  { id: '3x3', size: 3, name: '3×3', level: '初级' },
  { id: '5x5', size: 5, name: '5×5', level: '中级' },
  { id: '7x7', size: 7, name: '7×7', level: '高级' },
] as const

export type SlidingPresetId = (typeof SLIDING_PRESETS)[number]['id']
export type SlidingDifficulty = SlidingPresetId | 'custom'
export type SlideDirection = 'up' | 'down' | 'left' | 'right'

export type SlidingBoard = number[]

type Random = () => number

function clampRandom(random: Random): number {
  return Math.max(0, Math.min(0.999_999_999, random()))
}

function shuffleInPlace<T>(items: T[], random: Random): void {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(clampRandom(random) * (index + 1))
    const current = items[index]!
    items[index] = items[swapIndex]!
    items[swapIndex] = current
  }
}

export function validateCustomSize(value: number): string | null {
  if (
    !Number.isInteger(value) ||
    value < SLIDING_MIN_SIZE ||
    value > SLIDING_MAX_SIZE
  ) {
    return `棋盘边长需为 ${SLIDING_MIN_SIZE}–${SLIDING_MAX_SIZE} 的整数`
  }
  return null
}

export function createSolvedBoard(size: number): SlidingBoard {
  const error = validateCustomSize(size)
  if (error) {
    throw new RangeError(error)
  }
  const total = size * size
  return Array.from({ length: total }, (_, index) => (index === total - 1 ? 0 : index + 1))
}

export function isValidBoard(board: readonly number[], size: number): boolean {
  if (!Number.isInteger(size) || size < SLIDING_MIN_SIZE || size > SLIDING_MAX_SIZE) {
    return false
  }

  const total = size * size
  if (board.length !== total) {
    return false
  }

  const seen = new Set<number>()
  for (const value of board) {
    if (!Number.isInteger(value) || value < 0 || value >= total || seen.has(value)) {
      return false
    }
    seen.add(value)
  }
  return true
}

export function isSolved(board: readonly number[], size: number): boolean {
  if (!isValidBoard(board, size)) {
    return false
  }
  const total = size * size
  for (let index = 0; index < total; index += 1) {
    if (board[index] !== (index === total - 1 ? 0 : index + 1)) {
      return false
    }
  }
  return true
}

export function isSolvable(board: readonly number[], size: number): boolean {
  if (!isValidBoard(board, size)) {
    return false
  }

  const values = board.filter((value) => value !== 0)
  let inversions = 0
  for (let left = 0; left < values.length; left += 1) {
    for (let right = left + 1; right < values.length; right += 1) {
      if (values[left]! > values[right]!) {
        inversions += 1
      }
    }
  }

  if (size % 2 === 1) {
    return inversions % 2 === 0
  }

  const blankIndex = board.indexOf(0)
  const blankRowFromBottom = size - Math.floor(blankIndex / size)
  return (inversions + blankRowFromBottom) % 2 === 1
}

export function shuffleBoard(size: number, random: Random = Math.random): SlidingBoard {
  const error = validateCustomSize(size)
  if (error) {
    throw new RangeError(error)
  }

  const base = createSolvedBoard(size)
  for (let attempt = 0; attempt < 160; attempt += 1) {
    const board = [...base]
    shuffleInPlace(board, random)
    if (!isSolved(board, size) && isSolvable(board, size)) {
      return board
    }
  }

  const fallback = [...base]
  const blank = fallback.length - 1
  fallback[blank] = fallback[blank - 1]!
  fallback[blank - 1] = 0
  return fallback
}

export function getMovableIndices(board: readonly number[], size: number): number[] {
  if (!isValidBoard(board, size)) {
    return []
  }

  const blank = board.indexOf(0)
  const row = Math.floor(blank / size)
  const col = blank % size
  const indices: number[] = []

  if (row > 0) {
    indices.push(blank - size)
  }
  if (row < size - 1) {
    indices.push(blank + size)
  }
  if (col > 0) {
    indices.push(blank - 1)
  }
  if (col < size - 1) {
    indices.push(blank + 1)
  }

  return indices
}

export function moveTile(
  board: readonly number[],
  size: number,
  index: number,
): SlidingBoard | null {
  if (!Number.isInteger(index) || !getMovableIndices(board, size).includes(index)) {
    return null
  }

  const next = [...board]
  const blank = next.indexOf(0)
  next[blank] = next[index]!
  next[index] = 0
  return next
}

export function moveBoardByDirection(
  board: readonly number[],
  size: number,
  direction: SlideDirection,
): SlidingBoard | null {
  if (!isValidBoard(board, size)) {
    return null
  }

  const blank = board.indexOf(0)
  let tileIndex = -1
  if (direction === 'up') {
    tileIndex = blank + size
  } else if (direction === 'down') {
    tileIndex = blank - size
  } else if (direction === 'left') {
    tileIndex = blank + 1
  } else {
    tileIndex = blank - 1
  }

  return moveTile(board, size, tileIndex)
}
