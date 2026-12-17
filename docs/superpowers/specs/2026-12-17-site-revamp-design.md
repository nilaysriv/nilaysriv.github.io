# Site revamp: design

## Intent
A portfolio that helps land Full Stack and DevOps roles: React, terminal/DevOps feel,
content from the new resume, and editable from an admin area without touching the repo by hand.

## Goals
- Rebuild in React (Vite + TypeScript). No other runtime dependencies, except `heic-to` (LGPL-3.0), loaded only when the admin uploads a HEIC photo.
- Terminal-style interface that also works by clicking and tapping.
- Admin area: upload images, change theme and colors, change layout, add/remove/reorder content and pages.
- Works on phones, both the public site and the admin area.
- Content comes from the resume. Artworks stay.

## Non-goals
Freeform drag canvas, multiple users, blog, analytics, custom domain, rewriting git history.

## Anti-goals
- A recruiter gets stuck because they don't know the commands.
- A bad save breaks the live site.
- The phone number appears on the public site.

## Approaches
| Option | Trade-off |
|---|---|
| A. Cloudflare Worker + R2 | Instant edits; own login code; R2 needs a card. |
| B. Supabase | Ready-made; free projects pause when idle. |
| **C. GitHub as storage (picked)** | Free, no new service; images still live in the GitHub repo. |

## How it works
**Storage.** An orphan branch `content` holds `content.json` and `uploads/`. `main` holds code only.
The 21 artworks and other images move there. Old copies remain in git history.

**Deploy.** A GitHub Actions workflow on `main` runs tests, checks out `content`, builds, and
publishes to Pages (site URL unchanged). It runs on push to `main` and on manual dispatch.
Publishing from the admin area commits to `content`, then dispatches the workflow.
Changes are live in about 1-2 minutes. The admin shows the run status like a pipeline log.

**Login.** `#/admin` asks for a fine-grained GitHub token limited to this repo
(Contents and Actions: read/write). The token is the only protection; the page itself holds no secret.
It is kept in the browser's local storage until logout.

**Content model.** `content.json` = site settings (name, theme) + pages. A page has a name,
a layout (one or two columns) and an ordered list of blocks. Block types: text, list,
tags (skills), timeline (experience), links, gallery.

**Public site.** Tabs for every page, plus a prompt: `help`, `ls`, `cd <page>`, `cat <page>`,
`theme <name>`, `open <link>`, `clear`. Everything the prompt does is also reachable by tap.

**Admin.** Page list, block editor with up/down buttons (works on touch), theme presets plus
custom colors, image upload, preview before publish.

**Phone.** One column below 700px, tap targets at least 44px, tappable command chips above the
prompt, no hover-only actions, the keyboard does not open until the prompt is tapped.

**Content from the resume.** Pages: home (summary, links), skills, experience, projects
(home server, Linux setups), education, artworks. Old bio projects, soft skills and awards are dropped.

## Failure handling
- Publish validates `content.json`; invalid content is not saved.
- Links are limited to `http`, `https`, `mailto`. Text renders as text, never as HTML.
- If `content` changed since it was loaded, publish stops and keeps the draft.
- A failed build leaves the previous site live.
- Expired or under-permissioned token: clear message, draft kept.

## Testing
Vitest for the command parser and content validation. Manual check at desktop and phone widths.

## One-time setup (owner)
1. Repo Settings → Pages → Source: GitHub Actions.
2. Create the fine-grained token.

## Builder's choice
Component structure, styling, theme preset colors. Uploads are resized in the browser to
1600px max, which also strips photo location data.
