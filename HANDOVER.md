# HANDOVER: Mywebsite (2026-12-09)

The next session starts in `D:\GitHub\Mywebsite`. The user wants replies in **Chinese**. This file is the full context; delete it when done.

Live: https://ginagina19992023.github.io/Mywebsite/. Last deployed commit: `7aeb2f6` (deploy succeeded). The working tree is clean, so everything below "Done" is live.

## 0. Open tasks, in order

### 0.1 Interactive VR Loop: replace the old flowcharts (started, nothing changed yet)

The user said the 4 flowcharts now on the page are old: `flow-loop`, `flow-material`, `flow-space`, `flow-compare` in `public/works/interactive-vr-loop/`. Use the new figures from the claude.ai doc "Focus Work — One Page":
- slug `a3de4ade-09ba-4da9-8309-af876493d13e`
- link https://claude.ai/artifact/MEe5XzzjeMfTYB7aRmff5F

Fetch each with `mcp__claude-artifacts__read_asset(slug, id, max_bytes=4194304)`. The tool saves a png under the scratchpad (`.../scratchpad/artifact-files/<slug>/<id>.png`); that folder may be gone after a restart, so fetch again.

| new file | asset id | what it shows |
|---|---|---|
| flow-walk | ff55efb065ff489278d2e7c4df57625c | XR walk-through: Enter, Stock, Design, Adjust, Fabrication, Assembly; darker = revisited more |
| flow-pipeline | 293d09e4db5629b4f1e7fa561b691881 | Goal B: 8,910 candidates → 55, then stock assigned; XR 1–4 review points |
| flow-timing | bdda50db2b48baf9f7d2cce8c5df6745 | Stock arrives early / midway / late: what tool and interface must do |
| flow-riba | 75a44aeecda055b88093434c46f0c0b4 | How stock timing shifts RIBA tasks (3133×3145) |
| flow-iterate | 859dff0acea7700c4e06a4a9ea2cbbbb | Where the tool iterates, recomputes, keeps (3133×3271) |
| ui-joint | 12f58fc47726bbcad345119f9e823846 | Unity: joint copy, old and new cuts marked (1280×800) |
| ui-stock | ee13625c39e4efc266d85077a16a72e5 | Unity: "Stock that fits" + Selection panels |

Steps:
1. Save each as jpg, at most 2400 px wide, quality 90.
2. Delete the 4 old `flow-*.jpg`.
3. In `public/works.js`, entry `interactive-vr-loop`, replace the 4 old flow items with these, with real w/h and short English captions. Keep everything else in this order: v1 video, xr-look/beam/shade/saw, rec-walk, rec-search, 01 (latest V2 interface), 02, 05, stock, feasible.

Do not trim white borders on UI screenshots. The flow-walk figure says "schematic scenes generated with Figma AI"; keep that in its caption.

**The user rejected the last tool call (the conversion command) without saying why.** Confirm the figure choice with them before running it, e.g. whether they want all 7 or only the flowcharts.

### 0.2 About page: "present" marker

In the About record, "Exchange at ETH Zurich." at the end of the Aalto studies row (`public/about.html` line ~50, row "2024–now") needs a "present" marker, since it is ongoing. Make it small, in the page's own mono/ink style (for example `· present` in `--muted`, or a small outlined tag). The user dislikes loud styling (see 2.3).

### 0.3 About page: typography after the reference

The user sent a reference: a photographer site, "Cristina Gómez" (an image only, no link). The user said "学习她在字体上的差异优化个人页", i.e. learn from its type contrasts. What it does:
- large, light **serif display name** at the bottom of the first screen;
- everything else in a small, bold grotesk at one size;
- label/value pairs: label in grey, value in black, e.g. "Location: / Andalusia, Spain (3:32 PM)", and "Theme: Light Mode, **Dark Mode**" with the active option in black;
- numbered menu rows `01 Index ↗` between thin rules; the current row greyed.

Apply this to `about.html` / `about.css`:
- one serif display line for the name;
- grey-label / ink-value pairs in the facts;
- fewer sizes overall.

Keep the existing record rows (studies, experience, recognition, tools). Show a screenshot before deploying.

### 0.4 Still waiting on the user
- **Green City Belt hero** (`works/green-belt/hero.jpg`, 1591×1166, upscaled) is blurry. The user is looking for the original render ("我再找找"). No better source was found in the PDFs or on the D: and E: drives.
- **Quest XR videos**: the in-headset recordings (`com.oculus.browser-2026111x-*.mp4`, about 150 MB each, under `D:/Doc_Castle/04_Exchange/04_研究/毕设_Aalto硕士论文/presentation_2026-11-10/quest_videos/`) are Git LFS pointers locally and `git lfs pull` fetched nothing. The page uses the 4K stills (xr-look/beam/shade/saw) instead. Ask the user for the videos if they want motion.
- The turf-house era (ERA 01/06) was only checked in a Node render, not in a live browser.

## 1. Done this session (all live)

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
  - The 4 flowcharts are the old ones (see 0.1).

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
Claude-Session: https://claude.ai/code/session_0142gawLBVB4ujGVQjQ6BExh
```
