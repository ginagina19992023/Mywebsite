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
- 背景场景与城市中的女性机器人来自 Mint 的 CC0 模型（Female Humanoid Robot、Parthenon Temple、Roman Aqueduct、Ancient Ruins、Roman Colosseum、Apartment Tower Block、Art Deco Skyscraper、Futuristic Building、Blue Spruce / Ash / Larch Tree、Mountain Valley Landscape、Mining Haul Truck、Bucket Wheel Excavator、Coal Mine Headframe），由 `scripts/sample-models.cjs` 采样为 `public/model-points.js`；地形扫描线、露天矿坑台地和最后阶段的银河系（平放在矿坑同一轮廓与深度中：旋臂、井底星核、台阶位置的轨道环、星场）为程序生成。
- 重新采样：把上述 GLB 下载到一个文件夹后运行 `node scripts/sample-models.cjs <文件夹>`，再运行 `npm run preview:build`。
- 花的部位入口（自下而上）：种子—建筑，茎—沉浸式，叶—交互，花瓣—游戏，花心—机器人。

## 添加作品

作品列表在 `public/works.js`。每条包含 `category`（architecture / immersive / interaction / games / robotics）、`title`、`subtitle`，以及可选的 `year`、`role`、`summary`、`link`、封面 `cover` 和更多图片 `images`。

1. 把图片放进 `public/works/<项目文件夹>/`（JPG/PNG/WebP，长边约 2000 px 即可）。
2. 填写对应条目，例如 `cover: 'works/urban-oasis/cover.jpg', images: ['works/urban-oasis/plan.jpg']`。
3. 提交并推送到 `main`，GitHub Pages 一两分钟后自动更新。

Gallery 选中某个类别时，每个作品显示自己的封面页；鼠标移上去才出现原拼贴图中对应的模块和粒子效果。单文件 `preview.html` 不内嵌这些图片。

## 投递专页（CV + Portfolio）

`public/portfolio/` 是给投递用的独立页面：先是 CV，再是作品集 PDF 的每一页，滑到底是网站入口和全部项目封面。主页首屏顶部的 `#apply-card`（“FOR TESLA / CV + Portfolio”）链接到它。页面带 `noindex`，不会被搜索引擎收录。

- 换文件：`python scripts/build-portfolio.py --cv <CV.pdf> --portfolio <作品集.pdf>`（需要 PyMuPDF 或 poppler；只给其中一个就只重建那一段）。脚本把每页渲染成 JPG，把 PDF 复制成下载文件，并改写 `portfolio/index.html` 里的页面列表。之后提交并推送到 `main`。
- 换公司：改 `public/index.html` 里 `#apply-card` 的 “FOR TESLA”，以及 `public/portfolio/index.html` 里的两处 “For Tesla”。不投的时候删掉 `#apply-card` 那一行即可。
