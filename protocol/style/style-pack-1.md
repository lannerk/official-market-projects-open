# 风格包格式 1（`style-pack/1`、`style-pack/1.1`）

> 给做风格包的人和做宿主的人。宿主是装风格包的程序，现在有两家：Solbit 和 Frey。
> 一句话：**风格包是纯数据**。一份令牌取值，明暗两版，可带字体和预览图；不收样式表、选择器、脚本，也不能改页面结构。**1.1 起**可带一份受限规则：只许名单里的部件、只许改「长什么样」、碰不到安全部件（第六节）。
> 第一到第六节两家都照办。只有一家才有的规定在第七节。

## 一、放在哪

- 风格包就是普通插件包（Agent Plugins 1.0 的 `plugin.json`），包根下放 `styles/<id>.json`，一个文件一种风格；字体、预览图放在 `styles/` 底下。**清单里不用加字段**（和 `skills/` 一样按目录认），所以同一个包两家宿主都能装。
- 只带 `styles/` 的包算「只带风格」：装前计划写「只带风格，不跑任何程序」，不要任何权限。
- 市场目录里条目的 `category` 写 `style`。

## 二、一份风格文件

```json
{
  "format": "style-pack/1",
  "id": "harbor",
  "label": { "zh": "港湾", "en": "Harbor" },
  "family": "flat",
  "shared": { "radius-m": "8px", "radius-l": "12px", "font-body": "\"Harbor Sans\", ui-sans-serif, system-ui" },
  "dark":  { "bg-app": "#0b0f14", "text-1": "#e6edf3", "accent": "#3fa7ff", "on-accent": "#04121f" },
  "light": { "bg-app": "#f7f9fb", "text-1": "#111820", "accent": "#0a6fd6" },
  "fonts": [{ "family": "Harbor Sans", "src": "fonts/harbor-sans.woff2", "weight": "400 700", "style": "normal" }],
  "preview": "harbor.png",
  "license": "MIT",
  "fontLicense": "OFL-1.1"
}
```

| 字段 | 必填 | 规则 |
|---|---|---|
| `format` | 是 | `style-pack/1`；别的值整份拒（「这个风格包要更新的宿主」）。1.1 见第六节 |
| `id` | 是 | `^[a-z0-9][a-z0-9-]{0,39}$`，包内唯一；装上后全名 `<插件名>/<id>`，不会和内置的撞 |
| `label` | 是 | `zh`、`en` 两种，各 ≤ 40 字 |
| `family` | 否 | 质感。现在只有 Solbit 的八种（第七节），校验函数只认这八种；不写＝`flat`。不认这一栏的宿主忽略它 |
| `shared` | 否 | 明暗共用的令牌（圆角、字体、字号、间距这类） |
| `dark` | 是 | 深色下的令牌 |
| `light` | 否 | 浅色下的令牌；没有就只在深色下可选 |
| `fonts` | 否 | 用在字体族令牌 `font-body`／`font-display`／`font-mono`。最多 6 个；`src` 只认 `styles/` 下的相对路径、`.woff2`／`.woff`，每个 ≤ 2 MiB；`family` 必须在某个令牌值里用到 |
| `preview` | 否 | `styles/` 下的 `.png`／`.webp`／`.jpg`，≤ 1 MiB |
| `license`、`fontLicense` | 进推荐目录时必填 | SPDX 写法；带字体就要 `fontLicense` |

整个 `styles/` 目录 ≤ 8 MiB；不认识的顶层字段整份拒（防止以后的字段被老宿主悄悄忽略）。

## 三、令牌怎么校验

1. **名字**：令牌名不带 `--`，宿主自己加。宿主自己的令牌表里有的才生效；**没有的不拒、不生效**，装前计划列一行「本机不认识的令牌 N 个，不生效」。两家的令牌表不完全一样，拒掉就做不到同一个包两家都能装。
2. **没给的**：用缺省风格（内置 `default`）的值补齐。所以宿主以后加新令牌，老风格包照样能用，不需要另记令牌表版本。
3. **值**：按令牌在令牌表里的 `group` 认写法，认不出就**整份拒**并点名哪一个：
   - `color`：`#rgb`／`#rgba`／`#rrggbb`／`#rrggbbaa`、`rgb()`／`rgba()`／`hsl()`／`hsla()`（括号里只许数字、`%`、`deg`、`/`、逗号、空格）、`transparent`；
   - `radius`、`spacing`、字号：`0` 或数字加 `px`／`rem`／`em`／`%`；字重 100～900；行高是不带单位的数字；
   - 字体族：逗号分开的名字（加引号或不加），名字只许字母、数字、空格、`-`、`_` 与中日韩文字；
   - `shadow`：`none`，或逗号分开的「可选 `inset`＋2～4 个长度＋一个颜色」；
   - `effect`：数字，或只由上面颜色、角度、百分比组成的 `linear-gradient()`／`radial-gradient()`、`cubic-bezier()`。
   - 任何值里出现 `url(`、`var(`、`expression(`、`attr(`、`image-set(`、`@`、`;`、`{`、`}`、`<`、`>`、`\`、`/*` 都拒；每个值 ≤ 200 字。
4. **对比度**：补齐之后，用宿主内置风格同一道对比度门（WCAG 4.5:1）算 `text-1／bg-panel`、`text-1／bg-app`、`text-2／bg-panel`、`on-accent／accent`，再加 `red-text／bg-panel`（危险操作的字），以及 `red-btn`、`border-focus` 各对 `bg-panel`（这两对是控件不是字，用 3:1）。不过就拒，说出哪一对、多少。**两边都是缺省值的那一对不判**（只判至少一边是包自己给的）：缺省配色的问题归宿主自己修，不让每个风格包替它背。对比度函数只有一份，在 `tools/contrast.mjs`。宿主装包时查过一遍，界面**认装包时的结论**，不再另算。**这一条护住审批框和权限档位**：风格包能给它们换颜色，但不能把「拒绝」按钮弄得看不见。
5. **高对比外观永远不被风格包改**：选了「高对比」就用宿主自己的那一套（无障碍）。

## 四、装上之后

- 出现在宿主的风格列表里，和内置的排在一起，卡上一行小字「来自 <插件显示名>」；同一时刻只用一种。
- 选它、换掉它、卸掉插件都**不用重启**；正在用的那种被卸掉或更新坏了，回缺省风格并提示一次。
- 字体用 `FontFace` 从包目录载入，只在用这种风格时载入。
- 可替换的界面区域（欢迎页、输入区上方装饰位）**不在这一版**；审批框、权限档位、密钥输入以后也不进可替换名单。

## 五、不做的

任意样式表、改页面结构、钩子脚本、换产品图标都不做（按选择器改元素：1.1 起只收第六节那种受限规则）。理由：盖在页面上的皮肤要养一整套契约测试去追宿主改版。官方的内置风格不照别家产品做、不带别家的字体和形象；第三方的作者自己负责许可，进推荐目录的条目必须写清许可。

## 六、1.1：受限规则、令牌里的 `var()`／`calc()`、只做浅色

> 为什么有 1.1：宿主内置的风格要能做成风格包放进市场，老用户正在用的那套升级后要看着不变。内置风格带按部件改样子的规则，令牌值里大量用 `var()`／`calc()`，1.0 收不下。所以加次版本 1.1：一个可选字段 `rules`（受限样式表），带两条安全限制。

1. **格式与字段**：`format: "style-pack/1.1"`。1.0 的包照旧认。比宿主认得的更高的次版本整份拒（「这个风格包要更新的宿主」）。1.1 多这几个可选字段（不认识的顶层字段照旧整份拒）：

| 字段 | 规则 |
|---|---|
| `rules` | 受限样式表（字符串），见第 3 条 |
| `tagline` | 一句话介绍，`zh`、`en` 各 ≤ 60 字 |
| `translucent` | 半透明风格的透明度：`{ min, max, default }`（0～1，min ≤ max），可带 `opacity`（0～100，滑块缺省位置） |
| `group` | 同一系列的几套排在一起：`{ base: <风格 id>, rank: 0～99 }` |
| `swatch` | 卡片上的色块：`{ canvas, surface, accent, fg }`，都是纯颜色 |

   1.1 里 `dark`、`light` **至少一份**（可以只做浅色）。

2. **令牌值（1.1）**：
   - 写法按「受限值」认（`tools/style-rules.mjs` 的 `valueWhy`）：颜色、长度、数字、关键字、带引号的字体名、逗号和 `/`；函数只认颜色（`rgb` `rgba` `hsl` `hsla` `color-mix`）、渐变（`linear-gradient` `radial-gradient` 及其 repeating、`conic-gradient`，色标可带位置）、`calc` `min` `max` `clamp`、`var`、`cubic-bezier` `steps`、backdrop 用的 `blur` `saturate`；
   - `var(--x)` 里的 x 必须是本机认识的令牌：宿主的令牌表、部件名单里的 `styleTokens`（宿主样式系统读的风格令牌），或本包自己的 `tk-` 私有令牌（只在这套风格下生效）；
   - 第三节第 3 条那串禁用片段照旧禁：`url(` `attr(` `expression(` `image-set(` `element(` `@` `;` `{` `}` `<` `>` `\` `/*` `!`；每个值 ≤ 400 字；
   - 对比度门照第三节第 4 条，先把 `var()`、只有数字的 `calc()`、`color-mix(in srgb, …)` 解开再算；解不开就拒（`STYLE_CONTRAST_UNKNOWN`）。

3. **受限规则 `rules`**：
   - 只许平铺的「选择器 `{` 属性: 值; … `}`」，不许嵌套、不许 `@` 规则；整份 ≤ 64 KiB、≤ 600 条。
   - **选择器**：
     - 写法相对于风格根：可在最前面写 `[data-theme='dark'] ` 或 `[data-theme='light'] ` 指明暗，后面是空格／`>`／`+`／`~` 连起来的复合选择器；宿主在前面加 `[data-style='<全名>']:not([data-theme='hc'])`（写了明暗再加那一段）——**高对比外观永远不被风格包改**；
     - 每个复合只许：宿主的部件名单里的类名与元素名、几个状态类（`.is-active` `.is-on` `.is-open` 等）、状态伪类（`:hover` `:active` `:focus` `:focus-visible` `:focus-within` `:disabled` `:checked` `:first-child` `:last-child` `:nth-child()`、`::placeholder` `::before` `::after` `::selection`）、`:is()`／`:where()`／`:not()`（里面同样只许这些）、`[type='range'|'checkbox'|'radio'|'text'|'search'|'number']`、`[data-…]` 状态属性（`data-part` 只许名单里的部件名；`data-style`、`data-theme` 由宿主写，不许出现）；
     - **安全部件出现在任何位置都整份拒**（安全限制 1）：审批、计划待批、提问、被拦下的提示、权限档位、风险提示、系统确认框和里面写后果的那一段、密钥输入、要登录的卡。每家宿主的安全部件写在它部件名单的 `safety` 里（Solbit 的见第七节）。
   - **属性**（安全限制 2）：只放行「长什么样」的——颜色、背景（含 `background-clip`）、边框与圆角、阴影（盒子、文字）、`outline-color`、字体（族、字号 ≥ 9px、字重、斜体、变体）、字距、大小写、文字装饰、行高、内边距、`backdrop-filter`（只许 `blur(≤40px)` 与 `saturate()`）。**不放行**会让东西看不见、挪走或盖住别的：`display` `visibility` `opacity` `position` `inset`／`top`… `z-index` `transform` `content` `pointer-events` `clip-path` `filter` 宽高 `margin` `overflow` `transition`／`animation` `mix-blend-mode` 等，不在放行名单里的一律拒。
   - `color: transparent`（和 `-webkit-text-fill-color: transparent`）只许和 `background-clip: text` 写在同一条（渐变字）。
   - 值照第 2 条的受限值认；不许 `url()`（不让风格包从外面拉东西）、不许 `!important`。

4. **校验时机**：装包时查包里的 `styles/*.json`（同第三节）；宿主拼样式表时用同一个函数再挡一道（`tools/style-rules.mjs` 的 `rulesCss`），不合格的规则整条丢掉、记日志；一条里只是某几个选择器不在名单上（宿主换了部件名），只丢那几个，别的照用。

5. **宿主多加的一道**：拼样式表时给每条规则的主体加 `:not(:is(安全部件)):not(:is(安全部件) *)`——规则碰不到安全部件，也碰不到它们里面的东西（「拒绝」按钮、输入框）。安全部件里只吃令牌，令牌过对比度门。

6. **不做受限规则的宿主**：不认 `rules`、`tagline`、`translucent`、`group`、`swatch` 就忽略（同 `family`），只用令牌那一部分；`format` 认不得 1.1 的老版本整份拒，不会装半套。

## 七、只有一家才有的规定

### Solbit

- **令牌表**：本目录的 `theme-tokens.json`。
- **部件名单**：本目录的 `style-parts-1.json`（能写规则的类名、元素名，`styleTokens`，安全部件 `safety`）。由 Solbit 的构建生成，不手改。
- **`family` 的八种质感**：`flat`、`texture`、`elevation`、`soft-shadow`、`glass`、`outline`、`glow`、`pixel`。
- **安全部件**：审批卡 `.approval`、计划待批 `.plan-approval`、提问与审批共用的卡 `.q-panel`、助手被拦 `.asst-blocked`、权限档位 `.perm`／`.perm-list`／`.cmp-perm-own`、审查风险 `.risk`、系统确认框 `.dlg-confirm`、确认框里写后果的那段 `.dlg-consequence`、密钥输入 `.secret-inp` 与 `input[type=password]`、外部 Agent 要登录那张卡 `.agl-card`。
- **装上之后在哪**：「设置 › 外观与风格」。
- 认到 1.1。

### Frey

- 令牌名和 Solbit 的基本一样，多几个自己的（例如 `brand-a`、`skeleton-a`）。
- 不认 `family`；不做受限规则（照第六节第 6 条）。

## 八、改动记录

| 日期 | 改了什么 |
|---|---|
| 2026-11-28 | 第一版：`style-pack/1` |
| 2026-12-13 | 1.1：受限规则 `rules`、令牌里的 `var()`／`calc()`、只做浅色、`tagline`／`translucent`／`group`／`swatch`，两条安全限制和宿主的 `:not()` 那一道（第六节） |
| 2026-12-28 | 搬到这里。规则没有变；写法改成两家宿主通用的，只有一家才有的规定收到第七节。第二节的例子补了 `on-accent`：原来的例子过不了第三节第 4 条的对比度 |
