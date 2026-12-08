import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Contrast checks on the design tokens themselves (finding 2), so a later colour change that
// breaks WCAG 2.2 AA fails the test suite.
const css = readFileSync(join(__dirname, "globals.css"), "utf8");
const token = (name: string) => {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, "i"));
  if (!match) throw new Error(`token ${name} not found`);
  return match[1];
};
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("design token contrast", () => {
  it.each([
    ["ink", "surface"],
    ["ink-muted", "surface"],
    ["ink-muted", "canvas"],
    ["brand-600", "surface"],
    ["danger-600", "surface"],
    ["warning-700", "warning-50"],
    ["success-700", "success-50"],
  ])("text %s on %s is at least 4.5:1", (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it.each([["surface"], ["canvas"]])("form control border on %s is at least 3:1", (bg) => {
    expect(contrast(token("border-strong"), token(bg))).toBeGreaterThanOrEqual(3);
  });
});
