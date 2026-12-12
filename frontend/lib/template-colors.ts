import type { CSSProperties } from "react";
import { templateColorCatalog } from "./template-color-catalog";

export type TemplateColors = Record<string, Record<string, string>>;
export const validHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
export function colorStyle(template: string, colors?: TemplateColors): CSSProperties {
  const result: Record<string, string> = {};
  const allowed = new Set(templateColorCatalog[template] ?? []);
  for (const [key, value] of Object.entries(colors?.[template] ?? {})) {
    if (allowed.has(key) && validHex(value)) result[`--pf-color-c-${key}`] = value;
  }
  return result as CSSProperties;
}
export function rgbToHex(value: string): string | null {
  const srgb = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(value);
  if (srgb) {
    if (srgb[4] !== undefined && Number(srgb[4]) === 0) return null;
    return "#" + srgb.slice(1, 4).map(n => Math.round(Math.min(1, Math.max(0, Number(n))) * 255).toString(16).padStart(2, "0")).join("");
  }
  const match = /^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/.exec(value);
  if (!match || (match[4] !== undefined && Number(match[4]) === 0)) return null;
  return "#" + match.slice(1, 4).map(n => Number(n).toString(16).padStart(2, "0")).join("");
}
