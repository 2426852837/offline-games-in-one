import { useId, type CSSProperties } from 'react'

interface FruitArtProps {
  tier: number
  className?: string
  style?: CSSProperties
}

const LEAF = '#4b955b'
const LEAF_DARK = '#2f6a45'
const SHINE = '#fff8e9'

function Highlight({
  cx,
  cy,
  rx,
  ry,
  rotate,
}: {
  cx: number | string
  cy: number | string
  rx: number | string
  ry: number | string
  rotate: number | string
}) {
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx}
      ry={ry}
      fill={SHINE}
      opacity=".22"
      transform={`rotate(${rotate} ${cx} ${cy})`}
    />
  )
}

export function FruitArt({ tier, className, style }: FruitArtProps) {
  const clipId = `fruit-clip-${useId().replaceAll(':', '')}`

  switch (tier) {
    case 0:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <path
            d="M51 34C54 21 63 12 78 7"
            fill="none"
            stroke={LEAF_DARK}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M64 17C70 6 87 5 95 10 85 22 75 24 64 17Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.5"
          />
          <circle cx="49" cy="60" r="35" fill="#df4f5a" stroke="#9d2e39" strokeWidth="2.5" />
          <ellipse cx="63" cy="58" rx="25" ry="28" fill="#e65e67" opacity=".78" />
          <Highlight cx="35" cy="43" rx="11" ry="7" rotate={-35} />
          <path
            d="M49 25C46 31 45 34 44 39"
            fill="none"
            stroke="#9d2e39"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity=".55"
          />
        </svg>
      )
    case 1:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <path
            d="M50 92C37 87 14 68 11 45 8 26 28 15 41 20L50 29 59 20C72 15 92 26 89 45 86 68 63 87 50 92Z"
            fill="#e75863"
            stroke="#a12a37"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M50 30C42 17 27 15 21 20 27 23 28 34 35 40Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.2"
          />
          <path
            d="M50 30C50 18 58 10 69 8 63 17 60 25 57 33Z"
            fill="#64a66d"
            stroke={LEAF_DARK}
            strokeWidth="1.2"
          />
          <path
            d="M50 30C63 17 79 16 86 21 81 28 82 38 75 42Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.2"
          />
          {[
            [32, 44],
            [49, 43],
            [66, 45],
            [28, 59],
            [43, 58],
            [58, 58],
            [72, 60],
            [37, 73],
            [52, 72],
            [64, 73],
            [50, 83],
          ].map(([x, y]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.7" ry="2.8" fill="#ffe5a5" transform={`rotate(-18 ${x} ${y})`} />
          ))}
          <Highlight cx="28" cy="35" rx="10" ry="8" rotate={-38} />
        </svg>
      )
    case 2:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <path
            d="M51 30C50 19 55 9 64 5"
            fill="none"
            stroke={LEAF_DARK}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M58 15C67 6 82 8 90 14 78 24 68 23 58 15Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.4"
          />
          <g fill="#8c62ba" stroke="#583b7f" strokeWidth="2.2">
            <circle cx="34" cy="39" r="16" />
            <circle cx="54" cy="32" r="17" />
            <circle cx="70" cy="45" r="15" />
            <circle cx="43" cy="57" r="18" />
            <circle cx="64" cy="62" r="17" />
            <circle cx="53" cy="80" r="15" />
          </g>
          <g fill="#a97ed4" opacity=".62">
            <circle cx="30" cy="34" r="6" />
            <circle cx="50" cy="26" r="7" />
            <circle cx="38" cy="52" r="6" />
            <circle cx="60" cy="55" r="7" />
          </g>
          <Highlight cx="29" cy="29" rx="7" ry="5" rotate={-36} />
        </svg>
      )
    case 3:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <path
            d="M52 30C57 17 69 9 82 10 80 22 69 31 57 34Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.4"
          />
          <g transform="rotate(-20 50 55)">
            <ellipse cx="50" cy="57" rx="42" ry="31" fill="#ecc232" stroke="#ae7d20" strokeWidth="2.5" />
            <ellipse cx="47" cy="56" rx="36" ry="25" fill="#f4cf45" opacity=".7" />
            <path d="M8 57C3 52 3 61 8 60M92 57C97 52 97 61 92 60" fill="#ecc232" stroke="#ae7d20" strokeWidth="2" />
            <Highlight cx="30" cy="43" rx="11" ry="6" rotate={-15} />
            <g fill="#c49424" opacity=".45">
              <circle cx="34" cy="64" r="1.3" />
              <circle cx="43" cy="72" r="1.1" />
              <circle cx="57" cy="72" r="1.2" />
              <circle cx="66" cy="65" r="1.2" />
              <circle cx="45" cy="46" r="1.1" />
            </g>
          </g>
        </svg>
      )
    case 4:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <path d="M50 29C52 16 62 8 73 7" fill="none" stroke={LEAF_DARK} strokeWidth="4" strokeLinecap="round" />
          <path
            d="M63 15C72 6 86 7 94 12 85 23 73 26 63 15Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.4"
          />
          <circle cx="50" cy="57" r="41" fill="#ef9934" stroke="#a95418" strokeWidth="2.5" />
          <circle cx="50" cy="57" r="35" fill="#f5aa43" opacity=".57" />
          <g fill="#d27b24" opacity=".35">
            <circle cx="30" cy="48" r="1.4" />
            <circle cx="44" cy="80" r="1.2" />
            <circle cx="70" cy="44" r="1.3" />
            <circle cx="77" cy="64" r="1.1" />
            <circle cx="37" cy="70" r="1.2" />
            <circle cx="60" cy="85" r="1.1" />
            <circle cx="63" cy="31" r="1.3" />
          </g>
          <Highlight cx="32" cy="35" rx="13" ry="8" rotate={-35} />
        </svg>
      )
    case 5:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="52" r="43" fill="#91653e" stroke="#5e3d24" strokeWidth="2.5" />
          <circle cx="50" cy="52" r="36" fill="#9dc957" stroke="#618a33" strokeWidth="2" />
          <circle cx="50" cy="52" r="15" fill="#f0f5c7" />
          <g fill="#263e23">
            {Array.from({ length: 16 }, (_, index) => {
              const angle = (index / 16) * Math.PI * 2
              const x = 50 + Math.cos(angle) * 25
              const y = 52 + Math.sin(angle) * 25
              return <circle key={index} cx={x} cy={y} r="2.2" />
            })}
          </g>
          <path
            d="M42 49C45 46 53 46 58 49M47 55C51 57 54 56 56 54"
            fill="none"
            stroke="#edb7a4"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity=".8"
          />
          <Highlight cx="33" cy="32" rx="10" ry="6" rotate={-38} />
        </svg>
      )
    case 6:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="55" r="41" fill="#de4939" stroke="#92231c" strokeWidth="2.5" />
          <circle cx="47" cy="56" r="35" fill="#ea5c45" opacity=".66" />
          <path
            d="M50 36C47 26 40 19 30 16 38 24 38 31 35 41L24 46C35 53 43 54 50 49 57 54 65 53 76 46L65 41C62 31 62 24 70 16 60 19 53 26 50 36Z"
            fill="#4e9d5a"
            stroke="#2d6c42"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M50 36C50 25 49 15 45 8M50 36C53 26 56 18 61 11" fill="none" stroke="#2d6c42" strokeWidth="3" strokeLinecap="round" />
          <Highlight cx="31" cy="45" rx="10" ry="8" rotate={-38} />
        </svg>
      )
    case 7:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <path
            d="M50 91C34 82 12 63 13 42 14 23 36 14 50 31 64 14 86 23 87 42 88 63 66 82 50 91Z"
            fill="#f09996"
            stroke="#b96668"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M50 33C43 24 33 20 25 22 36 29 40 38 43 46Z"
            fill={LEAF}
            stroke={LEAF_DARK}
            strokeWidth="1.2"
          />
          <path
            d="M50 31C54 20 64 13 76 13 69 22 65 31 60 39Z"
            fill="#6aad72"
            stroke={LEAF_DARK}
            strokeWidth="1.2"
          />
          <path
            d="M50 32C46 50 46 76 50 91"
            fill="none"
            stroke="#d88080"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".7"
          />
          <Highlight cx="32" cy="43" rx="11" ry="8" rotate={-42} />
        </svg>
      )
    case 8:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <ellipse cx="50" cy="62" rx="31" ry="36" />
            </clipPath>
          </defs>
          <g fill={LEAF} stroke={LEAF_DARK} strokeWidth="1.5" strokeLinejoin="round">
            <path d="M50 33C42 24 35 15 38 5 48 12 51 20 50 33Z" />
            <path d="M51 33C56 19 67 12 80 12 74 23 64 30 51 33Z" />
            <path d="M48 33C36 20 22 15 14 18 22 29 35 34 48 33Z" />
            <path d="M50 32C45 20 43 12 52 3 58 13 56 26 50 32Z" />
          </g>
          <ellipse cx="50" cy="62" rx="31" ry="36" fill="#e6b436" stroke="#a2731a" strokeWidth="2.5" />
          <ellipse cx="47" cy="62" rx="26" ry="31" fill="#efc449" opacity=".62" />
          <g clipPath={`url(#${clipId})`} fill="none" stroke="#a2731a" strokeWidth="2" opacity=".65">
            {Array.from({ length: 9 }, (_, index) => (
              <g key={index}>
                <path d={`M${18 + index * 9} 20L${48 + index * 9} 105`} />
                <path d={`M${82 - index * 9} 20L${52 - index * 9} 105`} />
              </g>
            ))}
          </g>
          <Highlight cx="35" cy="42" rx="9" ry="6" rotate={-38} />
        </svg>
      )
    case 9:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="53" r="43" fill="#8d5c3b" stroke="#52351f" strokeWidth="2.5" />
          <circle cx="50" cy="50" r="33" fill="#b07a54" opacity=".55" />
          <path
            d="M25 45C20 35 27 25 38 24M77 43C81 33 75 24 65 22"
            fill="none"
            stroke="#6c452c"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".55"
          />
          <ellipse cx="35" cy="42" rx="5" ry="7" fill="#3f291a" />
          <ellipse cx="64" cy="44" rx="5" ry="7" fill="#3f291a" />
          <ellipse cx="50" cy="65" rx="5.5" ry="7" fill="#3f291a" />
          <Highlight cx="31" cy="32" rx="10" ry="6" rotate={-35} />
        </svg>
      )
    case 10:
      return (
        <svg className={className} style={style} viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <clipPath id={clipId}>
              <circle cx="50" cy="53" r="43" />
            </clipPath>
          </defs>
          <circle cx="50" cy="53" r="43" fill="#4d9c4c" stroke="#285b3b" strokeWidth="2.5" />
          <g clipPath={`url(#${clipId})`} fill="none" stroke="#2d704d" strokeWidth="5.5" opacity=".8">
            <path d="M17 15C31 35 33 67 25 96" />
            <path d="M39 8C50 34 49 70 41 99" />
            <path d="M65 10C58 37 59 71 68 99" />
            <path d="M84 15C73 37 71 69 81 96" />
          </g>
          <circle cx="50" cy="53" r="43" fill="none" stroke="#285b3b" strokeWidth="2.5" />
          <Highlight cx="33" cy="32" rx="15" ry="7" rotate={-36} />
        </svg>
      )
    default:
      return null
  }
}
