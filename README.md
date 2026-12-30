[English](README.md) | [Español](README.es.md)

# Publishable Graphics

**Publication-grade data charts and editorial diagrams for any AI coding agent.**  
Works with Claude Code, Codex CLI, Antigravity, Cursor, Gemini CLI, GitHub Copilot, and any host supporting the open [Agent Skills](https://agentskills.io/) standard.

Point your agent at a dataset, analysis script, or system architecture and get **clean, print- and deck-ready visuals** — no default library clutter, no detached legends, no overlapping arrows, and no failing contrast ratios.

---

## What It Produces

| Executive Charts (Observable Plot, Julia, R, Python) | Scientific Figures (`tidyplots` + A/B Caption Mode) | Editorial Diagrams (`diagram_lib.py` + `diagram-design`) |
|---|---|---|
| ![Grouped bar chart example](examples/margen-pasarela.png) | ![Multi-panel scientific figure example](examples/scientific/dose_response.png) | ![C4 container diagram example](examples/diagramas/19-contenedores.png) |
| **Finding-first title with its number**, gray context + single brand accent, direct bar labels, locale-formatted numbers, and source/assumptions footer. | **Paper-ready A/B panels**, Okabe–Ito CVD-safe palette, 95% CI ribbons + replicates, inward ticks, and no internal title for LaTeX `\caption`. | **Conclusion-first title**, orthogonal rounded connectors (`elbow()`), masked edge labels, semantic shapes, and zero overlapping trunks. |

---

## What You Can Expect

- **One brand profile across every engine:** Define colors, typography, locale, and medium presets (`report`, `slide-16x9`, `print-single`, `print-double`, `social-square`) once in `profiles/*.json` and reuse them across **Observable Plot**, **Julia (`CairoMakie.jl` / `AlgebraOfGraphics.jl`)**, **R (`ggplot2`)**, **Python (`matplotlib`)**, and **SVG diagrams**.
- **WCAG 2.1 contrast verified before rendering:** `scripts/validate_profile.mjs` checks 28 light/dark contrast ratios per profile (`>= 4.5:1` for text/accents, `>= 3.0:1` for strokes) before shipping.
- **No "default library slop":** Every chart enforces 10 non-negotiable editorial rules (zero-baseline bars, minimal ink, direct labeling, intentional ordering, honest axes, visible provenance).
- **Geometry-checked diagrams without Playwright:** `diagram_lib.py` emits accessible SVGs (`<title>`, `<desc>`, `aria-labelledby`, light/dark CSS), passes `self_check.py` + `verify_geometry.py`, and rasterizes to PNG via `render.mjs --svg-in` (`@resvg/resvg-js`).
- **Reproducible source alongside every asset:** Every SVG/PNG/PDF ships next to its `.mjs`, `.jl`, `.R`, or `.py` script so charts update cleanly when data changes.

---

## Try Asking Your Agent

- *"Plot this CSV as a sorted horizontal bar chart for a 16:9 slide deck in dark mode using the `violet` profile."*
- *"Create a Julia `CairoMakie.jl` figure at single-column journal width (`print-single`, `pt_per_unit = 1`) from these simulation results."*
- *"Build a new brand profile in `profiles/acme.json` from `#0F4C81`, verify WCAG contrast, and re-render the report charts."*
- *"Draw a C4 container diagram and a state machine for our checkout flow, check geometry, and export light/dark PNG previews."*

---

## Supported Engines & Outputs

| Use Case | Engine | Vector / Interactive Output | Guide |
|---|---|---|---|
| Standalone charts, decks, designer handoff | **Observable Plot** (`scripts/render.mjs`) | Editable `<text>` SVG + 2x PNG (light/dark) | [references/engines.md](references/engines.md) |
| Interactive web explainers / dashboards | **Observable Plot** (`templates/artifact-plot.html`) | Responsive HTML with live dark-mode redraw | [templates/artifact-plot.html](templates/artifact-plot.html) |
| Scientific / journal figures, Julia pipelines | **Julia `CairoMakie.jl`** (+ `AlgebraOfGraphics.jl`) | Exact-pt PDF/SVG (`pt_per_unit = 1`) + 300 DPI PNG | [references/engines.md](references/engines.md) |
| Statistical modeling reports | **R `ggplot2`** + `svglite` / `ragg` | Editable SVG + 300 DPI PNG | [references/engines.md](references/engines.md) |
| Python data science & notebooks | **Python `matplotlib`** / **Altair** | Editable SVG (`svg.fonttype="none"`) + PNG | [references/engines.md](references/engines.md) |
| Architecture, process & state diagrams | **Python `diagram_lib.py`** + `vendor/diagram-design` | Accessible light/dark SVG + PNG | [profiles/diagramas.md](profiles/diagramas.md) |

---

## Installation & Quick Start

### 1. Install the skill in your AI agent
Copy or symlink this folder as `publishable-graphics` into your agent's skills directory (or install via `npx skills add augustogonzper/publishable-graphics`):
- **Open standard / Codex / Antigravity (project):** `.agents/skills/publishable-graphics/`
- **Antigravity (global):** `~/.gemini/config/skills/publishable-graphics/`
- **Claude Code:** `.claude/skills/publishable-graphics/` (or `~/.claude/skills/publishable-graphics/`)
- **Cursor:** `.cursor/skills/publishable-graphics/`

### 2. Install Node dependencies (once, for `render.mjs` and PNG rasterization)
```bash
cd scripts
npm install
```

### 3. Run checks & render examples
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
├── profiles/                 # Brand JSON profiles (default, tidyplots, violet) & diagram house style
├── references/engines.md     # Loaders & templates for Julia, Observable Plot, R, and Python
├── scripts/                  # render.mjs, validate_profile.mjs, diagram_lib.py, package.json
├── templates/                # Responsive, theme-aware HTML chart template
├── examples/                 # Verified chart and C4/state diagram examples
└── vendor/diagram-design/    # Upstream diagram-design guides, assets, and geometry checks
```

---

## Origin & Evolution

This skill was originally built by combining two open-source foundations into a single editorial workflow (first packaged as `publishable-charts.skill` for Claude):
1. **Observable Plot** ([observablehq/plot](https://github.com/observablehq/plot), ISC License) for data charts.
2. **`diagram-design`** by Cathryn Lavery ([cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design), MIT License, pinned in [UPSTREAM.txt](vendor/diagram-design/UPSTREAM.txt) at commit `6b8ce86`) for diagram types and geometry verification, extended with [profiles/diagramas.md](profiles/diagramas.md) and [scripts/diagram_lib.py](scripts/diagram_lib.py).

<details>
<summary>What changed from the initial v1 package (<code>publishable-charts.skill</code>) to this version</summary>

| Area | Initial v1 (`publishable-charts.skill`) | Current Version (`publishable-graphics`) |
|---|---|---|
| **Charting Engines** | Tied exclusively to **Observable Plot** (Node + HTML). | Multi-engine via [references/engines.md](references/engines.md): **Julia (`CairoMakie.jl` + `AlgebraOfGraphics.jl`)**, **R (`ggplot2` + `svglite`/`ragg`)**, **Python (`matplotlib`/`altair`)**, and **Observable Plot**, all sharing `profiles/*.json`. |
| **Dependencies (`scripts/package.json`)** | Imported `d3` in `render.mjs` without declaring it in `package.json`. | Declared `"d3": "^7.9.0"` explicitly; added `render` and `validate-profiles` npm scripts. |
| **CLI Renderer (`scripts/render.mjs`)** | `esc()` missed `"` / `'`; `--profile` failed on Windows `\`; flags broke before positional args; `wrap()` emitted a blank line on long first words; light mode only. | Full XML escaping; Windows-safe path resolution; order-independent CLI flag parsing; fixed `wrap()`; added `--preset`, `--dark`, and `--svg-in` (Playwright-free SVG→PNG rasterization via `@resvg/resvg-js`). |
| **WCAG & Profiles (`profiles/*.json`)** | `good` (`#1F9E89`) failed WCAG AA (`3.33:1`); `margen-pasarela.mjs` used `#8C8C96` with white text (`3.33:1`); sample brand profile copied blue (`#2f6fdb`) into `diagram`; no dark chart palette or validator. | Added [scripts/validate_profile.mjs](scripts/validate_profile.mjs) (28 WCAG 2.1 checks/profile); added scientific [tidyplots.json](profiles/tidyplots.json); darkened `good` to `#147A6A` (`5.22:1`); added `contextDark` (`>= 5.18:1`), `dark` chart palettes, 5 `presets`, and anonymized [violet.json](profiles/violet.json) (`#5B3FD9` / `#9E8BEB`). |
| **Diagram Library (`scripts/diagram_lib.py`)** | Generated SVGs failed `self_check.py` (used `aria-label` instead of `<title>`/`<desc>` + `aria-labelledby`); global `warnings` never reset; hardcoded width/font; no background rect, masked edge labels, or static light/dark mode. | Emits `<title id="{mid}-title">`, `<desc id="{mid}-desc">`, and `aria-labelledby` (passes `self_check.py`); adds `reset_warnings()`, `edge_label()`, `legend()`, `.dg-bg`, profile `width`/`font`, and `theme="auto"\|"light"\|"dark"`. |
| **Diagram Examples** | `19-contenedores.svg` had 2 overlapping bus routes flagged by `verify_geometry.py` (155 px and 110 px); `maquina_de_estados.py` bypassed `diagram_lib.py` helpers. | Fixed routing in [arquitectura_c4.py](examples/diagramas/arquitectura_c4.py) and updated [maquina_de_estados.py](examples/diagramas/maquina_de_estados.py); all 3 shipped SVGs pass `self_check.py` and `verify_geometry.py` with `0` findings. |
| **HTML Template (`templates/artifact-plot.html`)** | `resize` redrew without debounce; ignored live `prefers-color-scheme` changes; hardcoded `es-PY`. | Added 150 ms debounced `resize`, `matchMedia` dark-mode listener, configurable `LOCALE`, and offline vendoring notes. |
| **Agent Skill (`SKILL.md`)** | Written in Spanish; tied to Claude-only tools (`Claude Doc`, `SendUserFile`, `--cds-*`), Playwright for PNG previews, and `python3` only; overlapped with repo architecture skills. | Rewritten in English and made **agent-agnostic** (no host-specific tool names or sibling skill dependencies); Playwright-free `--svg-in` preview; `python3`/`python` + `uv run` support; clear boundary vs. living repo docs. |

</details>

---

## License

MIT License — see [LICENSE](LICENSE) and [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
