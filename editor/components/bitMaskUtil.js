export const FLAG_CSS_MAP = {
  1: { verticalAlign: "super" },
  2: { fontStyle: "italic" },
  4: { fontFamily: "serif" },
  8: { fontFamily: "monospace" },
  16: { fontWeight: "bold" },
  32: { textDecoration: "underline" },
  64: { textDecoration: "line-through" },
  128: { fontVariant: "small-caps" },
};

export function flagsToCss(flags) {
  const css = {};
  const decorations = [];

  for (const [bit, styles] of Object.entries(FLAG_CSS_MAP)) {
    if (flags & Number(bit)) {
      if (styles.textDecoration) {
        decorations.push(styles.textDecoration);
      } else {
        Object.assign(css, styles);
      }
    }
  }

  // Ensure defaults
  if (!css.fontWeight) css.fontWeight = "normal";
  if (!css.fontStyle) css.fontStyle = "normal";
  if (!css.textDecoration) css.textDecoration = "none";
  if (!css.fontVariant) css.fontVariant = "normal";
  if (!css.verticalAlign) css.verticalAlign = "baseline";
  if (decorations.length) css.textDecoration = decorations.join(" ");

  return css;
}
