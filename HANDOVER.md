# HANDOVER: Mywebsite (2026-12-08)

The next session starts in `D:\GitHub\Mywebsite`; the USB connection was unstable. This file is the full context. Delete it when you are done with it.

## 1. Current state

Branch `feature/project-pages`, merged with `origin/main` (the other session's visual changes: galaxy scene, Pages parallax, fixed lily). Pushed to `origin/feature/project-pages` and `origin/main`; main deploys to GitHub Pages: https://ginagina19992023.github.io/Mywebsite/

Done:
- **Project pages**: `public/work.html?w=<slug>` + `work.js` + `work.css`. Style follows the user's references (Inner Echo / Wentape studio sites):
  - layout: title | facts | description, then an asymmetric image pair, then ruled rows and a numbered process
  - images: "Index of images" with a lightbox; inline video loops (an image entry with `video:` and a `src:` poster)
  - colour: one per-project `theme.accent`
  - category variants at the end of `work.css` (games / robotics / ...)
- **About**: `about.html` + `about.css` + `about.js`.
  - first screen: centred small black-and-white portrait (`img/portrait-bw.jpg`, colour on hover), two mono callout boxes with leader lines (references: Sutéra / Courtney Weimer)
  - statement: uppercase with a blurred ghost echo behind it
  - record: ruled index rows of studies, experience, recognition and tools, plus the index of all projects
- **Header name**: clicking "SUYANG MENG" now opens About on every page (`#home` is now `<a href="about.html">`).
- **Gallery grid**: sizes itself to the number of projects. `side = max(3, ceil(sqrt(N)))` in `botanical.js build()`; the hand collage and `gallery-hand.js` (point cloud on hover) split by `side`; blank cells fill to side² ("/ OPEN"). 22 projects gives 5×5.
- **Hover particles**: fixed. The cause was `bind(card,index,side)` shadowing the outer `side` (TDZ error). It is renamed `grid`.
- **Deep links**: `index.html#gallery` / `#pages` open those views. The code must stay **inside** the IIFE in botanical.js.
- **Fingerprint cursor**: `fingerprint-cursor.js` on all three pages. A fingertip-print of dots follows the mouse and sheds particles as it moves. It is off on touch devices and with reduced motion.
- **works.js**: 22 projects.
  - Veggie Vengeance removed (user's request).
  - Theta added (games; images from itch.io).
  - Robotics replaced by **Robomates** (slug `dual-arm-robotic-bartender` kept). Its material is in `works/dual-arm-robotic-bartender/`:
    - images: PPT images `r01–r11`, cover
    - 5 mp4 videos, each with a jpg poster
    - interactive 3D head demo `head-demo.html` (self-contained three.js, no network calls)

## 2. User feedback not yet fully done

1. "有点丑" / "首图都不太行" ("a bit ugly" / "the lead images don't work"). The project pages were redone in the reference style. The user has not yet seen the new version. **Ask first** whether it is right now, and which project's lead image is still wrong.
   - Lead images come from crops of portfolio pages (`scripts/prepare-work-images.py`, `SPEC` dict). Some still show the title layout of a portfolio page (e.g. Grounds Creeper 01 has the text "04 The Grounds Creeper"). Re-crop to the drawing or render itself, or set `cover` to a better figure.
   - On the project page the small image in the pair is the **last** figure (`pick = figures.length - 1`).
2. Interaction projects (SkiSole, Gesture Gloves, Compadre) show "Case study being assembled" on Pages cards. That card text now uses `status`; check these three on the Pages view.
3. Old `public/works/dual-arm-robotic-bartender/01–06.jpg` (from the portfolio) are no longer referenced. They can be deleted.
4. Not yet checked on a phone width (<900px) or in dark mode for every page: the about callouts, the video wall, and the 5×5 gallery on mobile.

## 3. How to run and check

```powershell
cd D:\GitHub\Mywebsite\public
python -m http.server 8777 --bind 127.0.0.1
# http://127.0.0.1:8777/index.html#gallery
# http://127.0.0.1:8777/work.html?w=the-grounds-creeper
# http://127.0.0.1:8777/about.html
```
Add `?v=N` to bypass the cache. Expect one console error: `/api/site-data` 404. It comes from the old server.js admin flow and is harmless on Pages.

Regenerating the images: `python scripts/prepare-work-images.py <vogt_pages_dir> <arch_pages_dir> <exchange_docs_dir>`. It expects page renders as `pNN.jpg` (VOGT portfolio, 1800w) and `aNN.jpg` (Architecture 2026 portfolio, 1500w). They were in a temp scratchpad that may be gone. Re-render them from:
- `D:\Document\求职_Tesla柏林设施布局实习\02_作品集\` (Architecture_2026_Portfolio.pdf and the VOGT PDF)

with PyMuPDF (`page.get_pixmap(dpi=…)`). The script writes `public/works/<slug>/` and `public/works-images.js`. Hand-written `images:` in works.js (Theta, Robomates) take priority over it.

## 4. Data rules

- `works.js` entry fields: slug, category (architecture / immersive / interaction / games / robotics), title, subtitle, year, role, context, status, tools[], summary[], contribution[], highlights[{n,label}], process[{h,t}], cover, images[{src,w,h,caption, video?}], links[{label,url}], theme{accent,tint}.
- Only claims the user has confirmed. No phone number, no visa or family material, nothing from `D:\Doc_Castle\04_Exchange\03_visa`, `01_邮件归档`, `02_官方文件`.
- Unconfirmed items to verify with the user:
  - Theta: exact scope of "interior architecture design"
  - Robomates: the user's own role. Written as head and gripper design plus system development; the PPT credits the head Lico and the finger to the team.
  - Green Belt and Compadre roles
  - Tencent dates (the two old CVs conflict)

## 5. Tesla application (`D:\Document\求职_Tesla柏林设施布局实习\`)

- `01_简历CV\Suyang_Meng_CV_Tesla_Facility_Layout.docx/pdf`: 1 page. AutoCAD is not claimed until confirmed.
- `07_求职信\Cover_Letter_…docx/pdf`: fill the `[PLACEHOLDER]` items: start date and duration, enrolment status, German level.
- `02_作品集\Suyang_Meng_Portfolio_Tesla_Facility_Layout.pdf`: layout and plan projects first. Divider pages still carry the old numbers.
- `00_待你确认清单.md`: the open questions.

### Preparation plan (short term)

1. **This week**
   - Confirm the open questions (AutoCAD, languages, ETH courses, Tencent dates, whether the 37.6% nesting figure can be published, phone number), then fill the CV and letter placeholders and export the PDFs.
   - Renumber the portfolio dividers.
   - Apply with CV + letter + portfolio (≤10 MB).
2. **Website, before applying**
   - Fix the lead images the user dislikes.
   - Add a "Facility layout" reading path: Grounds Creeper (linear layout and infrastructure), Green Belt (BIM / Revit), Townhub (plan organisation), SO-101 (robot cell).
   - Write the Green Belt role.
   - Add real screenshots for SkiSole, LIMBOOL and Mokki.
3. **New content you can make in 1–2 weeks**, all strong evidence for a facility-layout role:
   - a factory-cell layout study redrawn in Revit or AutoCAD (equipment blocks, aisles, clearances, material flow arrows), one sheet
   - a circulation and material-flow diagram of the Robomates bar station (arm reach envelopes, cup and bottle positions, guest zone)
   - a short Revit family or a DWG standards sheet (layers, blocks) to show drawing discipline
4. **Interview**
   - Prepare a 2-minute walk-through each of Grounds Creeper (layout and infrastructure as one system) and Robomates (working remotely across 7,000 km, data quality over code: 0/14 → 6/6).
   - Read about Tesla Grünheide: Giga Berlin, its layout and logistics, Revit/AutoCAD workflows, and German building-code basics (Arbeitsstättenverordnung, escape routes).
   - Prepare questions about the team's BIM workflow.
