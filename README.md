[English](README.md) | [Español](README.es.md)

# Publishable Graphics

Skill and multi-engine toolkit for data charts, scientific figures, and software diagrams. Compatible with Claude Code, Codex CLI, Antigravity, Cursor, Gemini CLI, GitHub Copilot, and any host supporting the [Agent Skills](https://agentskills.io/) specification.

It enforces consistent typography, direct labeling, WCAG 2.1 contrast, and clean SVG/PNG/PDF exports across Observable Plot, Julia (`CairoMakie.jl`), R (`ggplot2`), Python (`matplotlib`), and `diagram_lib.py`.

---

## Examples

| Executive Charts (Observable Plot, Julia, R, Python) | Scientific Figures (`tidyplots` + A/B Caption Mode) | Software Diagrams (`diagram_lib.py` + `diagram-design`) |
|---|---|---|
| ![Grouped bar chart example](examples/margen-pasarela.png) | ![Multi-panel scientific figure example](examples/scientific/dose_response.png) | ![C4 container diagram example](examples/diagramas/19-contenedores.png) |
| Finding-first title with its number, gray context with one brand accent, direct bar labels, local number formatting, and source/assumptions footer. | Two-panel A/B layout, Okabe-Ito colorblind-safe palette, 95% CI ribbons with replicates, inward ticks, and no internal title for LaTeX `\caption`. | Conclusion title, orthogonal rounded connectors (`elbow()`), masked edge labels, semantic node shapes, and non-overlapping routes. |

---

## Key Capabilities

- **Shared brand profiles (`profiles/*.json`):** Define colors, fonts, locale, and size presets (`report`, `slide-16x9`, `print-single`, `print-double`, `social-square`) once, then load them in Observable Plot, Julia (`CairoMakie.jl` / `AlgebraOfGraphics.jl`), R (`ggplot2`), Python (`matplotlib`), or `diagram_lib.py`.
- **Interactive brand builder (`scripts/build_profile.mjs`):** Create or edit named profiles (`--name`, `--edit`), store optional logo paths, and auto-adjust lightness so all 28 light/dark checks pass `scripts/validate_profile.mjs`.
- **Editorial and scientific defaults:** Zero-baseline bars, minimal gridlines, direct series labels, explicit category ordering, and caption mode for academic figures.
- **Playwright-free diagram checks:** `diagram_lib.py` outputs accessible SVGs (`<title>`, `<desc>`, `aria-labelledby`, light/dark CSS), passes `self_check.py` and `verify_geometry.py`, and rasterizes to PNG via `render.mjs --svg-in`.
- **Reproducible source files:** Keep the `.mjs`, `.jl`, `.R`, or `.py` script alongside each exported SVG, PNG, or PDF.

---

## Example Prompts

- `Plot this CSV as a sorted horizontal bar chart for a 16:9 slide deck in dark mode using the violet profile.`
- `Create a Julia CairoMakie.jl figure at single-column journal width (print-single, pt_per_unit = 1) from these simulation results.`
- `Build a new brand profile in profiles/acme.json from #0F4C81, validate WCAG contrast, and re-render the report charts.`
- `Draw a C4 container diagram and a state machine for our checkout flow, check geometry, and export light and dark PNG previews.`

---

## Supported Engines

| Use Case | Engine | Output | Guide |
|---|---|---|---|
| Standalone charts, decks, vector handoff | Observable Plot (`scripts/render.mjs`) | Editable `<text>` SVG + 2x PNG (light/dark) | [references/engines.md](references/engines.md) |
| Interactive HTML charts | Observable Plot (`templates/artifact-plot.html`) | Responsive HTML with dark-mode redraw | [templates/artifact-plot.html](templates/artifact-plot.html) |
| Scientific figures and Julia workflows | Julia `CairoMakie.jl` (+ `AlgebraOfGraphics.jl`) | Exact-pt PDF/SVG (`pt_per_unit = 1`) + 300 DPI PNG | [references/engines.md](references/engines.md) |
| Statistical reports in R | R `ggplot2` + `svglite` / `ragg` | Editable SVG + 300 DPI PNG | [references/engines.md](references/engines.md) |
| Python analysis and notebooks | Python `matplotlib` / Altair | Editable SVG (`svg.fonttype="none"`) + PNG | [references/engines.md](references/engines.md) |
| Architecture, process, and state diagrams | Python `diagram_lib.py` + `vendor/diagram-design` | Accessible light/dark SVG + PNG | [profiles/diagramas.md](profiles/diagramas.md) |

---

## Installation & Quick Start

### No coding or GitHub account required
Once installed, you do not need to write code. Attach a CSV, Excel file, or plain-text notes and ask in everyday language (for example, *"Make a sorted bar chart for a presentation"* or *"Draw a process diagram from these steps"*).

- **Install via your AI agent:** If your agent has terminal and internet access (Antigravity, Claude Code, Cursor, Codex), paste the repository link and ask:
  `Install the skill from https://github.com/augustogonzper/publishable-graphics and run npm install inside scripts/.`
- **Install without Git (ZIP):** Click **Code > Download ZIP** on GitHub, extract the folder as `publishable-graphics` inside your agent's skills directory, and run `npm install` inside `scripts/` (requires [Node.js](https://nodejs.org/)).
- **Web-only AI chats (no local terminal):** In browser-only chats (such as standard Claude.ai or ChatGPT web without local execution), you can still share `SKILL.md` and `templates/artifact-plot.html` so the assistant applies the visual rules and outputs interactive HTML charts, though local PNG/PDF/R/Julia/Python scripts will not run there.

### 1. Install the skill (CLI / manual paths)
Copy or symlink this repository as `publishable-graphics` into your agent's skills directory (or run `npx skills add augustogonzper/publishable-graphics`):
- **Codex / Antigravity (project):** `.agents/skills/publishable-graphics/`
- **Antigravity (global):** `~/.gemini/config/skills/publishable-graphics/`
- **Claude Code:** `.claude/skills/publishable-graphics/` (or `~/.claude/skills/publishable-graphics/`)
- **Cursor:** `.cursor/skills/publishable-graphics/`

### 2. Install Node dependencies (once, for `render.mjs` and PNG rasterization)
```bash
cd scripts
npm install
```

### 3. Run checks and render examples
```bash
# Validate all brand profiles (schema + WCAG 2.1)
node scripts/validate_profile.mjs

# Render a chart in light or dark mode
node scripts/render.mjs examples/margen-pasarela.mjs examples/margen-pasarela.svg --png examples/margen-pasarela.png --scale 2 --profile violet
node scripts/render.mjs examples/margen-pasarela.mjs out-dark.svg --png out-dark.png --profile violet --dark --preset slide-16x9

# Rasterize any diagram SVG to PNG without Playwright
node scripts/render.mjs --svg-in examples/diagramas/19-contenedores.svg --png preview.png --scale 2 --profile violet
```

---

## Repository Structure

```text
publishable-graphics/
├── SKILL.md                  # Agent-agnostic skill instructions
├── README.md                 # English documentation
├── README.es.md              # Spanish documentation
├── CONTRIBUTING.md           # Contribution guidelines and local checks
├── profiles/                 # Brand JSON profiles (default, tidyplots, violet) and diagram style
├── references/               # Multi-engine cookbook (engines.md) and brand wizard (brand-wizard.md)
├── scripts/                  # render.mjs, validate_profile.mjs, build_profile.mjs, diagram_lib.py
├── templates/                # Responsive HTML chart template
├── examples/                 # Chart, scientific A/B, and C4/state diagram examples
└── vendor/diagram-design/    # Upstream diagram-design guides, assets, and geometry checks
```

---

## Origin & Attribution

Publishable Graphics builds on or draws from three open-source projects:
1. **Observable Plot** ([observablehq/plot](https://github.com/observablehq/plot), ISC License) for data charts.
2. **`diagram-design`** by Cathryn Lavery ([cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design), MIT License, pinned in [UPSTREAM.txt](vendor/diagram-design/UPSTREAM.txt) at commit `6b8ce86`) for diagram types and geometry checks, extended with [profiles/diagramas.md](profiles/diagramas.md) and [scripts/diagram_lib.py](scripts/diagram_lib.py).
3. **`tidyplots`** by Jan Broder Engler ([jbengler/tidyplots](https://github.com/jbengler/tidyplots), MIT License): no code from `tidyplots` is redistributed; only its `colors_discrete_friendly` Okabe-Ito palette is adapted in [profiles/tidyplots.json](profiles/tidyplots.json).

---

## License

Licensed under the [MIT License](LICENSE). Third-party notices are listed in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
