/* 颜色解析、叠色、WCAG 对比度。校验器（`style-pack.mjs`）用它；宿主自己的设计脚本要算对比度也用这一份，不另写。
 * 不 import 任何东西：这个目录要能整个拷走就用。 */

/** `#rgb`／`#rrggbb`／`#rrggbbaa`／`rgb()`／`rgba()`；认不出回 null。 */
export function parseColor (v) {
  if (typeof v !== 'string') return null
  const s = v.trim()
  let m = s.match(/^#([0-9a-f]{3,8})$/i)
  if (m) {
    const h = m[1]
    const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h
    return { r: parseInt(n.slice(0, 2), 16), g: parseInt(n.slice(2, 4), 16), b: parseInt(n.slice(4, 6), 16), a: n.length >= 8 ? parseInt(n.slice(6, 8), 16) / 255 : 1 }
  }
  m = s.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i)
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] }
  return null
}

/** 再认 `hsl()`／`hsla()`（换成 rgb，只为算对比度）。 */
export function parseColorAny (v) {
  const p = parseColor(v)
  if (p) return p
  const m = /^hsla?\(\s*(-?[\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/i.exec(String(v).trim())
  if (!m) return null
  const h = ((+m[1] % 360) + 360) % 360 / 360, s = +m[2] / 100, l = +m[3] / 100
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, pp = 2 * l - q
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp }
  const a = m[4] == null ? 1 : (m[5] ? +m[4] / 100 : +m[4])
  return { r: Math.round(f(h + 1 / 3) * 255), g: Math.round(f(h) * 255), b: Math.round(f(h - 1 / 3) * 255), a }
}

export const rgba = (c) => ({ ...c, a: c.a == null ? 1 : c.a })

/** fg 叠在 bg 上，返回不透明颜色。 */
export function over (fg, bg) {
  if (!fg || !bg) return null
  const a = fg.a == null ? 1 : fg.a
  const b = rgba(bg)
  return {
    r: Math.round(fg.r * a + b.r * (1 - a)),
    g: Math.round(fg.g * a + b.g * (1 - a)),
    b: Math.round(fg.b * a + b.b * (1 - a)),
    a: 1,
  }
}

const lum = (c) => {
  const f = (x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }
  return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b)
}
/** WCAG 2 对比度（两种不透明颜色）。 */
export function contrast (a, b) {
  if (!a || !b) return null
  const l1 = lum(a), l2 = lum(b)
  return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05)
}
