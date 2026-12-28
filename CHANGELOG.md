# 版本记录

## v0.1.1 — 2026-12-28

- 与优绩主义完全对齐基础设计系统：`1240px` 三列网格顶栏（`60px` 高、`28px` 边距、`18px` 间距、`scrollbar-gutter: stable both-edges`）、Logo 尺寸与左边缘像素对齐（保留红/青/靛三本书拓展意象，统一 `7×27px`、`gap: 4px`、`23px` 衬线字）、居中下划线导航栏、右上角同步改为全屏 + 明暗 SVG 图标按钮并共享同源主题键 `exam-quiz:theme:v1`。
- 统一暖炭纸面配色、圆角与间距令牌及 `28px` 卡片内边距，预览卡片补齐半圆仪表弧并拉高至 `68px` 竖向掌握条。
- 修复 `[hidden]` 被 `.custom-color-row { display: flex }` 覆盖导致自定义取色栏常驻显示的缺陷。

## v0.1.0 — 2026-12-28

- 初版上线：`youji-bank-v1` 协议校验、8 套书卷色板与自定义 WCAG 取色预览、原生 `.txt/.md/.csv/.json/.docx` 解析、BYOK API 分批生成 + 免 API 提示词兜底双模式、同源 IndexedDB 直传至优绩主义与 `.youji-bank.json` 下载导出。
