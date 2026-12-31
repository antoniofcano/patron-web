"""Comprobaciones reproducibles sin dependencias para las cinco landings."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "metodo.html", "sim.html", "vessel.html", "ayuda.html")
EXPECTED_NAV = ["./", "./metodo.html", "./sim.html", "./vessel.html", "./ayuda.html"]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = []
        self.links = []
        self.refs = []
        self.tags = Counter()
        self.nav_links = []
        self.active_links = []
        self.nav_open = False
        self.images = []
        self.external_blank = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrib):
        a = dict(attrib)
        self.tags[tag] += 1
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "nav":
            self.nav_open = "site-nav" in a.get("class", "").split()
        if tag == "a":
            href = a.get("href")
            if href:
                self.links.append(href)
                if self.nav_open and "site-brand" not in a.get("class", "").split():
                    self.nav_links.append(href)
                if a.get("aria-current") == "page":
                    self.active_links.append(href)
                if a.get("target") == "_blank":
                    self.external_blank.append((href, a.get("rel", "")))
        if tag in ("img", "script", "link"):
            value = a.get("src") or a.get("href")
            if value:
                self.refs.append(value)
        if tag == "img":
            self.images.append(a)

    def handle_endtag(self, tag):
        if tag == "nav":
            self.nav_open = False

def resolve(value, source, pages):
    u = urlsplit(value)
    if u.scheme or u.netloc:
        return
    target = source.parent / unquote(u.path) if u.path else source
    target = target.resolve()
    if target.is_dir():
        target = target / "index.html"
    assert target.is_relative_to(ROOT), f"{source.name}: fuera de raíz: {value}"
    assert target.is_file(), f"{source.name}: recurso/enlace roto: {value}"
    if u.fragment and target.name in pages and target.parent == ROOT:
        assert unquote(u.fragment) in pages[target.name].ids, f"{source.name}: ancla rota: {value}"

pages = {name: Page(ROOT / name) for name in PAGES}
for name, page in pages.items():
    text = page.path.read_text(encoding="utf-8")
    assert page.tags["h1"] == 1, (name, "h1")
    assert page.tags["main"] == 1 and page.tags["title"] == 1, name
    assert len(page.ids) == len(set(page.ids)), (name, "ID duplicado")
    assert page.nav_links == EXPECTED_NAV, (name, page.nav_links)
    expected = "./" if name == "index.html" else f"./{name}"
    assert page.active_links == [expected], (name, page.active_links)
    assert "#contenido" in page.links and "contenido" in page.ids, name
    assert "./assets/orzando-principal.svg" in page.refs
    assert "./assets/orzando-app.svg" in page.refs
    assert "./assets/site-nav.css" in page.refs
    assert "cover-caption" in text
    assert all("alt" in a for a in page.images), (name, "imagen sin alt")
    assert all("noopener" in rel.split() for _, rel in page.external_blank), name
    for value in page.links + page.refs:
        resolve(value, page.path, pages)
    print(f"OK {name}: estructura, identidad, {len(page.links)} enlaces y {len(page.refs)} recursos")

css = ROOT / "assets/site-nav.css"
for value in re.findall(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", css.read_text()):
    resolve(value, css, pages)
assert all(token in css.read_text() for token in ("#062F38", "#F1F4E9", "#46DFC2", "DM Sans", "DM Mono", "Jost"))
sim = (ROOT / "sim.html").read_text()
assert "1.0.0-rc.1" not in sim
assert "21 actividades de navegación" in sim and "22 actividades" in sim
assert "31 de diciembre de 2026" in sim and "1.0.1" in sim
assert "Practica sin conexión" in sim and "primera visita con Internet" in sim
assert "aún sin desplegar" not in (ROOT / "vessel.html").read_text()
assert "Necesitas conexión." not in (ROOT / "ayuda.html").read_text()
assert "sin centros ni alumnos reales" in (ROOT / "metodo.html").read_text()
print("OK fuentes locales, tipografía, paleta y coherencia de contenidos")
