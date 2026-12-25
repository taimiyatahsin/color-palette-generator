"use strict";

/* ---------- Color conversion helpers ---------- */
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return ("#" + toHex(f(0)) + toHex(f(8)) + toHex(f(4))).toUpperCase();
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  let h;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return { h, s: s * 100, l: l * 100 };
}

/* Pick black or white text that stays readable on the swatch. */
function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(hexA, hexB) {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/* Pick black or white text, whichever has the stronger contrast. */
function textColorFor(hex) {
  return contrastRatio(hex, "#2B2230") >= contrastRatio(hex, "#FFFFFF")
    ? "#2B2230" : "#FFFFFF";
}

/* Safe storage: private browsing or blocked storage must never break the app. */
function storageGet(key) {
  try { return localStorage.getItem(key); } catch (err) { return null; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch (err) { /* ignore */ }
}

/* Slight variation so curated palettes feel fresh on every generate. */
function jitterPalette(hexes) {
  return hexes.map((hex) => {
    const { h, s, l } = hexToHsl(hex);
    return hslToHex(h + random(-3, 3), s + random(-4, 4), l + random(-2, 2));
  });
}

function colorName(hex) {
  const pinterestNames = {
    "#D7EFFF": "Cool Blue",
    "#AEB8A0": "Jade",
    "#351E28": "Plum Noir",
    "#E9F056": "Wasabi",
    "#FF5C34": "Persimmon",
  };
  if (pinterestNames[hex]) return pinterestNames[hex];
  const { h, s, l } = hexToHsl(hex);
  if (s < 10) return l > 85 ? "Soft White" : l < 18 ? "Charcoal" : "Gray";
  if (h >= 335 && s >= 40 && l < 42) return "Red Wine";
  if (h >= 185 && h < 225 && l >= 72) return "Glacier Blue";
  if (h >= 178 && h < 198 && s >= 85 && l >= 42 && l < 64) return "Electric Cyan";
  if (h >= 165 && h < 200 && s >= 65 && l >= 35 && l < 62) return "Tropical Blue";
  const families = [
    [15, "Red"], [45, "Orange"], [70, "Yellow"], [95, "Lime"],
    [150, "Green"], [185, "Teal"], [215, "Cyan"], [255, "Blue"],
    [290, "Purple"], [330, "Pink"], [361, "Red"],
  ];
  const family = families.find(([limit]) => h < limit)[1];
  if (l > 82) return "Pale " + family;
  if (l > 65) return "Soft " + family;
  if (l < 28) return "Deep " + family;
  return family;
}

const random = (min, max) => min + Math.random() * (max - min);

/* ---------- Palette generation ---------- */
function candidatePalette(mode) {
  const base = random(0, 360);
  /* Every named color family: base hue and saturation, five shades. */
  const colorFamilies = { crimson: [348, 83], scarlet: [8, 85], coral: [16, 100], peach: [28, 100], amber: [45, 100], gold: [51, 90], lemon: [60, 95], lime: [90, 70], olive: [80, 35], mint: [150, 60], teal: [174, 65], turquoise: [174, 72], aqua: [180, 85], sky: [199, 85], navy: [222, 65], indigo: [243, 60], violet: [270, 70], magenta: [300, 85], fuchsia: [308, 80], rose: [340, 75], burgundy: [345, 60], maroon: [0, 55], beige: [36, 35], ivory: [45, 45], charcoal: [220, 12], silver: [220, 10], bronze: [30, 45], copper: [22, 55], khaki: [45, 30], denim: [212, 45], mustard: [46, 75], rust: [18, 78], salmon: [6, 90], tangerine: [33, 95], chartreuse: [90, 100], pistachio: [95, 38], seafoam: [152, 65], cerulean: [201, 100], cobalt: [217, 100], azure: [210, 100], sapphire: [217, 88], lilac: [300, 28], mauve: [276, 100], plum: [300, 33], orchid: [302, 59], blush: [343, 66], champagne: [40, 72], taupe: [28, 18], slate: [210, 13], ruby: [343, 87], amethyst: [270, 50], aquamarine: [160, 100], periwinkle: [240, 100], powderblue: [187, 52], hotpink: [330, 100], bubblegum: [343, 100], sepia: [30, 40], sienna: [19, 56], ochre: [36, 72], vermilion: [5, 74], raspberry: [338, 72], aubergine: [292, 28], cornflower: [219, 79], onyx: [210, 6], pearl: [42, 38], mocha: [24, 28], apricot: [32, 90], avocado: [84, 45], banana: [52, 95], berry: [330, 60], butter: [48, 90], caramel: [32, 65], celadon: [140, 35], cerise: [330, 85], cinnamon: [24, 60], cocoa: [20, 40], daffodil: [50, 100], ebony: [30, 15], eggplant: [285, 35], flamingo: [350, 85], garnet: [350, 70], ginger: [28, 70], grape: [275, 45], hazelnut: [30, 40], honey: [42, 90], kiwi: [85, 65], latte: [32, 45], macaron: [330, 70], mango: [38, 100], melon: [12, 90], mulberry: [325, 55], opal: [175, 40], papaya: [22, 95], pomegranate: [348, 75], pumpkin: [28, 90], sage: [100, 25], sandstone: [36, 45], seaglass: [160, 40], strawberry: [348, 85], sunflower: [46, 100], vanilla: [45, 70], watermelon: [350, 90], wisteria: [270, 45] };
  if (colorFamilies[mode]) {
    const [hue, saturation] = colorFamilies[mode];
    return [26, 42, 56, 71, 86].map((lightness) =>
      hslToHex(hue + random(-4, 4),
        Math.max(8, Math.min(100, saturation + random(-8, 8))),
        lightness + random(-2, 2)));
  }
  switch (mode) {
    case "pastel":
      return [0, 1, 2, 3, 4].map((i) =>
        hslToHex(base + i * 72 + random(-18, 18), random(55, 80), random(76, 88)));
    case "analogous":
      return [-36, -18, 0, 18, 36].map((offset, i) =>
        hslToHex(base + offset, random(45, 75), [38, 55, 68, 50, 80][i] + random(-5, 5)));
    case "complementary":
      return [0, 0, 180, 180, 0].map((offset, i) =>
        hslToHex(base + offset + random(-8, 8), random(45, 75), [35, 62, 45, 75, 85][i]));
    case "triadic":
      return [0, 120, 240, 0, 120].map((offset, i) =>
        hslToHex(base + offset + random(-8, 8), random(45, 72), [45, 55, 65, 80, 35][i]));
    case "monochrome":
      return [24, 40, 56, 72, 87].map((l) =>
        hslToHex(base, random(35, 60), l + random(-3, 3)));
    case "rainbow":
      /* Hues spread right across the spectrum, so every color family shows up. */
      return [0, 60, 130, 210, 300].map((offset) =>
        hslToHex(base + offset + random(-10, 10), random(65, 88), random(52, 66)));
    case "neon":
      /* Electric, fully saturated colors that glow on a dark background. */
      return [0, 60, 130, 210, 300].map((offset) =>
        hslToHex(base + offset + random(-12, 12), 100, random(56, 66)));
    case "glacier":
      /* Icy pale blues, from near-white frost to deep glacier water. */
      return [
        [195, 70, 88], [202, 55, 76], [208, 45, 64], [188, 60, 92], [215, 40, 52],
      ].map(([h, s, l]) => hslToHex(h + random(-5, 5), s + random(-6, 6), l + random(-3, 3)));
    case "tropical":
      /* Lagoon teal, palm green, coral, sunshine yellow and ocean blue. */
      return [174, 152, 16, 45, 199].map((h) =>
        hslToHex(h + random(-8, 8), random(78, 95), random(48, 62)));
    case "electric":
      /* Electric cyan at the centre, with deep navy and icy mint around it. */
      return [
        [186, 100, 50], [192, 95, 42], [180, 92, 62], [212, 88, 30], [185, 75, 88],
      ].map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-4, 0), l + random(-3, 3)));
    case "redwine":
      /* Deep burgundy and plum rising to a soft blush. */
      return [
        [348, 65, 22], [355, 58, 32], [340, 48, 42], [8, 60, 55], [330, 38, 78],
      ].map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "sunset":
      return [16, 32, 45, 350, 275].map((h) =>
        hslToHex(h + random(-7, 7), random(78, 95), random(55, 70)));
    case "lavender":
      return [262, 275, 288, 250, 300].map((h, i) =>
        hslToHex(h + random(-6, 6), random(45, 70), [68, 78, 86, 60, 74][i] + random(-3, 3)));
    case "rosegold":
      return [[8, 45, 72], [350, 40, 80], [20, 55, 64], [340, 32, 58], [30, 60, 86]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "sakura":
      return [[340, 70, 86], [330, 60, 78], [350, 55, 70], [320, 45, 90], [100, 35, 72]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "cottoncandy":
      return [[320, 80, 84], [200, 85, 84], [275, 70, 86], [160, 65, 84], [45, 90, 86]]
        .map(([h, s, l]) => hslToHex(h + random(-6, 6), s + random(-5, 5), l + random(-3, 3)));
    case "matcha":
      return [[85, 35, 55], [95, 30, 68], [75, 40, 42], [60, 45, 82], [110, 25, 32]]
        .map(([h, s, l]) => hslToHex(h + random(-5, 5), s + random(-5, 5), l + random(-3, 3)));
    case "forest":
      return [[140, 40, 24], [130, 35, 36], [150, 30, 48], [95, 30, 55], [35, 35, 38]]
        .map(([h, s, l]) => hslToHex(h + random(-5, 5), s + random(-5, 5), l + random(-3, 3)));
    case "emerald":
      return [[152, 75, 32], [160, 70, 42], [145, 65, 52], [170, 60, 62], [45, 70, 58]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "deepocean":
      return [[215, 75, 16], [205, 70, 28], [195, 65, 42], [185, 60, 58], [190, 55, 82]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "royalpurple":
      return [[268, 60, 30], [275, 55, 42], [260, 50, 55], [285, 45, 68], [45, 80, 60]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "chocolate":
      return [[20, 55, 18], [24, 50, 28], [28, 45, 40], [32, 40, 55], [38, 55, 82]]
        .map(([h, s, l]) => hslToHex(h + random(-3, 3), s + random(-5, 5), l + random(-3, 3)));
    case "coffee":
      return [[25, 40, 24], [30, 35, 38], [35, 32, 52], [40, 38, 70], [45, 50, 88]]
        .map(([h, s, l]) => hslToHex(h + random(-3, 3), s + random(-5, 5), l + random(-3, 3)));
    case "desert":
      return [[35, 55, 68], [28, 60, 55], [42, 65, 78], [18, 55, 48], [50, 70, 88]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "cyberpunk":
      /* Hot magenta and electric cyan over near-black violet. */
      return [[315, 95, 58], [186, 100, 52], [265, 80, 22], [55, 100, 58], [150, 95, 55]]
        .map(([h, s, l]) => hslToHex(h + random(-5, 5), s + random(-4, 0), l + random(-3, 3)));
    case "pinterest2026":
      /* The official Pinterest Palette 2026: Cool Blue, Jade, Plum Noir, Wasabi, Persimmon. */
      return ["#D7EFFF", "#AEB8A0", "#351E28", "#E9F056", "#FF5C34"];
    case "coolblue":
      return [[202, 100, 92], [200, 82, 82], [210, 72, 68], [195, 62, 55], [220, 48, 38]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-5, 5), l + random(-3, 3)));
    case "jade":
      return [[84, 16, 68], [95, 22, 57], [80, 24, 78], [110, 20, 44], [70, 28, 88]]
        .map(([h, s, l]) => hslToHex(h + random(-5, 5), s + random(-4, 4), l + random(-3, 3)));
    case "plumnoir":
      return [[330, 26, 16], [335, 32, 25], [320, 27, 35], [345, 38, 44], [30, 32, 70]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-4, 4), l + random(-3, 3)));
    case "wasabi":
      return [[64, 82, 63], [70, 76, 54], [58, 86, 73], [80, 62, 44], [45, 82, 82]]
        .map(([h, s, l]) => hslToHex(h + random(-4, 4), s + random(-4, 4), l + random(-3, 3)));
    case "persimmon":
      return [[10, 100, 60], [16, 96, 54], [5, 90, 49], [28, 96, 62], [40, 92, 78]]
        .map(([h, s, l]) => hslToHex(h + random(-3, 3), s + random(-4, 0), l + random(-3, 3)));
    case "coquette":
      return jitterPalette(["#F8CBD6", "#EA93A5", "#FFF5F1", "#C9A3A8", "#713D4B"]);
    case "sagecream":
      return jitterPalette(["#9CAF88", "#CBD5C0", "#F5F1E6", "#C9A27E", "#3E4A36"]);
    case "darkacademia":
      return jitterPalette(["#E8D8B0", "#6B4C2A", "#1C1612", "#7A7A50", "#C9A84C"]);
    case "cottagecore":
      return jitterPalette(["#8AB87A", "#E8B4C0", "#FDF4DC", "#C0B0D4", "#7A5C3E"]);
    case "dreamcore":
      return jitterPalette(["#B497BD", "#E5E4E2", "#A8C0D8", "#F4C0C8", "#2A1E3C"]);
    case "cozyfall":
      return jitterPalette(["#C8553D", "#E09F3E", "#F3E2C7", "#7A6C3A", "#3B1F16"]);
    case "terracotta":
      return jitterPalette(["#C96F4A", "#E0A899", "#F2E3D5", "#8A5A44", "#5C3D2E"]);
    case "glossyneon":
      /* Maximum-gloss neon: hot pink, electric cyan, acid lime, violet, laser yellow. */
      return [[322, 100, 60], [186, 100, 55], [96, 100, 58], [272, 100, 64], [54, 100, 60]]
        .map(([h, s, l]) => hslToHex(h + random(-6, 6), 100, l + random(-3, 3)));
    case "vaporwave":
      return jitterPalette(["#FF71CE", "#01CDFE", "#05FFA1", "#B967FF", "#FFFB96"]);
    case "synthwave":
      return jitterPalette(["#FF2975", "#F222FF", "#8C1EFF", "#FF901F", "#FFD319"]);
    case "y2k":
      return jitterPalette(["#C0C0C8", "#FF9DE2", "#8CE8FF", "#B8FF9D", "#7B61FF"]);
    case "retro70s":
      return jitterPalette(["#D2691E", "#E9C46A", "#BC6C25", "#606C38", "#FAEDCD"]);
    case "boho":
      return jitterPalette(["#CB997E", "#DDBEA9", "#FFE8D6", "#B7B7A4", "#6B705C"]);
    case "coastal":
      return jitterPalette(["#EAF6F6", "#B8E0E8", "#7FB3C8", "#2A6F97", "#F2E3C6"]);
    case "japandi":
      return jitterPalette(["#F5F0E8", "#D8C3A5", "#A9927D", "#5E503F", "#22333B"]);
    case "barbiecore":
      return jitterPalette(["#FF69B4", "#FF1493", "#FFB6D9", "#FFF0F6", "#C2187A"]);
    case "balletcore":
      return jitterPalette(["#F8E1E7", "#F2C4CE", "#E8A2B8", "#FFF7F5", "#9B7B8A"]);
    case "fairycore":
      return jitterPalette(["#DFF3E4", "#A8D5BA", "#F6C6D9", "#C3B2E8", "#6A8E6F"]);
    case "lightacademia":
      return jitterPalette(["#F5EFE0", "#E3D5B8", "#C9B18C", "#8A7355", "#5C4B36"]);
    case "oldmoney":
      return jitterPalette(["#F4F1EA", "#D6C7A8", "#7A8450", "#334155", "#6B1F2A"]);
    case "grunge":
      return jitterPalette(["#2B2B2B", "#5A4A42", "#7A6A53", "#9B2226", "#D8D2C4"]);
    case "artdeco":
      return jitterPalette(["#0F2B2E", "#C9A227", "#F2E3C6", "#7A1F2B", "#1B6A6F"]);
    case "bauhaus":
      return jitterPalette(["#D62828", "#F7B801", "#1D4ED8", "#111111", "#F5F0E6"]);
    case "memphis":
      return jitterPalette(["#FF6B9D", "#4ECDC4", "#FFE66D", "#6C5CE7", "#F7FFF7"]);
    case "softgirl":
      return jitterPalette(["#FDE2E4", "#F9C5D5", "#F2A7BB", "#FFF6F0", "#B5838D"]);
    case "cleangirl":
      return jitterPalette(["#FAF6F0", "#EDE0D4", "#D8C3B0", "#B08968", "#5C4A3A"]);
    case "vanillagirl":
      return jitterPalette(["#FFF8EC", "#F3E5CF", "#E6CBA8", "#C8A87E", "#8A6D4B"]);
    case "tomatogirl":
      return jitterPalette(["#C0392B", "#E76F51", "#F4E1C1", "#7A8B4F", "#3E2A20"]);
    case "scandi":
      return jitterPalette(["#FFFFFF", "#E8ECEF", "#B8C4CE", "#5B7183", "#22303C"]);
    case "nordic":
      return jitterPalette(["#EAF2F8", "#A9CCE3", "#5D8AA8", "#2E4057", "#F2E8CF"]);
    case "parisian":
      return jitterPalette(["#F7F3EE", "#D9C7B8", "#8C6A5D", "#3A3238", "#A31621"]);
    case "tokyonight":
      return jitterPalette(["#1A1B26", "#7AA2F7", "#BB9AF7", "#7DCFFF", "#F7768E"]);
    case "seoulpastel":
      return jitterPalette(["#FFF1F2", "#FBCFE8", "#C4B5FD", "#A5F3FC", "#6D28D9"]);
    case "monsoon":
      return jitterPalette(["#263238", "#455A64", "#78909C", "#B0BEC5", "#ECEFF1"]);
    case "rickshawart":
      return jitterPalette(["#E63946", "#F4A261", "#2A9D8F", "#E9C46A", "#1D3557"]);
    case "marigold":
      return jitterPalette(["#F59E0B", "#F97316", "#FDE68A", "#B45309", "#7C2D12"]);
    default: {
      /* Random, but keep hues spread apart so combinations look intentional. */
      const hues = [];
      while (hues.length < 5) {
        const hue = random(0, 360);
        if (hues.every((existing) => {
          const diff = Math.abs(existing - hue);
          return Math.min(diff, 360 - diff) > 35;
        })) hues.push(hue);
      }
      return hues.map((hue) => hslToHex(hue, random(45, 80), random(38, 78)));
    }
  }
}

/* ---------- State ---------- */
const paletteEl = document.getElementById("palette");
const toastEl = document.getElementById("toast");
const undoBtn = document.getElementById("undoBtn");
const savedListEl = document.getElementById("savedList");
const savedEmptyEl = document.getElementById("savedEmpty");

let mode = "random";
let colors = [
  { hex: "#070D1D", locked: false },
  { hex: "#EC7FA5", locked: false },
  { hex: "#F7F1E8", locked: false },
  { hex: "#A8C3A0", locked: false },
  { hex: "#8B6F5A", locked: false },
];
let paletteHistory = [];
let toastTimer = null;

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
}

function updateHash() {
  const hash = colors.map((c) => c.hex.slice(1)).join("-");
  window.history.replaceState(null, "", "#" + hash);
}

function loadFromHash() {
  const parts = location.hash.replace("#", "").split("-");
  if (parts.length === 5 && parts.every((p) => /^[0-9A-Fa-f]{6}$/.test(p))) {
    colors = parts.map((p) => ({ hex: "#" + p.toUpperCase(), locked: false }));
  }
}

const lockIcon = (locked) => `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
       stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="4" y="11" width="16" height="10" rx="2"></rect>
    ${locked
      ? '<path d="M8 11V7a4 4 0 0 1 8 0v4"></path>'
      : '<path d="M8 11V7a4 4 0 0 1 7.5-2"></path>'}
  </svg>`;

function render() {
  paletteEl.classList.toggle("glossy",
    ["neon", "glossyneon", "cyberpunk", "electric", "vaporwave", "synthwave"].includes(mode));
  paletteEl.innerHTML = "";
  colors.forEach((color, index) => {
    const { r, g, b } = hexToRgb(color.hex);
    const swatch = document.createElement("div");
    swatch.className = "swatch";
    swatch.style.background = color.hex;
    swatch.style.color = textColorFor(color.hex);
    swatch.title = "Click to copy " + color.hex;
    swatch.innerHTML = `
      <button class="lock-btn ${color.locked ? "locked" : ""}" type="button"
              aria-label="${color.locked ? "Unlock" : "Lock"} ${color.hex}">
        ${lockIcon(color.locked)}
      </button>
      <button class="edit-btn" type="button" aria-label="Pick any color for this swatch">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path>
        </svg>
      </button>
      <input class="color-input" type="color" value="${color.hex.toLowerCase()}"
             aria-label="Choose any color" tabindex="-1">
      <div class="name">${colorName(color.hex)}</div>
      <div class="hex">${color.hex}</div>
      <div class="rgb">rgb(${r}, ${g}, ${b})</div>
      <div class="copy-hint">Click to copy</div>`;

    swatch.querySelector(".lock-btn").addEventListener("click", (event) => {
      event.stopPropagation();
      colors[index].locked = !colors[index].locked;
      render();
      toast(colors[index].locked
        ? color.hex + " locked — it stays on the next generate."
        : color.hex + " unlocked.");
    });

    const colorInput = swatch.querySelector(".color-input");
    swatch.querySelector(".edit-btn").addEventListener("click", (event) => {
      event.stopPropagation();
      colorInput.click();
    });
    colorInput.addEventListener("click", (event) => event.stopPropagation());
    colorInput.addEventListener("change", () => {
      colors[index] = { hex: colorInput.value.toUpperCase(), locked: true };
      render();
      toast(colors[index].hex + " set and locked — generate keeps it.");
    });

    swatch.draggable = true;
    swatch.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", String(index));
      event.dataTransfer.effectAllowed = "move";
    });
    swatch.addEventListener("dragover", (event) => event.preventDefault());
    swatch.addEventListener("drop", (event) => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData("text/plain"));
      if (Number.isNaN(from) || from === index) return;
      paletteHistory.push(colors.map((c) => ({ ...c })));
      const [moved] = colors.splice(from, 1);
      colors.splice(index, 0, moved);
      render();
      toast("Palette reordered.");
    });
    swatch.addEventListener("click", () => copyText(color.hex, color.hex + " copied."));
    paletteEl.appendChild(swatch);
  });
  undoBtn.disabled = paletteHistory.length === 0;
  updateHash();
  updateCreative();
}

function generate() {
  paletteHistory.push(colors.map((c) => ({ ...c })));
  if (paletteHistory.length > 30) paletteHistory.shift();
  const candidates = candidatePalette(mode);
  colors = colors.map((color, i) =>
    color.locked ? color : { hex: candidates[i], locked: false });
  render();
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    if (!copied) {
      toast("Copy failed — your browser blocked it.");
      return;
    }
  }
  toast(message);
}

/* ---------- Controls ---------- */
document.getElementById("generateBtn").addEventListener("click", generate);

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach((c) =>
      c.classList.toggle("active", c === chip));
    mode = chip.dataset.mode;
    generate();
  });
});

undoBtn.addEventListener("click", () => {
  if (!paletteHistory.length) return;
  colors = paletteHistory.pop();
  render();
});

document.addEventListener("keydown", (event) => {
  const tag = event.target.tagName;
  if (event.code === "Space" && !event.metaKey && !event.ctrlKey && !event.altKey &&
      tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "BUTTON" && tag !== "SELECT" &&
      !event.target.isContentEditable) {
    event.preventDefault();
    generate();
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey ||
      tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" ||
      event.target.isContentEditable) return;
  const key = event.key.toLowerCase();
  if (key === "c") document.getElementById("copyCssBtn").click();
  else if (key === "s") document.getElementById("saveBtn").click();
  else if (key === "r") document.getElementById("reverseBtn").click();
});

document.getElementById("copyCssBtn").addEventListener("click", () => {
  const css = ":root {\n" + colors
    .map((color, i) => `  --color-${i + 1}: ${color.hex};`)
    .join("\n") + "\n}";
  copyText(css, "CSS variables copied.");
});

document.getElementById("copyHexBtn").addEventListener("click", () => {
  copyText(colors.map((c) => c.hex).join(", "), "All hex codes copied.");
});

document.getElementById("copyTailwindBtn").addEventListener("click", () => {
  const entries = colors
    .map((color, i) => `        palette${i + 1}: "${color.hex}",`)
    .join("\n");
  copyText("colors: {\n" + entries + "\n      }", "Tailwind colors copied.");
});

document.getElementById("reverseBtn").addEventListener("click", () => {
  paletteHistory.push(colors.map((c) => ({ ...c })));
  colors.reverse();
  render();
  toast("Palette reversed.");
});

document.getElementById("downloadBtn").addEventListener("click", () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  const barWidth = canvas.width / colors.length;
  colors.forEach((color, i) => {
    ctx.fillStyle = color.hex;
    ctx.fillRect(i * barWidth, 0, barWidth, canvas.height);
    ctx.fillStyle = textColorFor(color.hex);
    ctx.font = "600 30px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(color.hex, i * barWidth + barWidth / 2, canvas.height - 48);
    ctx.font = "22px 'Segoe UI', sans-serif";
    ctx.globalAlpha = 0.8;
    ctx.fillText(colorName(color.hex), i * barWidth + barWidth / 2, canvas.height - 84);
    ctx.globalAlpha = 1;
  });
  const link = document.createElement("a");
  link.download = "palette-" + colors.map((c) => c.hex.slice(1)).join("-") + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  toast("Palette image downloaded.");
});

document.getElementById("shareBtn").addEventListener("click", () => {
  updateHash();
  copyText(location.href, "Share link copied — it opens this exact palette.");
});

document.getElementById("jsonBtn").addEventListener("click", () => {
  const data = {
    name: document.getElementById("paletteName").textContent,
    style: mode,
    colors: colors.map((color) => {
      const { r, g, b } = hexToRgb(color.hex);
      return { hex: color.hex, rgb: [r, g, b], name: colorName(color.hex) };
    }),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.download = "palette.json";
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
  toast("Palette JSON downloaded.");
});

/* ---------- Site theme chooser ---------- */
const themeSelect = document.getElementById("themeSelect");
const savedTheme = storageGet("palette-site-theme");
if (savedTheme && themeSelect.querySelector(`option[value="${savedTheme}"]`)) {
  themeSelect.value = savedTheme;
  document.documentElement.dataset.theme = savedTheme;
}
themeSelect.addEventListener("change", () => {
  document.documentElement.dataset.theme = themeSelect.value;
  storageSet("palette-site-theme", themeSelect.value);
  toast(themeSelect.options[themeSelect.selectedIndex].text + " theme applied.");
});

/* ---------- Creative tools: preview, gradient, name, photo colors ---------- */
function luminanceOf(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function updateCreative() {
  const hexes = colors.map((c) => c.hex);
  const byLight = hexes.slice().sort((a, b) => luminanceOf(b) - luminanceOf(a));
  const bySaturation = hexes.slice().sort(
    (a, b) => hexToHsl(b).s - hexToHsl(a).s);
  const mock = document.getElementById("mockPreview");
  mock.style.setProperty("--mock-bg", byLight[0]);
  mock.style.setProperty("--mock-text", byLight[byLight.length - 1]);
  mock.style.setProperty("--mock-accent", bySaturation[0]);
  mock.style.setProperty("--mock-on-accent", textColorFor(bySaturation[0]));
  mock.style.setProperty("--mock-accent2", bySaturation[1]);
  mock.style.setProperty("--mock-soft", byLight[1]);
  const textRatio = contrastRatio(byLight[byLight.length - 1], byLight[0]);
  const accentRatio = contrastRatio(textColorFor(bySaturation[0]), bySaturation[0]);
  const badge = (ratio) => ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA large" : "Low";
  document.getElementById("contrastText").textContent =
    textRatio.toFixed(2) + " : 1 · " + badge(textRatio);
  document.getElementById("contrastAccent").textContent =
    accentRatio.toFixed(2) + " : 1 · " + badge(accentRatio);
  renderShades(hexes);
  document.getElementById("gradientBar").style.background =
    `linear-gradient(90deg, ${hexes.join(", ")})`;
}

function renderShades(hexes) {
  const grid = document.getElementById("shadesGrid");
  grid.innerHTML = "";
  const fragment = document.createDocumentFragment();
  hexes.forEach((hex) => {
    const { h, s } = hexToHsl(hex);
    const row = document.createElement("div");
    row.className = "shade-row";
    const label = document.createElement("span");
    label.className = "shade-label";
    label.textContent = hex;
    row.appendChild(label);
    [12, 26, 40, 54, 68, 82, 94].forEach((lightness) => {
      const stepHex = hslToHex(h, s, lightness);
      const step = document.createElement("button");
      step.className = "shade-step";
      step.type = "button";
      step.style.background = stepHex;
      step.title = stepHex + " — click to copy";
      step.setAttribute("aria-label", "Copy " + stepHex);
      step.addEventListener("click", () => copyText(stepHex, stepHex + " copied."));
      row.appendChild(step);
    });
    fragment.appendChild(row);
  });
  grid.appendChild(fragment);
}

document.getElementById("copyGradientBtn").addEventListener("click", () => {
  const css = `background: linear-gradient(90deg, ${colors.map((c) => c.hex).join(", ")});`;
  copyText(css, "Gradient CSS copied.");
});

const nameWords = {
  first: ["Velvet", "Golden", "Silent", "Electric", "Gentle", "Midnight", "Crystal", "Warm", "Wild", "Dreamy"],
  second: ["Morning", "Lagoon", "Meadow", "Ember", "Aurora", "Harbor", "Blossom", "Monsoon", "Starlight", "Garden"],
};
function generatePaletteName() {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  document.getElementById("paletteName").textContent =
    pick(nameWords.first) + " " + pick(nameWords.second);
}
document.getElementById("newNameBtn").addEventListener("click", generatePaletteName);
generatePaletteName();

document.getElementById("imageInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    const size = 120;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    ctx.drawImage(image, (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    URL.revokeObjectURL(image.src);
    const data = ctx.getImageData(0, 0, size, size).data;
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 16) {
      if (data[i + 3] < 200) continue;
      const key = [data[i] >> 5, data[i + 1] >> 5, data[i + 2] >> 5].join(",");
      const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0 };
      bucket.r += data[i];
      bucket.g += data[i + 1];
      bucket.b += data[i + 2];
      bucket.count += 1;
      buckets.set(key, bucket);
    }
    const ranked = Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .map((bucket) => ({
        r: Math.round(bucket.r / bucket.count),
        g: Math.round(bucket.g / bucket.count),
        b: Math.round(bucket.b / bucket.count),
      }));
    const picked = [];
    for (const candidate of ranked) {
      const farEnough = picked.every((existing) =>
        Math.hypot(existing.r - candidate.r, existing.g - candidate.g,
          existing.b - candidate.b) > 55);
      if (farEnough) picked.push(candidate);
      if (picked.length === 5) break;
    }
    while (picked.length < 5 && ranked.length) {
      picked.push(ranked[picked.length % ranked.length]);
    }
    if (!picked.length) {
      toast("Could not read colors from that image.");
      return;
    }
    paletteHistory.push(colors.map((c) => ({ ...c })));
    colors = picked.map(({ r, g, b }) => ({
      hex: ("#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join(""))
        .toUpperCase(),
      locked: false,
    }));
    render();
    toast("Palette created from your photo.");
  };
  image.onerror = () => toast("Could not open that image.");
  image.src = URL.createObjectURL(file);
  event.target.value = "";
});

/* ---------- Palette library: every style at once ---------- */
const libraryGrid = document.getElementById("libraryGrid");
const librarySearch = document.getElementById("librarySearch");
const libraryEmpty = document.getElementById("libraryEmpty");
const styleList = Array.from(document.querySelectorAll(".chip")).map((chip) => ({
  mode: chip.dataset.mode,
  label: chip.textContent.trim(),
}));
let librarySamples = {};

function shuffleLibrary() {
  librarySamples = {};
  styleList.forEach(({ mode: styleMode }) => {
    librarySamples[styleMode] = candidatePalette(styleMode);
  });
}

function renderLibrary() {
  const query = librarySearch.value.trim().toLowerCase();
  const visible = styleList.filter(({ label }) =>
    label.toLowerCase().includes(query));
  libraryGrid.innerHTML = "";
  const fragment = document.createDocumentFragment();
  libraryEmpty.hidden = visible.length > 0;
  visible.forEach(({ mode: styleMode, label }) => {
    const sample = librarySamples[styleMode];
    const card = document.createElement("button");
    card.className = "library-card";
    card.type = "button";
    card.setAttribute("aria-label", "Open the " + label + " palette");
    card.innerHTML = `
      <span class="library-strip">
        ${sample.map((hex) => `<span style="background:${hex}"></span>`).join("")}
      </span>
      <span class="library-name">${label}</span>
      <span class="library-hexes">${sample.join("  ")}</span>`;
    card.addEventListener("click", () => {
      paletteHistory.push(colors.map((c) => ({ ...c })));
      mode = styleMode;
      document.querySelectorAll(".chip").forEach((chip) =>
        chip.classList.toggle("active", chip.dataset.mode === styleMode));
      colors = sample.map((hex) => ({ hex, locked: false }));
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast(label + " palette loaded.");
    });
    fragment.appendChild(card);
  });
  libraryGrid.appendChild(fragment);
}

let librarySearchTimer = null;
librarySearch.addEventListener("input", () => {
  clearTimeout(librarySearchTimer);
  librarySearchTimer = setTimeout(renderLibrary, 120);
});
document.getElementById("shuffleLibraryBtn").addEventListener("click", () => {
  shuffleLibrary();
  renderLibrary();
  toast("All styles shuffled.");
});

/* ---------- Saved palettes ---------- */
let saved = [];
try {
  saved = JSON.parse(storageGet("palette-saved") || "[]");
} catch (err) {
  saved = [];
}
if (!Array.isArray(saved)) saved = [];
saved = saved.filter((palette) => Array.isArray(palette) && palette.length === 5 &&
  palette.every((hex) => /^#[0-9A-Fa-f]{6}$/.test(hex)));

function renderSaved() {
  savedListEl.innerHTML = "";
  savedEmptyEl.style.display = saved.length ? "none" : "";
  saved.forEach((palette, index) => {
    const item = document.createElement("div");
    item.className = "saved-item";

    const strip = document.createElement("div");
    strip.className = "saved-strip";
    strip.title = "Click to load this palette";
    palette.forEach((hex) => {
      const span = document.createElement("span");
      span.style.background = hex;
      strip.appendChild(span);
    });
    strip.addEventListener("click", () => {
      paletteHistory.push(colors.map((c) => ({ ...c })));
      colors = palette.map((hex) => ({ hex, locked: false }));
      render();
      toast("Palette loaded.");
    });

    const hexes = document.createElement("span");
    hexes.className = "saved-hexes";
    hexes.textContent = palette.join("  ");

    const remove = document.createElement("button");
    remove.className = "delete-btn";
    remove.type = "button";
    remove.textContent = "✕";
    remove.setAttribute("aria-label", "Delete saved palette");
    remove.addEventListener("click", () => {
      saved.splice(index, 1);
      storageSet("palette-saved", JSON.stringify(saved));
      renderSaved();
    });

    item.append(strip, hexes, remove);
    savedListEl.appendChild(item);
  });
}

document.getElementById("saveBtn").addEventListener("click", () => {
  const palette = colors.map((c) => c.hex);
  if (saved.some((existing) => existing.join() === palette.join())) {
    toast("This palette is already saved.");
    return;
  }
  saved.unshift(palette);
  storageSet("palette-saved", JSON.stringify(saved));
  renderSaved();
  toast("Palette saved.");
});

/* ---------- Start ---------- */
loadFromHash();
render();
shuffleLibrary();
renderLibrary();
renderSaved();

/* ---------- Cinematic parallax ---------- */
(function () {
  const orbs = document.getElementById("bgOrbs");
  if (!orbs || !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let ticking = false;
  document.addEventListener("mousemove", (event) => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      orbs.style.transform = "translate(" + x * -36 + "px, " + y * -28 + "px)";
      ticking = false;
    });
  });
})();
