# 官方市场的源码（开源的这一半）

> Source of the packages in the official market that are open: apps, plugins, skills, connectors (MCP servers) and style packs for Frey and Solbit. Each package carries its own license in its own folder.

放的是官方市场里的东西的源码：应用、插件、技能、连接器（MCP 服务）、风格包。每一样是一个能单独发布的包。这一半是公开的；不公开的在私有的姊妹仓里，目录规矩一样。

## 一眼

```
frey/        Frey 这边做的
  apps/
  plugins/
  skills/
  mcp/
  styles/
  examples/
  _shared/
solbit/      Solbit 这边做的（下面一样）
protocol/    两家都照办的包的格式（现在有风格包的）
docs/        这个仓库自己的规矩
templates/   新包的骨架
tools/       两个检查
PACKAGES.md  现在有哪些包
```

## 找东西去哪

| 想知道 | 看 |
|---|---|
| 开工前要守什么（AI 先读这一份） | `AGENTS.md` |
| 一样东西该放哪个目录 | `docs/layout.md` |
| 该放这个仓还是另一个 | `docs/open-or-private.md` |
| 怎么发布 | `docs/release.md` |
| 现在有哪些包 | `PACKAGES.md` |
| 风格包该怎么写、怎么校验 | `protocol/style/README.md` |

## 许可证

每个包的许可证在它自己目录的 `LICENSE` 里，各不相同。根上这几份说明、`protocol/` 和 `tools/` 下的脚本用 MIT 许可证，见 `LICENSE`。
