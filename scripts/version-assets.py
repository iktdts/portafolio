#!/usr/bin/env python3
"""Stamp ?v=<content hash> on the CSS, JS and SVG references in site/*.html.

soymxdev sits behind Cloudflare, which caches .css, .js and .svg for 4 hours
while HTML is always fresh. A new hash means a new URL, so visitors get the new
file right after a deploy. Run it after editing any of those files:

    python3 scripts/version-assets.py
"""
import hashlib
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
ASSETS = ["styles.css", "armandogpt.js", "loteria.js", "efectos.js", "cartas.svg"]

hashes = {a: hashlib.sha256((SITE / a).read_bytes()).hexdigest()[:8] for a in ASSETS}
pattern = re.compile(r"(" + "|".join(re.escape(a) for a in ASSETS) + r")(\?v=[0-9a-f]+)?")

for html in sorted(SITE.glob("*.html")):
    text = html.read_text(encoding="utf-8")
    new = pattern.sub(lambda m: f"{m.group(1)}?v={hashes[m.group(1)]}", text)
    if new != text:
        html.write_text(new, encoding="utf-8")
        print(f"updated {html.name}")
for a, h in hashes.items():
    print(f"{a}?v={h}")
