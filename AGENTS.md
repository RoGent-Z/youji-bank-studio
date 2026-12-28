# AGENTS.md — 优绩主义 · 题库工坊（youji-bank-studio）

- 本仓库是 `RoGent-Z/exam-quiz-hub`（优绩主义）的**独立配套前端工具**，同样部署在 `https://rogent-z.github.io/youji-bank-studio/`，与主站共享同源 IndexedDB（库名 `youji-shared-banks`，表名 `banks`）。
- **绝对禁止**在仓库源码或默认配置中写入任何开发者的 API Key；所有 API 调用仅限用户自备（BYOK），且必须保留「免 API 一键复制提示词」兜底模式。
- 严格遵循 `youji-bank-v1` 协议，字段校验逻辑须与 `Project_08_exam-quiz-hub/public/shared/bank-store.js` 保持一致。
- 保持纯静态零构建部署（`public/`），无外部 CDN、无阴影/渐变/发光/`999px` 胶囊圆角/装饰 emoji。
- 测试命令：`npm.cmd test`（Windows PowerShell 5.1）。
