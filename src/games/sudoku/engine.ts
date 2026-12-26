export const SUDOKU_SIZE = 9
export const SUDOKU_CELL_COUNT = SUDOKU_SIZE * SUDOKU_SIZE

export const SUDOKU_LEVELS = [
  { id: 'easy', name: '简单', clues: 40 },
  { id: 'medium', name: '中等', clues: 32 },
  { id: 'hard', name: '困难', clues: 26 },
] as const

export type SudokuDifficulty = (typeof SUDOKU_LEVELS)[number]['id']
export type SudokuValues = number[]

export interface SudokuPuzzle {
  difficulty: SudokuDifficulty
  puzzle: SudokuValues
  solution: SudokuValues
  clues: number
}

type Random = () => number

const FULL_MASK = (1 << SUDOKU_SIZE) - 1
const BIT_COUNTS = Array.from({ length: FULL_MASK + 1 }, (_, value) => {
  let bits = value
  let count = 0
  while (bits > 0) {
    count += bits & 1
    bits >>>= 1
  }
  return count
})

function clampRandom(random: Random): number {
  return Math.max(0, Math.min(0.999_999_999, random()))
}

function shuffled<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(clampRandom(random) * (index + 1))
    const current = result[index]!
    result[index] = result[swapIndex]!
    result[swapIndex] = current
  }
  return result
}

function shuffledPermutation(random: Random): number[] {
  const groups = shuffled([0, 1, 2], random)
  const order: number[] = []
  for (const group of groups) {
    for (const offset of shuffled([0, 1, 2], random)) {
      order.push(group * 3 + offset)
    }
  }
  return order
}

export function getSudokuLevel(difficulty: SudokuDifficulty) {
  const level = SUDOKU_LEVELS.find((item) => item.id === difficulty)
  if (!level) {
    throw new Error(`Unknown sudoku difficulty: ${difficulty}`)
  }
  return level
}

export function generateSolution(random: Random = Math.random): number[] {
  const rowOrder = shuffledPermutation(random)
  const colOrder = shuffledPermutation(random)
  const digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random)
  const board: number[] = []

  for (let row = 0; row < SUDOKU_SIZE; row += 1) {
    for (let col = 0; col < SUDOKU_SIZE; col += 1) {
      const sourceRow = rowOrder[row]!
      const sourceCol = colOrder[col]!
      const pattern = (sourceRow * 3 + Math.floor(sourceRow / 3) + sourceCol) % SUDOKU_SIZE
      board.push(digits[pattern]!)
    }
  }

  return board
}

export function getPeerIndices(index: number): number[] {
  if (!Number.isInteger(index) || index < 0 || index >= SUDOKU_CELL_COUNT) {
    return []
  }

  const row = Math.floor(index / SUDOKU_SIZE)
  const col = index % SUDOKU_SIZE
  const boxRow = Math.floor(row / 3) * 3
  const boxCol = Math.floor(col / 3) * 3
  const peers = new Set<number>()

  for (let offset = 0; offset < SUDOKU_SIZE; offset += 1) {
    peers.add(row * SUDOKU_SIZE + offset)
    peers.add(offset * SUDOKU_SIZE + col)
  }
  for (let rowOffset = 0; rowOffset < 3; rowOffset += 1) {
    for (let colOffset = 0; colOffset < 3; colOffset += 1) {
      peers.add((boxRow + rowOffset) * SUDOKU_SIZE + boxCol + colOffset)
    }
  }
  peers.delete(index)
  return [...peers]
}

export function countSolutions(
  board: readonly number[],
  limit = 2,
): number {
  if (board.length !== SUDOKU_CELL_COUNT) {
    return 0
  }

  const grid = [...board]
  const rowMasks = new Uint16Array(SUDOKU_SIZE)
  const colMasks = new Uint16Array(SUDOKU_SIZE)
  const boxMasks = new Uint16Array(SUDOKU_SIZE)

  for (let index = 0; index < SUDOKU_CELL_COUNT; index += 1) {
    const value = grid[index]!
    if (!Number.isInteger(value) || value < 0 || value > 9) {
      return 0
    }
    if (value === 0) {
      continue
    }

    const row = Math.floor(index / SUDOKU_SIZE)
    const col = index % SUDOKU_SIZE
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3)
    const bit = 1 << (value - 1)
    if ((rowMasks[row]! & bit) || (colMasks[col]! & bit) || (boxMasks[box]! & bit)) {
      return 0
    }
    rowMasks[row] = rowMasks[row]! | bit
    colMasks[col] = colMasks[col]! | bit
    boxMasks[box] = boxMasks[box]! | bit
  }

  let count = 0

  const search = (): boolean => {
    let bestIndex = -1
    let bestMask = 0
    let bestCount = SUDOKU_SIZE + 1

    for (let index = 0; index < SUDOKU_CELL_COUNT; index += 1) {
      if (grid[index] !== 0) {
        continue
      }
      const row = Math.floor(index / SUDOKU_SIZE)
      const col = index % SUDOKU_SIZE
      const box = Math.floor(row / 3) * 3 + Math.floor(col / 3)
      const mask = FULL_MASK & ~(rowMasks[row]! | colMasks[col]! | boxMasks[box]!)
      const candidateCount = BIT_COUNTS[mask]!
      if (candidateCount === 0) {
        return false
      }
      if (candidateCount < bestCount) {
        bestIndex = index
        bestMask = mask
        bestCount = candidateCount
        if (candidateCount === 1) {
          break
        }
      }
    }

    if (bestIndex === -1) {
      count += 1
      return count >= limit
    }

    const row = Math.floor(bestIndex / SUDOKU_SIZE)
    const col = bestIndex % SUDOKU_SIZE
    const box = Math.floor(row / 3) * 3 + Math.floor(col / 3)
    let remaining = bestMask

    while (remaining !== 0) {
      const bit = remaining & -remaining
      remaining ^= bit
      const value = Math.log2(bit) + 1
      grid[bestIndex] = value
      rowMasks[row] = rowMasks[row]! | bit
      colMasks[col] = colMasks[col]! | bit
      boxMasks[box] = boxMasks[box]! | bit

      const stop = search()

      grid[bestIndex] = 0
      rowMasks[row] = rowMasks[row]! & ~bit
      colMasks[col] = colMasks[col]! & ~bit
      boxMasks[box] = boxMasks[box]! & ~bit

      if (stop) {
        return true
      }
    }
    return false
  }

  search()
  return count
}

function removeClues(
  solution: readonly number[],
  targetClues: number,
  random: Random,
): { puzzle: number[]; clues: number } {
  const puzzle = [...solution]
  const positions = shuffled(
    Array.from({ length: SUDOKU_CELL_COUNT }, (_, index) => index),
    random,
  )
  let clues = SUDOKU_CELL_COUNT

  for (const index of positions) {
    if (clues <= targetClues) {
      break
    }
    const value = puzzle[index]!
    puzzle[index] = 0
    if (countSolutions(puzzle, 2) === 1) {
      clues -= 1
    } else {
      puzzle[index] = value
    }
  }

  return { puzzle, clues }
}

export function generatePuzzle(
  difficulty: SudokuDifficulty,
  random: Random = Math.random,
): SudokuPuzzle {
  const level = getSudokuLevel(difficulty)
  let best: SudokuPuzzle | null = null

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const solution = generateSolution(random)
    const { puzzle, clues } = removeClues(solution, level.clues, random)
    const candidate = { difficulty, puzzle, solution, clues }
    if (!best || candidate.clues < best.clues) {
      best = candidate
    }
    if (candidate.clues <= level.clues) {
      return candidate
    }
  }

  if (!best) {
    throw new Error(`Could not generate a ${difficulty} sudoku puzzle`)
  }
  return best
}

function markUnitConflicts(
  values: readonly number[],
  indices: readonly number[],
  conflicts: Set<number>,
) {
  const seenByDigit = new Map<number, number[]>()
  for (const index of indices) {
    const value = values[index]!
    if (value > 0) {
      const seen = seenByDigit.get(value)
      if (seen) {
        seen.push(index)
      } else {
        seenByDigit.set(value, [index])
      }
    }
  }
  for (const seen of seenByDigit.values()) {
    if (seen.length > 1) {
      for (const index of seen) {
        conflicts.add(index)
      }
    }
  }
}

export function getConflictIndices(values: readonly number[]): number[] {
  if (values.length !== SUDOKU_CELL_COUNT) {
    return []
  }

  const conflicts = new Set<number>()
  for (let row = 0; row < SUDOKU_SIZE; row += 1) {
    markUnitConflicts(
      values,
      Array.from({ length: SUDOKU_SIZE }, (_, col) => row * SUDOKU_SIZE + col),
      conflicts,
    )
  }
  for (let col = 0; col < SUDOKU_SIZE; col += 1) {
    markUnitConflicts(
      values,
      Array.from({ length: SUDOKU_SIZE }, (_, row) => row * SUDOKU_SIZE + col),
      conflicts,
    )
  }
  for (let boxRow = 0; boxRow < 3; boxRow += 1) {
    for (let boxCol = 0; boxCol < 3; boxCol += 1) {
      const indices: number[] = []
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          indices.push((boxRow * 3 + row) * SUDOKU_SIZE + boxCol * 3 + col)
        }
      }
      markUnitConflicts(values, indices, conflicts)
    }
  }

  return [...conflicts].sort((a, b) => a - b)
}

export function isSolved(values: readonly number[]): boolean {
  return (
    values.length === SUDOKU_CELL_COUNT &&
    values.every((value) => value >= 1 && value <= 9) &&
    getConflictIndices(values).length === 0
  )
}

export function getEmptyCellCount(values: readonly number[]): number {
  return values.reduce((count, value) => count + (value === 0 ? 1 : 0), 0)
}
