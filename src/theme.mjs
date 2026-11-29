// Colours follow GitHub's own Primer palette so the artwork sits on the
// profile page like part of it. Every fill is flat: no gradients anywhere.
// The accent is GitHub's "merged" purple.

export const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";

export const themes = {
  light: {
    name: 'light',
    ink: '#1f2328',
    muted: '#59636e',
    line: '#c8d1da',
    sheet: '#ffffff',
    accent: '#8250df',
    bar: { top: '#a475f9', left: '#8250df', right: '#6639ba', glint: '#e2c5ff' },
  },
  dark: {
    name: 'dark',
    ink: '#f0f6fc',
    muted: '#9198a1',
    line: '#3d444d',
    sheet: '#0d1117',
    accent: '#ab7df8',
    bar: { top: '#be8fff', left: '#8957e5', right: '#6e40c9', glint: '#f2e5ff' },
  },
};
