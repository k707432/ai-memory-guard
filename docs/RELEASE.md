# 发布说明

当前版本：**v0.4.0**  
许可证：**MIT**（见仓库根目录 `LICENSE`）  
状态：**已发布到 GitHub**

- 仓库：<https://github.com/k707432/ai-memory-guard>
- 发布页：<https://github.com/k707432/ai-memory-guard/releases/tag/v0.4.0>

## 本版内容

- DSH Go 原生插件：记忆面板、注入记录、手动插入、存入记忆和自动整理开关。
- 引擎层插件：每轮自动注入、关键词/标签检索、注入回执，以及默认关闭的自动整理。
- 自动整理写前快照、写前哈希检查；旧条目标记 `superseded`，支持回滚最近快照。
- 19 项引擎单元测试与 6 项离线评估。

完整变更见 [CHANGELOG.md](../CHANGELOG.md)。

## 发布前检查

在仓库根目录执行：

```bash
npm --prefix plugins/memory-guard-engine test
node eval/run.mjs
```

原生插件改动后，再执行：

```bash
node "$DSH_HOME/skills/dsh-go-plugin/kit/bin/check.mjs" \
  "$DSH_HOME/dsh-go/plugins/local-memory-guard" --load --lang zh
```

确认输出：

- 引擎测试 19 项全部通过；
- 离线评估 6 项全部通过；
- 插件检查器没有错误；
- 仓库中没有真实对话、API Key、密码或设备信息。

## 发布包

发布包只包含源码、文档、示例和测试，不包含：

- `.git/`、`node_modules/`
- 用户自己的记忆目录 `memory/`
- 真实聊天原文、`settings.json`、注入记录或快照

本机生成的包放在 `/sdcard/Download/DSH-Go/`，文件名以 `Memory-Guard-v0.4.0` 开头。

## GitHub 发布（已执行）

1. 已确认 GitHub 账号、仓库名和公开范围。
2. 已在仓库根目录初始化 Git，提交当前文件。
3. 已创建 `v0.4.0` 标签，推送仓库。
4. 已创建 GitHub Release，附上发布包和校验和。

上传和使用写操作前，需要用户逐项确认；不要自动执行。
