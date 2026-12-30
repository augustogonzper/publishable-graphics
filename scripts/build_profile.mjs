#!/usr/bin/env node
// Generador y editor de perfiles de marca con auto-ajuste WCAG 2.1 (sin dependencias).
//
// Uso (crear):
//   node build_profile.mjs --name acme --accent "#0F4C81" [--title "Acme"] [--neutral cool|warm|neutral]
//                          [--archetype editorial|scientific|corporate|dark-tech]
//                          [--font "..."] [--font-fallback "..."] [--locale es-PY]
//                          [--logo assets/logo.svg] [--logo-dark assets/logo-dark.svg]
//                          [--watermark footer|subtle|none] [--academic] [--out path.json]
//
// Uso (editar existente):
//   node build_profile.mjs --edit acme [--accent "#1A6B52"] [--font "..."] [--locale en-US] [--logo ...]

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const profilesDir = join(here, "..", "profiles");

const ARCHETYPES = {
  editorial: { accent: "#2F6FDB", neutral: "warm", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif", fontFallback: "DejaVu Sans" },
  scientific: { accent: "#0072B2", neutral: "cool", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, Helvetica, sans-serif", fontFallback: "DejaVu Sans", academic: true },
  corporate: { accent: "#0F4C81", neutral: "cool", font: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", fontFallback: "DejaVu Sans" },
  "dark-tech": { accent: "#5B3FD9", neutral: "cool", font: "'DM Sans', 'Helvetica Neue', Arial, sans-serif", fontFallback: "DM Sans" },
};

const NEUTRALS = {
  warm: {
    light: { bg: "#FFFFFF", text: "#1F1E1D", textSec: "#6B6A66", grid: "#E6E5E0", ctx: "#B9B7AE", ctxDark: "#6E6D68", paper2: "#f7f6f2", person: "#f3f2ee", edge: "#8a8880", border: "#c9c7be", group: "#dddbd3" },
    dark: { bg: "#1B1B1A", text: "#EDEDEA", textSec: "#A8A7A2", grid: "#33322F", ctx: "#4E4D49", ctxDark: "#6E6D68", paper2: "#151514", person: "#222220", edge: "#6a6964", border: "#4a4945", group: "#33322f" },
  },
  cool: {
    light: { bg: "#FFFFFF", text: "#1A1A1F", textSec: "#5C5C66", grid: "#E6E6EA", ctx: "#B4B4BE", ctxDark: "#676774", paper2: "#f6f6f9", person: "#f0f0f5", edge: "#82828f", border: "#c6c6d0", group: "#dcdce4" },
    dark: { bg: "#1A1A1F", text: "#EEEEF2", textSec: "#A4A4B0", grid: "#31313A", ctx: "#4A4A55", ctxDark: "#676774", paper2: "#141418", person: "#222229", edge: "#6d6d7a", border: "#484854", group: "#31313a" },
  },
  neutral: {
    light: { bg: "#FFFFFF", text: "#171717", textSec: "#5E5E5E", grid: "#E5E5E5", ctx: "#B3B3B3", ctxDark: "#6B6B6B", paper2: "#f5f5f5", person: "#efefef", edge: "#858585", border: "#c7c7c7", group: "#dcdcdc" },
    dark: { bg: "#181818", text: "#F0F0F0", textSec: "#A6A6A6", grid: "#303030", ctx: "#4D4D4D", ctxDark: "#6B6B6B", paper2: "#131313", person: "#212121", edge: "#6b6b6b", border: "#474747", group: "#303030" },
  },
};

const DEFAULT_PRESETS = {
  report: { width: 760, height: 380, fontSize: 12, titleSize: 17, padding: 24, marginLeft: 56, marginRight: 24, marginBottom: 36, widthIn: 6.5, heightIn: 3.4 },
  "slide-16x9": { width: 960, height: 500, fontSize: 15, titleSize: 22, padding: 28, marginLeft: 68, marginRight: 28, marginBottom: 44, widthIn: 10.0, heightIn: 5.2 },
  "print-single": { width: 440, height: 280, fontSize: 10, titleSize: 13, padding: 16, marginLeft: 44, marginRight: 16, marginBottom: 30, widthIn: 3.5, heightIn: 2.4 },
  "print-double": { width: 720, height: 360, fontSize: 10, titleSize: 14, padding: 20, marginLeft: 50, marginRight: 20, marginBottom: 34, widthIn: 7.0, heightIn: 3.6 },
  "social-square": { width: 720, height: 720, fontSize: 14, titleSize: 22, padding: 32, marginLeft: 64, marginRight: 32, marginBottom: 44, widthIn: 6.0, heightIn: 6.0 },
};

function parseHex(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Color hex inválido: ${hex}`);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const toHex = ([r, g, b]) =>
  "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  if (s === 0) { const v = l * 255; return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [hue2rgb(h + 1 / 3) * 255, hue2rgb(h) * 255, hue2rgb(h - 1 / 3) * 255];
}

function relLum([r, g, b]) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrast(fgHex, bgHex) {
  const l1 = relLum(parseHex(fgHex)), l2 = relLum(parseHex(bgHex));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function tuneForContrast(hex, bgHex, minRatio, direction = "auto") {
  if (contrast(hex, bgHex) >= minRatio) return toHex(parseHex(hex));
  const [h, s, startL] = rgbToHsl(parseHex(hex));
  const bgLum = relLum(parseHex(bgHex));
  const goDarker = direction === "darker" || (direction === "auto" && bgLum > 0.5);
  let best = toHex(hslToRgb([h, s, goDarker ? 5 : 95]));
  for (let step = 0; step <= 100; step++) {
    const l = goDarker ? startL - step * 0.8 : startL + step * 0.8;
    if (l < 4 || l > 96) break;
    const cand = toHex(hslToRgb([h, s, l]));
    if (contrast(cand, bgHex) >= minRatio) { best = cand; break; }
  }
  return best;
}

function buildPaletteFromAccent(baseHex, neutralName = "cool") {
  const neut = NEUTRALS[neutralName] ?? NEUTRALS.cool;
  const [h, s, l] = rgbToHsl(parseHex(baseHex));
  const sat = Math.max(s, 35);

  const accentLight = tuneForContrast(baseHex, neut.light.bg, 4.75, "darker");
  const accentDarkLight = tuneForContrast(toHex(hslToRgb([h, sat, Math.max(18, l - 14)])), neut.light.bg, 7.2, "darker");
  const accentTintLight = toHex(hslToRgb([h, Math.min(sat, 78), 94]));

  const accentDarkMode = tuneForContrast(toHex(hslToRgb([h, Math.min(sat + 6, 85), 68])), neut.dark.bg, 5.8, "lighter");
  const accentDarkDarkMode = tuneForContrast(toHex(hslToRgb([h, Math.min(sat + 6, 85), 78])), neut.dark.bg, 8.0, "lighter");
  const accentTintDark = toHex(hslToRgb([h, Math.min(sat, 55), 16]));

  const goodLight = tuneForContrast("#1F9E89", neut.light.bg, 4.8, "darker");
  const badLight = tuneForContrast("#C8443F", neut.light.bg, 4.8, "darker");
  const goodDark = tuneForContrast("#3CC2A8", neut.dark.bg, 6.0, "lighter");
  const badDark = tuneForContrast("#F07873", neut.dark.bg, 5.8, "lighter");

  const [, , al] = rgbToHsl(parseHex(accentLight));
  const [, , adl] = rgbToHsl(parseHex(accentDarkLight));
  const seqSteps = [94, 82, 68, 54, al, adl].map((lv, i) =>
    i === 4 ? accentLight : i === 5 ? accentDarkLight : toHex(hslToRgb([h, Math.min(sat, 80), lv]))
  );

  const compHue = (h + 180) % 360;
  const diverging = [
    toHex(hslToRgb([compHue, 72, 38])),
    toHex(hslToRgb([compHue, 68, 66])),
    neut.light.grid,
    toHex(hslToRgb([h, Math.min(sat, 72), 68])),
    accentDarkLight,
  ];

  const catHues = [0, 145, 32, 325, 200].map((off) =>
    tuneForContrast(toHex(hslToRgb([(h + off) % 360, 68, 46])), neut.light.bg, 3.2, "darker")
  );
  const categorical = [accentLight, catHues[2], catHues[1], catHues[3], catHues[4], "#767680"];

  return {
    light: {
      background: neut.light.bg,
      text: neut.light.text,
      textSecondary: neut.light.textSec,
      grid: neut.light.grid,
      context: neut.light.ctx,
      contextDark: neut.light.ctxDark,
      accent: accentLight,
      accentDark: accentDarkLight,
      categorical,
      sequential: seqSteps,
      diverging,
      good: goodLight,
      bad: badLight,
    },
    dark: {
      background: neut.dark.bg,
      text: neut.dark.text,
      textSecondary: neut.dark.textSec,
      grid: neut.dark.grid,
      context: neut.dark.ctx,
      contextDark: neut.dark.ctxDark,
      accent: accentDarkMode,
      accentDark: accentDarkDarkMode,
      good: goodDark,
      bad: badDark,
    },
    diagram: {
      light: {
        paper: neut.light.bg,
        paper2: neut.light.paper2,
        person: neut.light.person,
        ink: neut.light.text,
        muted: neut.light.textSec,
        edge: neut.light.edge,
        border: neut.light.border,
        group: neut.light.group,
        accent: accentLight,
        accentTint: accentTintLight,
      },
      dark: {
        paper: neut.dark.bg,
        paper2: neut.dark.paper2,
        person: neut.dark.person,
        ink: "rgba(255,255,255,.9)",
        muted: "rgba(255,255,255,.64)",
        edge: neut.dark.edge,
        border: neut.dark.border,
        group: neut.dark.group,
        accent: accentDarkMode,
        accentTint: accentTintDark,
      },
    },
  };
}

function parseArgs(argv) {
  const opts = {};
  const flagsWithValues = new Set([
    "--name", "--edit", "--title", "--accent", "--neutral", "--archetype",
    "--font", "--font-fallback", "--locale", "--logo", "--logo-dark", "--watermark", "--out",
  ]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") { opts.help = true; continue; }
    if (a === "--academic") { opts.academic = true; continue; }
    if (a === "--no-academic") { opts.academic = false; continue; }
    const eq = a.indexOf("=");
    if (eq > -1) {
      const k = a.slice(0, eq), v = a.slice(eq + 1);
      if (flagsWithValues.has(k)) { opts[k.slice(2)] = v; continue; }
    }
    if (flagsWithValues.has(a)) {
      if (i + 1 >= argv.length) throw new Error(`Falta valor para ${a}`);
      opts[a.slice(2)] = argv[++i];
      continue;
    }
    throw new Error(`Argumento desconocido: ${a}`);
  }
  return opts;
}

function resolveOutPath(nameOrPath) {
  if (isAbsolute(nameOrPath) || /[\/\\]|\.json$/i.test(nameOrPath)) {
    return resolve(nameOrPath.endsWith(".json") ? nameOrPath : `${nameOrPath}.json`);
  }
  return join(profilesDir, `${nameOrPath}.json`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.name && !opts.edit)) {
    console.log("Uso:\n  node build_profile.mjs --name <marca> --accent <#hex> [--neutral warm|cool|neutral] [--archetype editorial|scientific|corporate|dark-tech] [--font ...] [--locale es-PY] [--logo ...] [--logo-dark ...] [--watermark footer|subtle|none] [--academic] [--out path.json]\n  node build_profile.mjs --edit <marca-o-ruta> [mismas opciones para actualizar]");
    process.exit(opts.help ? 0 : 1);
  }

  let profile = {};
  let outPath;

  if (opts.edit) {
    outPath = resolveOutPath(opts.edit);
    if (!existsSync(outPath)) throw new Error(`No existe el perfil: ${outPath}`);
    profile = JSON.parse(readFileSync(outPath, "utf8"));
  } else {
    const slug = opts.name.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
    outPath = opts.out ? resolve(opts.out) : join(profilesDir, `${slug}.json`);
    const arch = ARCHETYPES[opts.archetype] ?? ARCHETYPES.editorial;
    const baseHex = opts.accent ?? arch.accent;
    const neutral = opts.neutral ?? arch.neutral;
    const pal = buildPaletteFromAccent(baseHex, neutral);

    profile = {
      name: opts.title ?? slug,
      locale: opts.locale ?? "es-PY",
      font: opts.font ?? arch.font,
      fontFallback: opts["font-fallback"] ?? arch.fontFallback,
      fontSize: arch.academic ? 10 : 12,
      titleSize: arch.academic ? 14 : 17,
      width: 760,
      height: 380,
      padding: 24,
      marginLeft: 56,
      marginRight: 24,
      marginBottom: 36,
      ...pal.light,
      dark: pal.dark,
      presets: DEFAULT_PRESETS,
      diagram: pal.diagram,
    };
    if (arch.academic) profile.brand = { academicMode: true };
  }

  if (opts.edit && (opts.accent || opts.neutral)) {
    const pal = buildPaletteFromAccent(opts.accent ?? profile.accent, opts.neutral ?? "cool");
    Object.assign(profile, pal.light);
    profile.dark = pal.dark;
    profile.diagram = pal.diagram;
  }
  if (opts.title) profile.name = opts.title;
  if (opts.locale) profile.locale = opts.locale;
  if (opts.font) profile.font = opts.font;
  if (opts["font-fallback"]) profile.fontFallback = opts["font-fallback"];
  if (!profile.presets) profile.presets = DEFAULT_PRESETS;

  if (opts.logo || opts["logo-dark"] || opts.watermark || opts.academic !== undefined) {
    profile.brand = profile.brand ?? {};
    if (opts.logo) profile.brand.logo = opts.logo;
    if (opts["logo-dark"]) profile.brand.logoDark = opts["logo-dark"];
    if (opts.watermark) profile.brand.watermark = opts.watermark;
    if (opts.academic !== undefined) profile.brand.academicMode = opts.academic;
  }

  if (opts.out && opts.edit) outPath = resolve(opts.out);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(profile, null, 2) + "\n", "utf8");
  console.log(`Perfil guardado en: ${outPath}`);
}

main();
