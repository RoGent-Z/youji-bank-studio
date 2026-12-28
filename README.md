# 优绩主义 · 题库工坊（youji-bank-studio）

为 [优绩主义](https://rogent-z.github.io/exam-quiz-hub/) 配套的零后端静态题库转换与配色工坊。

- 在线入口：[https://rogent-z.github.io/youji-bank-studio/](https://rogent-z.github.io/youji-bank-studio/)
- 对应主站：[https://rogent-z.github.io/exam-quiz-hub/](https://rogent-z.github.io/exam-quiz-hub/)

## 核心能力

- **课程元数据与配色预览**：8 套预校准书卷色板 + 自由取色器（实时计算 WCAG 正文/按钮对比度并自动派生暗色模式），右侧实时预览卡片外观。
- **文件解析（零第三方依赖）**：原生支持 `.txt / .md / .csv / .json / .docx`（内置 ZIP + `DecompressionStream` 解压提取正文）；`.pdf` 提示复制文字粘贴（扫描版需先 OCR）。
- **双模式生成（严格 BYOK）**：
  - **API 批量生成**：用户自备 OpenAI 兼容接口（`DeepSeek` / `OpenAI` / `通义千问` / `本地 Ollama` 或任意端点），仅存用户本机（默认不勾选保存 Key），自动按题界切片分批生成并支持失败重试。
  - **免 API 兜底**：一键复制「内置系统提示词 + 本批原文」到任意网页版 AI，粘贴返回的 JSON 合并校验。
- **校验与同源直传**：自动校验缺题干、无效答案、重复题与原文粗估题数差异；点击「发送到优绩主义」写入同源共享 IndexedDB（`youji-shared-banks`）并跳转 `#imported/<key>` 即刻加载（亦支持下载 `.youji-bank.json` 手动导入）。

## 常用命令

```powershell
npm.cmd test
npm.cmd run serve   # http://127.0.0.1:4174/
```

## 当前状态

- 当前版本：[v0.1.0](https://github.com/RoGent-Z/youji-bank-studio/releases/tag/v0.1.0)（版本记录见 [CHANGELOG.md](CHANGELOG.md)）。
