export type SwatchInfo = {
  background: string;
  isLight: boolean;
  isColor: boolean;
  isRainbow?: boolean;
  hex?: string;
};

export const RAINBOW_GRADIENT =
  "conic-gradient(from 0deg, #EF4444, #F97316, #FFC329, #A4D52A, #16B4BA, #2563EB, #8B5CF6, #EC4899, #EF4444)";

const NAMED_COLORS: Record<string, { hex: string; light?: boolean }> = {
  turquesa: { hex: "#16B4BA" },
  ciano: { hex: "#06B6D4" },
  verde: { hex: "#2E9E5B" },
  "verde-limao": { hex: "#A4D52A", light: true },
  "verde limao": { hex: "#A4D52A", light: true },
  lima: { hex: "#A4D52A", light: true },
  "verde claro": { hex: "#86EFAC", light: true },
  "verde escuro": { hex: "#166534" },
  "verde menta": { hex: "#6EE7B7", light: true },
  menta: { hex: "#6EE7B7", light: true },
  amarelo: { hex: "#FFC329", light: true },
  "amarelo claro": { hex: "#FDE68A", light: true },
  dourado: { hex: "#D4A12A", light: true },
  ouro: { hex: "#D4A12A", light: true },
  azul: { hex: "#2563EB" },
  "azul marinho": { hex: "#142D50" },
  "azul-marinho": { hex: "#142D50" },
  marinho: { hex: "#142D50" },
  "azul claro": { hex: "#60A5FA", light: true },
  celeste: { hex: "#7DD3FC", light: true },
  vermelho: { hex: "#DC2626" },
  bordo: { hex: "#7F1D1D" },
  vinho: { hex: "#7F1D1D" },
  rosa: { hex: "#F472B6", light: true },
  "rosa claro": { hex: "#FBCFE8", light: true },
  pink: { hex: "#EC4899" },
  magenta: { hex: "#D946EF" },
  roxo: { hex: "#7C3AED" },
  lilas: { hex: "#C084FC", light: true },
  violeta: { hex: "#8B5CF6" },
  laranja: { hex: "#F97316" },
  terracota: { hex: "#C86442" },
  coral: { hex: "#FB7185" },
  salmao: { hex: "#FA8072", light: true },
  branco: { hex: "#FFFFFF", light: true },
  "off-white": { hex: "#F5F2EA", light: true },
  marfim: { hex: "#F5F2EA", light: true },
  bege: { hex: "#E6D5B8", light: true },
  creme: { hex: "#F3E8D2", light: true },
  preto: { hex: "#1B2028" },
  grafite: { hex: "#475569" },
  cinza: { hex: "#94A3B8", light: true },
  prata: { hex: "#CBD5E1", light: true },
  marrom: { hex: "#7C4A2D" },
  bronze: { hex: "#B47B44" },
  cobre: { hex: "#C87533" },
  madeira: { hex: "#A87449" },
};

function fold(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function clampByte(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex(r: number, g: number, b: number) {
  return (
    "#" +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function isRgbLight(r: number, g: number, b: number) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.72;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  const hh = ((h % 360) + 360) % 360;
  if (hh < 60) [r, g, b] = [c, x, 0];
  else if (hh < 120) [r, g, b] = [x, c, 0];
  else if (hh < 180) [r, g, b] = [0, c, x];
  else if (hh < 240) [r, g, b] = [0, x, c];
  else if (hh < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

export function resolveColorSwatch(color: string, fallbackName = ""): SwatchInfo {
  const candidates = [color, fallbackName].map((s) => (s || "").trim()).filter(Boolean);

  for (const original of candidates) {
    const raw = fold(original);

    // 1. Rainbow / multicolor keywords
    if (
      ["arco-iris", "arco iris", "arcoiris", "rainbow", "multicolor", "colorido"].some((k) =>
        raw.includes(k)
      )
    ) {
      return { background: RAINBOW_GRADIENT, isLight: false, isColor: true, isRainbow: true };
    }

    // 2. HEX anywhere in string (e.g. "#16B4BA", "#F0A", "Verde Neon (#39FF14)")
    const hexMatch = original.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i);
    if (hexMatch) {
      const rgb = hexToRgb(hexMatch[0]);
      if (rgb) {
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        return { background: hex, hex, isLight: isRgbLight(rgb[0], rgb[1], rgb[2]), isColor: true };
      }
    }

    // 3. RGB / RGBA (e.g. "rgb(22, 180, 186)", "rgb(22 180 186)", or "22, 180, 186")
    const rgbMatch = original.match(
      /(?:rgba?\(\s*)?(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*[\d.%]+)?\s*\)?/i
    );
    if (rgbMatch && (/rgba?\(/i.test(original) || /^\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*$/.test(original))) {
      const r = Number(rgbMatch[1]);
      const g = Number(rgbMatch[2]);
      const b = Number(rgbMatch[3]);
      if (r <= 255 && g <= 255 && b <= 255) {
        const hex = rgbToHex(r, g, b);
        return { background: hex, hex, isLight: isRgbLight(r, g, b), isColor: true };
      }
    }

    // 4. HSL (e.g. "hsl(182, 79%, 41%)")
    const hslMatch = original.match(/hsla?\(\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)%\s*[,\s]\s*(\d+(?:\.\d+)?)%/i);
    if (hslMatch) {
      const [r, g, b] = hslToRgb(Number(hslMatch[1]), Number(hslMatch[2]), Number(hslMatch[3]));
      const hex = rgbToHex(r, g, b);
      return { background: hex, hex, isLight: isRgbLight(r, g, b), isColor: true };
    }

    // 5. Named Portuguese filament colors (exact match first, then longest substring match)
    const direct = NAMED_COLORS[raw];
    if (direct) {
      return { background: direct.hex, hex: direct.hex, isLight: Boolean(direct.light), isColor: true };
    }
    const sortedKeys = Object.keys(NAMED_COLORS).sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
      if (raw.includes(key)) {
        const entry = NAMED_COLORS[key];
        return { background: entry.hex, hex: entry.hex, isLight: Boolean(entry.light), isColor: true };
      }
    }
  }

  return { background: "", isLight: false, isColor: false };
}
