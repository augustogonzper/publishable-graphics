#!/usr/bin/env node
// Renderiza un gráfico de Observable Plot a SVG (y opcionalmente PNG) listo para publicar,
// o rasteriza directamente un SVG existente a PNG sin Playwright.
//
// Uso (gráfico de datos):
//   node render.mjs <spec.mjs> <salida.svg> [--png salida.png] [--scale 2] [--width 760] [--profile default] [--preset report] [--dark]
//
// Uso (rasterización directa SVG -> PNG, p. ej. diagramas):
//   node render.mjs --svg-in <entrada.svg> --png <salida.png> [--scale 2] [--profile default]
//
// --profile: nombre de un archivo de ../profiles/ (sin .json) o ruta a un JSON propio.
// --preset:  nombre de un preset definido en theme.presets (p. ej. report, slide-16x9, print-single).
// --dark:    aplica theme.dark (o fallbacks editoriales oscuros) al gráfico y al contenedor SVG.
//
// El spec es un módulo ES que exporta:
//   export const meta = { title, subtitle, source, note };   // textos del gráfico
//   export default function (Plot, theme, d3) { return { ...opciones de Plot.plot } }

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const USAGE = [
  "Uso:",
  "  node render.mjs <spec.mjs> <salida.svg> [--png salida.png] [--scale 2] [--width 760] [--profile default] [--preset report] [--dark]",
  "  node render.mjs --svg-in <entrada.svg> --png <salida.png> [--scale 2] [--profile default]",
].join("\n");

const VALUE_FLAGS = new Set(["--png", "--scale", "--width", "--profile", "--preset", "--svg-in"]);
const BOOL_FLAGS = new Set(["--dark", "--help", "-h"]);
const PRESET_KEYS = [
  "width",
  "height",
  "fontSize",
  "titleSize",
  "padding",
  "marginLeft",
  "marginRight",
  "marginBottom",
];
const DARK_FALLBACKS = {
  background: "#1B1B1A",
  text: "#EDEDEA",
  textSecondary: "#A8A7A2",
  grid: "#33322F",
  context: "#5F5E5A",
  contextDark: "#6E6D68",
  accent: "#6EA1FF",
  accentDark: "#4B82E8",
  good: "#3CC2A8",
  bad: "#F07873",
};

function parseArgs(argv) {
  const flags = {};
  const positional = [];
  let afterDoubleDash = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (afterDoubleDash) {
      positional.push(arg);
      continue;
    }
    if (arg === "--") {
      afterDoubleDash = true;
      continue;
    }
    if (BOOL_FLAGS.has(arg)) {
      flags[arg] = true;
      continue;
    }
    const eqIdx = arg.indexOf("=");
    if (eqIdx > 0) {
      const name = arg.slice(0, eqIdx);
      const val = arg.slice(eqIdx + 1);
      if (VALUE_FLAGS.has(name)) {
        if (!val) {
          console.error(`Error: falta el valor para ${name}.`);
          process.exit(1);
        }
        flags[name] = val;
        continue;
      }
    }
    if (VALUE_FLAGS.has(arg)) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--") || BOOL_FLAGS.has(next)) {
        console.error(`Error: falta el valor para ${arg}.`);
        process.exit(1);
      }
      flags[arg] = next;
      i++;
      continue;
    }
    if (arg.startsWith("-")) {
      console.error(`Error: opción desconocida "${arg}".\n${USAGE}`);
      process.exit(1);
    }
    positional.push(arg);
  }
  return { flags, positional };
}

function parsePositiveNumber(raw, flagName) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    console.error(`Error: ${flagName} debe ser un número positivo (recibido: "${raw}").`);
    process.exit(1);
  }
  return n;
}

function resolveProfilePath(profileArg) {
  if (isAbsolute(profileArg) || /[\/\\]|\.json$/i.test(profileArg)) {
    const resolved = resolve(profileArg);
    if (existsSync(resolved)) return resolved;
    if (!/\.json$/i.test(resolved) && existsSync(`${resolved}.json`)) {
      return `${resolved}.json`;
    }
    return resolved;
  }
  return join(here, "..", "profiles", `${profileArg}.json`);
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrap(text, size, maxW, em = 0.55) {
  // corte aproximado por ancho medio de carácter (0.55 em; 0.6 em para negrita)
  const maxChars = Math.max(1, Math.floor(maxW / (size * em)));
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const out = [];
  let cur = "";
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length > maxChars) {
      out.push(cur);
      cur = w;
    } else {
      cur = `${cur} ${w}`;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function extractSvgFitTo(svgContent, scale) {
  const tagMatch = svgContent.match(/<svg\b[^>]*>/i);
  if (tagMatch) {
    const tag = tagMatch[0];
    const hasNumericWidth = /\bwidth\s*=\s*["']\s*[\d.]+(?:px)?\s*["']/i.test(tag);
    if (!hasNumericWidth) {
      const vbMatch = tag.match(
        /\bviewBox\s*=\s*["']\s*[\d.+-]+[\s,]+[\d.+-]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/i
      );
      if (vbMatch) {
        const vbW = Number(vbMatch[1]);
        if (Number.isFinite(vbW) && vbW > 0) {
          return { mode: "width", value: Math.round(vbW * scale) };
        }
      }
    }
  }
  return { mode: "zoom", value: scale };
}

async function rasterizeSvg(svgContent, scale, fontFallback) {
  const { Resvg } = await import("@resvg/resvg-js");
  const opts = {
    fitTo: extractSvgFitTo(svgContent, scale),
    font: {
      loadSystemFonts: true,
      ...(fontFallback ? { defaultFontFamily: fontFallback } : {}),
    },
  };
  return new Resvg(svgContent, opts).render().asPng();
}

const { flags, positional } = parseArgs(process.argv.slice(2));

if (flags["--help"] || flags["-h"]) {
  console.log(USAGE);
  process.exit(0);
}

const profileArg = flags["--profile"] ?? "default";
const profilePath = resolveProfilePath(profileArg);
const rawTheme = JSON.parse(readFileSync(profilePath, "utf8"));
const pngPath = flags["--png"] ?? null;
const scale = flags["--scale"] !== undefined ? parsePositiveNumber(flags["--scale"], "--scale") : 2;
const svgInPath = flags["--svg-in"] ?? null;

// Modo directo SVG -> PNG (sin Playwright)
if (svgInPath) {
  if (!pngPath) {
    console.error(`Error: --svg-in requiere --png <salida.png>.\n${USAGE}`);
    process.exit(1);
  }
  if (positional.length > 0) {
    console.error(`Error: argumentos posicionales inesperados en modo --svg-in: ${positional.join(" ")}\n${USAGE}`);
    process.exit(1);
  }
  const svgContent = readFileSync(resolve(svgInPath), "utf8");
  const png = await rasterizeSvg(svgContent, scale, rawTheme.fontFallback);
  writeFileSync(resolve(pngPath), png);
  console.log(`PNG: ${pngPath} (x${scale})`);
  process.exit(0);
}

if (positional.length !== 2) {
  console.error(USAGE);
  process.exit(1);
}

const [specPath, outSvg] = positional;
const warnings = [];
const theme = { ...rawTheme };

// Aplicar preset de dimensiones si se indicó (antes de --width explícito)
const presetArg = flags["--preset"] ?? null;
if (presetArg) {
  const preset = rawTheme.presets?.[presetArg];
  if (preset && typeof preset === "object") {
    for (const k of PRESET_KEYS) {
      if (preset[k] !== undefined) theme[k] = preset[k];
    }
  } else {
    const available = rawTheme.presets ? Object.keys(rawTheme.presets).join(", ") : "ninguno";
    warnings.push(`Preset "${presetArg}" no existe en el perfil (disponibles: ${available}); se usan dimensiones base.`);
  }
}

// Aplicar modo oscuro si se indicó --dark
const isDark = Boolean(flags["--dark"]);
if (isDark) {
  Object.assign(theme, DARK_FALLBACKS);
  if (rawTheme.dark && typeof rawTheme.dark === "object") {
    for (const [k, v] of Object.entries(rawTheme.dark)) {
      if (v !== null && v !== undefined) theme[k] = v;
    }
  }
  theme.isDark = true;
} else {
  theme.isDark = false;
}

const hasExplicitWidth = flags["--width"] !== undefined;
const width = hasExplicitWidth ? parsePositiveNumber(flags["--width"], "--width") : theme.width;
if (hasExplicitWidth) theme.width = width;

const spec = await import(pathToFileURL(resolve(specPath)).href);
const meta = spec.meta ?? {};
if (!meta.title) warnings.push("Falta meta.title: el título debe decir el hallazgo, con su número.");
if (!meta.source) warnings.push("Falta meta.source: un gráfico publicable cita su fuente.");
if (meta.title && !/\d/.test(meta.title)) warnings.push("El título no tiene ningún número: ¿dice el hallazgo o solo el tema?");

const [{ JSDOM }, Plot, d3] = await Promise.all([
  import("jsdom"),
  import("@observablehq/plot"),
  import("d3"),
]);

const { document } = new JSDOM("<!doctype html><html><body></body></html>").window;
global.document = document;

const options = spec.default(Plot, theme, d3);
const plotWidth = hasExplicitWidth ? width : (options.width ?? width);
const plotHeight = options.height ?? theme.height;
const chart = Plot.plot({
  document,
  marginLeft: theme.marginLeft,
  marginRight: theme.marginRight,
  marginBottom: theme.marginBottom,
  ...options,
  width: plotWidth,
  height: plotHeight,
  style: {
    fontFamily: theme.font,
    fontSize: `${theme.fontSize}px`,
    color: theme.text,
    background: "transparent",
    overflow: "visible",
    ...(options.style ?? {}),
  },
  title: undefined,
  subtitle: undefined,
  caption: undefined, // los textos van fuera, como SVG
});
const svg = chart.tagName.toLowerCase() === "svg" ? chart : chart.querySelector("svg");
if (!svg) throw new Error("Plot no devolvió un <svg>.");
// Leyendas: si Plot devolvió una <figure> con leyenda, se avisa (mejor etiquetado directo).
if (chart.tagName.toLowerCase() === "figure") {
  warnings.push("Plot generó una leyenda aparte: preferí etiquetar las series directamente (Plot.text en el último punto).");
}

const ph = Number(svg.getAttribute("height"));
const pad = theme.padding;
let y = pad;
const lines = [];

if (meta.title) {
  for (const l of wrap(meta.title, theme.titleSize, plotWidth - 2 * pad, 0.6)) {
    y += theme.titleSize * 1.25;
    lines.push(`<text x="${pad}" y="${y}" font-size="${theme.titleSize}" font-weight="700" fill="${esc(theme.text)}">${esc(l)}</text>`);
  }
}
if (meta.subtitle) {
  y += 4;
  for (const l of wrap(meta.subtitle, theme.fontSize + 1, plotWidth - 2 * pad)) {
    y += (theme.fontSize + 1) * 1.35;
    lines.push(`<text x="${pad}" y="${y}" font-size="${theme.fontSize + 1}" fill="${esc(theme.textSecondary)}">${esc(l)}</text>`);
  }
}
y += 14;
const plotY = y;
y += ph + 10;
const foot = [meta.note, meta.source && `Fuente: ${meta.source}`].filter(Boolean);
for (const f of foot) {
  for (const l of wrap(f, theme.fontSize - 1, plotWidth - 2 * pad)) {
    y += (theme.fontSize - 1) * 1.4;
    lines.push(`<text x="${pad}" y="${y}" font-size="${theme.fontSize - 1}" fill="${esc(theme.textSecondary)}">${esc(l)}</text>`);
  }
}
const total = Math.ceil(y + pad);
svg.setAttribute("x", "0");
svg.setAttribute("y", String(plotY));
const label = esc(meta.title ?? "Gráfico");
const out = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${plotWidth}" height="${total}" viewBox="0 0 ${plotWidth} ${total}" role="img" aria-label="${label}" font-family="${esc(theme.font)}">
<rect width="100%" height="100%" fill="${esc(theme.background)}"/>
${lines.join("\n")}
${svg.outerHTML}
</svg>`;
writeFileSync(resolve(outSvg), out);
console.log(`SVG: ${outSvg} (${plotWidth}x${total})`);

if (pngPath) {
  const png = await rasterizeSvg(out, scale, theme.fontFallback);
  writeFileSync(resolve(pngPath), png);
  console.log(`PNG: ${pngPath} (x${scale})`);
}
for (const w of warnings) console.warn(`AVISO: ${w}`);
