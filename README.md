# API Key UI

API Key 前端管理插件，适用于 FastAPI Best Architecture 的 Vben Admin Antd 工程。

## 功能

- API Key 列表分页与名称搜索
- 新增 / 编辑 API Key
- 快捷启用 / 停用
- 掩码展示与复制令牌
- 有效期设置与快捷预设
- 权限范围配置：API 接口（按分组/关键字筛选的多选）与 MCP 服务（按服务/工具勾选，未返回工具清单时可手动输入工具名）白名单
- 使用日志抽屉：支持全局（工具栏「使用日志」）与单 Key（行内「日志」）查看，按类型、结果、关键字筛选与分页
- 列表展示权限范围摘要、调用次数与最近使用时间

## 使用说明

将本仓库中的所有文件拷贝到前端工程插件目录中，例如：

`apps/web-antdv-next/src/plugins/api_key_ui`

该插件依赖后端 `api_key` 插件提供接口能力。

## 配套后端版本

权限范围与使用日志功能依赖后端 `api_key` 插件新增接口：

- `GET /api/v1/sys/api-keys/scope-options`
- `GET /api/v1/sys/api-keys/logs`

并依赖 `CreateApiKeyParam` / `UpdateApiKeyParam` / `GetApiKeyDetail` 支持 `scope_mode`、`api_scope`、`mcp_scope`、`call_count`、`last_used_time` 字段（详见配套后端 PR）。

## 联系方式

- GitHub: [yzbf-lin](https://github.com/yzbf-lin)

## 参考

- 插件开发文档：[fba plugin dev](https://fastapi-practices.github.io/fastapi_best_architecture_docs/plugin/dev.html)
- 插件分享文档：[fba plugin share](https://fastapi-practices.github.io/fastapi_best_architecture_docs/plugin/share.html)
