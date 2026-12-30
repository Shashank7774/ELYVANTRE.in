export function resolveProductImageUrl(imageUrl?: string | null): string {
  if (!imageUrl) {
    return "";
  }

  const trimmed = imageUrl.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  if (!base) {
    return trimmed;
  }

  return trimmed.startsWith("/") ? `${base}${trimmed}` : `${base}/${trimmed}`;
}

const COLOR_SWATCH_MAP: Record<string, string> = {
  black: "#171717",
  white: "#FFFFFF",
  offwhite: "#F5F2EB",
  "off white": "#F5F2EB",
  cream: "#F2E9D8",
  ivory: "#FFFFF0",
  beige: "#D8C7AD",
  khaki: "#B8A27E",
  tan: "#C19A6B",
  brown: "#6F4E37",
  camel: "#B88B58",
  sand: "#DFD3C3",
  grey: "#8A8D91",
  gray: "#8A8D91",
  charcoal: "#36383B",
  silver: "#C0C0C0",
  navy: "#1E3A5F",
  "navy blue": "#1E3A5F",
  blue: "#2E6299",
  "sky blue": "#87CEEB",
  "light blue": "#9CC2E5",
  denim: "#3B5978",
  teal: "#1E6B73",
  green: "#2F6F4E",
  olive: "#556B2F",
  sage: "#9CAF88",
  mint: "#A8D5BA",
  maroon: "#6D1A2C",
  burgundy: "#6D1A2C",
  wine: "#5B1E31",
  red: "#B8292F",
  rust: "#A64B2A",
  coral: "#E07A5F",
  orange: "#D97736",
  peach: "#F2BFA4",
  pink: "#E6A5B8",
  rose: "#C97D8A",
  blush: "#EBC8C2",
  purple: "#6A4C93",
  lavender: "#B5A8D5",
  yellow: "#E6C247",
  mustard: "#C99A2E",
  gold: "#C6A77A",
};

export function getColorSwatchHex(colorName: string): string {
  const normalized = colorName.trim().toLowerCase();
  if (COLOR_SWATCH_MAP[normalized]) {
    return COLOR_SWATCH_MAP[normalized];
  }

  // Match partial common color words (e.g., "Dark Navy", "Washed Black")
  for (const [key, hex] of Object.entries(COLOR_SWATCH_MAP)) {
    if (normalized.includes(key)) {
      return hex;
    }
  }

  return "#C9C3B9";
}

export function isLightSwatch(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 210;
}
