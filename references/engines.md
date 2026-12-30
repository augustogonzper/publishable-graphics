# Multi-Engine Implementation Cookbook

Every charting engine reads the exact same brand profile JSON (`profiles/<brand>.json`) and enforces the same 10 editorial rules from [SKILL.md](../SKILL.md). Pick the engine that matches the user's analysis stack and output requirement.

## Shared Profile & Preset Contract

All profiles in `profiles/*.json` expose:
- **Light tokens**: `name`, `locale`, `font`, `fontFallback`, `fontSize`, `titleSize`, `width`, `height`, `padding`, `marginLeft`, `marginRight`, `marginBottom`, `background`, `text`, `textSecondary`, `grid`, `context`, `contextDark`, `accent`, `accentDark`, `categorical`, `sequential`, `diverging`, `good`, `bad`.
- **Dark chart palette** (`dark`): `background`, `text`, `textSecondary`, `grid`, `context`, `contextDark`, `accent`, `accentDark`, `good`, `bad`.
- **Medium presets** (`presets`):

| Preset | Pixels (`width × height`) | Physical (`widthIn × heightIn`) | Points (`72 pt/in`) | Typical Use |
|---|---:|---:|---:|---|
| `report` | `760 × 380` | `6.5 × 3.4 in` | `468 × 245 pt` | Documents, memos, web reports |
| `slide-16x9` | `960 × 500` | `10.0 × 5.2 in` | `720 × 374 pt` | Widescreen decks (`.pptx`, Keynote) |
| `print-single` | `440 × 280` | `3.5 × 2.4 in` | `252 × 173 pt` | Single-column journal / paper figure |
| `print-double` | `720 × 360` | `7.0 × 3.6 in` | `504 × 259 pt` | Full-width two-column journal figure |
| `social-square` | `720 × 720` | `6.0 × 6.0 in` | `432 × 432 pt` | Social posts and standalone cards |

Screen-first engines (Observable Plot) consume `width` / `height` (px); print-capable scientific engines (Julia `CairoMakie`, R `ggplot2`, Python `matplotlib`) consume `widthIn` / `heightIn` (inches, or `widthIn * 72` points).

Validate any new or edited profile before using it in any engine:

```bash
node scripts/validate_profile.mjs                    # validates all profiles/*.json
node scripts/validate_profile.mjs profiles/brand.json
```

---

## A. Julia (`CairoMakie.jl` + `AlgebraOfGraphics.jl`)

### When to Choose Julia
- The analysis already lives in Julia (scripts, Pluto, Quarto, or Jupyter with IJulia).
- Scientific, econometric, or journal figures requiring exact physical dimensions (`1 in = 72 pt`, `1 cm = 28.346 pt`, `pt_per_unit = 1`) and crisp vector PDF/SVG or 300 DPI PNG exports.
- High-density scientific visuals (many points, ribbons, confidence intervals, multi-panel `GridLayout` small multiples) where Makie's layout engine excels.

Always prefer **`CairoMakie`** over `GLMakie` for 2D publication exports: it produces deterministic vector PDF/SVG, runs headless in CI, and avoids GPU anti-aliasing artifacts.

### 1. Profile Loader (`load_publishable_theme`)

Copy-pasteable helper using `JSON3` and `CairoMakie` that maps every token and preset from `profiles/*.json` directly into a `CairoMakie.Theme`:

```julia
using CairoMakie
using JSON3
using Printf

"""
    load_publishable_theme(profile_path; dark=false, preset="report")

Load a publishable-graphics JSON profile and return `(theme, tokens, size_pt)`.
`size_pt` is in typographic points (1 in = 72 pt, 1 cm = 28.346 pt) so exporting
with `pt_per_unit = 1` matches physical print dimensions exactly.
"""
function load_publishable_theme(
    profile_path::AbstractString;
    dark::Bool = false,
    preset::AbstractString = "report",
)
    raw = JSON3.read(read(profile_path, String), Dict{String, Any})
    tokens = copy(raw)

    presets = get(raw, "presets", Dict{String, Any}())
    if haskey(presets, preset)
        merge!(tokens, presets[preset])
    end
    if dark && haskey(raw, "dark")
        merge!(tokens, raw["dark"])
    end

    # Makie expects a single installed family name, not a CSS fallback stack
    font_family = String(get(tokens, "fontFallback", "DejaVu Sans"))
    font_sz = Float64(tokens["fontSize"])
    title_sz = Float64(tokens["titleSize"])
    pad = Int(round(tokens["padding"]))

    bg = String(tokens["background"])
    fg = String(tokens["text"])
    fg_sec = String(tokens["textSecondary"])
    grid_col = String(tokens["grid"])
    cat_colors = String.(tokens["categorical"])

    w_in = Float64(get(tokens, "widthIn", tokens["width"] / 96.0))
    h_in = Float64(get(tokens, "heightIn", tokens["height"] / 96.0))
    size_pt = (round(Int, w_in * 72), round(Int, h_in * 72))

    theme = Theme(
        size = size_pt,
        figure_padding = pad,
        backgroundcolor = bg,
        textcolor = fg,
        fontsize = font_sz,
        # Ensure the bold face exists on your system (or use "DejaVu Sans" / "DejaVu Sans Bold")
        fonts = (; regular = font_family, bold = "$font_family Bold"),
        palette = (; color = cat_colors),
        Axis = (
            backgroundcolor = bg,
            topspinevisible = false,
            rightspinevisible = false,
            leftspinevisible = false,
            bottomspinevisible = true,
            bottomspinecolor = fg,
            bottomspinewidth = 0.8,
            xticksvisible = false,
            yticksvisible = false,
            xgridvisible = false,
            ygridvisible = true,
            ygridcolor = grid_col,
            ygridwidth = 0.8,
            titlealign = :left,
            titlesize = title_sz,
            titlecolor = fg,
            titlegap = 8,
            subtitlesize = font_sz + 1,
            subtitlecolor = fg_sec,
            subtitlegap = 12,
            xticklabelcolor = fg_sec,
            yticklabelcolor = fg_sec,
            xlabelcolor = fg_sec,
            ylabelcolor = fg_sec,
        ),
        Legend = (
            framevisible = false,
            backgroundcolor = :transparent,
            labelcolor = fg_sec,
        ),
    )

    return theme, tokens, size_pt
end

"""
    format_locale(x; locale="es-PY", digits=0)

Format numbers with locale-appropriate thousands and decimal separators
so axes and direct labels never print raw floats like `100000.0`.
"""
function format_locale(x::Real; locale::AbstractString = "es-PY", digits::Int = 0)
    dot_thousands = any(p -> startswith(lowercase(locale), p), ("es", "pt", "de", "it", "nl"))
    tsep, dsep = dot_thousands ? (".", ",") : (",", ".")
    neg = x < 0 ? "-" : ""
    parts = split(Printf.format(Printf.Format("%.$(digits)f"), abs(Float64(x))), ".")
    grouped = reverse(join(join.(Iterators.partition(reverse(parts[1]), 3)), tsep))
    return digits == 0 ? neg * grouped : string(neg, grouped, dsep, parts[2])
end
```

### 2. Complete Minimal Publication Chart

Gray context + single brand `accent`, direct labels with `text!`, left-aligned title/subtitle, bottom-left footer `Label`, and multi-format export:

```julia
theme, tokens, size_pt = load_publishable_theme("profiles/default.json"; dark = false, preset = "report")

categories = ["Gateway 2%", "Gateway 3,5%", "Gateway 5%"]
retained_pct = [67.0, 46.0, 24.0]
focal_idx = 3

colors = [i == focal_idx ? tokens["accent"] : (i == 2 ? tokens["contextDark"] : tokens["context"]) for i in eachindex(categories)]
value_labels = [format_locale(v; locale = tokens["locale"]) * "%" for v in retained_pct]

fig = with_theme(theme) do
    f = Figure(size = size_pt)
    ax = Axis(
        f[1, 1];
        title = "At a 5% gateway fee, only 24% of net margin remains",
        subtitle = "Share of platform fee retained on a Gs. 100.000 ticket, by processor rate (%)",
        xticks = (eachindex(categories), categories),
        ytickformat = ys -> [format_locale(y; locale = tokens["locale"]) * "%" for y in ys],
    )
    ylims!(ax, 0, 82)

    barplot!(ax, eachindex(categories), retained_pct; color = colors, width = 0.55)
    text!(
        ax,
        eachindex(categories),
        retained_pct;
        text = value_labels,
        align = (:center, :bottom),
        offset = (0, 6),
        fontsize = tokens["fontSize"] - 1,
        font = :bold,
        color = tokens["text"],
    )

    Label(
        f[2, 1],
        "Note: Platform absorbs gateway fee; excludes KYC and infra.  |  Source: Fee schedule v11 (assumed rates).",
        halign = :left,
        justification = :left,
        fontsize = tokens["fontSize"] - 1,
        color = tokens["textSecondary"],
        tellwidth = false,
    )
    rowgap!(f.layout, 1, 10)
    f
end

# Exact physical vector exports (1 unit = 1 pt)
save("chart.svg", fig; pt_per_unit = 1)
save("chart.pdf", fig; pt_per_unit = 1)

# High-DPI raster exports: px_per_unit = 2 (144 DPI) or 300 / 72 (~4.17 for 300 DPI print)
save("chart.png", fig; px_per_unit = 2)
save("chart-300dpi.png", fig; px_per_unit = 300 / 72)
```

For **horizontal bar charts** (`barplot!(...; direction = :x)`), flip the grid and baseline in `Axis(...)`: set `xgridvisible = true`, `ygridvisible = false`, `bottomspinevisible = false`, `leftspinevisible = true`, `leftspinecolor = tokens["text"]`.

### 3. Declarative Specs with `AlgebraOfGraphics.jl`

`AlgebraOfGraphics` inherits the active Makie theme automatically. Use `draw!(fig[1, 1], spec; axis = ...)` to embed into a `Figure` with a footer `Label` while avoiding automatic side legends (or use `draw(spec; figure = (; size = size_pt), axis = ...)` when you want AoG to construct the `Figure`):

```julia
using AlgebraOfGraphics, DataFrames

set_theme!(theme)

spec = data(df) *
    mapping(:month => "Month", :retention => "Retention (%)", color = :cohort) *
    visual(Lines; linewidth = 2.2)

fig = Figure(size = size_pt)
grid = draw!(
    fig[1, 1],
    spec,
    scales(Color = (; palette = [tokens["context"], tokens["accent"]]));
    axis = (;
        title = "Cohort 2026 retains 68% at month 6, +14 pp above 2025",
        subtitle = "Active users remaining by month since signup (%)",
    ),
)

# Direct end-of-line labels on the drawn axis
ax = grid[1, 1].axis
for sub in groupby(df, :cohort)
    last_row = last(sub)
    is_focal = last_row.cohort == "2026"
    text!(
        ax, last_row.month, last_row.retention;
        text = "  $(last_row.cohort) ($(format_locale(last_row.retention; locale = tokens["locale"]))%)",
        align = (:left, :center),
        font = is_focal ? :bold : :regular,
        color = is_focal ? tokens["accent"] : tokens["textSecondary"],
    )
end

Label(
    fig[2, 1],
    "Source: Internal cohort ledger, Jan–Jun 2026.",
    halign = :left,
    fontsize = tokens["fontSize"] - 1,
    color = tokens["textSecondary"],
    tellwidth = false,
)
save("cohorts.pdf", fig; pt_per_unit = 1)
```

### 4. Julia Trade-offs & Gotchas
- **SVG text is converted to vector paths by default**: Cairo renders glyphs as `<path>` outlines in SVG. This guarantees identical typography across every machine and journal pipeline (zero font substitution), **but the SVG text is not editable in Figma or Illustrator**. If a designer needs editable SVG text, use Observable Plot (`scripts/render.mjs`), R `svglite`, or Python `matplotlib` (`svg.fonttype = "none"`).
- **Native LaTeX/TeX typography**: If a journal paper requires exact LaTeX Computer Modern typesetting and `\ref{}`/macro integration, use `PGFPlotsX.jl` (exports TikZ/PGFPlots) with the same hex tokens from `profiles/*.json`.
- **Single font family**: Makie does not parse CSS comma-separated font lists. Pass a single installed family name (or `tokens["fontFallback"]`).
- **Physical dimensions**: Use `1 in = 72 pt` and `1 cm = 28.346 pt`. Always pass `pt_per_unit = 1` for SVG/PDF; for PNG at target `dpi`, pass `px_per_unit = dpi / 72` (or `px_per_unit = 2` / `3` for quick screen/slide exports).

---

## B. Observable Plot (Node ESM + Interactive HTML)

### When to Choose Observable Plot
- Standalone reports, pitch decks, web articles, or handoffs to designers who need **editable `<text>` SVG** in Figma or Illustrator.
- Zero-browser headless rendering via Node (`scripts/render.mjs`) with automatic editorial checks (missing title/source, title without a number, accidental external legend).
- Responsive, dark-mode-aware interactive web artifacts via [artifact-plot.html](../templates/artifact-plot.html).

### 1. CLI Rendering (`scripts/render.mjs`)

One-time dependency install inside `scripts/`:

```bash
cd scripts && npm install
```

Render a chart spec to SVG (and optionally PNG):

```bash
node scripts/render.mjs <spec.mjs> <out.svg> \
  [--png <out.png>] [--scale 2] [--width 760] \
  [--profile default] [--preset report] [--dark]
```

Flags can appear in any position. `--profile` accepts a profile name in `profiles/` (without `.json`) or any Unix/Windows path to a `.json` file. `--preset` merges dimensions and typography from `theme.presets[preset]` before any explicit `--width` override. `--dark` merges `theme.dark`.

Direct SVG-to-PNG rasterization (also used to preview `diagram_lib.py` SVGs without Playwright):

```bash
node scripts/render.mjs --svg-in <in.svg> --png <out.png> [--scale 2] [--profile default]
```

### 2. Spec Skeleton (`.mjs`)

See [margen-pasarela.mjs](../examples/margen-pasarela.mjs) for a full working example.

```js
export const meta = {
  title: "At a 5% gateway fee, net retention falls to 24%",
  subtitle: "Share of platform fee kept after payment processing (%), by rate",
  note: "Assumption: platform absorbs gateway fee. Excludes KYC.",
  source: "Internal fee schedule v11; assumed gateway rates.",
};

export default (Plot, theme, d3) => {
  const fmt = (v) => v.toLocaleString(theme.locale);
  const data = [
    { rate: "2%", retained: 0.67, tone: theme.context, labelFill: theme.text },
    { rate: "3,5%", retained: 0.46, tone: theme.contextDark, labelFill: "#FFFFFF" },
    { rate: "5%", retained: 0.24, tone: theme.accent, labelFill: "#FFFFFF" },
  ];

  return {
    height: theme.height,
    x: { label: null, domain: data.map((d) => d.rate), tickSize: 0 },
    y: { label: null, domain: [0, 1], tickFormat: "%", grid: true, ticks: 5, tickSize: 0 },
    marks: [
      Plot.ruleY([0], { stroke: theme.text }),
      Plot.barY(data, { x: "rate", y: "retained", fill: "tone" }),
      Plot.text(data, {
        x: "rate",
        y: "retained",
        text: (d) => `${fmt(Math.round(d.retained * 100))}%`,
        dy: -8,
        fontSize: theme.fontSize - 1,
        fontWeight: 600,
        fill: theme.text,
      }),
    ],
  };
};
```

### 3. Interactive HTML Artifacts
Start from [artifact-plot.html](../templates/artifact-plot.html). Update the CSS custom properties (`:root` and `@media (prefers-color-scheme: dark)`) and `const LOCALE` to match the active profile. The template handles debounced window resizing (150 ms) and live `prefers-color-scheme: dark` redraws automatically. For offline environments, vendor `@observablehq/plot` locally instead of importing from jsDelivr.

---

## C. R (`ggplot2` + `svglite` / `ragg`)

### When to Choose R
- R Markdown, Quarto, or Tidyverse analytical pipelines.
- Statistical modeling outputs (GAMs, mixed models, survival curves, tidy uncertainty intervals) that naturally live in data frames.

### 1. Profile Loader & Theme (`theme_publishable`)

```r
library(ggplot2)
library(jsonlite)
library(scales)

load_publishable_profile <- function(profile_path, dark = FALSE, preset = "report") {
  p <- fromJSON(profile_path, simplifyVector = TRUE)
  if (!is.null(p$presets[[preset]])) {
    for (k in names(p$presets[[preset]])) p[[k]] <- p$presets[[preset]][[k]]
  }
  if (isTRUE(dark) && !is.null(p$dark)) {
    for (k in names(p$dark)) p[[k]] <- p$dark[[k]]
  }
  p
}

theme_publishable <- function(profile_or_path, dark = FALSE, preset = "report") {
  p <- if (is.character(profile_or_path)) {
    load_publishable_profile(profile_or_path, dark = dark, preset = preset)
  } else {
    profile_or_path
  }
  fam <- if (!is.null(p$fontFallback)) p$fontFallback else "sans"
  theme_minimal(base_size = p$fontSize, base_family = fam) +
    theme(
      plot.background       = element_rect(fill = p$background, color = NA),
      panel.background      = element_rect(fill = p$background, color = NA),
      panel.grid.major.x    = element_blank(),
      panel.grid.minor      = element_blank(),
      panel.grid.major.y    = element_line(color = p$grid, linewidth = 0.4),
      axis.ticks            = element_blank(),
      axis.title            = element_blank(),
      axis.text             = element_text(color = p$textSecondary),
      plot.title            = element_text(size = p$titleSize, face = "bold", color = p$text, hjust = 0),
      plot.subtitle         = element_text(size = p$fontSize + 1, color = p$textSecondary, hjust = 0, margin = margin(b = 12)),
      plot.caption          = element_text(size = p$fontSize - 1, color = p$textSecondary, hjust = 0, margin = margin(t = 10)),
      plot.title.position   = "plot",
      plot.caption.position = "plot",
      plot.margin           = margin(p$padding, p$padding, p$padding, p$padding, unit = "pt"),
      legend.position       = "none"
    )
}

locale_label <- function(locale = "es-PY", accuracy = 1, suffix = "") {
  dot_thousands <- grepl("^(es|pt|de|it|nl)", tolower(locale))
  label_number(
    accuracy = accuracy,
    big.mark = if (dot_thousands) "." else ",",
    decimal.mark = if (dot_thousands) "," else ".",
    suffix = suffix
  )
}
```

### 2. Minimal Example & Publication Exports

```r
p <- load_publishable_profile("profiles/default.json", dark = FALSE, preset = "report")
fmt_pct <- locale_label(p$locale, accuracy = 1, suffix = "%")

df <- data.frame(
  rate = factor(c("2%", "3,5%", "5%"), levels = c("2%", "3,5%", "5%")),
  retained = c(67, 46, 24),
  fill_col = c(p$context, p$contextDark, p$accent)
)

g <- ggplot(df, aes(x = rate, y = retained, fill = I(fill_col))) +
  geom_col(width = 0.58) +
  geom_hline(yintercept = 0, color = p$text, linewidth = 0.4) +
  geom_text(aes(label = fmt_pct(retained)), vjust = -0.6, fontface = "bold", size = 3.5, color = p$text) +
  scale_y_continuous(limits = c(0, 82), labels = fmt_pct, expand = expansion(mult = c(0, 0.02))) +
  labs(
    title    = "At a 5% gateway fee, only 24% of net margin remains",
    subtitle = "Share of platform fee retained on a Gs. 100.000 ticket, by processor rate",
    caption  = "Note: Platform absorbs gateway fee. Source: Fee schedule v11."
  ) +
  theme_publishable(p)

# Editable SVG via svglite + crisp 300 DPI PNG via ragg
svglite::svglite("chart.svg", width = p$widthIn, height = p$heightIn)
print(g)
dev.off()

ragg::agg_png("chart.png", width = p$widthIn, height = p$heightIn, units = "in", res = 300)
print(g)
dev.off()
```

For crowded scatter plots or end-of-line series labels, replace `geom_text()` with `ggrepel::geom_text_repel(..., seed = 42, segment.color = p$grid)` to avoid overlapping text.

---

## D. Python (`matplotlib` / `altair`)

### When to Choose Python
- Python data science workflows (pandas, polars, NumPy, scikit-learn, Jupyter/Quarto).
- Run via `python3` / `python`, or `uv run --with matplotlib python chart.py` in `uv`-managed environments.

### 1. Profile Loader (`apply_publishable_profile`)

```python
import json
from pathlib import Path
import matplotlib.pyplot as plt
from cycler import cycler


def apply_publishable_profile(profile_path: str, dark: bool = False, preset: str = "report"):
    """Load profiles/*.json into matplotlib rcParams and return (tokens, figsize_in)."""
    p = json.loads(Path(profile_path).read_text(encoding="utf-8"))
    if preset in p.get("presets", {}):
        p.update(p["presets"][preset])
    if dark and "dark" in p:
        p.update(p["dark"])

    font_family = p.get("fontFallback", "DejaVu Sans")
    plt.rcParams.update({
        "svg.fonttype": "none",  # Keep text editable in SVG (do not convert to paths)
        "font.family": "sans-serif",
        "font.sans-serif": [font_family, "DejaVu Sans"],
        "font.size": p["fontSize"],
        "figure.facecolor": p["background"],
        "axes.facecolor": p["background"],
        "savefig.facecolor": p["background"],
        "savefig.dpi": 300,
        "text.color": p["text"],
        "axes.labelcolor": p["textSecondary"],
        "axes.edgecolor": p["text"],
        "axes.linewidth": 0.8,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.spines.left": False,
        "axes.grid": True,
        "axes.grid.axis": "y",
        "axes.axisbelow": True,
        "grid.color": p["grid"],
        "grid.linewidth": 0.7,
        "xtick.color": p["textSecondary"],
        "ytick.color": p["textSecondary"],
        "xtick.major.size": 0,
        "ytick.major.size": 0,
        "axes.prop_cycle": cycler(color=p["categorical"]),
    })
    figsize = (p.get("widthIn", p["width"] / 96), p.get("heightIn", p["height"] / 96))
    return p, figsize


def format_locale(value: float, locale: str = "es-PY", digits: int = 0) -> str:
    s = f"{value:,.{digits}f}"
    if locale.lower().startswith(("es", "pt", "de", "it", "nl")):
        return s.replace(",", "_").replace(".", ",").replace("_", ".")
    return s
```

### 2. Minimal Example & Export

```python
p, figsize = apply_publishable_profile("profiles/default.json", dark=False, preset="report")

rates = ["2%", "3,5%", "5%"]
retained = [67, 46, 24]
colors = [p["context"], p["contextDark"], p["accent"]]

fig, ax = plt.subplots(figsize=figsize, constrained_layout=False)
bars = ax.bar(rates, retained, color=colors, width=0.55)
ax.set_ylim(0, 82)
ax.yaxis.set_major_formatter(lambda v, _: f"{format_locale(v, p['locale'])}%")

for bar, val in zip(bars, retained):
    ax.text(
        bar.get_x() + bar.get_width() / 2,
        val + 2,
        f"{format_locale(val, p['locale'])}%",
        ha="center",
        va="bottom",
        fontsize=p["fontSize"] - 1,
        fontweight="bold",
        color=p["text"],
    )

fig.text(0.06, 0.94, "At a 5% gateway fee, only 24% of net margin remains", fontsize=p["titleSize"], fontweight="bold", color=p["text"])
fig.text(0.06, 0.87, "Share of platform fee retained on a Gs. 100.000 ticket, by processor rate", fontsize=p["fontSize"], color=p["textSecondary"])
fig.text(0.06, 0.03, "Note: Platform absorbs gateway fee. Source: Fee schedule v11.", fontsize=p["fontSize"] - 1, color=p["textSecondary"])
fig.subplots_adjust(left=0.10, right=0.96, top=0.78, bottom=0.16)

fig.savefig("chart.svg")
fig.savefig("chart.png", dpi=300)
```

### 3. Interactive Python Option (`Altair` / Vega-Lite)
When a Python notebook or Quarto page needs interactive tooltips and zoom, register an Altair theme directly from the same `profiles/*.json` tokens (`background`, `grid`, `accent`, `context`, `categorical`) using `alt.themes.register("publishable", ...)` and export static SVG/PNG with `vl-convert-python`. Always enforce the same 10 rules: finding-first title, zero tick marks, gray context + single accent, direct labels (`mark_text`), and visible source caption.

---

## E. Scientific Papers (`profiles/tidyplots.json`, Multi-Panel A/B/C & Caption Mode)

Use `profiles/tidyplots.json` (Okabe–Ito / `colors_discrete_friendly`, CVD-safe) with `preset="print-single"` (`3.5 × 2.4 in`) or `preset="print-double"` (`7.0 × 3.6 in`).

In **caption mode** (LaTeX `\caption{...}`, Typst, or Quarto `#| fig-cap:`):
- **Omit the figure title and footer** inside the graphic so they do not duplicate the manuscript caption.
- **Label subpanels `A`, `B`, `C`** (or lowercase `a`, `b`, `c` per journal style) in bold sans-serif at the top-left corner of each panel, aligned across rows/columns.
- **Use `theme_latexfonts()`** in Julia (or `mathtext` / `usetex` in Matplotlib) when axes contain math symbols ($\mu \pm \sigma$, $R^2$).

### 1. Julia (`CairoMakie.jl` Multi-Panel A/B)

```julia
using CairoMakie

theme, p, size_pt = load_publishable_theme("profiles/tidyplots.json"; preset="print-double")
set_theme!(merge(theme, theme_latexfonts()))

fig = Figure(size = size_pt)
ax_a = Axis(fig[1, 1], xlabel = "Time (h)", ylabel = L"Concentration ($\mu$M)")
ax_b = Axis(fig[1, 2], xlabel = "Condition", ylabel = L"\Delta F / F_0")

# Panel tags aligned at top-left outside each Axis
for (col, tag) in [(1, "A"), (2, "B")]
    Label(fig[1, col, TopLeft()], tag,
        fontsize = p["titleSize"], font = :bold, color = p["text"],
        padding = (0, 6, 4, 0), halign = :right)
end

# Plot using p["categorical"] (Okabe-Ito) / p["accent"] / p["context"], then export:
save("figure1.pdf", fig; pt_per_unit = 1)
save("figure1.svg", fig; pt_per_unit = 1)
save("figure1.png", fig; px_per_unit = 3) # ~300 DPI equivalent at physical pt size
```

### 2. R (`ggplot2` + `patchwork`)

```r
library(ggplot2)
library(patchwork)

t <- theme_publishable("profiles/tidyplots.json", preset = "print-double")

# Omit labs(title = ..., caption = ...) in caption mode; let patchwork tag panels
fig <- (p_a | p_b) +
  plot_annotation(
    tag_levels = "A",
    theme = theme(plot.tag = element_text(size = t$profile$titleSize, face = "bold", colour = t$profile$text))
  )

ggsave("figure1.svg", fig, width = t$width_in, height = t$height_in, device = svglite::svglite)
ragg::agg_png("figure1.png", width = t$width_in, height = t$height_in, units = "in", res = 300)
print(fig); dev.off()
```

### 3. Python (`matplotlib` Multi-Panel A/B)

```python
p, figsize = apply_publishable_profile("profiles/tidyplots.json", preset="print-double")
fig, axes = plt.subplots(1, 2, figsize=figsize, constrained_layout=True)

for ax, tag in zip(axes, ["A", "B"]):
    ax.text(-0.14, 1.06, tag, transform=ax.transAxes,
            fontsize=p["titleSize"], fontweight="bold", color=p["text"], va="top")

# No fig.suptitle() or footer in caption mode
fig.savefig("figure1.pdf")
fig.savefig("figure1.svg")
fig.savefig("figure1.png", dpi=300)
```
