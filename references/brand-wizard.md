# Interactive Brand Setup & Editor (`brand-wizard`)

Use this workflow whenever the user wants to **create a new brand profile** (`profiles/<brand>.json`) or **edit an existing brand** before generating charts or diagrams.

---

## Mode A — Create a New Brand Profile

### 1. Gather Brand Inputs (short *grill-me* interview)
Ask only what is missing in 1 concise turn:
1. **Brand slug & display name** (e.g., `acme` → `profiles/acme.json`, `"Acme Analytics"`).
2. **Starting point** (pick one):
   - **(a) Archetype:** `editorial` (warm neutral, `#2F6FDB`), `scientific` (Okabe–Ito `#0072B2`, paper-ready), `corporate` (cool navy `#0F4C81`), or `dark-tech` (violet `#5B3FD9`).
   - **(b) Base color(s) / Logo / Website:** Ask for 1 primary hex color (or extract it from a CSS/logo file).
3. **Neutral tone & typography:** `warm`, `cool`, or `neutral` grays; font family (default system sans, or custom e.g. `'DM Sans', sans-serif` / `'Inter', sans-serif`).
4. **Audience & locale:** Language and number format (`es-PY`, `en-US`, `pt-BR`, etc.).
5. **Style mode & optional logo:** Executive (*finding-first title*) or scientific (*`--academic`*, caption mode)? Any `logo` / `logoDark` path to store in `brand`?

### 2. Build & Validate Automatically
Run [`build_profile.mjs`](../scripts/build_profile.mjs) — it computes `accentDark`, `accentTint`, `sequential`, `diverging`, `categorical`, `dark.*`, `diagram.light`/`diagram.dark`, and `presets`, and **auto-tunes lightness** to satisfy WCAG 2.1:

```bash
node scripts/build_profile.mjs \
  --name acme \
  --title "Acme Analytics" \
  --accent "#0F4C81" \
  --neutral cool \
  --locale en-US \
  --logo profiles/assets/acme-light.svg \
  --logo-dark profiles/assets/acme-dark.svg \
  --watermark footer

node scripts/validate_profile.mjs profiles/acme.json
```

### 3. Visual Brand Specimen (Recommended)
Before charting real data, render a quick light + dark preview (e.g., `examples/margen-pasarela.mjs` with `--profile acme` and `--dark`) and inspect both PNGs so the user confirms the look & feel.

---

## Mode B — Edit an Existing Brand Profile

To update an existing profile (`profiles/<brand>.json`) without losing unrelated tokens:
1. Read `profiles/<brand>.json` and summarize current `accent`, `font`, `locale`, `presets`, and `brand` (logos).
2. Ask what to change (color, neutral tone, font, locale, logo paths, or `--academic` / `--no-academic`).
3. Apply the edit and re-validate:

```bash
node scripts/build_profile.mjs --edit acme --accent "#146C94" --locale es-PY
node scripts/validate_profile.mjs profiles/acme.json
```
