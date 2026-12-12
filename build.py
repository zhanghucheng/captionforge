#!/usr/bin/env python3
"""
Builds CaptionForge (captions.meloza.app) static site + standalone offline Pro ZIP deliverable.
"""
import json
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DOCS = ROOT / "docs"
ASSETS = ROOT / "assets"
DELIV_DIR = Path("/Users/zhanghucheng/Documents/盈利/deliverables/dist-first")
CONFIG_PATH = ROOT / "config.json"

DEFAULT_CFG = {
    "domain": "captions.meloza.app",
    "creem_url": "https://www.creem.io/product/REPLACE_ME",
    "price_usd": 19,
    "has_demo_video": False,
}


def load_config():
    if CONFIG_PATH.exists():
        cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        return {**DEFAULT_CFG, **cfg}
    CONFIG_PATH.write_text(json.dumps(DEFAULT_CFG, indent=2), encoding="utf-8")
    return DEFAULT_CFG


def header_html(is_offline=False):
    nav = (
        '<span class="brand-tag">OFFLINE PRO EDITION · UNLOCKED</span>'
        if is_offline
        else '<nav class="nav-links">'
        '<a href="#tool">Live Studio</a>'
        '<a href="#why">Why $19 Once?</a>'
        '<a href="#pricing" class="cta-sm">Get Lifetime Pro ($19)</a>'
        "</nav>"
    )
    return f"""
    <header class="site-hdr">
      <a class="brand" href="./index.html">Caption<span>Forge</span> <span class="brand-tag">Zero Watermark · Local</span></a>
      {nav}
    </header>"""


def footer_html(is_offline=False):
    if is_offline:
        return """
        <footer class="site-ftr">
          <div>CaptionForge Pro Offline Edition · 100% browser-local with zero watermarks or uploads.</div>
          <div>Support: support@meloza.app</div>
        </footer>"""
    return """
    <footer class="site-ftr">
      <div>© 2026 CaptionForge by Meloza · Built for creators tired of CapCut Pro $19.99/mo &amp; VEED watermark traps.</div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;">
        <a href="./terms.html">Terms</a>
        <a href="./privacy.html">Privacy</a>
        <a href="./refund.html">Refunds</a>
        <a href="mailto:support@meloza.app">support@meloza.app</a>
      </div>
    </footer>"""


def build_index_html(cfg, is_offline=False):
    creem_url = cfg["creem_url"]
    price = cfg["price_usd"]
    video_block = ""
    if not is_offline and cfg.get("has_demo_video"):
        video_block = """
        <div class="video-showcase">
          <video autoplay muted loop playsinline controls poster="./assets/demo-poster.jpg">
            <source src="./assets/captionforge-demo-16x9.mp4" type="video/mp4" />
          </video>
        </div>"""

    hero_html = (
        """
        <section class="hero" style="padding:24px 0 16px;">
          <div class="eyebrow">✓ Lifetime Offline Pro Edition Activated · Zero Watermarks</div>
          <h1 style="font-size:2rem;">Local 9:16 Kinetic Caption Studio &amp; SRT / VTT / ASS Exporter</h1>
        </section>"""
        if is_offline
        else f"""
        <section class="hero">
          <div class="eyebrow">Built from r/VideoEditing &amp; CapCut Pro paywall complaints · Zero subscription</div>
          <h1>Stop Paying $20/mo to CapCut Pro or VEED Just for Clean Short-Form Captions.</h1>
          <p class="lead">
            Drop a vertical clip + <code>.srt</code>/<code>.vtt</code> (or paste a plain script for instant auto-timing) → preview
            <strong>active-word viral kinetic captions</strong> at 30fps → export <strong>watermark-free burned video</strong>,
            clean <code>.srt</code>, <code>.vtt</code>, and Premiere/DaVinci/FFmpeg <code>.ass</code> — <strong>100% locally in your browser</strong>.
          </p>
          <div class="trust-strip">
            <span>✓ 0 KB uploaded (videos never touch a cloud server)</span>
            <span>✓ 4 viral caption presets (Hormozi Pop, Glass, Highlighter, Doc)</span>
            <span>✓ 1-click timing shifter (±0.25s sync fix)</span>
            <span>✓ ${price} once — zero watermarks, zero monthly credits</span>
          </div>
          {video_block}
        </section>"""
    )

    marketing_sections = (
        ""
        if is_offline
        else f"""
        <section class="section" id="why">
          <h2>Why Short-Form Creators Are Escaping Caption Subscriptions</h2>
          <p class="sub">CapCut moved captions behind a $19.99/mo Pro paywall. VEED slaps giant watermarks on free exports. OpusClip burns through monthly minute credits by week two.</p>
          <div class="compare-grid">
            <div class="card">
              <h3>🔒 CapCut Pro ($19.99/mo)</h3>
              <ul>
                <li>Paywalled basic auto-captions &amp; styling behind recurring fees</li>
                <li>Heavy desktop bloat &amp; shifting cloud terms of service</li>
                <li>$240/year forever just to style 30-second vertical clips</li>
              </ul>
            </div>
            <div class="card">
              <h3>💧 VEED / Submagic ($19–$24/mo)</h3>
              <ul>
                <li>Forces slow video uploads to cloud servers before editing</li>
                <li>Watermarked free exports &amp; strict monthly credit caps</li>
                <li>Lose access to your styling workflow the moment you cancel</li>
              </ul>
            </div>
            <div class="card" style="border-color:#facc15;background:#161d2f;">
              <h3>⚡ CaptionForge Local Studio (${price} Once)</h3>
              <ul>
                <li><strong>100% browser-local rendering</strong> — instant preview, zero cloud queue</li>
                <li><strong>Zero watermarks</strong> on burned video, SRT, VTT &amp; styled ASS</li>
                <li><strong>Plain-text auto-chunking</strong> splits scripts into punchy 4–5 word viral lines</li>
                <li><strong>Keep the offline HTML5 studio forever</strong> — pay ${price} once, save $220+/yr</li>
              </ul>
            </div>
          </div>
        </section>

        <section class="section" id="pricing">
          <div class="pricing-box">
            <div class="pricing-top">
              <div>
                <div style="color:#34d399;font-weight:800;font-size:0.82rem;text-transform:uppercase;letter-spacing:0.06em;">Founding Creator Lifetime Pass</div>
                <h2 style="text-align:left;margin:4px 0 0;color:#fff;">CaptionForge Pro + Offline Studio</h2>
              </div>
              <div class="price-tag">${price} <small>USD once · no credits or watermarks</small></div>
            </div>
            <ul>
              <li>✓ Zero-watermark local video burn (.webm) directly in browser</li>
              <li>✓ All 4 viral active-word presets (Hormozi, Glass, Highlighter, Doc)</li>
              <li>✓ Styled .ASS export for DaVinci Resolve, Premiere &amp; FFmpeg</li>
              <li>✓ Unlimited SRT / VTT / auto-timed script editing &amp; ±0.25s sync shift</li>
              <li>✓ 0 KB uploaded — works offline on Mac, Windows &amp; Linux</li>
              <li>✓ Instant download: Standalone Offline HTML5 Studio (.zip)</li>
            </ul>
            <a class="btn btn-primary" href="{creem_url}" target="_blank" rel="noopener">
              Get CaptionForge Pro Lifetime (${price} One-Time) →
            </a>
            <div class="guarantee">Instant automated download after Creem checkout · 14-day no-questions-asked refund guarantee · support@meloza.app</div>
          </div>
        </section>"""
    )

    css_tag = (
        f"<style>{(ASSETS / 'style.css').read_text(encoding='utf-8')}</style>"
        if is_offline
        else '<link rel="stylesheet" href="./assets/style.css" />'
    )
    js_tag = (
        f"<script>window.__CAPTIONFORGE_PRO_OFFLINE__ = true;</script>\n<script>{(ASSETS / 'captionforge.js').read_text(encoding='utf-8')}</script>"
        if is_offline
        else '<script src="./assets/captionforge.js"></script>'
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CaptionForge — Zero-Watermark Short-Form Kinetic Caption Studio ($19 Once)</title>
  <meta name="description" content="Style, sync, and burn viral active-word captions onto 9:16 TikTok/Reels/Shorts 100% locally in your browser. Zero watermarks, zero cloud uploads, $19 one-time." />
  <link rel="canonical" href="https://{cfg['domain']}/" />
  <meta property="og:title" content="CaptionForge — Zero-Watermark Short-Form Kinetic Caption Studio ($19 Once)" />
  <meta property="og:description" content="Ditch CapCut Pro ($19.99/mo) &amp; VEED watermarks. Burn viral active-word captions &amp; export SRT/VTT/ASS locally in browser." />
  <meta property="og:type" content="website" />
  {css_tag}
</head>
<body>
  <div class="wrap">
    {header_html(is_offline)}
    {hero_html}

    <section class="tool-shell" id="tool">
      <div class="tool-topbar">
        <span class="pro-badge" id="cf-pro-badge">Loading...</span>
        <span class="privacy-pill">🔒 0 KB Uploaded · Instant 30fps Local Canvas</span>
      </div>

      <div class="cf-status" id="cf-status">Live 9:16 kinetic preview running — edit captions, switch viral presets, or load your own MP4/SRT locally!</div>

      <div class="studio-grid">
        <div class="phone-stage">
          <canvas id="cf-canvas" width="420" height="746"></canvas>
          <div class="player-bar">
            <input type="range" id="cf-scrubber" min="0" max="18" step="0.1" value="0.4" />
            <div class="player-row">
              <button type="button" class="btn btn-ghost btn-sm" id="cf-btn-play">⏸ Pause Preview</button>
              <span id="cf-time-label">0.4s / 18.0s</span>
            </div>
          </div>
        </div>

        <div>
          <div class="controls-bar">
            <div class="ctrl">
              <label for="cf-preset">Viral Caption Preset</label>
              <select id="cf-preset">
                <option value="hormozi">Hormozi Bold Pop (Free Preview)</option>
                <option value="glass">Minimalist Glass Pill (Pro)</option>
                <option value="highlighter">Creator Yellow Highlighter (Pro)</option>
                <option value="doc">Documentary Clean (Pro)</option>
              </select>
            </div>
            <div class="ctrl">
              <label for="cf-pos-y">Vertical Safe-Zone Position</label>
              <input id="cf-pos-y" type="range" min="38" max="82" value="68" />
            </div>
          </div>

          <div class="editor-hdr">
            <span>SRT / VTT TIMECODES — OR PASTE PLAIN SCRIPT (AUTO-TIMED)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <input type="file" id="cf-video-input" accept="video/mp4,video/webm,video/quicktime" hidden />
              <input type="file" id="cf-srt-file" accept=".srt,.vtt,.txt" hidden />
              <button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById('cf-video-input').click();">🎬 Load Local Video</button>
              <button type="button" class="btn btn-ghost btn-sm" onclick="document.getElementById('cf-srt-file').click();">📂 Load .SRT/.VTT</button>
              <button type="button" class="btn btn-ghost btn-sm" id="cf-shift-minus">⏪ -0.25s</button>
              <button type="button" class="btn btn-ghost btn-sm" id="cf-shift-plus">⏩ +0.25s</button>
              <button type="button" class="btn btn-ghost btn-sm" id="cf-btn-sample">✨ Sample</button>
            </div>
          </div>

          <textarea id="cf-srt-input" class="srt-area" spellcheck="false"></textarea>

          <div class="export-bar">
            <button type="button" class="btn btn-ghost" id="cf-btn-srt">⬇ Export .SRT (Free)</button>
            <button type="button" class="btn btn-ghost" id="cf-btn-vtt">⬇ Export .VTT (Free)</button>
            <button type="button" class="btn btn-ghost" id="cf-btn-ass">🎨 Export Styled .ASS · Pro</button>
            <button type="button" class="btn btn-primary" id="cf-btn-burn">🎬 Burn Watermark-Free Video · Pro</button>
          </div>
        </div>
      </div>
    </section>

    {marketing_sections}
    {footer_html(is_offline)}
  </div>
  {js_tag}
</body>
</html>"""


def build_claim_html(cfg):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Download CaptionForge Pro — Instant Access</title>
  <meta name="robots" content="noindex, nofollow" />
  <link rel="stylesheet" href="./assets/style.css" />
</head>
<body>
  <div class="wrap">
    {header_html(False)}
    <div class="prose">
      <h1>Your CaptionForge Pro License &amp; Offline Studio Are Ready!</h1>
      <p>Thank you! Pro mode is now unlocked in this browser AND your standalone offline CaptionForge Pro ZIP is decrypting privately right now.</p>
      <div id="claim-status" class="cf-status ok">Decrypting your offline Pro package...</div>
      <div id="claim-actions" style="display:none;margin-top:16px;gap:10px;flex-wrap:wrap;">
        <button id="btn-redownload" class="btn btn-primary">Download CaptionForge Pro ZIP Again</button>
        <a class="btn btn-ghost" href="./index.html">Open Unlocked Web Studio →</a>
      </div>
      <p style="margin-top:20px;font-size:0.88rem;color:#94a3b8;">Need help? Forward your Creem receipt to <a href="mailto:support@meloza.app">support@meloza.app</a>.</p>
    </div>
    {footer_html(False)}
  </div>
  <script>
  (async () => {{
    const statusEl = document.getElementById("claim-status");
    const actionsEl = document.getElementById("claim-actions");
    const btnEl = document.getElementById("btn-redownload");
    try {{
      const params = new URLSearchParams(window.location.search);
      const f = params.get("f");
      const k = params.get("k");
      const outName = params.get("n") || "CaptionForge-Pro-Offline-v1.0.zip";
      if (!f || !k) {{
        statusEl.className = "cf-status warn";
        statusEl.textContent = "Missing download token. Please open the redirect URL from your completed Creem checkout.";
        return;
      }}
      window.history.replaceState(null, "", window.location.pathname);
      try {{ localStorage.setItem("captionforge_pro_unlocked", "pro"); }} catch (_) {{}}

      const pad = "=".repeat((4 - (k.length % 4)) % 4);
      const b64 = (k + pad).replace(/-/g, "+").replace(/_/g, "/");
      const rawKey = Uint8Array.from(atob(b64), c => c.charCodeAt(0));

      const resp = await fetch("./downloads/" + encodeURIComponent(f));
      if (!resp.ok) throw new Error("Encrypted package fetch failed (" + resp.status + ")");
      const buf = new Uint8Array(await resp.arrayBuffer());
      const iv = buf.slice(0, 12);
      const data = buf.slice(12);
      const cryptoKey = await crypto.subtle.importKey("raw", rawKey, {{ name: "AES-GCM" }}, false, ["decrypt"]);
      const decrypted = await crypto.subtle.decrypt({{ name: "AES-GCM", iv }}, cryptoKey, data);
      const blobUrl = URL.createObjectURL(new Blob([decrypted], {{ type: "application/zip" }}));

      const trigger = () => {{
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = outName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }};
      trigger();
      statusEl.textContent = "✓ Pro unlocked & download started: " + outName;
      actionsEl.style.display = "flex";
      btnEl.onclick = trigger;
    }} catch (err) {{
      statusEl.className = "cf-status warn";
      statusEl.textContent = "Decryption error: " + (err && err.message ? err.message : String(err));
    }}
  }})();
  </script>
</body>
</html>"""


def build_legal_page(cfg, title, body_html):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>{title} — CaptionForge</title><link rel="stylesheet" href="./assets/style.css" /></head>
<body><div class="wrap">{header_html(False)}<div class="prose"><h1>{title}</h1>{body_html}</div>{footer_html(False)}</div></body></html>"""


def main():
    cfg = load_config()
    DOCS.mkdir(parents=True, exist_ok=True)
    (DOCS / "assets").mkdir(parents=True, exist_ok=True)
    (DOCS / "downloads").mkdir(parents=True, exist_ok=True)
    DELIV_DIR.mkdir(parents=True, exist_ok=True)

    shutil.copy2(ASSETS / "style.css", DOCS / "assets" / "style.css")
    shutil.copy2(ASSETS / "captionforge.js", DOCS / "assets" / "captionforge.js")

    (DOCS / "index.html").write_text(build_index_html(cfg, is_offline=False), encoding="utf-8")
    (DOCS / "claim.html").write_text(build_claim_html(cfg), encoding="utf-8")
    (DOCS / "terms.html").write_text(
        build_legal_page(cfg, "Terms of Service", "<p>CaptionForge Pro is sold as a one-time lifetime digital license for personal and commercial creator use. No watermarks, credits, or recurring subscriptions.</p>"),
        encoding="utf-8",
    )
    (DOCS / "privacy.html").write_text(
        build_legal_page(cfg, "Privacy Policy", "<p>CaptionForge processes all videos and subtitles 100% locally inside your browser. Zero video or caption data is ever uploaded to any server. Payments are processed securely by Creem.io.</p>"),
        encoding="utf-8",
    )
    (DOCS / "refund.html").write_text(
        build_legal_page(cfg, "14-Day Refund Policy", "<p>If CaptionForge does not save you from monthly captioning subscriptions, email <a href='mailto:support@meloza.app'>support@meloza.app</a> within 14 days for a full 100% refund.</p>"),
        encoding="utf-8",
    )
    (DOCS / "CNAME").write_text(cfg["domain"] + "\n", encoding="utf-8")
    (DOCS / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: https://{cfg['domain']}/sitemap.xml\n", encoding="utf-8")
    (DOCS / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url><loc>https://{cfg['domain']}/</loc></url>\n</urlset>\n",
        encoding="utf-8",
    )

    offline_html = build_index_html(cfg, is_offline=True)
    readme = (
        "CaptionForge Pro — Offline 9:16 Kinetic Caption Studio (v1.0)\n"
        "=============================================================\n\n"
        "1. Double-click `CaptionForge-Pro-Offline.html` to launch in Chrome, Edge, Safari, or Firefox.\n"
        "2. Load any local MP4/WebM/MOV clip + .SRT/.VTT (or paste plain text to auto-chunk into viral 4-5 word lines).\n"
        "3. Choose among all 4 viral presets, adjust timing with -0.25s/+0.25s, and click 'Burn Watermark-Free Video' or export styled .ASS for DaVinci/Premiere/FFmpeg.\n\n"
        "Support: support@meloza.app\n"
    )
    zip_path = DELIV_DIR / "CaptionForge-Pro-Offline-v1.0.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("CaptionForge-Pro-Offline.html", offline_html)
        zf.writestr("README-START-HERE.txt", readme)

    print(f"Built CaptionForge site at {DOCS} and offline deliverable at {zip_path} ({zip_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
