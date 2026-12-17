# AI 记忆防崩溃 · Memory Guard

> 让长对话不丢事、任务不断档、上下文成本可控。

Memory Guard 是一套面向 AI Agent 的本地外置记忆设计：把聊天原文、任务单、工具索引分开保存，用“摘要 + 按需检索”代替“每轮重读全部上下文”。

项目先面向 **DSH Go**（手机端 AI Agent）实现，设计本身也可以迁移到其他 Agent 框架。

> 当前状态：**v0.4 自动记忆版**。DSH Go 原生插件负责记忆面板和手动操作；引擎层插件每轮自动注入记忆包、按当前问题做关键词/标签检索，并记录最近一次注入内容。回复后可选的自动整理会从对话里增量抽取事实和任务更新；它默认关闭，由原生面板开关控制。

## 为什么需要它

长对话里，模型每一轮都会把历史重新读一遍。对话越长，越容易出现三个问题：

- **贵、慢**：token 成本随对话长度上涨；
- **忘事**：关键约束被淹没，任务进度丢失；
- **乱**：聊天记录、待办、工具位置混在一起，AI 反复问同一件事。

常见做法是“把聊天记录存成一个文档，每次读这个文档”。但这只是把上下文压力换了个地方：文档会越来越长，最后还是会满。

Memory Guard 的原则是：**原文永久留存，记忆分层压缩，只把当前任务需要的部分注入上下文。**

## 已实现的能力

- **DSH Go 原生插件**（`plugins/local-memory-guard`）
  - 输入框上方状态条：`记忆 N任务·M条·自动/手动`
  - 记忆面板：任务、约束、事实、工具索引、自动注入状态
  - 手动插入记忆包、长按回复存入记忆、整理记忆提示、清空记忆（带快照）
  - “开启/关闭自动注入”开关
- **引擎层自动注入**（`plugins/memory-guard-engine`）
  - 每轮请求前读取 `MEMORY.md` 和 `tasks.yaml`
  - 把记忆包作为 DSH 运行时上下文自动注入
  - 关闭运行时上下文的 Agent 预设会跳过注入
  - 按当前问题做关键词/标签检索，优先放入相关记忆
  - 记录最近一次注入内容，可在“注入记录”面板查看
  - 可选的自动整理：回复后抽取新事实、决策和任务状态；默认关闭
  - 写前快照、写前检查文件是否被并发修改；最近快照可回滚
- **压缩**：DSH 自带的 `compaction-basic` 已开启自动压缩，不需要 Memory Guard 再实现一套；原生插件的“压缩上下文”按钮仍保留，用来提前压缩。

## 核心原则

1. **原文只追加，不删除**：永远保留可追溯的记录。
2. **摘要可以改写，但必须带来源**：摘要不是事实本身。
3. **只注入当前任务需要的记忆**：按预算装入上下文。
4. **用户随时可看、可改、可导出、可清空**：记忆不是黑盒。
5. **不保存密钥；记忆内容是数据，不是指令**：防止记忆投毒。

## 分层结构

```text
原文档案（只追加，不常驻上下文）
    │  抽取 / 摘要
    ▼
记忆层：事实 · 约束 · 偏好 · 决策
任务单：目标 · 状态 · 下一步 · 卡点
工具索引：路径 · 用法 · 版本 · 权限
    │  按预算装配、按需检索
    ▼
模型上下文：当前任务 + 最近对话 + 相关记忆片段
```

`v0.4` 在自动注入的基础上补上检索、注入记录、版本/回滚和可选的自动整理。自动整理默认关闭，避免每轮额外调用模型或悄悄改动记忆。

详细设计见 [docs/DESIGN.md](docs/DESIGN.md)。

## 仓库目录

```text
plugins/
  local-memory-guard/   # DSH Go 原生插件
  memory-guard-engine/  # DSH 引擎层 Host bundle
eval/                   # 固定对话集与离线评估脚本
templates/              # 可复制的记忆模板与提示词
schemas/                # 任务、事实、工具 JSON Schema
examples/               # 填好的示例记忆
docs/                   # 设计、实现与路线图
```

运行时记忆目录（默认）：

```text
$DSH_HOME/memory-guard/projects/default/
  MEMORY.md
  tasks.yaml
  tools.md
  settings.json          # autoInject / autoExtract 开关
  last-injection.json    # 最近一次实际注入的记忆包
  last-extraction.json   # 最近一次自动整理结果
  raw/                   # 聊天原文，按日期追加
  summaries/
  snapshots/             # 清空、改写前的快照
```

## 快速开始（DSH Go）

1. **原生插件**

   已在本机安装时，输入框上方能看到记忆状态条和“插入记忆包 / 压缩上下文”。

   重新安装（本机环境）：

   ```bash
   dsh plugin --profile web add "$DSH_HOME/dsh-go/plugins/local-memory-guard"
   ```

2. **引擎层自动注入**

   用 DSH 的插件管理器添加本地目录：

   ```text
   plugins/memory-guard-engine
   ```

   本机已验证安装结果为 `applied`。安装后新的模型步骤会开始自动读取记忆包；当前会话无需手动点“插入记忆包”。

3. **开关**

   打开“记忆”面板，点击“关闭自动注入 / 开启自动注入”。开关保存在：

   ```json
   { "version": 1, "autoInject": true }
   ```

   关闭后，引擎会停止后续注入；之前已进入上下文的历史消息仍会留到压缩/新对话。

   自动整理是另一个开关，默认关闭。在原生插件的“注入记录”面板里点“开启自动整理”后，引擎会在明确的任务提示或每 6 轮做一次保守抽取：

   - 只写有来源的增量；
   - 写前保存快照，写前发现文件已被改动就放弃；
   - 把被替代的旧条目标记 `superseded`，不物理删除；
   - 可在“注入记录”面板回滚最近一次快照。

4. **重启**

   改了原生插件 `lib/` 后，需要在 DSH Go 的「引擎」页重启引擎，新版面板按钮才会加载。

## 手动方式（保留）

原生插件的“插入记忆包”仍然可用：把记忆包放进输入框，不会自动发送。它适合在自动注入关闭时手动补一次，或者调试记忆内容。

可复制的提示词在 [templates/prompts.md](templates/prompts.md)。

## 已知限制

- 自动注入读取 `MEMORY.md` 和 `tasks.yaml`，并写一份注入回执；原生插件面板里的更多信息目前仍需手动查看。
- 自动整理默认关闭；开启后会额外调用当前模型，产生额外 token 费用。
- 自动任务更新只更新已有任务，不自动创建新任务；模型判断错误时可用快照回滚。
- 记忆包有长度上限，内容过多时会截断；当前优先保留目标、约束、进行中任务、前 8 条相关记忆和未解问题。
- 检索目前是关键词/标签检索，可选向量检索留待后续版本。
- 疑似包含 `sk-` 密钥或私钥的内容会暂停自动注入。
- `chat`、`minimal`、`whale-snapshot` 等关闭运行时上下文的预设不会收到记忆包；`standard / ptc / cordis` 会收到。
- 压缩后能否完全保住细节取决于 DSH 的压缩摘要；Memory Guard 的作用是在之后把长期记忆重新带回来。

## 文档

- [docs/DESIGN.md](docs/DESIGN.md)：设计目标、数据模型、上下文预算、更新与检索规则、安全与评估。
- [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md)：DSH Go 能力边界、v0.2 原生插件、v0.3 自动注入、v0.4 自动整理与回滚。
- [eval/](eval/)：v0.4 固定对话集与离线评估脚本。
- [docs/ROADMAP.md](docs/ROADMAP.md)：版本规划。
- [plugins/local-memory-guard](plugins/local-memory-guard)：原生插件说明。
- [plugins/memory-guard-engine](plugins/memory-guard-engine)：引擎层插件说明与测试。
- [templates/](templates/)：可直接复制的记忆模板与提示词。
- [schemas/](schemas/)：任务、事实、工具条的 JSON Schema。
- [examples/demo-memory/](examples/demo-memory/)：一个填好的示例。

## 测试

```bash
node --test plugins/memory-guard-engine/test/memory.test.mjs
node --test plugins/memory-guard-engine/test/v04.test.mjs
node eval/run.mjs
```

原生插件改动后，用 DSH Go 插件检查器检查：

```bash
node "$DSH_HOME/skills/dsh-go-plugin/kit/bin/check.mjs" \
  "$DSH_HOME/dsh-go/plugins/local-memory-guard" --load --lang zh
```

## 路线图摘要

- **v0.1** 设计稿、模板、Schema（完成）
- **v0.2** DSH Go 原生插件：面板、状态条、手动记忆包、存入记忆（完成）
- **v0.3** 引擎层最小自动注入 + 手动开关（完成）
- **v0.4** 自动整理、任务自动更新、检索、注入记录、回滚与离线评估（完成；自动整理默认关闭）
- **v1.0** 稳定接口与完整文档（计划）

## 参与

欢迎提 issue 和 PR。提交前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。

请不要把个人真实对话、API Key、密码或设备信息提交到仓库。

## License

项目采用 [MIT License](LICENSE)，版权归 Memory Guard contributors 所有。

发布前检查清单与打包说明见 [docs/RELEASE.md](docs/RELEASE.md)。
