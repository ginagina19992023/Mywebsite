# HANDOVER: Mywebsite (updated 2026-12-09, after the cloud session)

The next session starts in `D:\GitHub\Mywebsite`. The user wants replies in **Chinese**. This file is the full context; delete it when done.

Live: https://ginagina19992023.github.io/Mywebsite/. `main` and `feature/project-pages` are identical and deployed (last site change `ede45e2`). **Pull first**: a cloud session pushed many commits after the old local copy.

## 0. Open tasks, in order

### 0.1 New external drive: portfolio material (main task, DO NOT deploy)
The user plugged in a new hard drive. Read it, pick what is useful for the portfolio/site (renders, project images, videos, PDFs, project texts), copy it into this repo (`public/works/<slug>/`, jpg ≤2400 px, q90), and try adding it: new entries or extra figures in `public/works.js` with real w/h and short English captions.
- Commit only on `feature/project-pages`; **do not merge to `main` and do not push to `main`** (that deploys). Show screenshots first.
- Respect 2.4 (never touch list). Look before copying; skip private/admin material.
- Report what was found, what was added, and what was skipped.

### 0.2 Still waiting on the user
- **Green City Belt hero** (`works/green-belt/hero.jpg`, 1591×1166, upscaled) is blurry; the user is looking for the original render. Check the new drive for it.
- **Quest XR videos** (`com.oculus.browser-2026111x-*.mp4`, ~150 MB each, under `D:/Doc_Castle/04_Exchange/04_研究/毕设_Aalto硕士论文/presentation_2026-11-10/quest_videos/`) are Git LFS pointers locally. The page uses 4K stills instead. Check the new drive for the real files.

### 0.3 Small known issue (not asked yet)
On short windows the fixed About corner flower (`#about-flower`) overlaps the "Core threads" box. Offered a fix; the user has not answered.

## 0b. Done in the cloud session (all live)
- **Interactive VR Loop**: the 4 old flowcharts were replaced by 7 figures from the Focus Work doc: flow-walk, ui-stock, ui-joint, flow-pipeline, flow-timing, flow-riba, flow-iterate (order in works.js, between 05 and stock).
- **About page** (`about.html` / `about.css`, many small appended blocks at the end of about.css; later rules win):
  - first screen: grey-label / ink-value facts ("Practice:", "Location:"), one text size `--ab-size:13px`, a large serif name line `.ab-name` ("Suyang Meng") at the bottom;
  - record headings as large numbered rows (`.ab-head`: grey number, ink title, bold sans); years in sans;
  - `PRESENT` pill after "Exchange at ETH Zurich." (`.ab-now`);
  - **Swiss map** `.ab-map` under the "Not a studio" note (both inside `.ab-right`, a flex column, so they never overlap): black outline, a dot on Zurich, a turning chrome 3D diamond above it (SVG octahedron drawn by an inline script at the end of about.html), caption "CURRENT / ETH ZURICH, SWITZERLAND" centred above, blinking slowly. Shown **only while the portrait is hovered** (always shown on touch). The user rejected: green colour, a flag cross, a flat diamond, and other positions.
  - corner flower is now the live point-cloud lily (`about-flower.js`, needs `lily-points.js` + `botanical-flower.js`), swaying and turning; it links to `index.html#specimen`.
- **Home corner flower** (Pages/Gallery views, `botanical.js`): stays 3D and sways when docked, but does **not** turn (user asked: turning only on About). `#specimen` on arrival starts the flower docked and grows it to the centre.
- **Page transitions** (`theme.css`): cross-document View Transitions, 0.6 s fade; the home portrait (`#about-card .ac-photo`) and the About portrait (`.ab-portrait`) share `view-transition-name: portrait`, so it moves and grows (0.9 s). Chrome/Edge 126+.
- **Dependencies**: `npm audit fix` on package-lock.json (proxy-addr, body-parser, multer, qs); 0 vulnerabilities locally. Only `server.js` uses them; the site is static.
- Pages deploy can fail once; rerun failed jobs (it worked on retry).

## 1. Done in the earlier local session (all live)

- **Head demo** (`works/dual-arm-robotic-bartender/head-demo.html`): transparent background; panels at .5 alpha and collapsed by default (`<body class="nopanels">`). `.wk-embed-page` drops the frame background for embedded .html pages.
- **Compadre** cover is the yellow banner (`works/compadre-and-logi-mat/banner.jpg`).
- **White borders** were trimmed on 61 images, and w/h were updated in works.js / works-images.js. Rule: a row counts as border only if it has ≤1 pixel with min channel <228; ignore trims under 4 px. Never trim UI screenshots.
- **Duplicates** within a project were removed (a figure equal to the cover is filtered in work.js).
- **Gallery** column aligned with Pages: `margin-left:22%` on heading, nav and grid (end of `botanical.css`). Square covers use `object-fit:cover`.
- **Flower** (`#specimen-return`) is centred under the About card. An About-page flower is at `#about-flower` → index.html.
- **Avatar**: `about-card-dots.js` redraws the portrait as a dot matrix in `--ink`; the photo shows on hover; card opacity .3.
- **Turf houses**: a new first world, `turfstead()`, in `botanical-worlds.js`; eras shifted (`eraStarts`, `sceneNames`, ERA 0x/06).
- **Experiment note** at the bottom of the home page: 8.5px/1.25 Courier.
- **Green City Belt**: renamed; figures 01–04 re-rendered from Work Portfolio pp. 45–48.
- **Mutation Field**: figures from Work Portfolio pp. 9–12, including the typology/mutation model study.
- **Tools list**: rows like Recognition. AutoCAD, Revit, Rhino and Grasshopper are in `<em>` (full ink); the rest are muted. The user called a bold condensed caps version "太丑了" ("too ugly").
- **Fingerprint cursor** on the light theme: `#a2978b` (light brown-grey).
- **Interactive VR Loop**, rebuilt:
  - Quest 3 video;
  - 4 XR passthrough stills;
  - 2 desktop recordings (40 s);
  - V2 interface 01/02/05;
  - stock and feasible-space analysis;
  - cover = XR LOOK shot.
  - (flowcharts since replaced, see 0b)

## 2. How to work here

### 2.1 Deploy
Branch `feature/project-pages`. Commit, push, then `git checkout main && git merge --no-edit feature/project-pages && git push`, then switch back. Pages deploy often fails with "No artifacts named github-pages"; run `gh run rerun <id>` after about 30 s.

### 2.2 Local check
- Server: `python -m http.server 8777 --bind 127.0.0.1` in `public/`, run in the background.
- Playwright MCP is usually down, so use the CDP helper. It is in the old session scratchpad and may be gone; rewrite it if needed. It launches Chrome headless with `--remote-debugging-port`, evaluates JS after 5 s, then screenshots.
  ```
  PORT=94xx PROF=<new name> DSF=1 node cdp.mjs <url> out.png '<js>' W H
  ```
  Use a new PORT and PROF each run.
- Tools: Python (PIL, numpy, pymupdf) with `PYTHONUTF8=1`, and `D:/` paths inside code. ffmpeg: `/c/Program Files/AI ExpertMeet/resources/bindings/FFmpeg/ffmpeg -c:v libopenh264`.

### 2.3 User preferences
- Quick, direct action. Don't read large files or PDFs line by line when a targeted step works.
- Quiet, editorial styling that matches the site. Loud fonts and colours get rejected.
- Show the result (a screenshot) for visual changes.

### 2.4 Never copy or touch
- Revit install folder
- `.nc` ocean data
- `.3dmbak` and autosave files
- visa and family-asset material: `D:/Doc_Castle/04_Exchange/03_visa`, `D:/Doc_Castle/03_Affairs/续签`
- the Vterminal notes vault (it holds API keys)
- game project folders (screenshots are fine)

Don't `rm -rf` unresolved paths.

### 2.5 Commit trailer
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: <the current session link>
```
