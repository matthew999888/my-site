/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  Tri County Web Design — Global Favicon Middleware               ║
 * ║  Cloudflare Pages Functions · functions/_middleware.js           ║
 * ║                                                                   ║
 * ║  HOW IT WORKS                                                     ║
 * ║  This file sits at /functions/_middleware.js in your project.    ║
 * ║  Cloudflare Pages runs it on EVERY request before serving the    ║
 * ║  response, across all pages — no per-page edits needed.          ║
 * ║                                                                   ║
 * ║  WHAT IT DOES                                                     ║
 * ║  1. Passes through any non-HTML response (images, JS, CSS…)      ║
 * ║     untouched.                                                    ║
 * ║  2. For HTML responses it:                                        ║
 * ║     a. Strips any existing favicon / apple-touch-icon links      ║
 * ║        (prevents duplicates on pages that already have one).     ║
 * ║     b. Prepends the standardised three-tag favicon block to      ║
 * ║        <head> — favicon.ico, favicon.png, apple-touch-icon.png.  ║
 * ║                                                                   ║
 * ║  REQUIRED FILES IN PROJECT ROOT                                   ║
 * ║    /favicon.ico           (16 × 16, 32 × 32, 48 × 48 multi-size)║
 * ║    /favicon.png           (32 × 32 PNG)                          ║
 * ║    /apple-touch-icon.png  (180 × 180 PNG)                        ║
 * ║    /site.webmanifest      (web-app manifest — optional but       ║
 * ║                            recommended for mobile home-screens)   ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

// ─── The exact HTML block injected into every page's <head> ──────────────────
const FAVICON_HTML = [
  '<!-- Favicon – injected globally by functions/_middleware.js -->',
  '<link rel="icon"             type="image/x-icon" href="/favicon.ico" />',
  '<link rel="icon"             type="image/png"    href="/favicon.png"  sizes="32x32" />',
  '<link rel="apple-touch-icon"                     href="/apple-touch-icon.png" sizes="180x180" />',
  '<link rel="manifest"                             href="/site.webmanifest" />',
].join('\n');


// ─── HTMLRewriter handler: remove any pre-existing favicon tags ───────────────
class FaviconStripper {
  element (el) {
    el.remove();
  }
}

// ─── HTMLRewriter handler: prepend favicon block to <head> ───────────────────
class HeadInjector {
  constructor () { this._done = false; }
  element (el) {
    // Guard: only inject once per document (handles edge-case multi-<head> docs)
    if (this._done) return;
    this._done = true;
    el.prepend(FAVICON_HTML + '\n', { html: true });
  }
}


// ─── Middleware entry-point ───────────────────────────────────────────────────
export async function onRequest (context) {
  // 1. Let Cloudflare Pages serve the original response
  const response = await context.next();

  // 2. Only transform HTML — pass everything else through unchanged
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  // 3. Strip existing favicon links, then inject the canonical set
  return new HTMLRewriter()
    // Remove all common favicon / touch-icon variants
    .on('link[rel="icon"]',              new FaviconStripper())
    .on('link[rel="shortcut icon"]',     new FaviconStripper())
    .on('link[rel="apple-touch-icon"]',  new FaviconStripper())
    .on('link[rel="manifest"]',          new FaviconStripper())
    // Inject the normalised block at the top of <head>
    .on('head',                          new HeadInjector())
    .transform(response);
}
