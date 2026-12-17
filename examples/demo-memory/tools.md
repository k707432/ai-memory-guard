# 工具与产物索引

> 示例：只记录位置、用法和注意事项；不保存密钥。

## dsh-go 插件检查器

- 位置：`$DSH_HOME/skills/dsh-go-plugin/kit/bin/check.mjs`
- 用途：检查插件清单、加载 lib/index.js、验证视图预算
- 输入 / 输出：插件目录 → 检查报告
- 常用命令：`node "$DSH_HOME/skills/dsh-go-plugin/kit/bin/check.mjs" "$P" --load`
- 权限 / 依赖：本机 Node，目标主机
- 版本：随技能（dsh-go-plugin）更新
- 注意事项：先在目标环境验证 `--load`，通过不等于整个宿主兼容
- 最近使用：未使用

## 设计文档

- 位置：`docs/DESIGN.md`
- 用途：数据模型、预算、更新与检索规则
- 关联任务：T-001、T-002

## 提示词模板

- 位置：`templates/prompts.md`
- 用途：读取记忆、任务边界更新、整理增量 JSON
- 关联任务：T-002

## 密钥引用（示例）

- `DEEPSEEK_API_KEY`：由用户环境提供，本目录不保存值。
