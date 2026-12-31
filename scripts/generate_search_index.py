#!/usr/bin/env python3
"""Build deterministic, public-only search index from the sitemap and public navigation."""
import argparse
import json
import re
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET

SKIP = {"script", "style", "svg", "template", "noscript", "nav", "header", "footer", "form"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
HEADINGS = {"h1", "h2", "h3", "h4", "summary"}
EXCLUDE = {"search.html", "404.html", "support.html", "roku.html", "calendars.html"}
HOSTS = {"www.norwood.ma", "norwood.ma"}
SPECIAL = {"resources.html", "businesses.html", "events.html", "town-meeting-archive.html", "unofficialsitemap.html", "government-guide.html"}
def tidy(s):
    return re.sub(r"\s+", " ", s).strip()

def public_path(raw):
    try:
        p = urlsplit(raw)
    except ValueError:
        return None
    if p.netloc and p.netloc.lower() not in HOSTS:
        return None
    if p.scheme and p.scheme not in {"http", "https"}:
        return None
    path = unquote(p.path).lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    if ".." in path.split("/") or not path.endswith(".html") or path in EXCLUDE:
        return None
    if any(part.lower() in {"admin", "preview", "draft", "test", "tests", "private", "assets", "data"} for part in path.split("/")):
        return None
    return path

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.title = ""
        self.description = ""
        self.robots = ""
        self.canonical = ""
        self.redirect = False
        self.links = []
        self.blocks = {"main": [], "body": []}
        self.head = None
        self.active = {"main": ("", ""), "body": ("", "")}
        self.feed(text)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta":
            n = (a.get("name") or "").lower()
            if n == "description": self.description = a.get("content") or ""
            if n == "robots": self.robots = a.get("content") or ""
            if (a.get("http-equiv") or "").lower() == "refresh": self.redirect = True
        if tag == "link" and (a.get("rel") or "").lower() == "canonical":
            self.canonical = a.get("href") or ""
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag in VOID:
            if tag in {"br", "hr"}: self.handle_data(" ")
            return
        self.stack.append((tag, a))
        if tag in HEADINGS and self.scope():
            anchor = a.get("id") or next((b.get("id") for t,b in reversed(self.stack[:-1]) if t in {"section","article","details"} and b.get("id")), "") or ""
            self.head = [tag, anchor, []]
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID: self.handle_endtag(tag)
    def scope(self):
        tags = [t for t, a in self.stack]
        if any(t in SKIP for t in tags) or "body" not in tags:
            return None
        return "main" if "main" in tags else "body"
    def handle_endtag(self, tag):
        scope = self.scope()
        if self.head and self.head[0] == tag:
            _, anchor, parts = self.head
            heading = tidy(" ".join(parts))
            if heading and scope:
                self.active[scope] = (heading, anchor)
                self.blocks[scope].append([heading, anchor, []])
            self.head = None
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
    def handle_data(self, data):
        if self.stack and self.stack[-1][0] == "title":
            self.title += data
        scope = self.scope()
        if not scope or not data.strip():
            return
        if self.head:
            self.head[2].append(data)
            return
        if not self.blocks[scope]:
            self.blocks[scope].append(["", "", []])
        self.blocks[scope][-1][2].append(data)

def parse(path):
    return Page(path.read_text(encoding="utf-8", errors="replace"))

def build(root):
    root = root.resolve()
    candidates = set()
    sitemap = root / "sitemap.xml"
    if sitemap.exists():
        candidates.update(p for elem in ET.parse(sitemap).getroot().iter() if elem.tag.split("}")[-1]=="loc" and (p:=public_path(elem.text or "")))
    for name in ("index.html", "discover.html"):
        if (root/name).exists():
            candidates.add(name)
            candidates.update(p for href in parse(root/name).links if (p:=public_path(href)))
    records = []
    for path in sorted(candidates):
        file = root/path
        if not file.is_file(): continue
        page = parse(file)
        if page.redirect or "noindex" in page.robots.lower() or not tidy(page.title): continue
        canonical = public_path(page.canonical) if page.canonical else None
        if page.canonical and canonical != path: continue
        url = path[:-len("index.html")] if path.endswith("/index.html") else path
        # The homepage is the search origin, not a useful self-result.
        if path == "index.html": continue
        blocks = page.blocks["main"] or page.blocks["body"]
        sections = []
        budget = 12000 if path in SPECIAL else 28000 if path.startswith("town-meeting-documents/") else 24000
        seen = set()
        overflow = []
        for heading, anchor, parts in blocks:
            body = tidy(" ".join(parts))
            if not body or body in seen: continue
            seen.add(body)
            # Keep all text up to the budget; large existing specialist indexes
            # cover directory records and Town Meeting archive records separately.
            if budget <= 0:
                overflow.append(heading + " " + body)
                continue
            if len(body) > budget: overflow.append(body[budget:])
            body = body[:budget]
            budget -= len(body)
            sections.append({"heading":heading[:160],"anchor":anchor[:180],"text":body})
        # Retain every distinct term from long documents or directory bodies
        # even where the displayable passage budget has been exhausted.
        tokens = lambda value: set(re.findall(r"[^\W_]+", value.lower(), re.UNICODE))
        indexed = tokens(" ".join(s["heading"]+" "+s["text"] for s in sections))
        extra = " ".join(sorted(tokens(" ".join(overflow)) - indexed))
        records.append({"url":url,"name":tidy(page.title),"description":tidy(page.description),"sections":sections,"extra":extra})
    return {"version":1,"pages":records}

if __name__ == "__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1])
    ap.add_argument("--output",type=Path)
    args=ap.parse_args()
    output=args.output or args.root/"data/site-content-search.json"
    output.parent.mkdir(parents=True,exist_ok=True)
    data=build(args.root)
    output.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(f"Indexed {len(data['pages'])} public pages; {output.stat().st_size:,} bytes.")
