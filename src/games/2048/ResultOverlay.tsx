import {
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import type { GameState } from '@/games/2048/engine'

type ResultStatus = Exclude<GameState['status'], 'playing'>

interface ResultOverlayProps {
  status: ResultStatus
  score: number
  canUndo: boolean
  onNewGame: () => void
  onUndo: () => void
  onContinue: () => void
}

interface ConfettiPiece {
  id: number
  left: string
  delay: string
  duration: string
  drift: string
  spin: string
  color: string
  round: boolean
}

const CONFETTI: ConfettiPiece[] = [
  { id: 1, left: '7%', delay: '60ms', duration: '2200ms', drift: '26px', spin: '240deg', color: '#f3c467', round: false },
  { id: 2, left: '14%', delay: '260ms', duration: '1800ms', drift: '-18px', spin: '-190deg', color: '#f5e8cb', round: true },
  { id: 3, left: '23%', delay: '0ms', duration: '2400ms', drift: '34px', spin: '300deg', color: '#e57755', round: false },
  { id: 4, left: '31%', delay: '380ms', duration: '2000ms', drift: '-26px', spin: '-250deg', color: '#69ad94', round: true },
  { id: 5, left: '39%', delay: '150ms', duration: '2300ms', drift: '14px', spin: '210deg', color: '#f3c467', round: false },
  { id: 6, left: '48%', delay: '420ms', duration: '1700ms', drift: '30px', spin: '-220deg', color: '#f5e8cb', round: true },
  { id: 7, left: '55%', delay: '90ms', duration: '2500ms', drift: '-30px', spin: '270deg', color: '#e57755', round: false },
  { id: 8, left: '63%', delay: '320ms', duration: '1900ms', drift: '22px', spin: '-280deg', color: '#69ad94', round: false },
  { id: 9, left: '72%', delay: '20ms', duration: '2100ms', drift: '-16px', spin: '200deg', color: '#f3c467', round: true },
  { id: 10, left: '81%', delay: '240ms', duration: '2400ms', drift: '28px', spin: '320deg', color: '#f5e8cb', round: false },
  { id: 11, left: '88%', delay: '120ms', duration: '1900ms', drift: '-22px', spin: '-210deg', color: '#e57755', round: true },
  { id: 12, left: '94%', delay: '360ms', duration: '2200ms', drift: '12px', spin: '260deg', color: '#69b095', round: false },
]

export function ResultOverlay({
  status,
  score,
  canUndo,
  onNewGame,
  onUndo,
  onContinue,
}: ResultOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const won = status === 'won'

  useEffect(() => {
    const primary = dialogRef.current?.querySelector<HTMLButtonElement>('[data-primary="true"]')
    primary?.focus({ preventScroll: true })
  }, [status])

  const keepFocusInside = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') {
      return
    }

    const buttons = Array.from(
      dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [],
    )
    const first = buttons[0]
    const last = buttons[buttons.length - 1]
    if (!first || !last) {
      return
    }

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div
      ref={dialogRef}
      className={`result result--${status}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
      aria-describedby="result-copy"
      onKeyDown={keepFocusInside}
    >
      {won && (
        <div className="result__confetti" aria-hidden="true">
          {CONFETTI.map((piece) => (
            <i
              key={piece.id}
              className={`confetti__piece${piece.round ? ' confetti__piece--round' : ''}`}
              style={
                {
                  left: piece.left,
                  background: piece.color,
                  animationDelay: piece.delay,
                  animationDuration: piece.duration,
                  '--drift': piece.drift,
                  '--spin': piece.spin,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className="result__content">
        <p className="result__eyebrow">
          <span className="result__eyebrow-line" />
          {won ? '里程碑 · MILESTONE' : '本局结束 · GAME OVER'}
        </p>
        <h2 id="result-title" className="result__title">
          {won ? (
            <>
              2048<span className="result__title-mark">，</span>达成。
            </>
          ) : (
            '就差一点。'
          )}
        </h2>
        <p id="result-copy" className="result__copy">
          {won ? '漂亮的一步。要继续向更高的数字出发吗？' : '棋盘已经填满，但每一步都算数。'}
        </p>
        <div className="result__score">
          <span>本局得分</span>
          <strong>{score.toLocaleString('zh-CN')}</strong>
        </div>
        <div className="result__actions">
          {won ? (
            <>
              <button
                type="button"
                className="result__button result__button--primary"
                data-primary="true"
                onClick={onContinue}
              >
                继续挑战
              </button>
              <button type="button" className="result__button" onClick={onNewGame}>
                再来一局
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="result__button result__button--primary"
                data-primary="true"
                onClick={onNewGame}
              >
                再来一局
              </button>
              {canUndo && (
                <button type="button" className="result__button" onClick={onUndo}>
                  撤销一步
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
