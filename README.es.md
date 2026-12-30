[English](README.md) | [Español](README.es.md)

# Gráficos y Diagramas Publicables (`publishable-graphics`)

**Gráficos de datos y diagramas editoriales de calidad publicable para cualquier agente de IA.**  
Funciona con Claude Code, Codex CLI, Antigravity, Cursor, Gemini CLI, GitHub Copilot y cualquier entorno compatible con el estándar abierto [Agent Skills](https://agentskills.io/).

Apuntá tu agente a un dataset, script de análisis o arquitectura de software y obtené **visualizaciones limpias listas para informes, presentaciones o papers** — sin ruido visual por defecto, sin leyendas sueltas, sin flechas superpuestas y sin fallos de contraste.

---

## Qué produce

| Gráficos ejecutivos (Observable Plot, Julia, R, Python) | Figuras científicas (`tidyplots` + modo `\caption`) | Diagramas editoriales (`diagram_lib.py` + `diagram-design`) |
|---|---|---|
| ![Ejemplo de gráfico de barras agrupadas](examples/margen-pasarela.png) | ![Ejemplo de figura científica multipanel](examples/scientific/dose_response.png) | ![Ejemplo de diagrama C4 de contenedores](examples/diagramas/19-contenedores.png) |
| **Título que afirma el hallazgo con su número**, contexto en gris + un solo acento de marca, etiquetas directas, formato numérico local y pie con fuente/supuestos. | **Paneles A/B listos para paper**, paleta Okabe–Ito segura para daltonismo, bandas IC 95% + réplicas, ticks hacia adentro y sin título interno para `\caption`. | **Título con la conclusión**, conectores ortogonales redondeados (`elbow()`), etiquetas de flecha con máscara opaca, formas con significado y cero tramos superpuestos. |

---

## Qué podés esperar

- **Un solo perfil de marca para todos los motores:** Definís colores, tipografía, locale y presets de tamaño (`report`, `slide-16x9`, `print-single`, `print-double`, `social-square`) una vez en `profiles/*.json` y se aplican igual en **Observable Plot**, **Julia (`CairoMakie.jl` / `AlgebraOfGraphics.jl`)**, **R (`ggplot2`)**, **Python (`matplotlib`)** y **diagramas SVG**.
- **Contraste WCAG 2.1 verificado antes de renderizar:** `scripts/validate_profile.mjs` valida 28 ratios de contraste claro/oscuro por perfil (`>= 4.5:1` en textos/acentos, `>= 3.0:1` en trazos) antes de entregar.
- **Cero gráficos genéricos de librería:** Cada gráfico cumple 10 reglas editoriales no negociables (barras desde 0, mínima tinta, etiquetado directo, orden intencional, ejes honestos y fuente/supuestos visibles).
- **Diagramas verificados geométricamente sin Playwright:** `diagram_lib.py` genera SVGs accesibles (`<title>`, `<desc>`, `aria-labelledby`, CSS claro/oscuro), pasa `self_check.py` + `verify_geometry.py`, y se rasteriza a PNG con `render.mjs --svg-in` (`@resvg/resvg-js`).
- **Código fuente reproducible junto a cada pieza:** Cada SVG/PNG/PDF se guarda junto a su script `.mjs`, `.jl`, `.R` o `.py` para regenerar al instante cuando cambian los datos.

---

## Probá pedirle a tu agente

- *"Graficá este CSV como barras horizontales ordenadas para una presentación 16:9 en modo oscuro usando el perfil `violet`."*
- *"Creá una figura en Julia `CairoMakie.jl` a ancho de una columna de journal (`print-single`, `pt_per_unit = 1`) con estos resultados."*
- *"Armá un perfil de marca nuevo en `profiles/acme.json` a partir de `#0F4C81`, validá WCAG y re-renderizá los gráficos del informe."*
- *"Dibujá el diagrama de contenedores C4 y la máquina de estados de nuestro checkout, verificá la geometría y exportá previews PNG claro/oscuro."*

---

## Motores y salidas soportadas

| Caso de uso | Motor | Salida vectorial / interactiva | Guía |
|---|---|---|---|
| Gráficos sueltos, decks, entrega a diseño | **Observable Plot** (`scripts/render.mjs`) | SVG con `<text>` editable + PNG 2x (claro/oscuro) | [references/engines.md](references/engines.md) |
| Reportes web o explicadores interactivos | **Observable Plot** (`templates/artifact-plot.html`) | HTML responsivo con redibujado claro/oscuro en vivo | [templates/artifact-plot.html](templates/artifact-plot.html) |
| Figuras científicas, papers, flujos en Julia | **Julia `CairoMakie.jl`** (+ `AlgebraOfGraphics.jl`) | PDF/SVG en pt exactos (`pt_per_unit = 1`) + PNG 300 DPI | [references/engines.md](references/engines.md) |
| Reportes estadísticos en R | **R `ggplot2`** + `svglite` / `ragg` | SVG editable + PNG 300 DPI | [references/engines.md](references/engines.md) |
| Ciencia de datos y notebooks en Python | **Python `matplotlib`** / **Altair** | SVG editable (`svg.fonttype="none"`) + PNG | [references/engines.md](references/engines.md) |
| Diagramas de arquitectura, procesos y estados | **Python `diagram_lib.py`** + `vendor/diagram-design` | SVG accesible claro/oscuro + PNG | [profiles/diagramas.md](profiles/diagramas.md) |

---

## Instalación e inicio rápido

### 1. Instalar la skill en tu agente de IA
Copiá o enlazá (symlink) esta carpeta como `publishable-graphics` en el directorio de skills de tu agente (o instalá con `npx skills add augustogonzper/publishable-graphics`):
- **Estándar abierto / Codex / Antigravity (proyecto):** `.agents/skills/publishable-graphics/`
- **Antigravity (global):** `~/.gemini/config/skills/publishable-graphics/`
- **Claude Code:** `.claude/skills/publishable-graphics/` (o `~/.claude/skills/publishable-graphics/`)
- **Cursor:** `.cursor/skills/publishable-graphics/`

### 2. Instalar dependencias de Node (una sola vez, para `render.mjs` y rasterización PNG)
```bash
cd scripts
npm install
```

### 3. Ejecutar validaciones y ejemplos
```bash
# Validar todos los perfiles de marca (esquema + WCAG 2.1)
node scripts/validate_profile.mjs

# Renderizar un gráfico en modo claro u oscuro
node scripts/render.mjs examples/margen-pasarela.mjs examples/margen-pasarela.svg --png examples/margen-pasarela.png --scale 2 --profile violet
node scripts/render.mjs examples/margen-pasarela.mjs out-dark.svg --png out-dark.png --profile violet --dark --preset slide-16x9

# Rasterizar cualquier diagrama SVG a PNG sin Playwright
node scripts/render.mjs --svg-in examples/diagramas/19-contenedores.svg --png preview.png --scale 2 --profile violet
```

---

## Estructura del repositorio

```text
publishable-graphics/
├── SKILL.md                  # Instrucciones agnósticas al agente
├── README.md                 # Documentación en inglés
├── README.es.md              # Documentación en español
├── profiles/                 # Perfiles JSON (default, tidyplots, violet) y estilo de diagramas
├── references/engines.md     # Loaders y plantillas para Julia, Observable Plot, R y Python
├── scripts/                  # render.mjs, validate_profile.mjs, diagram_lib.py, package.json
├── templates/                # Plantilla HTML responsiva con soporte claro/oscuro
├── examples/                 # Ejemplos verificados de gráfico y diagramas C4/estados
└── vendor/diagram-design/    # Guías, plantillas y verificadores geométricos del upstream
```

---

## Origen y evolución

Esta skill nació combinando dos bases open-source dentro de un único flujo editorial (empaquetada inicialmente como `publishable-charts.skill` para Claude):
1. **Observable Plot** ([observablehq/plot](https://github.com/observablehq/plot), licencia ISC) para gráficos de datos.
2. **`diagram-design`** de Cathryn Lavery ([cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design), licencia MIT, fijado en [UPSTREAM.txt](vendor/diagram-design/UPSTREAM.txt) en el commit `6b8ce86`) para tipos de diagramas y verificación geométrica, extendido con [profiles/diagramas.md](profiles/diagramas.md) y [scripts/diagram_lib.py](scripts/diagram_lib.py).

<details>
<summary>Qué cambió desde la v1 inicial (<code>publishable-charts.skill</code>) hasta esta versión</summary>

| Área | v1 inicial (`publishable-charts.skill`) | Versión actual (`publishable-graphics`) |
|---|---|---|
| **Motores de gráficos** | Atado exclusivamente a **Observable Plot** (Node + HTML). | Multi-motor en [references/engines.md](references/engines.md): **Julia (`CairoMakie.jl` + `AlgebraOfGraphics.jl`)**, **R (`ggplot2` + `svglite`/`ragg`)**, **Python (`matplotlib`/`altair`)** y **Observable Plot**, todos leyendo `profiles/*.json`. |
| **Dependencias (`scripts/package.json`)** | `render.mjs` importaba `d3` sin declararlo en `package.json`. | Se agregó `"d3": "^7.9.0"` explícitamente y los scripts npm `render` y `validate-profiles`. |
| **Renderizador CLI (`scripts/render.mjs`)** | `esc()` no escapaba `"` ni `'`; `--profile` fallaba con `\` en Windows; los flags fallaban antes de los posicionales; `wrap()` emitía línea vacía si la primera palabra era larga; solo modo claro. | Escape XML completo; resolución de rutas compatible con Windows; parser de flags independiente del orden; fix de `wrap()`; soporte para `--preset`, `--dark` y `--svg-in` (rasterización SVG→PNG con `@resvg/resvg-js` sin Playwright). |
| **WCAG y perfiles (`profiles/*.json`)** | `good` (`#1F9E89`) fallaba WCAG AA (`3.33:1`); `margen-pasarela.mjs` usaba `#8C8C96` con texto blanco (`3.33:1`); el perfil de marca de ejemplo copiaba el azul (`#2f6fdb`) en `diagram`; sin paleta `dark` ni validador. | Nuevo [scripts/validate_profile.mjs](scripts/validate_profile.mjs) (28 chequeos WCAG 2.1 por perfil); agregado perfil científico [tidyplots.json](profiles/tidyplots.json); `good` oscurecido a `#147A6A` (`5.22:1`); agregado `contextDark` (`>= 5.18:1`), bloques `dark`, 5 `presets` y [violet.json](profiles/violet.json) anonimizado (`#5B3FD9` / `#9E8BEB`). |
| **Librería de diagramas (`scripts/diagram_lib.py`)** | Los SVG fallaban `self_check.py` (usaban `aria-label` en vez de `<title>`/`<desc>` + `aria-labelledby`); `warnings` global no se reiniciaba; ancho y fuente fijos; sin rectángulo de fondo, etiquetas con máscara ni modo claro/oscuro estático. | Emite `<title id="{mid}-title">`, `<desc id="{mid}-desc">` y `aria-labelledby` (pasa `self_check.py`); agrega `reset_warnings()`, `edge_label()`, `legend()`, `.dg-bg`, `width`/`font` del perfil y `theme="auto"\|"light"\|"dark"`. |
| **Ejemplos de diagramas** | `19-contenedores.svg` tenía 2 rutas superpuestas detectadas por `verify_geometry.py` (155 px y 110 px); `maquina_de_estados.py` no usaba los helpers de `diagram_lib.py`. | Rutas corregidas en [arquitectura_c4.py](examples/diagramas/arquitectura_c4.py) y unificado [maquina_de_estados.py](examples/diagramas/maquina_de_estados.py); los 3 SVG incluidos pasan `self_check.py` y `verify_geometry.py` con `0` hallazgos. |
| **Plantilla HTML (`templates/artifact-plot.html`)** | `resize` redibujaba sin debounce; no reaccionaba a cambios de `prefers-color-scheme`; `es-PY` fijo. | `resize` con debounce de 150 ms, listener `matchMedia` para modo oscuro, `LOCALE` configurable y notas para uso offline. |
| **Skill del agente (`SKILL.md`)** | Escrita en español; atada a herramientas exclusivas de Claude (`Claude Doc`, `SendUserFile`, `--cds-*`), Playwright para previews y solo `python3`; se solapaba con skills de arquitectura de repos. | Reescrita en inglés y hecha **agnóstica al agente** (sin nombres de herramientas propias de un host ni dependencias de skills hermanas); preview PNG sin Playwright (`--svg-in`); soporte `python3`/`python` + `uv run`; frontera clara frente a documentación viva de repositorios. |

</details>

---

## Licencia

Licencia MIT — ver [LICENSE](LICENSE) y [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
