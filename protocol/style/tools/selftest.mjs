/* 自测：几份风格文件各该得到什么。 node protocol/style/tools/selftest.mjs   有不对的就以 1 退出。 */
import fs from 'node:fs'
import { validateStylePack } from './style-pack.mjs'
import { rulesCss } from './style-rules.mjs'

const here = new URL('..', import.meta.url)
const themeTokens = JSON.parse(fs.readFileSync(new URL('theme-tokens.json', here), 'utf8'))
const parts = JSON.parse(fs.readFileSync(new URL('style-parts-1.json', here), 'utf8'))
const copy = (o) => JSON.parse(JSON.stringify(o))

/* 说明第二节的那个例子（去掉字体和预览图：这里不查文件）。 */
const harbor = {
  format: 'style-pack/1', id: 'harbor', label: { zh: '港湾', en: 'Harbor' }, family: 'flat',
  shared: { 'radius-m': '8px', 'radius-l': '12px' },
  dark: { 'bg-app': '#0b0f14', 'text-1': '#e6edf3', accent: '#3fa7ff', 'on-accent': '#04121f' },
  light: { 'bg-app': '#f7f9fb', 'text-1': '#111820', accent: '#0a6fd6' },
  license: 'MIT',
}
const with11 = (more) => ({ ...copy(harbor), format: 'style-pack/1.1', ...more })
const cases = [
  ['the example of the description', harbor, []],
  ['a format this host does not know', { ...copy(harbor), format: 'style-pack/2' }, ['STYLE_FORMAT']],
  ['a minor version newer than 1.1', { ...copy(harbor), format: 'style-pack/1.2' }, ['STYLE_FORMAT']],
  ['a top-level field nobody knows', { ...copy(harbor), extra: 1 }, ['STYLE_UNKNOWN_FIELD']],
  ['an id with a capital letter', { ...copy(harbor), id: 'Harbor' }, ['STYLE_ID']],
  ['a token name written with --', { ...copy(harbor), dark: { ...harbor.dark, '--bg-app': '#000' } }, ['STYLE_TOKEN_NAME']],
  ['url() in a value', { ...copy(harbor), dark: { ...harbor.dark, 'bg-app': 'url(x)' } }, ['STYLE_TOKEN_VALUE']],
  ['var() in 1.0', { ...copy(harbor), dark: { ...harbor.dark, accent: 'var(--text-1)' } }, ['STYLE_TOKEN_VALUE']],
  ['text that cannot be read on its panel', { ...copy(harbor), dark: { 'bg-panel': '#101010', 'text-1': '#181818' } }, ['STYLE_CONTRAST', 'STYLE_CONTRAST']],
  ['1.1 with a rule on a listed part', with11({ rules: '.btn-ghost { color: #fff; }' }), []],
  ['1.1 with a rule on a safety part', with11({ rules: '.approval { color: #fff; }' }), ['STYLE_RULE_SELECTOR']],
  ['1.1 with a property that hides things', with11({ rules: '.btn-ghost { display: none; }' }), ['STYLE_RULE_PROP']],
  ['1.1 with url() in a rule', with11({ rules: '.btn-ghost { background: url(http://example.com/a.png); }' }), ['STYLE_RULE_VALUE']],
]
let wrong = 0
for (const [name, doc, want] of cases) {
  const got = validateStylePack(copy(doc), { themeTokens }).errors.map((each) => each.code)
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (!ok) wrong++
  console.log(`${ok ? 'ok  ' : 'BAD '}${name}${ok ? '' : `: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`)
}
/* 一个不认识的令牌：不拒、不生效，列出来。 */
const unknown = validateStylePack({ ...copy(harbor), dark: { ...harbor.dark, 'no-such-token': '#000' } }, { themeTokens })
const listed = unknown.errors.length === 0 && unknown.unknown.join() === 'no-such-token'
if (!listed) wrong++
console.log(`${listed ? 'ok  ' : 'BAD '}a token this host does not know is listed, not refused`)
/* 宿主拼样式表：碰安全部件的那条丢掉，别的留下。 */
const made = JSON.stringify(rulesCss('pack/harbor', '.btn-ghost { color: #fff; } .approval .btn-ghost { color: red; }', parts, () => true))
const kept = made.includes('btn-ghost') && !made.includes('red')
if (!kept) wrong++
console.log(`${kept ? 'ok  ' : 'BAD '}rulesCss keeps the rule on a listed part and drops the one that reaches a safety part`)
console.log(wrong === 0 ? 'selftest: all as expected' : `selftest: ${wrong} wrong`)
process.exit(wrong === 0 ? 0 : 1)
