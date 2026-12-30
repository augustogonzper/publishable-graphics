# Contributing to Publishable Graphics

Thanks for contributing! Keep changes focused, reproducible, and aligned with the project's editorial and accessibility standards.

## Local Checks (Run Before Opening a PR)

```bash
# 1. JS syntax
node --check scripts/render.mjs
node --check scripts/validate_profile.mjs
node --check scripts/build_profile.mjs

# 2. Validate all brand profiles (schema + WCAG 2.1)
node scripts/validate_profile.mjs

# 3. Verify diagram SVGs (self_check.py + verify_geometry.py)
# Wrap any edited SVG in minimal HTML and run both scripts from vendor/diagram-design/scripts/
```

## Adding or Updating a Brand Profile

1. Generate or edit profiles with `scripts/build_profile.mjs` rather than guessing hex codes manually:
   ```bash
   node scripts/build_profile.mjs --name mybrand --accent "#0F4C81" --neutral cool
   node scripts/validate_profile.mjs profiles/mybrand.json
   ```
2. Ensure `validate_profile.mjs` exits `0` across `chart.light`, `chart.dark`, `diagram.light`, and `diagram.dark`.
3. Never commit private client names, internal spec IDs, or proprietary data in `profiles/` or `examples/`.

## Upstream `vendor/diagram-design/` Policy

Do **not** hand-edit files inside `vendor/diagram-design/`. House-style overrides belong in `profiles/diagramas.md` and `scripts/diagram_lib.py`. When syncing upstream updates, update `vendor/diagram-design/UPSTREAM.txt` with the exact commit hash.

## Pull Requests

- Use clear commit messages (Conventional Commits preferred).
- Include before/after PNGs in the PR description if your change affects visual output.
- By contributing, you agree that your contributions are licensed under the project's [MIT License](LICENSE).
