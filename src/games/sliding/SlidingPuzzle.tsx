import { useEffect, useState } from 'react'
import { RestartIcon, UndoIcon } from '@/components/icons'
import {
  SLIDING_PRESETS,
  type SlideDirection,
  type SlidingPresetId,
} from '@/games/sliding/engine'
import { SlidingBoard } from '@/games/sliding/SlidingBoard'
import { SlidingCustomForm } from '@/games/sliding/SlidingCustomForm'
import { useSlidingGame } from '@/games/sliding/use-game'
import '@/games/sliding/sliding.css'

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

const KEY_DIRECTIONS: Record<string, SlideDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

export function SlidingPuzzle() {
  const {
    difficulty,
    size,
    board,
    moves,
    elapsedSeconds,
    solved,
    movableIndices,
    canUndo,
    selectPreset,
    selectCustom,
    startCustomGame,
    newGame,
    moveTileAt,
    moveByDirection,
    undo,
  } = useSlidingGame()
  const [customOpen, setCustomOpen] = useState(false)

  const customActive = difficulty === 'custom'
  let message: string
  let messageTone = ''
  if (solved) {
    message = `还原成功！用了 ${moves} 步和 ${formatElapsed(elapsedSeconds)}。点「新局」再来一局。`
    messageTone = ' is-won'
  } else if (customOpen) {
    message = '选择 2–10 的边长，生成一块新的正方形棋盘。'
  } else {
    message = '点按空位旁边的数字，或使用方向键滑动。'
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (event.altKey) {
        return
      }
      if (event.metaKey || event.ctrlKey) {
        if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
          event.preventDefault()
          undo()
        }
        return
      }
      const direction = KEY_DIRECTIONS[event.key]
      if (direction) {
        event.preventDefault()
        moveByDirection(direction)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [moveByDirection, undo])

  const handlePresetClick = (presetId: SlidingPresetId) => {
    setCustomOpen(false)
    selectPreset(presetId)
  }

  const handleCustomClick = () => {
    if (customActive) {
      setCustomOpen((current) => !current)
      return
    }
    setCustomOpen(true)
    selectCustom(size)
  }

  const handleStartCustom = (nextSize: number): string | null => {
    const error = startCustomGame(nextSize)
    if (!error) {
      setCustomOpen(false)
    }
    return error
  }

  const handleNewGame = () => {
    setCustomOpen(false)
    newGame()
  }

  return (
    <main className="sliding" aria-labelledby="sliding-title">
      <section className="sliding-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__line" aria-hidden="true" />
            滑块拼图
            <span className="eyebrow__slash" aria-hidden="true">
              /
            </span>
            SLIDING PUZZLE
          </p>
          <h1 id="sliding-title" className="sliding-title" tabIndex={-1}>
            数字华容道
            <span aria-hidden="true">.</span>
          </h1>
        </div>
        <p className="sliding-lede">
          滑动数字，
          <br />
          把顺序找回来。
        </p>
      </section>

      <section className="sliding-options" aria-label="棋盘尺寸">
        <div className="sliding-tabs" role="group" aria-label="数字华容道模式">
          {SLIDING_PRESETS.map((preset) => {
            const active = difficulty === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                className="sliding-tab"
                aria-pressed={active}
                aria-label={`${preset.name}，${preset.level}`}
                onClick={() => handlePresetClick(preset.id)}
              >
                <span className="sliding-tab__name">{preset.name}</span>
                <span className="sliding-tab__meta">{preset.level}</span>
              </button>
            )
          })}
          <button
            type="button"
            className="sliding-tab"
            aria-pressed={customActive}
            aria-label="自定义模式"
            aria-expanded={customActive && customOpen}
            aria-controls="sliding-custom-panel"
            onClick={handleCustomClick}
          >
            <span className="sliding-tab__name">自定义</span>
            <span className="sliding-tab__meta">
              {customActive ? `${size}×${size}` : '自定'}
            </span>
          </button>
        </div>

        {customOpen && (
          <div id="sliding-custom-panel" className="sliding-custom-panel">
            <SlidingCustomForm
              key={size}
              initialSize={size}
              onStart={handleStartCustom}
            />
          </div>
        )}
      </section>

      <section className="sliding-hud" aria-label="数字华容道状态与操作">
        <div className="sliding-stat">
          <span>步数</span>
          <strong>{moves}</strong>
        </div>
        <div className="sliding-stat">
          <span>用时</span>
          <strong>{formatElapsed(elapsedSeconds)}</strong>
        </div>
        <div className="sliding-hud__actions">
          <button
            type="button"
            className="sliding-action"
            aria-label="撤销上一步"
            aria-keyshortcuts="Control+Z"
            title="撤销（Ctrl+Z）"
            disabled={!canUndo}
            onClick={undo}
          >
            <UndoIcon />
            <span>撤销</span>
          </button>
          <button
            type="button"
            className="sliding-action sliding-action--new"
            aria-label="换一道新局"
            title="换一道新局"
            onClick={handleNewGame}
          >
            <RestartIcon />
            <span>新局</span>
          </button>
        </div>
      </section>

      <p
        className={`sliding-message${messageTone}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {message}
      </p>

      <div className={`sliding-stage${solved ? ' is-solved' : ''}`}>
        <SlidingBoard
          key={`${difficulty}-${size}`}
          size={size}
          board={board}
          movableIndices={movableIndices}
          solved={solved}
          onMove={moveTileAt}
        />
      </div>
    </main>
  )
}
