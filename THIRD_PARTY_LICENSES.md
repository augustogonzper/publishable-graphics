# Third-Party Licenses

This repository is MIT-licensed (see [`LICENSE`](LICENSE)) and builds upon or
bundles the following open-source projects, each under its own respective license.

## Bundled in `vendor/diagram-design/`

- **Project:** `diagram-design` by Cathryn Lavery
- **License:** MIT (`Copyright (c) 2025 Cathryn Lavery`)
- **Upstream:** https://github.com/cathrynlavery/diagram-design (pinned in [`vendor/diagram-design/UPSTREAM.txt`](vendor/diagram-design/UPSTREAM.txt))
- **License files:** [`vendor/diagram-design/LICENSE`](vendor/diagram-design/LICENSE) and [`vendor/diagram-design/THIRD_PARTY_LICENSES.md`](vendor/diagram-design/THIRD_PARTY_LICENSES.md) (covers bundled icon sets from Tabler Icons [MIT], Simple Icons [CC0 1.0], `log-z/logos` [MIT], Devicon [MIT], Instrument Serif [OFL 1.1], and one-off public domain / illustrative marks).

## Color Palettes & Design References

- **`profiles/tidyplots.json`:** Discrete palette (`categorical`) is derived from `colors_discrete_friendly` in [`tidyplots`](https://github.com/jbengler/tidyplots) (Jan Broder Engler, MIT License), itself adapted from the Okabe–Ito colorblind-safe palette (2002/2008).

## External Runtime Dependencies (Not Bundled)

Installed separately via npm, CDN, or language package managers:

- **Observable Plot** (`@observablehq/plot`) — ISC License ([github.com/observablehq/plot](https://github.com/observablehq/plot))
- **D3** (`d3`) — ISC License ([github.com/d3/d3](https://github.com/d3/d3))
- **jsdom** (`jsdom`) — MIT License ([github.com/jsdom/jsdom](https://github.com/jsdom/jsdom))
- **resvg-js** (`@resvg/resvg-js`) — MPL-2.0 License ([github.com/thx/resvg-js](https://github.com/thx/resvg-js))
- **Optional scientific engines** documented in [`references/engines.md`](references/engines.md): `CairoMakie.jl` / `AlgebraOfGraphics.jl` (MIT), `ggplot2` / `svglite` / `ragg` (MIT / GPL), and `matplotlib` (PSF-based).
