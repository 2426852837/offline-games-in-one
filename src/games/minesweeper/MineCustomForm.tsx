import { useState, type FormEvent } from 'react'
import {
  MAX_SIDE,
  MIN_SIDE,
  validateConfig,
  type GameConfig,
} from '@/games/minesweeper/engine'

interface MineCustomFormProps {
  initialConfig: GameConfig
  onStart: (config: GameConfig) => string | null
}

interface CustomDraft {
  rows: string
  cols: string
  mines: string
}

function draftFromConfig(config: GameConfig): CustomDraft {
  return {
    rows: String(config.rows),
    cols: String(config.cols),
    mines: String(config.mines),
  }
}

function configFromDraft(draft: CustomDraft): GameConfig {
  return {
    rows: Number(draft.rows),
    cols: Number(draft.cols),
    mines: Number(draft.mines),
  }
}

export function MineCustomForm({ initialConfig, onStart }: MineCustomFormProps) {
  const [draft, setDraft] = useState(() => draftFromConfig(initialConfig))
  const [submitError, setSubmitError] = useState<string | null>(null)
  const config = configFromDraft(draft)
  const validationError = validateConfig(config)
  const maxMines =
    Number.isInteger(config.rows) &&
    Number.isInteger(config.cols) &&
    config.rows >= MIN_SIDE &&
    config.rows <= MAX_SIDE &&
    config.cols >= MIN_SIDE &&
    config.cols <= MAX_SIDE
      ? config.rows * config.cols - 9
      : undefined

  const updateDraft = (field: keyof CustomDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setSubmitError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (validationError) {
      return
    }
    const error = onStart(config)
    if (error) {
      setSubmitError(error)
    }
  }

  const message = validationError ?? submitError ?? '行、列 5–30；雷数 1–格子数−9'

  return (
    <form className="mine-custom" onSubmit={handleSubmit} noValidate>
      <label className="mine-custom__field">
        <span>行</span>
        <input
          className="mine-custom__input"
          type="number"
          inputMode="numeric"
          min={MIN_SIDE}
          max={MAX_SIDE}
          step={1}
          value={draft.rows}
          aria-label="行数"
          onChange={(event) => updateDraft('rows', event.target.value)}
        />
      </label>
      <label className="mine-custom__field">
        <span>列</span>
        <input
          className="mine-custom__input"
          type="number"
          inputMode="numeric"
          min={MIN_SIDE}
          max={MAX_SIDE}
          step={1}
          value={draft.cols}
          aria-label="列数"
          onChange={(event) => updateDraft('cols', event.target.value)}
        />
      </label>
      <label className="mine-custom__field">
        <span>雷</span>
        <input
          className="mine-custom__input"
          type="number"
          inputMode="numeric"
          min={1}
          max={maxMines}
          step={1}
          value={draft.mines}
          aria-label="雷数"
          onChange={(event) => updateDraft('mines', event.target.value)}
        />
      </label>
      <button
        type="submit"
        className="mine-custom__start"
        disabled={Boolean(validationError)}
      >
        开始
      </button>
      <p
        className={`mine-custom__message${validationError || submitError ? ' mine-custom__message--error' : ''}`}
        aria-live="polite"
      >
        {message}
      </p>
    </form>
  )
}
