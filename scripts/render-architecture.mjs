#!/usr/bin/env node
/**
 * Renders docs/architecture.mmd to docs/architecture.svg with beautiful-mermaid.
 *
 * The generated SVG is committed for GitHub README rendering. It keeps the
 * renderer's layout but inlines every colour as a static value and removes the
 * only external dependency (the Google Fonts embed). Text keeps a system-ui
 * font stack through a tiny retained <style> block, so the diagram needs no
 * CSS variables or colour-mix support to render correctly anywhere.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMermaidSVG, renderMermaidASCII } from 'beautiful-mermaid';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = join(root, 'docs/architecture.mmd');
const outputPath = join(root, 'docs/architecture.svg');

const THEME = {
  bg: '#0a0a0a',
  fg: '#fafafa',
  muted: '#a3a3a3',
  surface: '#171717',
  border: '#262626',
  line: '#52525b',
  accent: '#3b82f6'
};

const FONT_STACK =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const ATTR_MAP = {
  '--bg': THEME.bg,
  '--fg': THEME.fg,
  '--line': THEME.line,
  '--accent': THEME.accent,
  '--muted': THEME.muted,
  '--surface': THEME.surface,
  '--border': THEME.border,
  '--_text': THEME.fg,
  '--_text-sec': THEME.muted,
  '--_text-muted': '#8a8a8a',
  '--_text-faint': '#464646',
  '--_line': THEME.line,
  '--_arrow': THEME.accent,
  '--_node-fill': THEME.surface,
  '--_node-stroke': THEME.border,
  '--_group-fill': THEME.bg,
  '--_group-hdr': '#161616',
  '--_inner-stroke': '#272727',
  '--_key-badge': '#222222'
};

const source = readFileSync(sourcePath, 'utf8');
let svg = renderMermaidSVG(source, { ...THEME, font: FONT_STACK, padding: 32 });

// 1. Remove the font embed (offline/CSP-friendly) and restore the site font stack.
svg = svg
  .replace(/@import url\([^)]*\)/, '')
  .replace(
    /font-family:\s*'[^']+',\s*system-ui,\s*sans-serif;/,
    `font-family: ${FONT_STACK};`
  )
  // 2. Let the image scale to its container.
  .replace(/\s+width="[0-9.]+"(?=\s|>)/, '')
  .replace(/\s+height="[0-9.]+"(?=\s|>)/, '')
  // 3. Accessibility labels + opaque dark canvas.
  .replace(
    /(<svg[^>]*>)/,
    `$1
  <title id="tusivka-architecture-title">Архітектура «Тусовки»</title>
  <desc id="tusivka-architecture-desc">Браузер звертається до Astro SSR на Cloudflare Workers; middleware перевіряє Origin, сесію та rate-limit; сторінки й REST API використовують доменну логіку src/lib, яка через async D1-фасад читає й пише Cloudflare D1.</desc>
  <rect width="100%" height="100%" fill="${THEME.bg}" />`
  )
  // 4. Inline every colour variable; everything now uses static hex values.
  .replace(/var\(((--[a-z0-9_-]+))\)/gi, (full, name) => ATTR_MAP[name] ?? '#8a8a8a')
  // 5. Drop the renderer's derived-style block: its only remaining utilities
  //    are custom properties and colour-mix(), neither of which we need.
  .replace(/<style>[\s\S]*?<\/style>/g, '');

if (!svg.startsWith('<svg')) throw new Error('Renderer did not return an SVG');
if (svg.includes('fonts.googleapis.com')) throw new Error('External font import survived');
if (svg.includes('color-mix(')) throw new Error('color-mix() survived inlining');

// 6. The font stack has to land back in the document once the style block is
//    gone: text elements no longer inherit the renderer's rule.
const styleBlock =
  `<style>\n  text { font-family: ${FONT_STACK}; }\n</style>`;
svg = svg.replace(/(<\/svg>)/, `${styleBlock}$1`);

if (!svg.includes('</svg>')) throw new Error('Missing SVG close tag');
if (svg.includes('<style>') && svg.includes('color-mix(')) throw new Error('color-mix() survived inlining');

writeFileSync(outputPath, `${svg}\n`, 'utf8');

const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] ?? '?';
const nodes = (svg.match(/class="node"/g) ?? []).length;
const edges = (svg.match(/class="edge"/g) ?? []).length;
console.log(`docs/architecture.svg — viewBox ${viewBox}, ${nodes} nodes, ${edges} edges, ${svg.length} bytes`);

// ASCII output handled separately so the SVG file stays the primary artefact.
const asciiOptions = {
  useAscii: true,
  colorMode: 'none',
  padding: 18,
  nodeSpacing: 14,
  layerSpacing: 26
};

if (process.argv.includes('--ascii-file')) {
  const idx = process.argv.indexOf('--ascii-file');
  const outPath = process.argv[idx + 1];
  if (!outPath) throw new Error('--ascii-file requires a path');
  writeFileSync(outPath, renderMermaidASCII(source, asciiOptions), 'utf8');
  console.log(`ASCII diagram written to ${outPath}`);
} else if (process.argv.includes('--ascii')) {
  console.log(`\n${renderMermaidASCII(source, asciiOptions)}`);
}
