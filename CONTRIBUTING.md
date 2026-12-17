# Contributing

感谢愿意改进 Memory Guard。

## 提交之前

- 这是设计先行的项目。修改数据模型、文件格式或注入规则时，请先开 issue 说明动机和兼容性影响。
- 提交示例时，使用虚构数据；不要包含真实聊天记录、账号、API Key、密码、设备路径或个人信息。
- 一个新字段或新文件格式，请同步更新：
  - `docs/DESIGN.md`
  - 对应的 `schemas/*.json`
  - `templates/`
  - 必要时更新 `examples/demo-memory/`

## 代码风格

- 文档用简体中文；变量名和字段名用英文。
- 优先保持文件对人类可读，程序可解析。
- 安全相关的操作必须默认保守：先备份、再确认、不自动删除。

## 提交信息

建议格式：

```text
docs: 补充任务单字段
feat(plugin): 增加记忆状态条
fix: 修正摘要来源丢失
```

## License

项目采用 MIT License。提交 PR 即表示你同意按 MIT License 发布所提交的内容。请在贡献前确认你拥有所提交内容的权利。
