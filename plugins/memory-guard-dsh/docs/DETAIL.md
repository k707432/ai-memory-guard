# Memory Guard 记忆

在 DSH 桌面版中添加一个「记忆」面板，用来查看和维护 Memory Guard 的本地记忆。

## 它做什么

- 查看目标、约束、偏好、稳定事实、关键决策、经验、未解问题和任务
- 查看工具索引、最近一次注入、最近一次自动整理
- 导入/导出 JSON 记忆包
- 初始化缺失文件、清空记忆、回滚最近快照

它读取的是本机 DSH 数据目录里的 Memory Guard 项目：

```text
$DSH_HOME/memory-guard/projects/<项目>/
  MEMORY.md
  tasks.yaml
  tools.md
  settings.json
  last-injection.json
  last-extraction.json
  snapshots/
```

## 数据迁移

电脑不会自动同步手机。要显示手机上的内容，先在手机或原来的电脑上生成 JSON 导出包，然后在本插件的「导入导出」页选择它：

```bash
node plugins/memory-guard-dsh/scripts/export-memory.mjs --out memory-guard-export.json
```

导入会先保存快照，再替换 `MEMORY.md`、`tasks.yaml`、`tools.md`。`raw/` 原文和 `snapshots/` 不包含在导出包中，也不会被导入改动。

## 安全

- 接口要求 DSH 登录会话；修改类动作还需要插件页面令牌。
- 导入、清空、回滚都需要确认。
- 清空和导入前保存快照。
- 不调用模型，不保存模型密钥。

## 范围

这是一个查看/管理面板，不含自动注入引擎；也不会逐条编辑记忆或自动同步设备。
