# Pair — Post-Interview AI Assist Prototype

A fully interactive prototype of the post-interview experience for Pair, HackerRank's live human interview product. Built as a stakeholder review artifact and engineering reference. No build step, no server required.

## Two views

| File | What it is |
|---|---|
| **`index.html`** | The **Figma "Report" design** ([node 0-3571](https://www.figma.com/design/3HTaKNcjeybzwCtHmXwHEa/Report?node-id=0-3571)) — candidate Priya Nair, tabs for AI Assist / Interview Playback / Code Review. Styles in `styles/report.css`. |
| **`prototype.html`** | The original interactive prototype (candidate Maya Rodriguez) described in detail below. Styles in `styles/{tokens,components,ai-assist,playback,code-review}.css`, scripts in `scripts/`. |

```
open index.html       # Figma Report design
open prototype.html   # original prototype
```

Or serve locally to avoid any file:// quirks: `npx serve .`

---

## The original prototype (`prototype.html`)

### The three tabs

**AI Assist** (default) — The primary surface. A 60/40 split: an **Evaluation panel** (left) of skill-signal coverage, and a **Chat panel** (right) for Q&A and scorecard drafting. Each panel scrolls independently.

**Playback** — Full transcript with speaker labels and timestamps, alongside a video player placeholder. Interviewer-flagged moments are marked with amber dots on the scrubber.

**Code Review** — Side-by-side file diff viewer. File tree on the left; before/after diff on the right. Shows the candidate's sort stability fix from Ticket 1.

---

## AI Assist: the 60/40 split

This is a **post-interview** view — no live badges, no animated "observing" state. Every phase reads **Done**.

### Left — Evaluation panel

- **Coverage card** — `12/15 · 80%` signals captured across all phases, with a green progress bar.
- **Phase cards** (Pre-planning / Planning / Build / Review) — each collapsed by default showing name, a `Done` pill, `N/N · X%`, a one-liner summary (always visible), and a thin progress bar. Expand to reveal **question rows**, each with a status icon:
  - green check = **captured**
  - red warning = **concern** (a captured signal flagged for follow-up — *not* a judgment of the candidate)
  - neutral gray dot = **not-captured** (no detail, not expandable)
- Expanding a captured/concern question shows the observation, a monospace **evidence card** (e.g. `ActivityService.ts +13 -5`), and a **View in playback** link that switches to the Playback tab and jumps to the timestamp.

### Right — Chat panel

- **Initial state** — an AI greeting, a full-width **Generate scorecard draft** CTA, and four suggestion chips. Clicking a chip sends it as a message immediately; replies arrive after a short delay.
- **Generate scorecard draft** opens a template modal: pick a saved template, paste your own (with a "Use a sample template" link), or skip for a generic format. The draft then appears as a chat bubble with a **Copy draft** button (copies markdown + toast confirmation).
- **Refinement** — after a draft exists, the chips swap to *Make it shorter / More detail on Build phase / Add specific quotes / Reformat as bullets*. Clicking one updates the draft bubble **in place** (no new message). Free-text refinements work too.

---

## Component reference

| Component | Class(es) | Notes |
|---|---|---|
| Button | `.btn .btn-{sm,md,lg}` + `.btn-{primary,ghost,text}` | |
| Icon button | `.icon-btn` | 32×32, hover state |
| Pill tag | `.pill .pill-{sm,md}` | |
| Card | `.card` | White surface, 0.5px border |
| Tab | `.tab` | Underline indicator when `.active` |
| Coverage card | `.coverage-card` | Big figure + % + green progress bar |
| Phase card | `.phase-card` | Collapsible; `Done` pill, count, one-liner, thin bar |
| Question row | `.q-row` + `.q-status.{captured,concern,not-captured}` | Status icon + question + chevron |
| Evidence card | `.evidence-card` | Monospace file ref |
| Chat input | `.chat-input-wrap` + `.chat-input` | Auto-resizing textarea, sticky |
| Chat bubble | `.bubble-user` / `.bubble-ai` / `.bubble-draft` | User right, AI left, draft full-width |
| Playback link | `.q-playback-link` | Switches to Playback tab + jumps to ts |
| Suggestion chip | `.chip` | Sends as message (pre) / refines draft (post) |
| Modal | `.modal` inside `.modal-overlay` | `position: absolute`, not fixed |
| Dropdown | `.dropdown` | Absolute-positioned under kebab |
| Toast | `.toast` | Slides up from bottom |

---

## What's mocked

| Feature | In this prototype | Production requirement |
|---|---|---|
| AI generation | Pre-written static content per view mode | LLM call with structured output matching template fields |
| Chat responses | Hardcoded string matching on keywords | Streaming LLM with transcript/observation context |
| Template persistence | In-memory only, resets on reload | Per-user storage keyed to interviewer identity |
| ATS copy formatting | Plain text / markdown | ATS-specific formatters (Greenhouse rich text, Lever markdown, Ashby fields) |
| Timestamp → playback | Static nearby-lines lookup in transcript array | Actual video seek tied to a recording URL |
| MCP export | Stub modal with placeholder text | MCP server endpoint, auth, schema per customer config |
| Video player | Dark placeholder with play icon | Embedded recording (Zoom, Google Meet, etc.) |

---

## Engineering notes

- Vanilla HTML/CSS/JS, no frameworks, no build tools
- Tabler Icons via CDN (`@tabler/icons-webfont`)
- All state lives in the `State` object in `ai-flows.js`
- View variants are pre-computed in `data.js` — switching is synchronous
- `[hidden] { display: none !important }` in `tokens.css` ensures hidden attribute wins over any CSS display rules
- The right playback pane uses `width: 0 → 380px` flex transition, not `position: fixed`
- Modals use `position: absolute` inside the `#app` container (`position: relative; height: 100vh`)
