import { useId } from 'react'
import type { Product } from './types'
export const shapes: Record<string, string> = {
  Pantalones: 'M28 9 Q50 12 72 9 L83 91 L55 94 L50 40 L45 94 L17 91Z',
  Vestidos:
    'M32 6 L42 7 Q50 23 58 7 L68 6 L76 25 L65 29 L62 38 Q76 68 82 86 Q50 99 18 86 Q24 68 38 38 L35 29 L24 25Z',
  Faldas: 'M32 14 Q50 17 68 14 L87 85 Q50 94 13 85Z',
  Conjuntos:
    'M37 5 L23 10 L12 28 L26 36 L31 30 L29 52 Q50 55 71 52 L69 30 L74 36 L88 28 L77 10 L63 5 Q50 17 37 5Z M29 57 Q50 60 71 57 L79 95 L54 97 L50 76 L46 97 L21 95Z',
  Chaquetas: 'M35 8 L20 15 L5 70 L20 76 L31 45 L28 89 L72 89 L69 45 L80 76 L95 70 L80 15 L65 8Z',
}
export const shirt =
  'M36 9 L19 16 L5 40 L24 52 L30 41 L27 86 Q50 92 73 86 L70 41 L76 52 L95 40 L81 16 L64 9 Q50 22 36 9Z'
const palette: Record<string, string> = {
  Azul: '#658db4',
  Arena: '#d8b893',
  Coral: '#d97e70',
  Lavanda: '#9f92ce',
  Verde: '#568c7d',
  Índigo: '#344776',
  Blanco: '#f7f7f5',
  Negro: '#292c37',
  Rojo: '#ba4845',
  Rosa: '#e7a2ac',
}
export const variantColor = (p: Product, variant?: string) =>
  palette[variant?.split(' · ').at(-1) ?? ''] ?? p.color
export function ProductArt({
  p,
  variant = p.variants[0],
  size = 46,
}: {
  p: Product
  variant?: string
  size?: number
}) {
  const color = variantColor(p, variant)
  const id = useId().replace(/:/g, ''),
    shape = shapes[p.category] ?? shirt
  const collar = p.category === 'Camisas' || p.category === 'Chaquetas'
  return (
    <svg className="product-art" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#000" stopOpacity=".16" />
          <stop offset=".22" stopColor="#fff" stopOpacity=".27" />
          <stop offset=".34" stopColor="#111" stopOpacity=".09" />
          <stop offset=".47" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".63" stopColor="#fff" stopOpacity=".01" />
          <stop offset=".76" stopColor="#000" stopOpacity=".13" />
          <stop offset=".91" stopColor="#fff" stopOpacity=".19" />
          <stop offset="1" stopOpacity=".2" />
        </linearGradient>
        <pattern id={id + 's'} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0V4" stroke="white" opacity={p.id === 'L121' ? 1 : 0.22} />
        </pattern>
      </defs>
      <path d={shape} transform="translate(1.7 2.8)" opacity=".07" fill="#17233c" />
      <g stroke="#162349" strokeOpacity=".18" strokeLinejoin="round">
        <path d={shape} fill={color} />
        <path d={shape} fill={'url(#' + id + ')'} />
        <path d={shape} fill={'url(#' + id + 's)'} />
        {['Camisas', 'Blusas', 'Franelas'].includes(p.category) && (
          <>
            <path
              d="M19 16Q31 25 30 41L32 75L35 44L38 37M81 16Q69 25 70 41L68 75L65 44L62 37"
              fill="#162349"
              stroke="none"
              opacity=".09"
            />
            <path d="M8 36L25 46M92 36L75 46M28 82Q50 87 72 82" fill="none" strokeDasharray="1 1" />
          </>
        )}
        {collar ? (
          <>
            <path d="M37 8Q50 3 63 8L50 25Z" fill="#354372" opacity=".6" />
            <path d="M36 8L50 23L39 29L32 11ZM64 8L50 23L61 29L68 11Z" fill={color} />
            <path d="M48 22V88M52 22V88M56 35H68V45L62 48L56 45Z" fill="none" />
            {[31, 43, 55, 67, 79].map((y) => (
              <circle key={y} fill="white" cx="50" cy={y} r="1.6" />
            ))}
          </>
        ) : (
          <path
            fill="none"
            d={
              p.category === 'Pantalones'
                ? 'M28 16Q50 19 72 16M50 17V34M34 22L29 87M66 22L71 87'
                : p.category === 'Vestidos'
                  ? 'M38 38H62M35 44H65L70 84M35 44L30 84'
                  : p.category === 'Faldas'
                    ? 'M31 21H69M42 23L32 82M58 23L68 82'
                    : p.category === 'Conjuntos'
                      ? 'M36 7Q50 23 64 7M30 61Q50 64 70 61M50 60V75'
                      : 'M35 10Q50 33 65 10M28 82Q50 86 72 82'
            }
          />
        )}
      </g>
    </svg>
  )
}
