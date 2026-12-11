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

## 投递视图（Portfolio，不公开）

主页里的第四个视图，**网站上没有任何入口**，只给拿到地址的人看：`…/Mywebsite/portfolio-<数字>/`（会跳到 `index.html#portfolio-<数字>`）。顶栏、左侧栏和 Gallery 完全一样，中间的网格换成一个文档面板，里面是投递用作品集 PDF 的每一页。标题右侧的 “MORE WORK ↗” 去 Gallery 并自动翻成作品封面；面板上方的 All / Architecture / … 会跳到 Pages 对应的类别。

- 放文件：`python scripts/build-portfolio.py --out portfolio-<数字> --portfolio <作品集.pdf>`（需要 PyMuPDF 或 poppler）。脚本把每页渲染成 JPG 放进 `public/portfolio-<数字>/pages/`，把 PDF 复制成下载文件，写出页面清单 `pages.js` 和跳转用的 `index.html`。之后提交并推送到 `main`。另有 `--cv <CV.pdf>`（在作品集前面多放一份 CV）和 `--withhold 7-9`（去掉某些页，原位置显示一行说明）。
- 现在的拷贝：`public/portfolio-463955567/`，全部 28 页，给 Tesla 投递用。要作废这个地址：删掉这个文件夹；要给另一家：换一个数字再生成一份。
- 编码写错时回到主页。主页、Pages、Gallery、About 里都不要加指向它的链接。
- **这个仓库是公开的**：编码只对网站访客有效，翻 GitHub 仓库的人仍然能看到这个文件夹（以及历史提交里的旧版本）。要真正保密，得换成私有仓库或加密。
- 换公司：改 `public/botanical.js` 的 `setView` 里那一处 `'FOR TESLA'`。
- 手机浏览器不能在网页里显示 PDF，所以面板里放的是每一页的图片；点任意一页会在新标签页打开大图，右上角是 PDF 下载。
