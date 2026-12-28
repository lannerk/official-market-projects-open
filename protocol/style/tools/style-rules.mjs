/* 风格包 1.1（`style-pack/1.1`，规格 style-pack-1.md 第六节）的受限值写法与受限规则——纯函数，校验器和宿主拼样式表共用这一份。
 *   · 值（令牌和规则都用）：颜色、长度、数字、关键字、带引号的字体名、逗号和 `/`，函数只认白名单（颜色、渐变、calc／min／max／clamp、var、cubic-bezier、
 *     steps、backdrop 用的 blur／saturate）；`url(` `attr(` `expression(` `image-set(` `element(` `@` `;` `{` `}` `<` `>` `\` `/*` `!` 一律拒。
 *   · `var(--x)`：x 必须是本机认识的令牌（theme-tokens.json、style-parts-1.json 的 styleTokens）或本包自己的 `tk-` 私有令牌。
 *   · 规则：只许平铺的「选择器 { 属性: 值; }」；选择器只由部件名单（style-parts-1.json）里的类名、元素名、几种状态组成，可在最前写明暗；
 *     安全部件出现在任何位置都整份拒；属性只放行「长什么样」的；`color: transparent` 只许和 `background-clip: text` 写在同一条（渐变字）。
 *   · 宿主拼样式表时：每条选择器前加 `[data-style='<全名>']:not([data-theme='hc'])`（写了明暗再加 `[data-theme=…]`），主体后加
 *     `:not(:is(安全部件)):not(:is(安全部件) *)`——规则碰不到安全部件和它们里面的东西。
 * 这份不 import 这个目录以外的东西：要能整个拷走就用。 */

export const FORMAT_11 = 'style-pack/1.1'
export const RULES_MAX_BYTES = 64 * 1024
export const RULES_MAX_COUNT = 600
export const VALUE_MAX = 400

const BANNED = ['url(', 'attr(', 'expression(', 'image-set(', 'element(', 'paint(', '@', ';', '{', '}', '<', '>', '\\', '/*', '*/', '!', 'javascript:']
const FUNCS = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'color-mix', 'linear-gradient', 'radial-gradient', 'repeating-linear-gradient', 'repeating-radial-gradient', 'conic-gradient', 'calc', 'min', 'max', 'clamp', 'var', 'cubic-bezier', 'steps', 'blur', 'saturate'])
const UNITS = '(?:px|rem|em|%|deg|turn|ms|s|vh|vw|ch|ex|fr)'
const NUM_RE = new RegExp(`^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)${UNITS}?$`)
const HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const WORD_RE = /^-?[a-z][a-z0-9-]*$/i
const QUOTED_RE = /^(?:"[A-Za-z0-9 _\-぀-ヿ㐀-鿿가-힯]*"|'[A-Za-z0-9 _\-぀-ヿ㐀-鿿가-힯]*')$/
const BAD_WORDS = new Set(['expression', 'javascript', 'behavior', 'binding'])

/** 一个值能不能收：`known(name)` 判 var() 里的令牌（不带 --）。返回 '' 或原因。 */
export function valueWhy (v, known = () => true) {
  if (typeof v !== 'string' && typeof v !== 'number') return 'not a string'
  const s = String(v).trim()
  if (!s) return 'empty'
  if (s.length > VALUE_MAX) return 'too long'
  const low = s.toLowerCase()
  for (const b of BANNED) if (low.includes(b)) return `contains ${b}`
  let i = 0
  const stack = []
  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch) || ch === ',' || ch === '/') { i++; continue }
    if (ch === ')') { if (!stack.length) return 'unbalanced )'; stack.pop(); i++; continue }
    if (ch === '"' || ch === "'") {
      const j = s.indexOf(ch, i + 1)
      if (j < 0) return 'unclosed quote'
      if (!QUOTED_RE.test(s.slice(i, j + 1))) return 'quoted text may only be a plain font name'
      i = j + 1; continue
    }
    if (ch === '+' || ch === '*' || ch === '-') {
      const tail = s.slice(i)
      const m = /^[+-]?(?:\d+\.?\d*|\.\d+)[a-z%]*/i.exec(tail)
      if (ch !== '*' && m && m[0].length > 1) { if (!NUM_RE.test(m[0])) return `bad number ${m[0]}`; i += m[0].length; continue }
      if (ch === '-' && /^--?[a-z]/i.test(tail)) { /* 关键字或 --令牌（只在 var() 里） */ } else { if (!stack.length || stack[stack.length - 1] !== 'calc') return `operator ${ch} outside calc()`; i++; continue }
    }
    const m = /^#[0-9a-f]+|^[+-]?(?:\d+\.?\d*|\.\d+)[a-z%]*|^-{0,2}[a-z_][a-z0-9_-]*/i.exec(s.slice(i))
    if (!m) return `unexpected ${ch}`
    const tok = m[0]
    i += tok.length
    if (s[i] === '(') {
      const fn = tok.toLowerCase()
      if (!FUNCS.has(fn)) return `function ${fn}() is not allowed`
      if (fn === 'var') {
        const vm = /^\(\s*--([a-z0-9][a-z0-9-]*)\s*(?:,|\))/i.exec(s.slice(i))
        if (!vm) return 'var() needs a --token'
        if (!known(vm[1])) return `var(--${vm[1]}) is not a token this host knows`
      }
      stack.push(fn === 'min' || fn === 'max' || fn === 'clamp' ? 'calc' : fn)
      i++; continue
    }
    if (tok.startsWith('#')) { if (!HEX_RE.test(tok)) return `bad color ${tok}`; continue }
    if (/^[+-]?[\d.]/.test(tok)) { if (!NUM_RE.test(tok)) return `bad number ${tok}`; continue }
    if (tok.startsWith('--')) { if (!stack.length || stack[stack.length - 1] !== 'var') return '--token only inside var()'; continue }
    if (!WORD_RE.test(tok) || BAD_WORDS.has(tok.toLowerCase())) return `bad word ${tok}`
  }
  if (stack.length) return 'unbalanced ('
  return ''
}

/* ---------------- 规则 ---------------- */

/** 放行的属性（「长什么样」）。不在这里的一律拒：display、visibility、opacity、position、inset、z-index、transform、content、
 *  pointer-events、clip-path、filter、宽高、margin、overflow、transition、animation、mix-blend-mode、cursor…… */
export const ALLOWED_PROPS = new Set([
  'color', 'background', 'background-color', 'background-image', 'background-size', 'background-position', 'background-repeat', 'background-origin', 'background-clip', '-webkit-background-clip', '-webkit-text-fill-color',
  'border', 'border-color', 'border-style', 'border-width', 'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-bottom-style', 'border-radius', 'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius',
  'border-start-start-radius', 'border-start-end-radius', 'border-end-start-radius', 'border-end-end-radius',
  'box-shadow', 'text-shadow', 'outline-color',
  'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant', 'letter-spacing', 'text-transform', 'text-decoration', 'text-decoration-color', 'text-decoration-thickness', 'text-underline-offset', 'line-height',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'padding-inline', 'padding-block',
  'backdrop-filter', '-webkit-backdrop-filter',
])
/** 规则里这几个属性值有额外限制：backdrop 只许 blur(≤40px)／saturate()；字号 ≥ 9px。 */
function propWhy (prop, value) {
  if (prop === 'backdrop-filter' || prop === '-webkit-backdrop-filter') {
    if (!/^(?:none|(?:\s*(?:blur\(\s*(?:\d+(?:\.\d+)?px|var\(--[a-z0-9-]+\)|calc\([^)]*\))\s*\)|saturate\(\s*[\d.]+%?\s*\)))+)\s*$/i.test(value)) return 'backdrop-filter only takes blur() and saturate()'
    const b = /blur\(\s*(\d+(?:\.\d+)?)px/i.exec(value)
    if (b && +b[1] > 40) return 'blur over 40px'
  }
  if (prop === 'font-size') { const m = /^(\d+(?:\.\d+)?)px$/.exec(value.trim()); if (m && +m[1] < 9) return 'font-size under 9px' }
  return ''
}

const PSEUDO_OK = new Set([':hover', ':active', ':focus', ':focus-visible', ':focus-within', ':disabled', ':checked', ':first-child', ':last-child', '::placeholder', '::before', '::after', '::selection'])
const STATE_CLASSES = new Set(['is-active', 'is-on', 'is-open', 'is-done', 'is-err', 'is-warn', 'active', 'on', 'open', 'selected', 'disabled', 'pass', 'fail', 'big', 'sm', 'compact', 'pending'])

/** 规则文字 → [{ selectors:[...], decls:[[prop, value]], at }]；不合格回 { errors }。 */
export function parseRules (text) {
  const errors = []
  if (typeof text !== 'string') return { rules: [], errors: [{ code: 'STYLE_RULES_TYPE', at: '/rules', message: 'rules is a string of restricted CSS' }] }
  if (new TextEncoder().encode(text).length > RULES_MAX_BYTES) errors.push({ code: 'STYLE_RULES_SIZE', at: '/rules', message: 'rules is over 64 KiB' })
  const rules = []
  let i = 0, n = 0
  while (i < text.length) {
    const open = text.indexOf('{', i)
    if (open < 0) { if (text.slice(i).trim()) errors.push({ code: 'STYLE_RULES_SYNTAX', at: '/rules', message: 'text after the last rule' }); break }
    const close = text.indexOf('}', open)
    if (close < 0) { errors.push({ code: 'STYLE_RULES_SYNTAX', at: '/rules', message: 'unclosed {' }); break }
    const sel = text.slice(i, open).trim()
    const body = text.slice(open + 1, close)
    if (body.includes('{')) { errors.push({ code: 'STYLE_RULES_SYNTAX', at: `/rules[${n}]`, message: 'nested blocks are not allowed' }); break }
    const decls = []
    for (const d of body.split(';')) {
      if (!d.trim()) continue
      const c = d.indexOf(':')
      if (c < 0) { errors.push({ code: 'STYLE_RULES_SYNTAX', at: `/rules[${n}]`, message: `declaration without ":" (${d.trim().slice(0, 40)})` }); continue }
      decls.push([d.slice(0, c).trim().toLowerCase(), d.slice(c + 1).trim()])
    }
    rules.push({ selectors: splitList(sel), decls, at: `/rules[${n}]` })
    i = close + 1; n++
  }
  if (rules.length > RULES_MAX_COUNT) errors.push({ code: 'STYLE_RULES_COUNT', at: '/rules', message: `more than ${RULES_MAX_COUNT} rules` })
  return { rules, errors }
}

/** 逗号分开（括号里的不算）。 */
export function splitList (s) {
  const out = []; let d = 0, cur = ''
  for (const ch of String(s)) { if (ch === '(') d++; else if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = '' } else cur += ch }
  if (cur.trim()) out.push(cur.trim())
  return out
}

const MODE_RE = /^\[data-theme=(['"])(dark|light)\1\]\s+/

/**
 * 一条选择器能不能收。parts＝style-parts-1.json。返回 { why, mode, rest }（why 为空才算过）。
 * 形状：可选的明暗前缀 `[data-theme='dark'] `，后面是空格／`>`／`+`／`~` 连起来的复合选择器；
 * 每个复合只许：名单里的元素名、名单里的类名或状态类、几种状态伪类、`:is()`／`:where()`／`:not()`（里面同样只许这些）、
 * `:nth-child(even|odd|an+b)`、`[type='range'|'checkbox'|'radio'|'text']`、`[data-…]` 状态属性（不许 data-part 指到名单外、不许 data-style／data-theme）。
 */
export function selectorWhy (sel, parts) {
  const safety = new Set(parts.safety.classes)
  const classes = new Set(parts.classes)
  const tags = new Set(parts.tags)
  const partNames = new Set(parts.parts)
  let s = String(sel || '').trim()
  let mode = ''
  const mm = MODE_RE.exec(s)
  if (mm) { mode = mm[2]; s = s.slice(mm[0].length) }
  if (!s) return { why: 'empty selector' }
  if (/\bdata-(style|theme)\b/.test(s)) return { why: 'data-style / data-theme are set by the host' }
  for (const a of parts.safety.attrs || []) if (s.replace(/['"\s]/g, '').includes(a)) return { why: `safety part ${a}` }
  const check = (frag) => {
    const re = /\.([A-Za-z_][\w-]*)|::?[a-z-]+(\((?:[^()]|\([^()]*\))*\))?|\[([^\]]+)\]|^\*|([a-z][a-z0-9]*)|(\s*[>+~]\s*|\s+)/gy
    let pos = 0
    re.lastIndex = 0
    const str = frag
    while (pos < str.length) {
      re.lastIndex = pos
      const m = re.exec(str)
      if (!m || m.index !== pos) return `cannot read "${str.slice(pos, pos + 20)}"`
      pos = re.lastIndex
      const tok = m[0]
      if (m[1]) {
        if (safety.has(m[1])) return `safety part .${m[1]}`
        if (!classes.has(m[1]) && !STATE_CLASSES.has(m[1])) return `.${m[1]} is not in the parts list`
      } else if (tok.startsWith(':')) {
        const name = tok.replace(/\(.*$/s, '').toLowerCase()
        if (name === ':is' || name === ':where' || name === ':not') {
          for (const inner of splitList(m[2].slice(1, -1))) { const w = check(inner.trim()); if (w) return w }
        } else if (name === ':nth-child') {
          if (!/^\(\s*(?:even|odd|[+-]?\d*n?\s*(?:[+-]\s*\d+)?)\s*\)$/i.test(m[2] || '')) return 'bad :nth-child()'
        } else if (!PSEUDO_OK.has(name) || m[2]) return `pseudo ${name} is not allowed`
      } else if (m[3]) {
        const a = m[3].replace(/\s+/g, '')
        if (/^type=(['"]?)(range|checkbox|radio|text|search|number)\1$/.test(a)) continue
        const dm = /^data-([a-z][a-z0-9-]*)(?:=(['"])([a-z0-9.-]*)\2)?$/.exec(a)
        if (!dm) return `attribute [${m[3]}] is not allowed`
        if (dm[1] === 'part' && !partNames.has(dm[3] || '')) return `[data-part] only takes a part name from the list`
      } else if (m[4]) {
        if (!tags.has(m[4])) return `element ${m[4]} is not in the parts list`
      } else if (tok === '*') {
        return 'universal selector is not allowed'
      }
    }
    return ''
  }
  const why = check(s)
  return { why, mode, rest: s }
}

/** 一整份规则的校验：返回 errors（code／at／message）。known＝var() 能认的令牌。 */
export function rulesErrors (text, parts, known) {
  const { rules, errors } = parseRules(text)
  for (const r of rules) {
    for (const sel of r.selectors) { const { why } = selectorWhy(sel, parts); if (why) errors.push({ code: 'STYLE_RULE_SELECTOR', at: r.at, message: `${why} (${sel.slice(0, 80)})` }) }
    const props = new Map(r.decls)
    for (const [p, v] of r.decls) {
      if (!ALLOWED_PROPS.has(p)) { errors.push({ code: 'STYLE_RULE_PROP', at: r.at, message: `property ${p} is not allowed (only how things look, never hide, move or cover)` }); continue }
      const w = valueWhy(v, known) || propWhy(p, v)
      if (w) { errors.push({ code: 'STYLE_RULE_VALUE', at: r.at, message: `${p}: ${w}` }); continue }
      if ((p === 'color' || p === '-webkit-text-fill-color') && /^transparent$/i.test(v.trim()) && !/\btext\b/.test(String(props.get('background-clip') || props.get('-webkit-background-clip') || ''))) {
        errors.push({ code: 'STYLE_RULE_INVISIBLE', at: r.at, message: 'color: transparent only together with background-clip: text (gradient text)' })
      }
    }
  }
  return errors
}

/** 宿主拼样式表：规则 → 限在这套风格下、碰不到安全部件的样式表文字。不合格的规则整条丢掉（返回 dropped 数，调用方记日志）。
 * 一条规则里只有某几个选择器不认识（宿主换了部件名，旧包还写着老名字）——只丢那几个，别的照用；一个都不剩才算整条丢。 */
export function rulesCss (fullId, text, parts, known) {
  const scope = `[data-style='${fullId}']:not([data-theme='hc'])`
  const safe = parts.safety.classes.map((c) => `.${c}`).concat((parts.safety.attrs || []).map((a) => `[${a.replace('=', "='")}']`)).join(', ')
  const guard = `:not(:is(${safe})):not(:is(${safe}) *)`
  const { rules } = parseRules(text)
  const out = []
  let dropped = 0
  for (const r of rules) {
    const keep = r.selectors.filter((sel) => !selectorWhy(sel, parts).why)
    if (!keep.length) { dropped++; continue }
    const bad = rulesErrors(`${keep.join(', ')} { ${r.decls.map(([p, v]) => `${p}: ${v}`).join('; ')} }`, parts, known)
    if (bad.length) { dropped++; continue }
    const sels = keep.map((sel) => {
      const { mode, rest } = selectorWhy(sel, parts)
      const m = /(::[a-z-]+)$/i.exec(rest)
      const subject = m ? rest.slice(0, -m[1].length) : rest
      return `${scope}${mode ? `[data-theme='${mode}']` : ''} ${subject}${guard}${m ? m[1] : ''}`
    })
    out.push(`${sels.join(',\n')} {\n${r.decls.map(([p, v]) => `  ${p}: ${v};`).join('\n')}\n}`)
  }
  return { css: out.join('\n'), dropped }
}
