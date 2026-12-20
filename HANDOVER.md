# HANDOVER: Mywebsite (2026-12-20)

The user wants replies in **Chinese**, short and direct, no flattery. This file is the full context for the next session.

Live: https://ginagina19992023.github.io/Mywebsite/. Last deployed commit: `b8e8b43`. Working tree clean; dev branch `claude/ecstatic-ride-4wivvx` = `main`.

## 0. Open tasks, in order

### 0.1 BDM portfolio: redraw the robot "whole loop" page (not live)
Coded link `portfolio-999310425` (Tesla Building Design Management, Giga Berlin) is live with **51 pages, without the loop page**. Two versions were rejected ("这不行", then "不行"):
- v1: dense, jargon, a safety incident, failure framing;
- v2: racetrack diagram with A–F markers.

The user asked to follow how such flowcharts are usually drawn. Plan: a left-to-right pipeline (record → upload → training → trials → status), **one real screenshot per stage**, a single loop arrow back, little text, no failure framing. Show it before it goes live.

The build uses `NOLOOP=1` (in `robot_pages.py`) until a new page is approved. Scripts are in the Exchange repo: `04_研究/Focuswork/作品集配图_Tesla_2026-12-11/grounds_creeper_pages/` (`loop_page.py` = v2, `loop_page_v1.py`, `robot_pages.py` with NOLOOP).

### 0.2 Unanswered: one robot claim
The robot page in the portfolio and the robot bullet in the CV say the joint and visual inputs were "rebalanced". The user has not said whether this claim should stay or be replaced. Ask before changing either.

### 0.3 Turs da Terra, waiting on the user
- **Film** (`film.mp4`, figure 01) is the WhatsApp copy, 848×480. Ask for the original.
- **Model photo** (`model.jpg`) is a screenshot of a video frame (1206 px), black and white, uncut, with the surroundings softly faded. No original photo was found in Exchange or Google Drive. The user approved this one. The user rejected a cut-out version (holes in the middle, soft edges); do not cut out again.
- **Scale "1:5"** in the model caption is inferred from the existing "Me with the 1:5 test" caption. Not confirmed.
- **Site section**: only Section A 1:50 exists (`section.jpg`, already on the page). The user has not named another file.

### 0.4 Older items, probably still open
- Green City Belt hero is blurry; the user was looking for the original render.
- Quest XR headset videos: Git LFS pointers locally, never fetched.

## 1. Done since 2026-12-09 (all live)

- **About page and Interactive VR Loop** (handover 2026-12-09, 0.1–0.3): done in `732af41`.
- **Coded portfolio links** (unlisted, noindex; never linked from the home page, see 2.4):

| folder | for | pages |
|---|---|---|
| `portfolio-463955567` | Tesla, the first application (Layout). **NEVER TOUCH.** | 37 |
| `portfolio-999310425` | Tesla Building Design Management, Giga Berlin (was the Austin Design Studio link until `516360c`) | 51 |
| `portfolio-979678329` | architecture practices, first version (40 pages) | 40 |
| `portfolio-269740920` | architecture practices, studio work first | 48 |
| `portfolio-323107178` | the same, with the Hosoya Schaefer cover letter | 48 |

- **Turs da Terra project page**, figure order and rules:
  - 01 film with sound (`sound: true` → controls, plays on request);
  - 02 site analysis (B/W radial view analysis);
  - 03 site plan 1:1000;
  - then the elevation and section animations, axon, plan, section, process, steps, tower drawings;
  - the 1:5 test photos, then the complete model photo;
  - the four pencil drawings, ordered entrance → seated in the tower → market hall → church and dancer. They were re-processed from the original A4 scans (3508×2481) to 2400 px, with white paper and natural graphite tones;
  - the sketch animation (`v-sketches`), unchanged.
  - The cover and all drawings/animations are black and white. The user rejects any yellow tint.
- **Other**: Seiglu added under Architecture; Li River Echoes gameplay video with sound; Townhub detailed section; Robot Bartender: project lead, third place at the Summer Robotics Challenge.

## 2. How to work here

### 2.1 Deploy
Two setups have been used:
- **Cloud session** (`/home/user/Mywebsite`): commit on `claude/ecstatic-ride-4wivvx`, push it, then `git push origin HEAD:main` (fast-forward; the user authorised this).
- **Local Windows** (`D:\GitHub\Mywebsite`): branch `feature/project-pages`, merge into `main`, push.

After the push:
1. Wait for the Pages run on that commit to finish: `gh api "repos/ginagina19992023/Mywebsite/actions/runs?per_page=3&branch=main"`, then filter by `head_sha`.
2. Fetch every changed file from the live site with `?x=$RANDOM`, then `cmp` it against the local file.

**Before every deploy**, check that the first Tesla link is untouched:
```
git diff 2f014b2 HEAD --stat -- public/portfolio-463955567 | wc -l   # must be 0
git diff --cached 2f014b2 --stat -- public/portfolio-463955567 | wc -l   # must be 0
```

### 2.2 Local check
`python3 -m http.server 8765` in `public/`, then Playwright (preinstalled in the cloud container). Project pages: `work.html?w=<slug>` (the parameter is `w`, not `slug`). Stop the server afterwards.

### 2.3 User preferences
- Show a screenshot or preview **before** anything goes live, and explain it in Chinese. Deploy only after the user says so.
- Never invent facts in captions. Describe what is visible; ask about authorship, scale or names.
- Quiet, editorial styling. Loud fonts or colours get rejected.
- Voice-typed messages: "gf" meant "gif"; "GK 二"/"JKR" meant GKR (Gramazio Kohler Research).

### 2.4 Never
- Touch `public/portfolio-463955567/`. The user's words: "原来的那个给特斯拉的那个链接千万别动".
- Put a portfolio link or mark on the home page: confidential.
- Copy or open:
  - the Revit install folder, `.nc` ocean data, `.3dmbak` files;
  - visa and family-asset material;
  - the Vterminal notes vault (API keys);
  - game project folders;
  - in Exchange: `03_visa`, `05_生活`, `01_邮件归档`, `02_官方文件`.
- `rm -rf` unresolved paths. Stop processes you did not start.
- Identify real people from faces.

### 2.5 Where the other files are (Exchange repo, private, branch `claude/ecstatic-ride-4wivvx`)
- Final Tesla BDM application: `选课/岗位/Tesla_Application/BDM_final/` (CV with photo and JIRA; 51-page portfolio; CV + portfolio combined), CV scripts in `cv_scripts/`.
- Portfolio build scripts: `04_研究/Focuswork/作品集配图_Tesla_2026-12-11/grounds_creeper_pages/`. Website image scripts are in its `web_images/` (pencil drawings, sketch animation, model photo).

### 2.6 Commit trailer
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_0142gawKi5fcxLMXuqwb13zd
```
