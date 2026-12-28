/* 风格包格式 1（`style-pack/1`，规格 `../style-pack-1.md`）的校验——纯函数，宿主装包时和自测都用这一份。
 *   · 第二节：顶层字段、id、label、family、fonts、preview；不认识的顶层字段整份拒。
 *   · 第三节：令牌名不带 `--`；本机 `theme-tokens.json` 没有的不拒、不生效（列进 unknown）；没给的用缺省风格补齐；
 *     值按令牌的种类认写法，认不出整份拒并点名；对比度门用宿主内置风格同一道（`./contrast.mjs`，唯一一份；WCAG），
 *     只判至少有一边是包自己给的那几对。
 * 返回 { errors:[{code, at, message}], warnings, unknown:[令牌名], resolved:{ dark, light } }。errors 为空才算过。 */
import { contrast, over, parseColorAny as toRgb } from './contrast.mjs'
import { FORMAT_11, rulesErrors, valueWhy } from './style-rules.mjs' // 1.1 的受限值写法与受限规则（第六节）
import PARTS from '../style-parts-1.json' with { type: 'json' } // 部件名单、风格令牌、安全部件（Solbit 宿主的那一份）

export const FORMAT = 'style-pack/1'
export const FAMILIES = Object.freeze(['flat', 'texture', 'elevation', 'soft-shadow', 'glass', 'outline', 'glow', 'pixel'])
const TOP = new Set(['format', 'id', 'label', 'family', 'shared', 'dark', 'light', 'fonts', 'preview', 'license', 'fontLicense'])
const TOP_11 = new Set([...TOP, 'tagline', 'translucent', 'group', 'swatch', 'rules']) // 1.1 多的可选字段（第六节第 1 条）
export const FORMATS = Object.freeze([FORMAT, FORMAT_11])
export const STYLE_PARTS = PARTS
const FONT_TOKENS = new Set(['font-body', 'font-display', 'font-mono'])
const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/

/* 第三节第 3 条最后一行：这些片段出现在任何值里都拒 */
const BANNED = ['url(', 'var(', 'expression(', 'attr(', 'image-set(', '@', ';', '{', '}', '<', '>', '\\', '/*']
const NUM = '-?(?:\\d+\\.?\\d*|\\.\\d+)'
const LEN = `(?:0|${NUM}(?:px|rem|em|%))`
const LEN_RE = new RegExp(`^${LEN}$`)
const HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const FN_COLOR_RE = /^(?:rgba?|hsla?)\(\s*[0-9.%deg/,\s-]+\)$/i
const isColor = (v) => v === 'transparent' || HEX_RE.test(v) || FN_COLOR_RE.test(v)
const FONT_NAME = "[A-Za-z0-9 _\\-\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af]+"
const FONT_RE = new RegExp(`^\\s*(?:"${FONT_NAME}"|'${FONT_NAME}'|${FONT_NAME})(?:\\s*,\\s*(?:"${FONT_NAME}"|'${FONT_NAME}'|${FONT_NAME}))*\\s*$`)
const splitTop = (s) => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = '' } else cur += ch } out.push(cur.trim()); return out }
function isShadow (v) {
  if (v === 'none') return true
  return splitTop(v).every((part) => {
    const toks = part.replace(/\(([^)]*)\)/g, (m) => m.replace(/\s+/g, '')).split(/\s+/).filter(Boolean)
    if (toks[0] === 'inset') toks.shift()
    const color = toks.pop()
    return !!color && isColor(color) && toks.length >= 2 && toks.length <= 4 && toks.every((t) => LEN_RE.test(t))
  })
}
const GRAD_RE = /^(?:linear|radial)-gradient\((.*)\)$/i
function isEffect (v) {
  if (new RegExp(`^${NUM}$`).test(v) || isColor(v)) return true // 主题里 effect 组有颜色（beam-*），也认
  if (/^cubic-bezier\(\s*[0-9.,\s-]+\)$/i.test(v)) return true
  const m = GRAD_RE.exec(v)
  return !!m && splitTop(m[1]).every((p) => p.split(/\s+(?![^(]*\))/).filter(Boolean).every((t) => isColor(t) || /^-?\d+(?:\.\d+)?(?:deg|%)$/.test(t) || /^to$|^(?:left|right|top|bottom|circle|ellipse)$/.test(t)))
}

/** 令牌按名字／所在组认值的写法（`theme-tokens.json` 的 group 有几处按名字更准：sel-radius 记在 color 组）。 */
export function kindOf (name, group) {
  if (FONT_TOKENS.has(name)) return 'font'
  if (/^fs-/.test(name)) return 'length'
  if (/^fw-/.test(name)) return 'weight'
  if (name === 'lh') return 'line-height'
  if (/^radius-|-radius$/.test(name) || /^sp-|-gutter$/.test(name)) return 'length'
  if (/^shadow-/.test(name) || group === 'shadow') return 'shadow'
  if (group === 'effect') return 'effect'
  if (group === 'radius' || group === 'spacing') return 'length'
  return 'color'
}
export function valueOk (kind, v) {
  if (typeof v !== 'string' || !v.trim() || v.length > 200) return false
  const s = v.trim()
  if (BANNED.some((b) => s.toLowerCase().includes(b))) return false
  switch (kind) {
    case 'font': return FONT_RE.test(s)
    case 'length': return LEN_RE.test(s)
    case 'weight': return /^[1-9]00$/.test(s)
    case 'line-height': return s === 'normal' || new RegExp(`^${NUM}$`).test(s)
    case 'shadow': return isShadow(s)
    case 'effect': return isEffect(s)
    default: return isColor(s)
  }
}

/** 第三节第 4 条：补齐之后算的几对（字 4.5:1，控件 3:1）。 */
export const PAIRS = Object.freeze([
  ['text-1', 'bg-panel', 4.5], ['text-1', 'bg-app', 4.5], ['text-2', 'bg-panel', 4.5], ['on-accent', 'accent', 4.5],
  ['red-text', 'bg-panel', 4.5], ['red-btn', 'bg-panel', 3], ['border-focus', 'bg-panel', 3],
])

/** 缺省风格的令牌值（`theme-tokens.json` 的 tokens[]，名字去掉 `--`；light 没写的继承 dark）。 */
export function defaultsOf (themeTokens) {
  const out = { dark: {}, light: {}, groups: {} }
  for (const t of (themeTokens && themeTokens.tokens) || []) {
    const n = String(t.name || '').replace(/^--/, '')
    if (!n) continue
    out.groups[n] = t.group
    const d = t.themes && t.themes.dark
    const l = t.themes && t.themes.light
    out.dark[n] = d
    out.light[n] = l == null ? d : l
  }
  return out
}

/**
 * 校验一份风格文件。opts：{ themeTokens, fileOk(rel, maxBytes, exts) → 'ok' | 'missing' | 'too-big' | 'ext' }。
 * fileOk 不给就不查文件（只查路径写法）。
 */
export function validateStylePack (doc, opts = {}) {
  const errors = [], warnings = [], unknown = new Set()
  const err = (code, at, message) => errors.push({ code, at, message })
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) { err('STYLE_NOT_OBJECT', '', 'a style file is a JSON object'); return { errors, warnings, unknown: [], resolved: null } }
  if (!FORMATS.includes(doc.format)) { err('STYLE_FORMAT', '/format', `format must be "${FORMAT}" or "${FORMAT_11}" (this style pack needs a newer host)`); return { errors, warnings, unknown: [], resolved: null } }
  const v11 = doc.format === FORMAT_11
  for (const k of Object.keys(doc)) if (!(v11 ? TOP_11 : TOP).has(k)) err('STYLE_UNKNOWN_FIELD', `/${k}`, `unknown top-level field "${k}" — the whole file is refused so a newer field is never silently ignored`)
  if (typeof doc.id !== 'string' || !ID_RE.test(doc.id)) err('STYLE_ID', '/id', 'id must match ^[a-z0-9][a-z0-9-]{0,39}$')
  const lb = doc.label
  if (!lb || typeof lb !== 'object' || ['zh', 'en'].some((l) => typeof lb[l] !== 'string' || !lb[l].trim() || [...lb[l]].length > 40)) err('STYLE_LABEL', '/label', 'label needs zh and en, each 1–40 characters')
  if (doc.family !== undefined && !FAMILIES.includes(doc.family)) err('STYLE_FAMILY', '/family', `family must be one of ${FAMILIES.join(', ')}`)
  const isObj = (b) => !!b && typeof b === 'object' && !Array.isArray(b)
  /* 1.0 深色必填；1.1 深浅至少一份（内置有只做浅色的那几套，第六节第 1 条） */
  if (v11 ? (!isObj(doc.dark) && !isObj(doc.light)) : !isObj(doc.dark)) err('STYLE_DARK', '/dark', v11 ? 'dark or light is required (an object of token values)' : 'dark is required (an object of token values)')

  const D = defaultsOf(opts.themeTokens)
  const styleTok = new Set(v11 ? PARTS.styleTokens : [])
  const priv = new Set(v11 ? [doc.shared, doc.dark, doc.light].flatMap((b) => (isObj(b) ? Object.keys(b) : [])).filter((k) => /^tk-[a-z0-9-]+$/.test(k)) : [])
  const known = (n) => Object.prototype.hasOwnProperty.call(D.groups, n) || styleTok.has(n) || priv.has(n)
  const take = (block, at) => {
    const out = {}
    if (block === undefined) return out
    if (!block || typeof block !== 'object' || Array.isArray(block)) { err('STYLE_BLOCK', at, 'must be an object of token values'); return out }
    for (const [k, v] of Object.entries(block)) {
      if (k.startsWith('--')) { err('STYLE_TOKEN_NAME', `${at}/${k}`, 'token names are written without the leading --'); continue }
      if (!known(k)) { unknown.add(k); continue } // 第三节第 1 条：不拒、不生效
      if (v11) { // 第六节第 2 条：受限值写法（认 var(--令牌)、calc()、color-mix()、带位置的渐变）
        const w = valueWhy(v, known)
        if (w) { err('STYLE_TOKEN_VALUE', `${at}/${k}`, `value not accepted: ${w} (${JSON.stringify(String(v).slice(0, 60))})`); continue }
      } else if (!valueOk(kindOf(k, D.groups[k]), v)) { err('STYLE_TOKEN_VALUE', `${at}/${k}`, `value not accepted for a ${kindOf(k, D.groups[k])} token: ${JSON.stringify(String(v).slice(0, 60))}`); continue }
      out[k] = String(v).trim()
    }
    return out
  }
  const shared = take(doc.shared, '/shared')
  const dark = doc.dark === undefined && v11 ? null : take(doc.dark, '/dark')
  const light = doc.light === undefined ? null : take(doc.light, '/light')
  if (v11) extras11(doc, err, known)

  /* 字体：最多 6 个、只认 styles/ 下的 .woff2／.woff、每个 ≤ 2 MiB、family 必须在某个字体族令牌里用到 */
  const fonts = doc.fonts === undefined ? [] : doc.fonts
  if (!Array.isArray(fonts) || fonts.length > 6) err('STYLE_FONTS', '/fonts', 'fonts is a list of at most 6')
  else {
    const fontVals = [shared, dark || {}, light || {}].flatMap((b) => [...FONT_TOKENS].map((t) => b[t]).filter(Boolean)).join(',')
    fonts.forEach((f, i) => {
      const at = `/fonts[${i}]`
      if (!f || typeof f.family !== 'string' || !new RegExp(`^${FONT_NAME}$`).test(f.family)) return err('STYLE_FONT_FAMILY', at, 'family must be a plain font name')
      if (!fontVals.includes(f.family)) err('STYLE_FONT_UNUSED', `${at}/family`, `font "${f.family}" is not used by font-body, font-display or font-mono`)
      if (!relOk(f.src, ['.woff2', '.woff'])) return err('STYLE_FONT_SRC', `${at}/src`, 'src must be a relative path under styles/ ending in .woff2 or .woff')
      const st = opts.fileOk ? opts.fileOk(f.src, 2 * 1024 * 1024) : 'ok'
      if (st !== 'ok') err('STYLE_FONT_FILE', `${at}/src`, st === 'missing' ? 'font file is not in the package' : 'font file is over 2 MiB')
    })
  }
  if (doc.preview !== undefined) {
    if (!relOk(doc.preview, ['.png', '.webp', '.jpg'])) err('STYLE_PREVIEW', '/preview', 'preview must be a relative path under styles/ ending in .png, .webp or .jpg')
    else if (opts.fileOk) { const st = opts.fileOk(doc.preview, 1024 * 1024); if (st !== 'ok') err('STYLE_PREVIEW_FILE', '/preview', st === 'missing' ? 'preview image is not in the package' : 'preview image is over 1 MiB') }
  }
  if (fonts.length && doc.license !== undefined && !doc.fontLicense) warnings.push({ code: 'STYLE_FONT_LICENSE', at: '/fontLicense', message: 'a style with fonts needs fontLicense to enter the recommended catalog' })

  /* 第三节第 2、4 条：缺省补齐，再过对比度门 */
  const resolved = { dark: dark ? { ...D.dark, ...shared, ...dark } : null, light: light ? { ...D.light, ...shared, ...light } : null }
  if (!errors.length) {
    for (const [mode, t] of Object.entries(resolved)) {
      if (!t) continue
      const given = new Set(Object.keys({ ...shared, ...(mode === 'dark' ? dark : light) }))
      const col = (n) => toRgb(v11 ? resolveColor(t, n) : t[n]) // 1.1：先把 var()／color-mix() 解开再算
      for (const [fg, bg, min] of PAIRS) {
        /* 两边都是缺省值的那一对不算包的账：缺省风格自己的 on-accent／accent 只有 3.20:1（dark），照判就没有包能装 */
        if (!given.has(fg) && !given.has(bg)) continue
        const b = col(bg)
        const f = col(fg)
        const base = b && b.a < 1 ? over(b, col('bg-app') || { r: 0, g: 0, b: 0, a: 1 }) : b
        const r = f && base ? contrast(over(f, base), base) : null
        if (r == null) { err('STYLE_CONTRAST_UNKNOWN', `/${mode}/${fg}`, `cannot compute contrast of ${fg} on ${bg}`); continue }
        if (r < min) err('STYLE_CONTRAST', `/${mode}/${fg}`, `${fg} on ${bg} is ${r.toFixed(2)}:1 in ${mode}, needs ${min}:1`)
      }
    }
  }
  return { errors, warnings, unknown: [...unknown].sort(), resolved }
}

/* ---------------- 1.1（第六节） ---------------- */

/** 1.1 多的字段：tagline、translucent、group、swatch、rules。 */
function extras11 (doc, err, known) {
  if (doc.tagline !== undefined && (!doc.tagline || typeof doc.tagline !== 'object' || ['zh', 'en'].some((l) => typeof doc.tagline[l] !== 'string' || [...doc.tagline[l]].length > 60))) err('STYLE_TAGLINE', '/tagline', 'tagline needs zh and en, each at most 60 characters')
  const tr = doc.translucent
  if (tr !== undefined) {
    const n = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi
    if (!tr || typeof tr !== 'object' || !n(tr.min, 0, 1) || !n(tr.max, 0, 1) || tr.min > tr.max || !n(tr.default, 0, 1) || (tr.opacity !== undefined && !n(tr.opacity, 0, 100)) || Object.keys(tr).some((k) => !['min', 'max', 'default', 'opacity'].includes(k))) err('STYLE_TRANSLUCENT', '/translucent', 'translucent is { min, max, default } between 0 and 1 (min ≤ max), optional opacity 0–100')
  }
  const g = doc.group
  if (g !== undefined && (!g || typeof g !== 'object' || !ID_RE.test(String(g.base || '')) || !Number.isInteger(g.rank) || g.rank < 0 || g.rank > 99 || Object.keys(g).some((k) => !['base', 'rank'].includes(k)))) err('STYLE_GROUP', '/group', 'group is { base: <style id>, rank: 0–99 }')
  const sw = doc.swatch
  if (sw !== undefined && (!sw || typeof sw !== 'object' || Object.entries(sw).some(([k, v]) => !['canvas', 'surface', 'accent', 'fg'].includes(k) || !toRgb(String(v))))) err('STYLE_SWATCH', '/swatch', 'swatch is { canvas, surface, accent, fg } plain colors')
  if (doc.rules !== undefined) for (const e of rulesErrors(doc.rules, PARTS, known)) err(e.code, e.at, e.message)
}

/** 只有数字、+ - * / 和括号的算式（不 eval）；读不懂回 NaN。 */
function arith (src) {
  const t = String(src).match(/\d*\.?\d+|[-+*/()]/g) || []
  let i = 0
  const num = () => { const x = t[i++]; if (x === '(') { const v = sum(); i++; return v } if (x === '-') return -num(); if (x === '+') return num(); return parseFloat(x) }
  const prod = () => { let v = num(); while (t[i] === '*' || t[i] === '/') { const o = t[i++]; const r = num(); v = o === '*' ? v * r : v / r } return v }
  const sum = () => { let v = prod(); while (t[i] === '+' || t[i] === '-') { const o = t[i++]; const r = prod(); v = o === '+' ? v + r : v - r } return v }
  const v = sum()
  return i === t.length ? v : NaN
}

/** 解开 var(--x)（最多 8 层）和 `color-mix(in srgb, A p%, B)`，给对比度门用；解不开回原值（toRgb 认不出就报 CONTRAST_UNKNOWN）。 */
export function resolveColor (tokens, name, depth = 0) {
  let v = String(tokens[name] ?? '').trim()
  if (depth > 8) return v
  v = v.replace(/var\(\s*--([a-z0-9-]+)\s*(?:,\s*([^)]*))?\)/gi, (m, n, fb) => (tokens[n] != null ? resolveColor(tokens, n, depth + 1) : (fb || m)))
  /* 只剩数字的 calc()：算出来（`calc(0 * 100%)` → `0%`、`calc(0.12 * 1)` → `0.12`）；带别的单位或解不开的照留 */
  for (let k = 0; k < 4 && /calc\(/i.test(v); k++) {
    v = v.replace(/calc\(([^()]*)\)/gi, (m, e) => {
      const pct = /%/.test(e)
      const expr = e.replace(/%/g, '')
      if (!/^[\d.\s+*/()-]+$/.test(expr)) return m
      const n = arith(expr)
      return Number.isFinite(n) ? `${+n.toFixed(4)}${pct ? '%' : ''}` : m
    })
  }
  const cm = /^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*(.+?)(?:\s+(\d+(?:\.\d+)?)%)?\s*\)$/i.exec(v)
  if (cm) {
    const word = (x) => (/^(white|black|transparent)$/i.test(x) ? { white: '#ffffff', black: '#000000', transparent: 'rgba(0,0,0,0)' }[x.toLowerCase()] : x)
    const a = toRgb(word(cm[1].trim())), b = toRgb(word(cm[3].trim()))
    if (a && b) {
      const p = +cm[2] / 100, q = cm[4] != null ? +cm[4] / 100 : 1 - p
      const t = p + q || 1
      const mix = (x, y) => Math.round((x * p + y * q) / t)
      return `rgba(${mix(a.r, b.r)}, ${mix(a.g, b.g)}, ${mix(a.b, b.b)}, ${((a.a ?? 1) * p + (b.a ?? 1) * q) / t})`
    }
  }
  return v
}

function relOk (p, exts) {
  if (typeof p !== 'string' || !p || p.startsWith('/') || /^[a-z]:/i.test(p) || p.includes('\\') || p.includes('//')) return false
  if (p.split('/').some((seg) => seg === '..' || seg === '.' || !seg)) return false
  return exts.some((e) => p.toLowerCase().endsWith(e))
}
