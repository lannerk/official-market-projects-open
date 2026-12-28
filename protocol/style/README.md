# 风格包的格式

风格包是市场里的一种包：一套颜色、字、圆角这类取值，装上以后在宿主里多一种可以选的风格。这个目录是它的**格式说明**和**校验用的函数**，做风格包的人和做宿主的人都照这一份。

| 文件 | 是什么 |
|---|---|
| `style-pack-1.md` | 格式说明。`style-pack/1` 和 `style-pack/1.1` |
| `theme-tokens.json` | Solbit 宿主的令牌表：有哪些令牌、每个归哪一类、缺省值 |
| `style-parts-1.json` | Solbit 宿主的部件名单：1.1 的规则能写哪些部件，哪些是碰不得的安全部件 |
| `tools/style-pack.mjs` | 校验一份风格文件：`validateStylePack(doc, { themeTokens })` |
| `tools/style-rules.mjs` | 1.1 的受限值和受限规则；宿主拼样式表用的 `rulesCss` |
| `tools/contrast.mjs` | 颜色解析和对比度 |
| `tools/selftest.mjs` | 自测：`node protocol/style/tools/selftest.mjs` |

## 版本

- `format` 的值（`style-pack/1`、`style-pack/1.1`）是装出去的包认的，**不改**。
- 下一个次版本在这一份上接着写。定稿以前，市场里的包不要写比 1.1 高的版本：只认到 1.1 的宿主会整份拒。

## 用校验函数

要 Node.js 22 或更新的。三个 `.mjs` 和两个 `.json` 的相对位置不要动；整个目录拷走就能用，不依赖别的东西。

```js
import { validateStylePack } from './tools/style-pack.mjs'
import themeTokens from './theme-tokens.json' with { type: 'json' }

const { errors, warnings, unknown } = validateStylePack(doc, { themeTokens })
// errors 是空的才算过；unknown 是这个宿主不认识、不生效的令牌名
```

## 许可证

这个目录和根上的说明、`tools/` 下的脚本一样，用 MIT 许可证，见根上的 `LICENSE`。
