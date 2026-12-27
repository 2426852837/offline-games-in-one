import { useState, type FormEvent } from 'react'
import {
  SLIDING_MAX_SIZE,
  SLIDING_MIN_SIZE,
  validateCustomSize,
} from '@/games/sliding/engine'

interface SlidingCustomFormProps {
  initialSize: number
  onStart: (size: number) => string | null
}

export function SlidingCustomForm({ initialSize, onStart }: SlidingCustomFormProps) {
  const [value, setValue] = useState(String(initialSize))
  const [error, setError] = useState<string | null>(null)
  const parsed = Number(value)
  const validation = error ?? validateCustomSize(parsed)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextError = validateCustomSize(parsed)
    if (nextError) {
      setError(nextError)
      return
    }
    const startError = onStart(parsed)
    if (startError) {
      setError(startError)
    }
  }

  return (
    <form className="sliding-custom" onSubmit={handleSubmit} noValidate>
      <label className="sliding-custom__label" htmlFor="sliding-custom-size">
        棋盘边长
      </label>
      <div className="sliding-custom__row">
        <div className="sliding-custom__inputwrap">
          <input
            id="sliding-custom-size"
            className="sliding-custom__input"
            type="number"
            inputMode="numeric"
            min={SLIDING_MIN_SIZE}
            max={SLIDING_MAX_SIZE}
            step={1}
            value={value}
            aria-invalid={Boolean(validation)}
            aria-describedby="sliding-custom-hint"
            onChange={(event) => {
              setValue(event.target.value)
              setError(null)
            }}
          />
          <span className="sliding-custom__unit" aria-hidden="true">
            格
          </span>
        </div>
        <button
          type="submit"
          className="sliding-custom__submit"
          disabled={Boolean(validation)}
        >
          开始
        </button>
      </div>
      <p
        id="sliding-custom-hint"
        className={`sliding-custom__hint${validation ? ' is-error' : ''}`}
      >
        {validation ?? `输入 ${SLIDING_MIN_SIZE}–${SLIDING_MAX_SIZE} 的整数，生成 N×N 正方形棋盘。`}
      </p>
    </form>
  )
}
