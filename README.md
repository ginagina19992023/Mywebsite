# Point Cloud Personal Website

## 功能
- 点云风格主页（summary + 个人介绍 + AI 搜索）
- 项目展示支持文字、图片和文件
- 个人 `admin` 编辑台，可编辑主页资料
- AI 输入框可将项目内容自动打包为页面并分类
- 支持上传多文件与图片作为项目素材

## 本地运行
1. 安装依赖：`npm install`
2. 复制环境变量：`.env.example` -> `.env`
3. 按需填写：
   - `OPENAI_API_KEY`（可选，不填则使用 fallback）
   - `OPENAI_MODEL`
   - `ADMIN_TOKEN`
4. 启动：`npm run dev`
5. 访问：
   - 主页：`http://localhost:3000`
   - 编辑台：`http://localhost:3000/admin`

## 数据说明
- 站点数据保存在 `data/site-data.json`
- 上传文件保存在 `uploads/`
- `uploads/` 已在 `.gitignore`，不会被提交

## 离线预览

- 双击 `public/preview.html`。花和 Gallery 手部点云内嵌在页面中，可离线查看。
- 修改 `public/index.html`、`public/botanical.css` 或对应脚本后，运行 `npm run preview:build` 重建单文件。
- 拖动首页画布或在画布聚焦后按方向键推进生命周期。右上角半圆按钮切换主题。
- 花和手的数据分别采样自 Mint 的 [Pink Lily Flower](https://mint.gg/free-3d-models/pink-lily-flower) 与 [Hand Base Mesh](https://mint.gg/free-3d-models/hand-base-mesh)，均为 CC0 1.0。
- 城市中的赛博人形基于 Mint 的 [Female Cyborg Character](https://mint.gg/free-3d-models/female-cyborg-character) 与 Hand Base Mesh 的曲面采样，随拖动执行低机位伸手动作。
