import type { CSSProperties } from 'react'
import type { GainPulse } from '@/games/2048/use-game'

interface ScoreboardProps {
  score: number
  best: number
  moves: number
  showRecord: boolean
  gain: GainPulse | null
}

const numberFormatter = new Intl.NumberFormat('zh-CN')

function ScoreValue({ value }: { value: number }) {
  const text = numberFormatter.format(value)
  return (
    <strong
      className="score__value"
      style={{ '--score-chars': Math.max(1, text.length) } as CSSProperties}
    >
      {text}
    </strong>
  )
}

export function Scoreboard({ score, best, moves, showRecord, gain }: ScoreboardProps) {
  return (
    <div className="scoreboard" role="group" aria-label="本局数据">
      <div className="score score--current">
        <span className="score__label">得分</span>
        <ScoreValue value={score} />
        {gain && (
          <span key={gain.token} className="score__gain" aria-hidden="true">
            +{gain.value}
          </span>
        )}
      </div>
      <div className="score score--best">
        <span className={`score__label${showRecord ? ' score__label--record' : ''}`}>
          {showRecord ? '新纪录' : '最佳'}
        </span>
        <ScoreValue value={best} />
      </div>
      <div className="score score--moves">
        <span className="score__label">步数</span>
        <ScoreValue value={moves} />
      </div>
    </div>
  )
}
