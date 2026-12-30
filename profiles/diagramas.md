# Estilo de la casa para diagramas

Reemplaza a [`vendor/diagram-design/references/style-guide.md`](../vendor/diagram-design/references/style-guide.md). Las formas, la tipografía y las reglas son fijas; los colores salen del bloque `diagram` del perfil activo (`profiles/<marca>.json`). Todo lo que no se dice acá (reglas de conectores, presupuesto de complejidad, guías por tipo) se toma del upstream sin cambios.

## Roles de color (valores del perfil `default`)

| Rol (clave en el perfil) | Claro | Oscuro | Uso |
|---|---|---|---|
| `paper` | `#ffffff` | `#1b1b1a` | Fondo (`.dg-bg`) y relleno de nodos |
| `paper2` | `#f7f6f2` | `#151514` | Grupos y bandas |
| `person` | `#f3f2ee` | `#222220` | Relleno de personas y actores |
| `ink` | `#1f1e1d` | `rgba(255,255,255,.90)` | Nombres y texto principal |
| `muted` | `#6b6a66` | `rgba(255,255,255,.62)` | Subetiquetas, etiquetas de flecha, leyenda |
| `edge` | `#8a8880` | `#6a6964` | Flechas y borde de externos |
| `border` | `#c9c7be` | `#4a4945` | Borde de nodos |
| `group` | `#dddbd3` | `#33322f` | Borde de grupos |
| `accent` | `#2f6fdb` | `#6ea1ff` | Acento del perfil: una pieza focal o un recorrido por diagrama |
| `accentTint` | `#e8f0fd` | `#172338` | Relleno suave del acento del perfil para la pieza focal |

No nombrar el color de acento por su tono literal (como «azul» o «violeta») en leyendas o textos del diagrama: referirse siempre al **acento del perfil** (`accent` / `accentTint`), ya que cambia al alternar entre `profiles/default.json`, `profiles/tidyplots.json`, `profiles/violet.json` u otro perfil de marca.

Contraste mínimo que tiene que cumplir cualquier perfil (verificable con `node scripts/validate_profile.mjs`): `ink`, `muted` y `accent` ≥ 4,5:1 sobre `paper`; `ink` y `muted` ≥ 4,5:1 sobre `accentTint`; `ink` ≥ 4,5:1 sobre `person`; `edge` ≥ 3:1 sobre `paper` y sobre `paper2`. Los valores de `default` dan `accent` 4,75:1, `muted` 5,41:1 y `edge` 3,55:1 en claro.

## Formas

| Tipo | Forma |
|---|---|
| Persona o actor | Rectángulo con esquinas de 18 px, relleno `person`, borde `border` |
| Contenedor, módulo, paso, estado | Rectángulo con esquinas de 8 px, relleno `paper`, borde `border` de 1,25 |
| Pieza focal | Igual, con relleno `accentTint` y borde `accent` de 2 (acento del perfil) |
| Almacén de datos | Cilindro (tapa elíptica de 5 px) |
| Sistema externo | Borde punteado `5 4` en `edge` |
| Grupo o zona | Banda `paper2` con borde `group`, esquinas de 10 px y nombre en mayúsculas pequeñas arriba a la izquierda |
| Inicio y fin (máquinas de estado) | Círculo lleno de radio 6 px en `edge` (`start_dot()`) para inicio y caja con doble borde (`final_box()`) para estado final |

## Tipografía

Fuente definida por `font` en el perfil activo (por defecto `-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif`); sin Google Fonts remotas, porque los artifacts y los documentos bloquean fuentes externas.

| Rol | Tamaño | Peso |
|---|---|---|
| Título (la conclusión) | 15 | 600 |
| Nombre de nodo | 13 | 600 |
| Subetiqueta | 11,5 | 400 |
| Etiqueta de grupo (mayúsculas) | 11 | 600 |
| Etiqueta de flecha (minúsculas) | 11 | 400 |
| Dato técnico (puerto, URL, comando) | 11, `ui-monospace` | 400 |

Diferencias deliberadas con el upstream: título en sans y no en serif, etiquetas de flecha en minúsculas al costado del tramo, y tamaños pensados para un diagrama de 760 px dentro de un documento.

## Librería de generación (`scripts/diagram_lib.py`)

[`scripts/diagram_lib.py`](../scripts/diagram_lib.py) implementa estas primitivas a partir del perfil activo:

- `use_profile(name_or_path='default')`: carga `profiles/<nombre>.json` o una ruta directa (Windows o Unix) a un archivo `.json` con la clave `diagram`, guarda el perfil completo en `PROFILE` y la paleta en `PALETTE`.
- `reset_warnings()`: limpia la lista global `warnings` de avisos de desborde de texto entre diagramas generados en el mismo script.
- `box()`, `store()`, `band()`, `path()`, `elbow()`, `text()`, `start_dot(cx, cy, r=6)` y `final_box(cx, cy, w, h, name, lines=())`: nodos, conectores ortogonales redondeados y estados inicial/final.
- `edge_label(x, y, s, anchor='middle', size=11)`: dibuja una placa opaca (`.dg-bg`, alto 13 px, ancho ajustado entre 24 y 196 px según el texto y el ancla) detrás de la etiqueta de flecha para evitar que se mezcle con trazos y cumplir `verify_geometry.py`.
- `legend(y, items, x=24)`: emite la leyenda de una línea al pie del diagrama en `.dg-quiet` (11,5 px, ancla `start`), uniendo iterables con ` · ` o aceptando una cadena directa.
- `svg(mid, h, title, body, subtitle=None, desc=None, width=None, theme='auto', bg=True)`: envuelve el diagrama cumpliendo el contrato accesible de `self_check.py` (`<title id="{mid}-title">` como primer hijo, `<desc id="{mid}-desc">`, `role="img"` y `aria-labelledby="{mid}-title {mid}-desc"`), usa `width` y `font` del perfil por defecto, y pinta un rectángulo de fondo `.dg-bg` cuando `bg=True`.

## Modo claro, oscuro y vista previa PNG

El parámetro `theme` de `svg()` controla el CSS incrustado:

- `theme='auto'` (por defecto): genera reglas claras base, `@media (prefers-color-scheme: dark)` y las variantes `:root[data-theme=dark]` y `:root[data-theme=light]`.
- `theme='light'`: emite solo las reglas estáticas del modo claro.
- `theme='dark'`: emite solo las reglas estáticas del modo oscuro (necesario para rasterizar vistas previas oscuras, ya que `resvg` no evalúa `@media (prefers-color-scheme: dark)`).

Para exportar e inspeccionar un SVG como PNG **sin necesidad de Playwright**, rasterizar directamente con [`scripts/render.mjs`](../scripts/render.mjs):

```bash
node scripts/render.mjs --svg-in <archivo.svg> --png <salida.png> --scale 2
```

Para validar accesibilidad y geometría de cualquier diagrama generado, envolver el SVG en un HTML mínimo y ejecutar [`self_check.py`](../vendor/diagram-design/scripts/self_check.py) y [`verify_geometry.py`](../vendor/diagram-design/scripts/verify_geometry.py) con `python3` / `python` (o `uv run python ...` si usás `uv` sin Python en `PATH`).
