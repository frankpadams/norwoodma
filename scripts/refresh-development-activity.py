#!/usr/bin/env python3
"""Refresh publicly posted Norwood board applications; never overwrite a failed source."""
import json, re, sys, urllib.request
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse, unquote
from zoneinfo import ZoneInfo

FILE = Path("data/development-activity.json")
SOURCES = {
  "planning": "https://www.norwoodma.gov/government/committees_boards/planning_board/planning_board_applications___decisions/index.php",
  "zba": "https://www.norwoodma.gov/government/committees_boards/zoning_board_of_appeals/zba_applications_decisions.php"
}
class Tables(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables=[]; self.table=None; self.row=None; self.cell=None
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=="table" and self.table is None: self.table=[]
        elif tag=="tr" and self.table is not None: self.row=[]
        elif tag in ("td","th") and self.row is not None: self.cell={"text":"","links":[]}
        elif tag=="a" and self.cell is not None and a.get("href"): self.cell["links"].append(a["href"])
        elif tag=="br" and self.cell is not None: self.cell["text"]+=" "
    def handle_data(self, data):
        if self.cell is not None: self.cell["text"]+=data
    def handle_endtag(self, tag):
        if tag in ("td","th") and self.cell is not None and self.row is not None:
            self.cell["text"]=" ".join(self.cell["text"].split())
            self.row.append(self.cell); self.cell=None
        elif tag=="tr" and self.row is not None and self.table is not None:
            self.table.append(self.row); self.row=None
        elif tag=="table" and self.table is not None:
            self.tables.append(self.table); self.table=None

def date(s):
    m=re.search(r"\b(\d{1,2})/(\d{1,2})/(\d{2}|\d{4})\b",s)
    if not m: return None
    month,day,year=map(int,m.groups())
    if year<100: year+=2000
    try: return datetime(year,month,day).date().isoformat()
    except ValueError: return None

def safe_url(cell, base):
    for link in cell["links"]:
        u=urljoin(base,link)
        if urlparse(u).scheme=="https" and not u.endswith("#") and not urlparse(u).path.endswith("/error.html"): return u
    return None

def parse(html,key,url):
    p=Tables(); p.feed(html)
    tables=[t for t in p.tables if any(len(r)>=4 and "decision" in r[3]["text"].lower() and "street" in r[0]["text"].lower() for r in t)]
    if len(tables)!=1: raise ValueError("Expected exactly one recognizable application table")
    records=[]
    for row in tables[0]:
        if len(row)<4: continue
        address=row[0]["text"]
        app=safe_url(row[0],url)
        if not row[0]["links"] or not address or "street name" in address.lower(): continue
        if not (re.search(r"\d",address) or re.search(r"(?:off |street|road|avenue|lane|drive|place|route|solar project)",address,re.I)): continue
        hearing=date(row[2]["text"])
        decision=row[3]["text"] or None
        record={"source":key,"address":address,"hearing_date":hearing,"decision":decision,"url":url}
        if app: record["application_url"]=app
        for field,i in (("plans_url",1),("notice_url",2),("decision_url",3)):
            maybe=safe_url(row[i],url)
            if maybe: record[field]=maybe
        records.append(record)
    if len(records)<5: raise ValueError(f"Unexpectedly small application table: {len(records)} records")
    return records

def norm(s):
    s=re.sub(r"\s+"," ",(s or "").strip()).lower()
    s=re.sub(r"\s*[-–]\s*","-",s)
    s=re.sub(r",\s*"," ",s)
    s=re.sub(r"\b(st|rd|ave|ln|dr|tpke|hwy)\b",lambda m:{"st":"street","rd":"road","ave":"avenue","ln":"lane","dr":"drive","tpke":"turnpike","hwy":"highway"}[m.group(1)],s)
    return s
def doc_key(url):
    return unquote(urlparse(url or '').path).lower()
def key(r):
    return (r["source"],norm(r.get("address")),r.get("hearing_date") or "")
def merge(old,new,source):
    # Never delete a missing case or infer a decision; retain historical entries.
    existing=[r for r in old if r.get("source")==source]
    rest=[r for r in old if r.get("source")!=source]
    used=set()
    for record in new:
        candidates=[(i,r) for i,r in enumerate(existing) if i not in used and key(r)==key(record)]
        exact=[(i,r) for i,r in candidates if ((r.get("application_url") and doc_key(r.get("application_url"))==doc_key(record.get("application_url"))) or (r.get("decision_url") and doc_key(r.get("decision_url"))==doc_key(record.get("decision_url")))) ]
        seed=[(i,r) for i,r in candidates if not r.get("application_url") and (not r.get("decision_url") or doc_key(r.get("decision_url"))==doc_key(record.get("decision_url")))]
        chosen=exact[0] if exact else (seed[0] if seed else None)
        if chosen:
            i,r=chosen; used.add(i)
            # Keep a known previous decision, but do not imply the current listing confirms it.
            if r.get("decision") and not record.get("decision"):
                record["previous_decision"]=r["decision"]
            record={**r,**record}
        record["last_seen"]=datetime.now(ZoneInfo("America/New_York")).date().isoformat()
        record.pop("not_in_latest_listing",None)
        if record.get("decision"): record.pop("previous_decision",None)
        rest.append(record)
    rest.extend({**r,"not_in_latest_listing":True} for i,r in enumerate(existing) if i not in used)
    return rest

def main():
    data=json.loads(FILE.read_text()); before=json.dumps(data,sort_keys=True)
    today=datetime.now(ZoneInfo("America/New_York")).date().isoformat()
    failures=0
    for key_,url in SOURCES.items():
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"Norwood.ma civic information index (public application notices; contact norwood.ma)"})
            with urllib.request.urlopen(req,timeout=30) as response:
                raw=response.read(3_000_000).decode(response.headers.get_content_charset() or "utf-8",errors="replace")
            records=parse(raw,key_,url)
            previous=sum(r.get("source")==key_ for r in data["records"])
            if previous>=20 and len(records)<previous*.45: raise ValueError("Suspicious drop in row count; keeping last-good data")
            data["records"]=merge(data["records"],records,key_)
            data.setdefault("checked",{})[key_]=today
            print(f"{key_}: {len(records)} published rows")
        except Exception as e:
            failures+=1; print(f"::warning::{key_} source failed; retained last-good records ({type(e).__name__}: {e})")
    if json.dumps(data,sort_keys=True)!=before:
        tmp=FILE.with_suffix(".tmp");tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n");tmp.replace(FILE)
    return 1 if failures else 0

if __name__=="__main__":
    sys.exit(main())
