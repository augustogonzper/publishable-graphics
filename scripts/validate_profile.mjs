#!/usr/bin/env node
// Valida esquema y ratios de contraste WCAG 2.1 de perfiles en ../profiles/*.json.
// Cero dependencias externas (solo módulos estándar de Node ESM).
//
// Uso:
//   node validate_profile.mjs [nombre-o-ruta ...]
//   Sin argumentos: valida todos los *.json de ../profiles/.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const profilesDir = join(here, "..", "profiles");

const REQUIRED_STRING_KEYS = ["name", "locale", "font", "fontFallback"];
const REQUIRED_NUMBER_KEYS = [
  "fontSize",
  "titleSize",
  "width",
  "height",
  "padding",
  "marginLeft",
  "marginRight",
  "marginBottom",
];
const REQUIRED_LIGHT_COLOR_KEYS = [
  "background",
  "text",
  "textSecondary",
  "grid",
  "context",
  "accent",
  "accentDark",
  "good",
  "bad",
];
const REQUIRED_PALETTE_ARRAY_KEYS = ["categorical", "sequential", "diverging"];
const REQUIRED_DARK_COLOR_KEYS = [
  "background",
  "text",
  "textSecondary",
  "grid",
  "context",
  "accent",
  "good",
  "bad",
];
const REQUIRED_DIAGRAM_KEYS = [
  "paper",
  "paper2",
  "person",
  "ink",
  "muted",
  "edge",
  "border",
  "group",
  "accent",
  "accentTint",
];
const REQUIRED_PRESET_NUMBER_KEYS = [
  "width",
  "height",
  "fontSize",
  "titleSize",
  "padding",
  "marginLeft",
  "marginRight",
  "marginBottom",
];
const OPTIONAL_PRESET_NUMBER_KEYS = ["widthIn", "heightIn"];

const WHITE = { r: 255, g: 255, b: 255, a: 1 };
const NAMED_COLORS = {
  white: { r: 255, g: 255, b: 255, a: 1 },
  black: { r: 0, g: 0, b: 0, a: 1 },
};

function resolveProfilePath(arg) {
  if (isAbsolute(arg) || /[\/\\]|\.json$/i.test(arg)) {
    const resolved = resolve(arg);
    if (existsSync(resolved)) return resolved;
    if (!/\.json$/i.test(resolved) && existsSync(`${resolved}.json`)) {
      return `${resolved}.json`;
    }
    return resolved;
  }
  return join(profilesDir, `${arg}.json`);
}

function parseColor(input) {
  if (typeof input !== "string") return null;
  const s = input.trim().toLowerCase();
  if (NAMED_COLORS[s]) return { ...NAMED_COLORS[s] };

  // Hex: #rgb, #rgba, #rrggbb, #rrggbbaa
  if (s.startsWith("#")) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      if (!/^[0-9a-f]+$/.test(hex)) return null;
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      if (!/^[0-9a-f]+$/.test(hex)) return null;
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }
    return null;
  }

  // rgb(...) / rgba(...) — soporta comas o espacios con "/", decimales tipo ".9", y porcentajes
  const m = s.match(/^rgba?\(\s*([^)]+?)\s*\)$/);
  if (m) {
    const body = m[1];
    let parts;
    if (body.includes(",")) {
      parts = body.split(",").map((p) => p.trim());
    } else {
      const slashSplit = body.split("/");
      if (slashSplit.length > 2) return null;
      parts = slashSplit[0].trim().split(/\s+/);
      if (slashSplit.length === 2) parts.push(slashSplit[1].trim());
    }
    if (parts.length !== 3 && parts.length !== 4) return null;

    const parseChannel = (tok) => {
      if (tok.endsWith("%")) {
        const pct = Number(tok.slice(0, -1));
        if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
        return (pct / 100) * 255;
      }
      const val = Number(tok);
      if (!Number.isFinite(val) || val < 0 || val > 255) return null;
      return val;
    };
    const parseAlpha = (tok) => {
      if (tok.endsWith("%")) {
        const pct = Number(tok.slice(0, -1));
        if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
        return pct / 100;
      }
      const val = Number(tok);
      if (!Number.isFinite(val) || val < 0 || val > 1) return null;
      return val;
    };

    const r = parseChannel(parts[0]);
    const g = parseChannel(parts[1]);
    const b = parseChannel(parts[2]);
    const a = parts.length === 4 ? parseAlpha(parts[3]) : 1;
    if (r === null || g === null || b === null || a === null) return null;
    return { r, g, b, a };
  }

  return null;
}

function compositeOver(fg, bg) {
  const a = fg.a;
  if (a >= 1) return { r: fg.r, g: fg.g, b: fg.b, a: 1 };
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function relativeLuminance(rgb) {
  const linearize = (ch) => {
    const s = ch / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const R = linearize(rgb.r);
  const G = linearize(rgb.g);
  const B = linearize(rgb.b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrastRatio(fgRaw, bgRaw, baseBg = WHITE) {
  const bg = bgRaw.a < 1 ? compositeOver(bgRaw, baseBg) : bgRaw;
  const fg = fgRaw.a < 1 ? compositeOver(fgRaw, bg) : fgRaw;
  const L1 = relativeLuminance(fg);
  const L2 = relativeLuminance(bg);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

function isPositiveNumber(v) {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

function validateProfile(filePath) {
  const schemaErrors = [];
  const checks = [];

  let data;
  try {
    data = JSON.parse(readFileSync(filePath, "utf8"));
  } catch (err) {
    return {
      filePath,
      name: basename(filePath),
      passed: false,
      schemaErrors: [`No se pudo leer o parsear JSON: ${err.message}`],
      checks,
    };
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      filePath,
      name: basename(filePath),
      passed: false,
      schemaErrors: ["El archivo debe contener un objeto JSON en la raíz."],
      checks,
    };
  }

  const checkColorField = (obj, key, pathPrefix) => {
    const fullKey = pathPrefix ? `${pathPrefix}.${key}` : key;
    if (!(key in obj)) {
      schemaErrors.push(`Falta la clave requerida "${fullKey}".`);
      return null;
    }
    const parsed = parseColor(obj[key]);
    if (!parsed) {
      schemaErrors.push(`Color inválido en "${fullKey}": ${JSON.stringify(obj[key])}.`);
      return null;
    }
    return parsed;
  };

  const addContrastCheck = (section, label, fgStr, bgStr, minRatio, baseBg = WHITE) => {
    const fg = typeof fgStr === "string" ? parseColor(fgStr) : fgStr;
    const bg = typeof bgStr === "string" ? parseColor(bgStr) : bgStr;
    if (!fg || !bg) {
      checks.push({
        section,
        label,
        fg: String(fgStr),
        bg: String(bgStr),
        ratio: null,
        minRatio,
        pass: false,
      });
      return;
    }
    const ratio = contrastRatio(fg, bg, baseBg);
    checks.push({
      section,
      label,
      fg: typeof fgStr === "string" ? fgStr : "#FFFFFF",
      bg: typeof bgStr === "string" ? bgStr : "#FFFFFF",
      ratio,
      minRatio,
      pass: ratio >= minRatio,
    });
  };

  // 1. Claves base y paleta clara de gráficos
  for (const k of REQUIRED_STRING_KEYS) {
    if (typeof data[k] !== "string" || !data[k].trim()) {
      schemaErrors.push(`Falta o es inválido el texto requerido "${k}".`);
    }
  }
  for (const k of REQUIRED_NUMBER_KEYS) {
    if (!isPositiveNumber(data[k])) {
      schemaErrors.push(`Falta o no es número positivo "${k}".`);
    }
  }
  const lightColors = {};
  for (const k of REQUIRED_LIGHT_COLOR_KEYS) {
    lightColors[k] = checkColorField(data, k, "");
  }
  if ("contextDark" in data) {
    lightColors.contextDark = checkColorField(data, "contextDark", "");
  }
  for (const k of REQUIRED_PALETTE_ARRAY_KEYS) {
    if (!Array.isArray(data[k]) || data[k].length === 0) {
      schemaErrors.push(`Falta o está vacío el arreglo de colores "${k}".`);
    } else {
      data[k].forEach((c, idx) => {
        if (!parseColor(c)) {
          schemaErrors.push(`Color inválido en "${k}[${idx}]": ${JSON.stringify(c)}.`);
        }
      });
    }
  }

  if (lightColors.background) {
    for (const fgKey of ["text", "textSecondary", "accent", "good", "bad"]) {
      if (lightColors[fgKey]) {
        addContrastCheck("chart.light", `${fgKey} on background`, data[fgKey], data.background, 4.5);
      }
    }
  }
  if ("contextDark" in data && lightColors.contextDark) {
    addContrastCheck("chart.light", "#FFFFFF on contextDark", "#FFFFFF", data.contextDark, 4.5);
  }

  // 2. Paleta oscura de gráficos (opcional)
  if ("dark" in data) {
    if (!data.dark || typeof data.dark !== "object" || Array.isArray(data.dark)) {
      schemaErrors.push(`"dark" debe ser un objeto.`);
    } else {
      const darkColors = {};
      for (const k of REQUIRED_DARK_COLOR_KEYS) {
        darkColors[k] = checkColorField(data.dark, k, "dark");
      }
      if ("contextDark" in data.dark) {
        darkColors.contextDark = checkColorField(data.dark, "contextDark", "dark");
      }
      if ("accentDark" in data.dark) {
        darkColors.accentDark = checkColorField(data.dark, "accentDark", "dark");
      }
      if (darkColors.background) {
        for (const fgKey of ["text", "textSecondary", "accent", "good", "bad"]) {
          if (darkColors[fgKey]) {
            addContrastCheck("chart.dark", `${fgKey} on background`, data.dark[fgKey], data.dark.background, 4.5);
          }
        }
      }
      if ("contextDark" in data.dark && darkColors.contextDark) {
        addContrastCheck("chart.dark", "#FFFFFF on contextDark", "#FFFFFF", data.dark.contextDark, 4.5);
      }
    }
  }

  // 3. Diagramas (light y dark requeridos)
  if (!data.diagram || typeof data.diagram !== "object" || Array.isArray(data.diagram)) {
    schemaErrors.push(`Falta el bloque requerido "diagram".`);
  } else {
    for (const mode of ["light", "dark"]) {
      const section = `diagram.${mode}`;
      const block = data.diagram[mode];
      if (!block || typeof block !== "object" || Array.isArray(block)) {
        schemaErrors.push(`Falta el bloque requerido "${section}".`);
        continue;
      }
      const colors = {};
      for (const k of REQUIRED_DIAGRAM_KEYS) {
        colors[k] = checkColorField(block, k, section);
      }
      const paperBase = colors.paper ?? WHITE;
      if (colors.paper) {
        for (const fgKey of ["ink", "muted", "accent"]) {
          if (colors[fgKey]) {
            addContrastCheck(section, `${fgKey} on paper`, block[fgKey], block.paper, 4.5, paperBase);
          }
        }
        if (colors.edge) {
          addContrastCheck(section, "edge on paper", block.edge, block.paper, 3.0, paperBase);
        }
      }
      if (colors.accentTint) {
        for (const fgKey of ["ink", "muted"]) {
          if (colors[fgKey]) {
            addContrastCheck(section, `${fgKey} on accentTint`, block[fgKey], block.accentTint, 4.5, paperBase);
          }
        }
      }
      if (colors.person && colors.ink) {
        addContrastCheck(section, "ink on person", block.ink, block.person, 4.5, paperBase);
      }
      if (colors.paper2 && colors.edge) {
        addContrastCheck(section, "edge on paper2", block.edge, block.paper2, 3.0, paperBase);
      }
    }
  }

  // 4. Presets de formato/medio
  if (!data.presets || typeof data.presets !== "object" || Array.isArray(data.presets)) {
    schemaErrors.push(`Falta el bloque requerido "presets".`);
  } else {
    const presetNames = Object.keys(data.presets);
    if (presetNames.length === 0) {
      schemaErrors.push(`"presets" debe definir al menos un preset.`);
    }
    for (const name of presetNames) {
      const preset = data.presets[name];
      if (!preset || typeof preset !== "object" || Array.isArray(preset)) {
        schemaErrors.push(`"presets.${name}" debe ser un objeto.`);
        continue;
      }
      for (const k of REQUIRED_PRESET_NUMBER_KEYS) {
        if (!isPositiveNumber(preset[k])) {
          schemaErrors.push(`Falta o no es número positivo "presets.${name}.${k}".`);
        }
      }
      for (const k of OPTIONAL_PRESET_NUMBER_KEYS) {
        if (k in preset && !isPositiveNumber(preset[k])) {
          schemaErrors.push(`No es número positivo "presets.${name}.${k}".`);
        }
      }
    }
  }

  const contrastFailures = checks.filter((c) => !c.pass).length;
  return {
    filePath,
    name: data.name ?? basename(filePath),
    passed: schemaErrors.length === 0 && contrastFailures === 0,
    schemaErrors,
    checks,
  };
}

function printReport(results) {
  let passedCount = 0;
  for (const r of results) {
    const status = r.passed ? "PASS" : "FAIL";
    if (r.passed) passedCount++;
    console.log(`\n[${status}] ${basename(r.filePath)} — ${r.name}`);
    if (r.schemaErrors.length > 0) {
      console.log("  Esquema:");
      for (const err of r.schemaErrors) {
        console.log(`    [FAIL] ${err}`);
      }
    } else {
      console.log("  Esquema: [PASS] todas las claves requeridas son válidas");
    }

    const bySection = new Map();
    for (const c of r.checks) {
      if (!bySection.has(c.section)) bySection.set(c.section, []);
      bySection.get(c.section).push(c);
    }
    for (const [section, items] of bySection) {
      const secFail = items.some((i) => !i.pass);
      console.log(`  WCAG ${section}: [${secFail ? "FAIL" : "PASS"}]`);
      for (const i of items) {
        const tag = i.pass ? "PASS" : "FAIL";
        const ratioStr = i.ratio !== null ? `${i.ratio.toFixed(2)}:1` : "N/A";
        console.log(
          `    [${tag}] ${i.label.padEnd(28)} ${ratioStr.padStart(7)} (min ${i.minRatio.toFixed(1)}:1)  [${i.fg} / ${i.bg}]`
        );
      }
    }
  }

  console.log(`\nResumen: ${passedCount}/${results.length} perfiles aprobados.`);
}

const rawArgs = process.argv.slice(2);
if (rawArgs.includes("--help") || rawArgs.includes("-h")) {
  console.log("Uso: node validate_profile.mjs [nombre-o-ruta ...]");
  console.log("Sin argumentos, valida todos los *.json de ../profiles/.");
  process.exit(0);
}

let targets;
if (rawArgs.length === 0) {
  if (!existsSync(profilesDir)) {
    console.error(`Error: no se encontró el directorio de perfiles: ${profilesDir}`);
    process.exit(1);
  }
  targets = readdirSync(profilesDir)
    .filter((f) => f.toLowerCase().endsWith(".json"))
    .sort()
    .map((f) => join(profilesDir, f));
  if (targets.length === 0) {
    console.error(`Error: no hay archivos .json en ${profilesDir}`);
    process.exit(1);
  }
} else {
  targets = rawArgs.map(resolveProfilePath);
}

const results = targets.map(validateProfile);
printReport(results);
process.exit(results.every((r) => r.passed) ? 0 : 1);
