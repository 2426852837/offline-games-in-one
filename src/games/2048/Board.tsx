import {
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import {
  BOARD_SIZE,
  type Direction,
  type GameState,
  type Ghost,
  type Tile,
} from '@/games/2048/engine'
import { ResultOverlay } from '@/games/2048/ResultOverlay'

interface BoardProps {
  game: GameState
  ghosts: readonly Ghost[]
  newIds: readonly number[]
  mergedIds: readonly number[]
  canUndo: boolean
  boardRef: RefObject<HTMLDivElement | null>
  onMove: (direction: Direction) => void
  onNewGame: () => void
  onUndo: () => void
  onContinue: () => void
}

const ROW_NAMES = ['一', '二', '三', '四'] as const

function tileTone(value: number): string {
  return value > 2048 ? 'super' : String(value)
}

function digitClass(value: number): string {
  return `is-${Math.min(5, String(value).length)}`
}

function positionStyle(row: number, col: number): CSSProperties {
  return { '--row': row, '--col': col } as CSSProperties
}

function ghostStyle(ghost: Ghost): CSSProperties {
  return {
    '--row': ghost.row,
    '--col': ghost.col,
    '--dx': ghost.fromCol - ghost.col,
    '--dy': ghost.fromRow - ghost.row,
  } as CSSProperties
}

function boardSummary(tiles: readonly Tile[]): string {
  const values = new Map(tiles.map((tile) => [`${tile.row}:${tile.col}`, tile.value]))
  const rows = Array.from({ length: BOARD_SIZE }, (_, row) => {
    const cells = Array.from({ length: BOARD_SIZE }, (_, col) => {
      const value = values.get(`${row}:${col}`)
      return value ? String(value) : '空'
    })
    return `第${ROW_NAMES[row]}行：${cells.join('、')}`
  })
  return `当前棋盘。${rows.join('；')}。`
}

export function Board({
  game,
  ghosts,
  newIds,
  mergedIds,
  canUndo,
  boardRef,
  onMove,
  onNewGame,
  onUndo,
  onContinue,
}: BoardProps) {
  const gesture = useRef<{ x: number; y: number; pointerId: number } | null>(null)
  const newTileIds = new Set(newIds)
  const mergedTileIds = new Set(mergedIds)
  const status = game.status

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (status !== 'playing' || (event.pointerType === 'mouse' && event.button !== 0)) {
      return
    }
    gesture.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Some embedded browsers do not support pointer capture.
    }
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = gesture.current
    gesture.current = null
    if (!start || start.pointerId !== event.pointerId) {
      return
    }

    const deltaX = event.clientX - start.x
    const deltaY = event.clientY - start.y
    const threshold = Math.max(20, Math.min(36, event.currentTarget.clientWidth * 0.055))
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < threshold) {
      return
    }

    if (Math.abs(deltaX) >= Math.abs(deltaY)) {
      onMove(deltaX > 0 ? 'right' : 'left')
    } else {
      onMove(deltaY > 0 ? 'down' : 'up')
    }
  }

  const cancelGesture = () => {
    gesture.current = null
  }

  return (
    <div className="board-frame">
      <div
        ref={boardRef}
        className="board"
        role="group"
        aria-roledescription="2048 游戏棋盘"
        aria-label="2048 棋盘"
        aria-describedby="board-summary"
        tabIndex={status === 'playing' ? 0 : -1}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={cancelGesture}
        onLostPointerCapture={cancelGesture}
      >
        <div className="board__grid" aria-hidden="true">
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => (
            <span key={index} className="empty-cell" />
          ))}
        </div>

        <div className="board__tiles" aria-hidden="true">
          {ghosts.map((ghost) => (
            <div key={`ghost-${ghost.id}`} className="tile tile--ghost" style={ghostStyle(ghost)}>
              <div
                className={`tile__face tile__face--${tileTone(ghost.value)} ${digitClass(ghost.value)}`}
              >
                <span className="tile__value">{ghost.value}</span>
              </div>
            </div>
          ))}

          {game.tiles.map((tile) => {
            const isNew = newTileIds.has(tile.id)
            const isMerged = mergedTileIds.has(tile.id)
            return (
              <div
                key={tile.id}
                className={`tile${isNew ? ' tile--new' : ''}${isMerged ? ' tile--merged' : ''}`}
                style={positionStyle(tile.row, tile.col)}
              >
                <div
                  className={`tile__face tile__face--${tileTone(tile.value)} ${digitClass(tile.value)}`}
                >
                  <span className="tile__value">{tile.value}</span>
                </div>
              </div>
            )
          })}
        </div>

        {status !== 'playing' && (
          <ResultOverlay
            status={status}
            score={game.score}
            canUndo={canUndo}
            onNewGame={onNewGame}
            onUndo={onUndo}
            onContinue={onContinue}
          />
        )}
      </div>

      <p id="board-summary" className="sr-only">
        {boardSummary(game.tiles)}
      </p>
    </div>
  )
}
