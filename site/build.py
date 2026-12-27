"""Packs this site into one file, docs/index.html, that opens by double click, on GitHub Pages or from a chat.

    python site/build.py

site/index.html is the page, style.css its look, app.js its behaviour, data.json its numbers (written by
make_data.py from the project's own results) and fonts/ its typefaces, all under the SIL Open Font Licence.
"""
import base64
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def inline_font(m):
    return "data:font/woff2;base64," + base64.b64encode((HERE / "fonts" / m.group(1)).read_bytes()).decode()


def build() -> Path:
    css = re.sub(r"fonts/([\w.-]+\.woff2)", inline_font, (HERE / "style.css").read_text(encoding="utf-8"))
    data = json.dumps(json.loads((HERE / "data.json").read_text(encoding="utf-8")), separators=(",", ":"), ensure_ascii=False)
    js = (HERE / "app.js").read_text(encoding="utf-8")
    js = re.sub(r"/\* include (\S+) \*/", lambda m: (HERE / m.group(1)).read_text(encoding="utf-8"), js)
    js = js.replace("__DATA__", data.replace("</", "<\\/"))
    page = (HERE / "index.html").read_text(encoding="utf-8")
    page = page.replace("/*STYLE*/", css).replace("/*SCRIPT*/", js)
    out = HERE.parent / "docs" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding="utf-8")
    return out


if __name__ == "__main__":
    p = build()
    print(p, f"{p.stat().st_size / 1024:.0f} KB")
