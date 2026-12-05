#!/usr/bin/env python3
"""Build crawlable, searchable text pages from public Town Meeting PDFs.
Run in CI; PDFs remain on their original hosts. Scanned pages use Tesseract OCR.
"""
import hashlib, html, json, re, shutil, subprocess, time
from pathlib import Path
from urllib.parse import urlparse, unquote
import requests
import fitz
from bs4 import BeautifulSoup

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"town-meeting-documents"
OUT.mkdir(exist_ok=True)
PAGE=(ROOT/"town-meeting-archive.html").read_text(encoding="utf-8")
soup=BeautifulSoup(PAGE,"html.parser")
urls={}
meeting_contexts={}
def add_context(url, context):
    if not url:
        return
    items=meeting_contexts.setdefault(url,[])
    if context not in items:
        items.append(context)

for card in soup.select("article.meeting"):
    summary=card.select_one(":scope > details > summary")
    context={"meeting_id":card.get("data-meeting-id") or None,
             "meeting_title":summary.get_text(" ",strip=True) if summary else ""}
    for a in card.select('a[href]'):
        u=a.get("href","").strip()
        if re.search(r"\.pdf(?:[?#]|$)",u,re.I) and u.startswith("https://"):
            urls.setdefault(u,a.get_text(" ",strip=True) or "Town Meeting document")
            add_context(u,context)

registry=json.loads((ROOT/"data/town-meeting-sources.json").read_text())
for meeting in registry.get("meetings",[]):
    context={"meeting_id":meeting.get("meeting_id"),
             "meeting_title":meeting.get("title","")}
    for source in meeting.get("sources",[]):
        u=source.get("url","")
        if re.search(r"\.pdf(?:[?#]|$)",u,re.I) and u.startswith("https://"):
            urls.setdefault(u,source.get("title") or "Town Meeting document")
            add_context(u,context)
session=requests.Session()
session.headers["User-Agent"]="NorwoodMACommunityArchiveIndexer/1.0 (+https://www.norwood.ma/)"
manifest=[]
search_documents=[]
for n,(url,label) in enumerate(urls.items(),1):
    slug=hashlib.sha256(url.encode()).hexdigest()[:16]
    filename=slug+".html"
    target=OUT/filename
    status="previously indexed" if target.exists() else "unavailable"
    if not target.exists():
        try:
            with session.get(url,timeout=22,stream=True,allow_redirects=True) as response:
                response.raise_for_status()
                data=bytearray()
                for chunk in response.iter_content(65536):
                    data.extend(chunk)
                    if len(data)>30_000_000:raise ValueError("PDF exceeds 30MB indexing limit")
            doc=fitz.open(stream=bytes(data),filetype="pdf")
            pages=[]
            ocr_used=False
            for page in doc:
                page_text=page.get_text("text",sort=True).strip()
                # OCR only image-based pages with little or no native text.
                if len(page_text)<25 and page.get_images(full=True):
                    if not shutil.which("tesseract"):
                        raise RuntimeError("Scanned PDF needs Tesseract OCR, which is unavailable")
                    pix=page.get_pixmap(matrix=fitz.Matrix(1.6,1.6),alpha=False)
                    ocr=subprocess.run(
                        ["tesseract","stdin","stdout","--psm","6"],
                        input=pix.tobytes("png"),capture_output=True,timeout=60,check=False
                    )
                    if ocr.returncode==0:
                        page_text=ocr.stdout.decode("utf-8","replace").strip()
                        ocr_used=bool(page_text) or ocr_used
                if page_text:
                    pages.append(page_text)
            text="\n\n".join(pages)
            if len(text)<80:raise ValueError("No usable text after native extraction and OCR")
            # Avoid massive low-quality index pages.
            text=text[:400000]
            title=html.escape(label)
            body=html.escape(text)
            source=html.escape(url,quote=True)
            extraction_note="OCR was used for scanned page(s); recognition and formatting may contain errors." if ocr_used else "Text was extracted from the PDF; formatting may be imperfect."
            markup=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow"><link rel="canonical" href="https://www.norwood.ma/town-meeting-documents/{filename}"><title>{title} — Norwood Town Meeting document text | Norwood.ma</title><meta name="description" content="Searchable text extracted from a public Town Meeting source document. Consult the original PDF for the authoritative record."></head><body><main><p><a href="../town-meeting-archive.html">← Norwood Town Meeting &amp; Archive</a></p><h1>{title}</h1><p>{extraction_note} The original document is authoritative: <a href="{source}">View original PDF</a>.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;line-height:1.5">{body}</pre></main><footer>Independent community information site. Not affiliated with the Town of Norwood government.</footer></body></html>'''
            target.write_text(markup,encoding="utf-8")
            status="indexed (OCR)" if ocr_used else "indexed"
        except Exception as ex:
            status="unavailable: "+str(ex)[:110]
    if target.exists():
        try:
            indexed_page=BeautifulSoup(target.read_text(encoding="utf-8"),"html.parser")
            pre=indexed_page.find("pre")
            extracted=pre.get_text(" ",strip=False) if pre else ""
            if extracted:
                limit=120000
                truncated=len(extracted)>limit
                if truncated:
                    half=limit//2
                    extracted=extracted[:half]+"\n\n[Middle of long document omitted from this compact search index; open the extracted document page for the full text.]\n\n"+extracted[-half:]
                search_documents.append({
                    "id":slug,"title":label,"url":url,"page":filename,
                    "meetings":meeting_contexts.get(url,[]),
                    "text":extracted,"truncated":truncated
                })
        except Exception as ex:
            status="indexed page unreadable: "+str(ex)[:90]
    manifest.append({"url":url,"title":label,"page":filename if target.exists() else None,"status":status})
    print(n,len(urls),status,label[:60],flush=True)
(OUT/"manifest.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
(OUT/"search-index.json").write_text(json.dumps({"schema_version":1,"generated_at":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"documents":search_documents},ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
items="\n".join(f'<li><a href="{html.escape(x["page"])}">{html.escape(x["title"])}</a> — <a href="{html.escape(x["url"],quote=True)}">Original PDF</a></li>' for x in manifest if x["page"])
(OUT/"index.html").write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="index,follow"><link rel="canonical" href="https://www.norwood.ma/town-meeting-documents/"><title>Searchable Town Meeting Documents | Norwood.ma</title></head><body><main><h1>Searchable Town Meeting Documents</h1><p><a href="../town-meeting-archive.html">Norwood Town Meeting &amp; Archive</a></p><p>Extracted text is provided for discovery; original official documents remain authoritative.</p><ul>{items}</ul></main></body></html>''',encoding="utf-8")
sitemap=ROOT/"sitemap.xml"
xml=sitemap.read_text(encoding="utf-8")
xml=re.sub(r'\s*<url><loc>https://www\.norwood\.ma/town-meeting-documents/[^<]*</loc></url>',"",xml)
newurls=['https://www.norwood.ma/town-meeting-documents/']+['https://www.norwood.ma/town-meeting-documents/'+x["page"] for x in manifest if x["page"]]
xml=xml.replace("</urlset>","".join(f"  <url><loc>{html.escape(u)}</loc></url>\n" for u in newurls)+"</urlset>")
sitemap.write_text(xml,encoding="utf-8")
print("Indexed",sum(bool(x["page"]) for x in manifest),"of",len(manifest),"linked PDFs")
