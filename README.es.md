[English](README.md) | [Español](README.es.md)

# Publishable Graphics

Skill y conjunto de herramientas multi-motor para generar gráficos de datos, figuras científicas y diagramas de software. Compatible con Claude Code, Codex CLI, Antigravity, Cursor, Gemini CLI, GitHub Copilot y cualquier entorno que soporte la especificación [Agent Skills](https://agentskills.io/).

Aplica tipografía consistente, etiquetado directo, contraste WCAG 2.1 y exportación limpia a SVG, PNG y PDF en Observable Plot, Julia (`CairoMakie.jl`), R (`ggplot2`), Python (`matplotlib`) y `diagram_lib.py`.

---

## Ejemplos

| Gráficos ejecutivos (Observable Plot, Julia, R, Python) | Figuras científicas (`tidyplots` + modo `\caption`) | Diagramas de software (`diagram_lib.py` + `diagram-design`) |
|---|---|---|
| ![Ejemplo de gráfico de barras agrupadas](examples/margen-pasarela.png) | ![Ejemplo de figura científica multipanel](examples/scientific/dose_response.png) | ![Ejemplo de diagrama C4 de contenedores](examples/diagramas/19-contenedores.png) |
| Título con el hallazgo y su número, contexto en gris con un solo acento de marca, etiquetas directas, formato numérico local y pie con fuente y supuestos. | Diseño multipanel A/B, paleta Okabe-Ito segura para daltonismo, bandas IC del 95% con réplicas, ticks hacia adentro y sin título interno para `\caption` de LaTeX. | Título con la conclusión, conectores ortogonales redondeados (`elbow()`), etiquetas de flecha con máscara opaca, formas con significado y rutas sin superposiciones. |

---

## Qué incluye

- **Perfiles de marca compartidos (`profiles/*.json`):** Definís colores, tipografía, locale y presets de tamaño (`report`, `slide-16x9`, `print-single`, `print-double`, `social-square`) una sola vez y los cargás desde Observable Plot, Julia (`CairoMakie.jl` / `AlgebraOfGraphics.jl`), R (`ggplot2`), Python (`matplotlib`) o `diagram_lib.py`.
- **Generador interactivo de marcas (`scripts/build_profile.mjs`):** Crea o edita perfiles con nombre (`--name`, `--edit`), guarda rutas opcionales de logos y ajusta automáticamente la luminosidad para pasar las 28 comprobaciones de `scripts/validate_profile.mjs`.
- **Reglas editoriales y científicas:** Barras desde 0, grilla mínima, etiquetas directas sobre las series, orden intencional de categorías y modo sin título para figuras académicas.
- **Verificación de diagramas sin Playwright:** `diagram_lib.py` genera SVGs accesibles (`<title>`, `<desc>`, `aria-labelledby`, CSS claro/oscuro), pasa `self_check.py` y `verify_geometry.py`, y se rasteriza a PNG con `render.mjs --svg-in`.
- **Scripts reproducibles:** Cada SVG, PNG o PDF se guarda junto a su archivo fuente `.mjs`, `.jl`, `.R` o `.py`.

---

## Ejemplos de instrucciones

- `Graficá este CSV como barras horizontales ordenadas para una presentación 16:9 en modo oscuro usando el perfil violet.`
- `Creá una figura en Julia CairoMakie.jl a ancho de una columna de revista (print-single, pt_per_unit = 1) con estos resultados.`
- `Creá un perfil de marca nuevo en profiles/acme.json a partir de #0F4C81, validá contraste WCAG y re-renderizá los gráficos del informe.`
- `Dibujá un diagrama de contenedores C4 y una máquina de estados para el flujo de checkout, verificá la geometría y exportá vistas previas PNG en claro y oscuro.`

---

## Motores soportados

| Caso de uso | Motor | Salida | Guía |
|---|---|---|---|
| Gráficos sueltos, presentaciones, entrega vectorial | Observable Plot (`scripts/render.mjs`) | SVG con `<text>` editable + PNG 2x (claro/oscuro) | [references/engines.md](references/engines.md) |
| Gráficos HTML interactivos | Observable Plot (`templates/artifact-plot.html`) | HTML responsivo con redibujado en modo oscuro | [templates/artifact-plot.html](templates/artifact-plot.html) |
| Figuras científicas y flujos en Julia | Julia `CairoMakie.jl` (+ `AlgebraOfGraphics.jl`) | PDF/SVG en pt exactos (`pt_per_unit = 1`) + PNG 300 DPI | [references/engines.md](references/engines.md) |
| Reportes estadísticos en R | R `ggplot2` + `svglite` / `ragg` | SVG editable + PNG 300 DPI | [references/engines.md](references/engines.md) |
| Análisis y notebooks en Python | Python `matplotlib` / Altair | SVG editable (`svg.fonttype="none"`) + PNG | [references/engines.md](references/engines.md) |
| Diagramas de arquitectura, procesos y estados | Python `diagram_lib.py` + `vendor/diagram-design` | SVG accesible claro/oscuro + PNG | [profiles/diagramas.md](profiles/diagramas.md) |

---

## Instalación e inicio rápido

### No hace falta saber programar ni tener GitHub
Una vez instalada la skill, no necesitás escribir código. Adjuntá un CSV, un Excel o texto plano y pedilo en lenguaje natural (por ejemplo, *"Haceme un gráfico de barras ordenado para una presentación"* o *"Armame un diagrama de proceso con estos pasos"*).

- **Instalación mediante tu agente de IA:** Si tu agente tiene acceso a terminal e internet (Antigravity, Claude Code, Cursor, Codex), pegale el enlace del repositorio y pedile:
  `Instalá la skill desde https://github.com/augustogonzper/publishable-graphics y ejecutá npm install dentro de scripts/.`
- **Instalación sin Git (ZIP):** Hacé clic en **Code > Download ZIP** en GitHub, descomprimí la carpeta como `publishable-graphics` dentro de la carpeta de skills de tu agente y ejecutá `npm install` dentro de `scripts/` (requiere [Node.js](https://nodejs.org/)).
- **Chats web sin terminal local:** En chats puramente web (como Claude.ai o ChatGPT web sin entorno local), igual podés compartir `SKILL.md` y `templates/artifact-plot.html` para que el asistente aplique las reglas visuales y te devuelva gráficos HTML interactivos, aunque no podrá correr los scripts locales de PNG, PDF, R, Julia o Python.

### 1. Instalar la skill (CLI o rutas manuales)
Copiá o enlazá (symlink) este repositorio como `publishable-graphics` en el directorio de skills de tu agente (o ejecutá `npx skills add augustogonzper/publishable-graphics`):
- **Codex / Antigravity (proyecto):** `.agents/skills/publishable-graphics/`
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
├── CONTRIBUTING.md           # Guía de contribución y validaciones locales
├── profiles/                 # Perfiles JSON (default, tidyplots, violet) y estilo de diagramas
├── references/               # Guías multi-motor (engines.md) y asistente de marca (brand-wizard.md)
├── scripts/                  # render.mjs, validate_profile.mjs, build_profile.mjs, diagram_lib.py
├── templates/                # Plantilla HTML responsiva para gráficos
├── examples/                 # Ejemplos de gráficos, figura científica A/B y diagramas C4/estados
└── vendor/diagram-design/    # Guías, plantillas y verificadores geométricos del upstream
```

---

## Origen y atribución

Publishable Graphics se apoya en tres proyectos open source:
1. **Observable Plot** ([observablehq/plot](https://github.com/observablehq/plot), licencia ISC) para gráficos de datos.
2. **`diagram-design`** de Cathryn Lavery ([cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design), licencia MIT, fijado en [UPSTREAM.txt](vendor/diagram-design/UPSTREAM.txt) en el commit `6b8ce86`) para tipos de diagramas y verificación geométrica, extendido con [profiles/diagramas.md](profiles/diagramas.md) y [scripts/diagram_lib.py](scripts/diagram_lib.py).
3. **`tidyplots`** de Jan Broder Engler ([jbengler/tidyplots](https://github.com/jbengler/tidyplots), licencia MIT): no se redistribuye código de `tidyplots`; únicamente se adapta su paleta `colors_discrete_friendly` (basada en Okabe-Ito) en [profiles/tidyplots.json](profiles/tidyplots.json).

---

## Licencia

Distribuido bajo la [Licencia MIT](LICENSE). Los avisos de terceros están en [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
