import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { FlagIcon, PauseIcon, PlayIcon, RestartIcon } from '@/components/icons'
import {
  PRESETS,
  getRevealedSafeCount,
  type GameConfig,
  type PresetId,
} from '@/games/minesweeper/engine'
import { MineBoard } from '@/games/minesweeper/MineBoard'
import { MineCustomForm } from '@/games/minesweeper/MineCustomForm'
import { useMineGame } from '@/games/minesweeper/use-game'
import '@/games/minesweeper/minesweeper.css'

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function Minesweeper() {
  const {
    game,
    difficulty,
    elapsedSeconds,
    paused,
    flagMode,
    remainingMines,
    selectPreset,
    selectCustom,
    startCustomGame,
    handleCellClick,
    handleFlag,
    handleChord,
    restart,
    pause,
    resume,
    toggleFlagMode,
  } = useMineGame()
  const [customOpen, setCustomOpen] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const pauseButtonRef = useRef<HTMLButtonElement>(null)
  const wasPaused = useRef(paused)

  useEffect(() => {
    if (!paused) {
      return
    }
    const root = document.getElementById('root')
    if (!root) {
      return
    }
    const wasInert = root.inert
    root.inert = true
    return () => {
      root.inert = wasInert
    }
  }, [paused])

  useEffect(() => {
    if (wasPaused.current && !paused) {
      pauseButtonRef.current?.focus()
    }
    wasPaused.current = paused
  }, [paused])

  const gameOver = game.status === 'won' || game.status === 'lost'
  const safeCellCount = game.cells.length - game.config.mines
  const revealedSafeCells = getRevealedSafeCount(game)
  const statusText = paused
    ? '已暂停 · 点击继续游戏'
    : game.status === 'ready'
      ? '点按翻开 · 「标记」可插旗 · 双击数字展开周围'
      : game.status === 'playing'
        ? `已翻开 ${revealedSafeCells} / ${safeCellCount} 格 · 双击数字展开`
        : game.status === 'won'
          ? `排雷成功 · 用时 ${formatElapsed(elapsedSeconds)}`
          : '踩到雷了 · 再来一局'
  const statusTone = game.status === 'won' ? ' won' : game.status === 'lost' ? ' lost' : ''
  const canZoom = game.config.cols >= 14 || game.config.rows >= 14
  const showZoomed = zoomed && canZoom
  const tallZoom = showZoomed && game.config.rows > game.config.cols

  const handlePresetSelect = (presetId: PresetId) => {
    if (difficulty === presetId) {
      return
    }
    setCustomOpen(false)
    setZoomed(false)
    selectPreset(presetId)
  }

  const handleCustomTab = () => {
    if (difficulty === 'custom') {
      setCustomOpen((current) => !current)
      return
    }
    setZoomed(false)
    setCustomOpen(true)
    selectCustom(game.config)
  }

  const handleStartCustom = (config: GameConfig): string | null => {
    const error = startCustomGame(config)
    if (!error) {
      setCustomOpen(false)
      setZoomed(false)
    }
    return error
  }

  const handleResume = () => {
    resume()
  }

  return (
    <main className="mine" aria-labelledby="mine-title">
      <div className="mine-content" inert={paused ? true : undefined}>
        <section className="mine-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__line" aria-hidden="true" />
              推理排雷
              <span className="eyebrow__slash" aria-hidden="true">
                /
              </span>
              MINESWEEPER
            </p>
            <h1 id="mine-title" className="mine-title" tabIndex={-1}>
              扫雷
              <span aria-hidden="true">.</span>
            </h1>
          </div>
          <p className="mine-lede">
            翻开安全格，
            <br />
            避开所有的雷。
          </p>
        </section>

        <section className="mine-options" aria-label="难度与开局">
          <div className="mine-tabs" role="group" aria-label="难度选择">
            {PRESETS.map((preset) => {
              const active = difficulty === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  className="mine-tab"
                  aria-pressed={active}
                  aria-label={`${preset.name}，${preset.rows} 行 ${preset.cols} 列，${preset.mines} 个雷`}
                  title={`${preset.name}：${preset.rows}×${preset.cols}，${preset.mines} 个雷`}
                  onClick={() => handlePresetSelect(preset.id)}
                >
                  <span className="mine-tab__name">{preset.name}</span>
                  <span className="mine-tab__meta">
                    {preset.rows}×{preset.cols}
                  </span>
                </button>
              )
            })}
            <button
              type="button"
              className="mine-tab"
              aria-pressed={difficulty === 'custom'}
              aria-expanded={customOpen}
              aria-controls={customOpen ? 'mine-custom-panel' : undefined}
              aria-label="自定义难度，可设置行、列和雷数"
              onClick={handleCustomTab}
            >
              <span className="mine-tab__name">自定义</span>
              <span className="mine-tab__meta">
                {difficulty === 'custom' ? `${game.config.rows}×${game.config.cols}` : '自定'}
              </span>
            </button>
          </div>

          {customOpen && (
            <div id="mine-custom-panel" className="mine-custom-panel">
              <MineCustomForm initialConfig={game.config} onStart={handleStartCustom} />
            </div>
          )}
        </section>

        <section className="mine-hud" aria-label="扫雷状态与操作">
          <div className="mine-stat">
            <span>剩余雷</span>
            <strong className={remainingMines < 0 ? 'is-negative' : undefined}>{remainingMines}</strong>
          </div>
          <div className="mine-stat">
            <span>用时</span>
            <strong>{formatElapsed(elapsedSeconds)}</strong>
          </div>
          <div className="mine-hud__actions" role="group" aria-label="棋盘操作">
            <button
              type="button"
              className="mine-toolbutton mine-toolbutton--flag"
              aria-pressed={flagMode}
              aria-label="标记模式"
              disabled={gameOver || paused}
              onClick={toggleFlagMode}
            >
              <FlagIcon />
              <span>{flagMode ? '标记中' : '标记'}</span>
            </button>
            <button
              ref={pauseButtonRef}
              type="button"
              className="mine-toolbutton mine-toolbutton--pause"
              aria-label="暂停游戏"
              title="暂停游戏"
              disabled={game.status !== 'playing' || paused}
              onClick={pause}
            >
              <PauseIcon />
            </button>
            <button
              type="button"
              className="mine-toolbutton mine-toolbutton--restart"
              aria-label="重新开始"
              title="重新开始"
              onClick={restart}
            >
              <RestartIcon />
            </button>
          </div>
        </section>

        <div className="mine-bar">
          <p
            className={`mine-message${statusTone}`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {statusText}
          </p>
          {canZoom && (
            <button
              type="button"
              className="mine-zoom"
              aria-pressed={zoomed}
              aria-label={zoomed ? '缩小棋盘' : '放大棋盘'}
              title={zoomed ? '缩小棋盘' : '放大棋盘'}
              onClick={() => setZoomed((current) => !current)}
            >
              {zoomed ? '适应' : '放大'}
            </button>
          )}
        </div>

        <div
          className={`mine-stage${flagMode ? ' is-flag-mode' : ''}${gameOver ? ' is-game-over' : ''}${showZoomed ? ' is-zoomed' : ''}${tallZoom ? ' is-zoomed-tall' : ''}`}
        >
          <MineBoard
            game={game}
            paused={paused}
            onCellClick={handleCellClick}
            onFlag={handleFlag}
            onChord={handleChord}
          />
        </div>
      </div>

      {paused &&
        createPortal(
          <div
            className="mine-pause-screen"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mine-pause-title"
            aria-describedby="mine-pause-description"
          >
            <div className="mine-pause-card">
              <p className="mine-pause-kicker">休息片刻 / PAUSED</p>
              <h2 id="mine-pause-title" className="mine-pause-title">
                已暂停
              </h2>
              <p id="mine-pause-description" className="mine-pause-copy">
                棋盘已遮住，计时也已冻结。
                <br />
                准备好后，从当前局面继续。
              </p>
              <div className="mine-pause-actions">
                <button
                  type="button"
                  className="mine-pause-continue"
                  autoFocus
                  onClick={handleResume}
                >
                  <PlayIcon />
                  继续游戏
                </button>
                <Link className="mine-pause-lobby" to="/">
                  <span aria-hidden="true">←</span>
                  返回游戏大厅
                </Link>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </main>
  )
}
