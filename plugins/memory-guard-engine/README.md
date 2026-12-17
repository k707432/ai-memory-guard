# Memory Guard Engine

DSH 引擎层插件（0.4.0）：每轮模型请求前读取 Memory Guard 的记忆文件，按当前问题检索并把记忆包注入运行时上下文；记录注入回执，并可选地在回复后自动整理记忆。

## 行为

- 读取 `~/.dsh/memory-guard/projects/<项目>/MEMORY.md` 和 `tasks.yaml`。
- 默认自动注入；`settings.json` 里 `autoInject: false` 时停止注入。
- 按当前用户消息做关键词/标签检索，最多带 8 条相关记忆；`superseded`、`archived` 条目不会进入注入。
- 每次成功注入后写 `last-injection.json`（供原生“注入记录”面板显示），不修改记忆文件。
- 自动整理默认关闭；`autoExtract: true` 时，在明确提示或每 N 轮结束后调用当前模型做保守抽取。
- 自动整理只写增量，写前快照；写前发现文件被并发修改则放弃写入。旧条目标记 `superseded`，不物理删除。
- 尊重 Agent 预设对运行时上下文的开关；关闭运行时上下文的预设不会收到记忆包。

## 自动整理

设置文件：

```json
{
  "version": 2,
  "autoInject": true,
  "autoExtract": false,
  "extractEveryTurns": 6
}
```

- `autoExtract` 默认 `false`，避免每轮额外调用模型。
- 触发条件：用户消息含“记住 / 以后 / 决定 / 完成 / 卡住”等提示，或到达 `extractEveryTurns` 轮。
- 只抽取明确写出的事实、约束、偏好、决策和已有任务状态；不创建新任务。
- 检测到 `sk-` 密钥、私钥或对话中出现疑似密钥时跳过。
- 整理结果写入 `last-extraction.json`，快照位于 `snapshots/`。

## 与 DSH Go 原生插件的关系

原生插件负责记忆面板、手动插入、清理、自动注入/自动整理开关和“注入记录”面板；本插件负责引擎层的注入、检索、注入回执和可选自动整理。

## 验证

```sh
node --test plugins/memory-guard-engine/test/memory.test.mjs
node --test plugins/memory-guard-engine/test/v04.test.mjs
node eval/run.mjs
```

自动整理测试用 mock 模型验证，不需要网络或 API Key。
