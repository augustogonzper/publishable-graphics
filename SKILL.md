---
name: publishable-graphics
description: >-
  Create publication-grade data charts (Observable Plot, Julia CairoMakie,
  R ggplot2, Python matplotlib) and editorial architecture, process, or
  system diagrams (diagram-design + diagram_lib.py) with interchangeable
  WCAG-verified brand profiles. Use when producing charts or branded visual
  diagrams for reports, slide decks, papers, or specs (prefer codebase-grounded
  Mermaid/Structurizr living docs when documenting a repository).
---

# Publishable Charts & Editorial Diagrams

Produce executive- and journal-grade **data charts** (axes and numbers) and **editorial diagrams** (boxes and arrows) governed by one interchangeable, WCAG-validated brand profile system (`profiles/*.json`). This skill exists to replace generic library defaults and sloppy ad-hoc SVGs with repeatable visual hierarchy, perceptual integrity, accessible contrast, and multi-engine reproducibility.

## Guardrails
- **Separate data charts from box-and-arrow diagrams.** If the graphic plots quantitative data on axes, use a charting engine (Step 3 + [engines.md](references/engines.md)). Never use `vendor/diagram-design`'s statistical chart guides (`type-bar`, `type-line`, `type-scatter`, `type-heatmap`, `type-waterfall`) to plot real datasets.
- **Honor the boundary with living repo docs.** Use `publishable-graphics` for branded, publication-grade editorial SVGs/PNGs/PDFs for reports, decks, papers, or specs. For codebase-grounded, version-controlled Mermaid or Structurizr documentation inside a repo, defer to a dedicated repo-architecture skill if available or write Mermaid/Structurizr directly.
- **Never hardcode "blue" or raw hex colors in specs or diagrams.** Always pull semantic tokens (`accent`, `context`, `contextDark`, `text`, `diagram.light`/`diagram.dark`) from the active profile, and never mix two profiles in the same report.
- **Validate every new or modified profile before rendering.** Run `node scripts/validate_profile.mjs` and require exit `0` before shipping any visual using that profile.
- **Inspect rendered PNGs before delivery.** Never deliver a chart or diagram without visually checking the rasterized output with your file/image-reading tool for clipping, overlaps, contrast, and spacing. Save deliverables and source scripts in the workspace (never assume host-specific doc or file-send widgets).
- **Match the user's language and locale inside the graphic.** Even though these instructions are in English, write every title, subtitle, axis label, annotation, footnote, and formatted number in the user's language and `theme.locale`.

## Steps

### 1. Understand Context
Before writing code, confirm the essentials (skip any already specified by the user):
- **Audience & decision:** Who will read this and what decision should it support? (Drives the finding-first title and detail budget; if no decision changes, skip the visual.)
- **Output medium, preset & theme:** `report`, `slide-16x9`, `print-single`, `print-double`, `social-square`, or interactive HTML? Light mode, dark mode (`--dark` / `theme="dark"`), or adaptive (`theme="auto"`)?
- **Active language/stack & vector need:** For coding projects, check whether the analysis is in Julia, R, Python, or JS/Node, and whether editable `<text>` SVG or exact print physical sizing (`pt_per_unit = 1`) is needed. For non-technical or business requests (e.g., CSV/Excel/plain text with no codebase), do not ask about programming languages: default silently to Observable Plot (`render.mjs` for SVG/PNG, or `templates/artifact-plot.html` for web/no-Node chats).
- **Brand profile & locale:** Use an existing profile (`default`, `tidyplots`, `violet`, or project profile in `profiles/`) or create a new brand profile? Confirm language and `theme.locale` (e.g., `es-PY`, `en-US`).

### 2. Choose Engine & Destination
Detect project tooling (`Project.toml`, `DESCRIPTION`/`renv.lock`, `pyproject.toml`, `package.json`) and route accordingly. Full loaders, CLI flags, and templates live in [engines.md](references/engines.md).

| Destination / Stack | Engine & Artifact | Why Pick It |
|---|---|---|
| Standalone chart, deck, or designer handoff | **Observable Plot** via [render.mjs](scripts/render.mjs) → SVG + PNG | Editable `<text>` SVG, headless Node CLI, built-in editorial warnings |
| Interactive web report / explainer | **Observable Plot** via [artifact-plot.html](templates/artifact-plot.html) | Responsive ESM chart, live dark-mode redraw, debounced resize |
| Julia analysis, Pluto/Quarto, or journal print | **Julia `CairoMakie.jl`** (+ `AlgebraOfGraphics.jl`) → PDF/SVG/PNG | Exact physical size (`1 in = 72 pt`, `pt_per_unit = 1`), crisp scientific layouts |
| R / Tidyverse / Quarto statistical report | **R `ggplot2`** + `svglite` / `ragg` → SVG + 300 DPI PNG | Native modeling pipelines, editable SVG + crisp anti-aliased raster |
| Python / pandas / Jupyter analysis | **Python `matplotlib`** (`svg.fonttype="none"`) or **Altair** | Native Python stack; editable SVG or interactive Vega-Lite |
| Branded architecture, process, or state diagram | **[diagram_lib.py](scripts/diagram_lib.py)** + `vendor/diagram-design` → SVG + PNG | Profile-skinned light/dark SVG, orthogonal elbows, geometry verification |
| Engineering sequence / ER diagram in repo docs | **Mermaid** (with profile-aligned theme below) | Fast PR diffs; redraw with `diagram_lib.py` if moving into slides |
| Codebase-grounded living architecture docs | Mermaid / Structurizr (or repo-architecture skill if present) | Evidence-verified diagrams as code tied to source code |

### 3. Core Rules — Data Charts
Enforce all **10 non-negotiable publication rules** regardless of engine:

#### A. Narrative & Visual Hierarchy *(Source: Cole Nussbaumer Knaflic, Storytelling with Data)*
- **1. Finding-first title with a number**: State the takeaway, not the topic ("At a 5% gateway fee, net retention drops to 24%", not "Gateway sensitivity"). Put what is measured, units, and period in the subtitle.
- **2. Gray context first, single `accent`**: Draw context series in `theme.context` (or `theme.contextDark` behind white inner labels) and reserve `theme.accent` strictly for the focal insight. Use `theme.categorical` (≤6 series) only when comparing distinct series is the core message.
- **3. Direct labeling over detached legends**: Label lines at their endpoints and values on/above bars; avoid side legends unless direct placement causes overlap.
- **4. One chart, one decision**: If an extra chart does not inform a distinct decision, cut it.

#### B. Perceptual Integrity & Clarity *(Source: Claus Wilke, Fundamentals of Data Visualization; FT Visual Vocabulary)*
- **5. Honest axes and encodings**: Bar charts always start at `0`. Line charts may truncate Y only when explicitly noted. Never use dual Y-axes, 3D effects, or pie charts with >3 slices.
- **6. Intentional ordering**: Order categories by value or natural sequence (price tiers, months)—never alphabetically by accident. Set explicit domains in every engine.
- **7. Minimal ink**: Remove axis ticks (`tickSize: 0` / `xticksvisible = false`), draw subtle `theme.grid` lines on the value axis only, and remove top/right spines and box frames.

#### C. Localization, Provenance & Accessibility *(Source: W3C WCAG 2.1)*
- **8. Audience locale formatting**: Format every number, currency, and percentage with `theme.locale` (e.g., `es-PY` uses `.` for thousands and `,` for decimals). Never print raw floats (`100000.0`).
- **9. Visible source and assumptions**: Always include `source` and `note` in the footer; explicitly label estimates or modeled assumptions.
- **10. Accessible contrast and semantics**: Enforce WCAG AA contrast ≥ 4.5:1 for text/accent on background (and `#FFFFFF` on `contextDark`) and ≥ 3.0:1 for strokes. Emit `role="img"` + `aria-label` (or `aria-labelledby`), and never use color alone (pair `good`/`bad` with signs or text).

#### Chart-Form Selection
| Reader Question | Recommended Form | Engine Cue |
|---|---|---|
| How does it change over time? | Line chart + endpoint labels | `Plot.lineY` + `Plot.text` / Makie `lines!` |
| Which category ranks highest? | Sorted horizontal bar (long labels) or vertical bar | `Plot.barX` / `Plot.barY` / `barplot!` |
| How does a total break down? | Single 100% stacked bar or waterfall (pies ≤3 slices) | `Plot.barX` stacked / `geom_col` |
| How did each item move (A → B)? | Dumbbell or slopegraph | `Plot.link` + `Plot.dot` / `rangebars!` |
| Are two measures correlated? | Scatter plot (+ regression only if justified) | `Plot.dot` + `Plot.linearRegressionY` |
| How is a variable distributed? | Histogram, density, boxplot, or beeswarm | `Plot.rectY(binX)` / `Plot.boxX` |
| How uncertain is the estimate? | Point + interval, error bar, or confidence ribbon | `Plot.areaY` + `Plot.lineY` / Makie `band!` |
| Too many series (>4) to untangle? | Small multiples (faceted panels, shared scales) | Plot `fx`/`fy` / Makie `GridLayout` / `facet_wrap` |
| Where do actors sit strategically? | 2×2 quadrant scatter with labeled zones | `Plot.dot` + `Plot.text` + reference rules |
| How do scenarios compare? | Grouped bars or highlighted scenario lines | Plot `fx` (see [margen-pasarela.mjs](examples/margen-pasarela.mjs)) |

#### Brand Profiles & WCAG Validation (`profiles/`)
- **Shipped profiles**: [default.json](profiles/default.json) (warm editorial neutral, `#2F6FDB` accent, system font, `es-PY`), [tidyplots.json](profiles/tidyplots.json) (scientific CVD-safe Okabe–Ito palette, `#0072B2` / `#56B4E9` accent), and [violet.json](profiles/violet.json) (cool grays, violet `#5B3FD9` light / `#9E8BEB` dark across charts and diagrams, DM Sans).
- **Schema**: Top-level light tokens (`name`, `locale`, `font`, `fontFallback`, `fontSize`, `titleSize`, `width`, `height`, `padding`, `marginLeft`, `marginRight`, `marginBottom`, `background`, `text`, `textSecondary`, `grid`, `context`, `contextDark`, `accent`, `accentDark`, `categorical`, `sequential`, `diverging`, `good`, `bad`), `dark` chart block, `presets` (`report`, `slide-16x9`, `print-single`, `print-double`, `social-square` with px + `widthIn`/`heightIn`), and `diagram.light` / `diagram.dark` (`paper`, `paper2`, `person`, `ink`, `muted`, `edge`, `border`, `group`, `accent`, `accentTint`).
- **New or edit brand**: Follow [brand-wizard.md](references/brand-wizard.md) and run `node scripts/build_profile.mjs` (`--name` or `--edit`, auto-tunes WCAG contrast and supports `--logo`/`--academic`), then verify with `node scripts/validate_profile.mjs profiles/<brand>.json`.

### 4. Core Rules — Architecture, Process & System Diagrams
Grounded in Cathryn Lavery's `diagram-design` ([UPSTREAM-SKILL.md](vendor/diagram-design/UPSTREAM-SKILL.md)), house style ([diagramas.md](profiles/diagramas.md)), and [diagram_lib.py](scripts/diagram_lib.py).

- **Plan first**: Open [UPSTREAM-SKILL.md](vendor/diagram-design/UPSTREAM-SKILL.md) §3, load the matching `vendor/diagram-design/references/type-*.md` (`type-architecture`, `type-deployment`, `type-layers`, `type-nested`, `type-loop`, `type-flowchart`, `type-sequence`, `type-state`, `type-er`), and state a 1-line plan naming visual type, focal `accent` element, and exclusions. Skip upstream onboarding and `style-guide.md`.
- **Complexity budget**: Max **9 nodes**, **12 arrows**, and **2 focal `accent` elements** per diagram. Zoned reference diagrams may reach 24 nodes; beyond that, split into overview + detail.
- **House style & connector geometry**:
  1. **Conclusion title**: State the system insight, never just "Container diagram".
  2. **Single profile `accent`**: Highlight one focal component/path with `kind="acc"` (never hardcode blue).
  3. **Text inside boxes; masked edge labels**: Put name + 1–2 short lines inside nodes. Label edges only when non-obvious using `edge_label()` (lowercase, off the stroke, backed by an opaque `.dg-bg` mask).
  4. **Semantic shapes**: Actors (`kind="person"`, `rx=18`), externals (`kind="ext"`, dashed), data stores (`store()` cylinder), groups (`band()` subtle zone).
  5. **Six mandatory connector rules**: Orthogonal rounded `elbow()` only (no diagonals); masked `edge_label()` with clearance; parallel trunks spaced ≥12 px (no stacked strokes); fanned attach points; no transit behind non-endpoint boxes; draw arrows before boxes.
  6. **Layered grid, footer legend & remove-first test**: Align peers top-to-bottom or left-to-right at equal widths; add a single-line footer with `legend()` listing only symbols used; remove edges already explained in adjacent tables.
  7. **Light & dark themes**: Use `svg(..., theme="auto")` for web/HTML embeds, or explicit `theme="light"` / `theme="dark"` (with `bg=True`) for static PNG exports.
- **Notation routing**:
  - **State machines**: Always build with `diagram_lib.py` (`start_dot()`, `final_box()`, dashed returns, guard conditions inside boxes) per `type-state.md`—Mermaid auto-layout degrades readability. See [maquina_de_estados.py](examples/diagramas/maquina_de_estados.py) and [arquitectura_c4.py](examples/diagramas/arquitectura_c4.py).
  - **Sequence / ER in developer docs**: Mermaid is acceptable using `theme: "base"` mapped to `diagram.light` (`primaryColor: paper`, `primaryBorderColor: border`, `primaryTextColor: ink`, `lineColor: edge`, `secondaryColor: paper2`, `noteBkgColor: person`); redraw with `diagram_lib.py` for presentations.
  - **Standalone editorial page**: Start from [template.html](vendor/diagram-design/assets/template.html) skinned with the active profile.

```python
import sys; sys.path.insert(0, "<skill>/scripts")
from diagram_lib import (
    use_profile, reset_warnings, box, store, band, path, elbow,
    text, edge_label, legend, start_dot, final_box, svg, warnings,
)
use_profile("default")  # profile name or .json path; honors DIAGRAM_PROFILE
reset_warnings()
body = "".join([
    path("M380 148V194", "ex"),
    edge_label(426, 171, "writes tx"),
    box(380, 120, 200, 56, "API", ["modular monolith"], "acc"),
    store(380, 220, 120, 52, "PostgreSQL", ["transactional"]),
    legend(268, ["Accent: core API", "Cylinder: transactional store"]),
])
out = svg("ex", 284, "The API is the sole writer to PostgreSQL", body, theme="auto", bg=True)
assert not warnings, warnings
```

`svg(mid, h, title, body, subtitle=None, desc=None, width=None, theme="auto", bg=True)` emits `<title id="{mid}-title">` first, `<desc id="{mid}-desc">` second, and `role="img" aria-labelledby="{mid}-title {mid}-desc"` so every diagram passes `self_check.py`.

### 5. Verify & Deliver
Run Python commands with `python3` / `python` (or `uv run python ...` in `uv`-managed environments where `python` is not on `PATH`).

1. **Profile WCAG check**: `node scripts/validate_profile.mjs [profile]` ([validate_profile.mjs](scripts/validate_profile.mjs)) exits `0`.
2. **Chart render & lint**: For Observable Plot, run `node scripts/render.mjs <spec.mjs> <out.svg> [--png <out.png>] [--scale 2] [--width 760] [--profile <brand>] [--preset <preset>] [--dark]` and fix every warning. For Julia, R, or Python, export vector (`.svg`/`.pdf`) + high-DPI `.png` per [engines.md](references/engines.md).
3. **Diagram automated checks**: Confirm `diagram_lib.warnings` is empty. Wrap the SVG in minimal HTML and run BOTH `vendor/diagram-design/scripts/self_check.py <tmp.html>` and `vendor/diagram-design/scripts/verify_geometry.py <tmp.html>` until both exit `0` with 0 findings.
4. **Playwright-free diagram rasterization**: Export `theme="light"` and `theme="dark"` SVGs and rasterize via `node scripts/render.mjs --svg-in <in.svg> --png <out.png> --scale 2 --profile <brand>`.
5. **Visual QA**: Open every generated `.png` with your file/image-reading tool and verify zero text clipping, overlaps, contrast failures, or misordered categories; run `UPSTREAM-SKILL.md` §9 taste gate.
6. **Reproducible output**: Save the vector deliverable (`.svg`/`.pdf`), raster preview (`.png`), and reproducible source script (`.mjs`, `.jl`, `.R`, or `.py`) side by side in the workspace.

## Principles
- **Clarity serves a decision**: Every color, label, gridline, and node must reinforce the headline finding; remove anything decorative.
- **One brand profile across every engine**: Palette tokens, presets, and WCAG contrast guarantees live once in `profiles/*.json` and drive Observable Plot, Julia `CairoMakie`, R `ggplot2`, Python `matplotlib`, and `diagram_lib.py`.
- **Subtraction beats addition**: Deleting redundant nodes, legends, ticks, and ink yields higher-signal charts and diagrams than styling clutter.
- **Verify mathematically and visually**: Automated contrast (`validate_profile.mjs`) and geometry (`verify_geometry.py`) eliminate structural defects; inspecting rendered PNGs catches visual flaws before delivery.

## Reference
- *Fundamentals of Data Visualization* — Claus O. Wilke ([clauswilke.com/dataviz](https://clauswilke.com/dataviz/))
- *Storytelling with Data* — Cole Nussbaumer Knaflic ([storytellingwithdata.com](https://www.storytellingwithdata.com/))
- *Visual Vocabulary* — Financial Times ([Financial-Times/chart-doctor](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary))
- *WCAG 2.1 Contrast (SC 1.4.3 & 1.4.11)* — W3C ([w3.org/TR/WCAG21](https://www.w3.org/TR/WCAG21/#contrast-minimum))
- *Observable Plot* — Observable ([observablehq.com/plot](https://observablehq.com/plot/))
- *Makie / CairoMakie.jl* — Makie Org ([docs.makie.org](https://docs.makie.org/))
- *diagram-design* — Cathryn Lavery ([github.com/cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design))
- *tidyplots* (`colors_discrete_friendly` / Okabe-Ito palette) — Jan Broder Engler ([github.com/jbengler/tidyplots](https://github.com/jbengler/tidyplots))
