#!/usr/bin/env python3
"""Deterministically enrich published development records; no AI, no personal contacts.
Only explicit labeled identities in matching official documents and unambiguous assessor
address matches are published. Documents and OCR text are temporary and never committed.
"""
import concurrent.futures as cf
import json, re, subprocess, tempfile, urllib.request, urllib.parse, time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

FILE=Path("data/development-activity.json")
ASSESS="https://services1.arcgis.com/hGdibHYSPO59RG1h/ArcGIS/rest/services/Massachusetts_Property_Tax_Parcels/FeatureServer/0/query"
AGENT="Norwood.ma public development record index (norwood.ma)"
TODAY=datetime.now(ZoneInfo("America/New_York")).date().isoformat()
SUFFIX={"ST":"STREET","RD":"ROAD","AVE":"AVENUE","AV":"AVENUE","LN":"LANE","DR":"DRIVE","CT":"COURT","CIR":"CIRCLE","PL":"PLACE","TER":"TERRACE","TPKE":"TURNPIKE","HWY":"HIGHWAY","E":"EAST","W":"WEST","N":"NORTH","S":"SOUTH","BPT":"BOSTON PROVIDENCE TURNPIKE"}
def norm(s,document=False):
    s=str(s or "").upper()
    if not document:
        s=re.sub(r"\([^)]*\)","",s)
        s=re.sub(r"\s+-\s+[^0-9].*$","",s)
    s=re.sub(r"[.,]"," ",s)
    s=re.sub(r"\s*[-–]\s*","-",s)
    s=re.sub(r"\s*&\s*","&",s)
    s=re.sub(r"\s*#\s*"," #",s)
    s=" ".join(s.split())
    s=re.sub(r"BOSTON[- ](?:PROVIDENCE|PROV)\s+(?:TPKE|TURNPIKE|HWY|HIGHWAY)","BOSTON PROVIDENCE HIGHWAY",s)
    return " ".join(SUFFIX.get(x,x) for x in s.split())
def get(url,limit=15_000_000,timeout=30):
    req=urllib.request.Request(url,headers={"User-Agent":AGENT})
    with urllib.request.urlopen(req,timeout=timeout) as f:
        result=f.read(limit+1)
    if len(result)>limit: raise ValueError("oversize response")
    return result
def safe_pdf(url):
    p=urllib.parse.urlsplit(url or "")
    return p.scheme=="https" and (p.hostname in {"norwoodma.gov","www.norwoodma.gov","cms5.revize.com"}) and p.path.lower().endswith(".pdf")
def quote_url(url):
    p=urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit((p.scheme,p.netloc,urllib.parse.quote(urllib.parse.unquote(p.path),safe="/!&'()"),p.query,p.fragment))
def pdf_text(url):
    if not safe_pdf(url): return ""
    with tempfile.TemporaryDirectory() as td:
        f=Path(td)/"record.pdf"
        b=get(quote_url(url))
        if not b.startswith(b"%PDF"): return ""
        f.write_bytes(b)
        proc=subprocess.run(["pdftotext","-f","1","-l","2","-layout",str(f),"-"],capture_output=True,timeout=20)
        txt=proc.stdout.decode("utf-8","replace")
        # Scanned notices frequently contain only an unreadable town clerk stamp.
        if len(re.sub(r"\W","",txt))<300 or not re.search(r"applicant|property owner|request of|petitioner",txt,re.I):
            prefix=Path(td)/"scan"
            subprocess.run(["pdftoppm","-f","1","-l","1","-r","180","-png",str(f),str(prefix)],check=True,capture_output=True,timeout=24)
            imgs=list(Path(td).glob("scan-*.png"))
            if imgs:
                ocr=subprocess.run(["tesseract",str(imgs[0]),"stdout","--psm","6"],capture_output=True,timeout=30)
                scanned=ocr.stdout.decode("utf-8","replace")
                if len(scanned)>200: txt=txt+"\n"+scanned
        return txt
def address_present(text,address):
    a=norm(address)
    if not a or not re.match(r"^\d",a): return False
    # Compare exact house number and street name; allow suffix abbreviation in OCR.
    # A range is accepted only if the range appears in the document.
    a=re.sub(r"\s+#.*$","",a)
    t=norm(re.sub(r"[\r\n]+"," ",text),document=True)
    return bool(re.search(r"(?<![A-Z0-9])"+re.escape(a)+r"(?![A-Z0-9])",t))
def clean_name(raw):
    raw=re.split(r"\s{3,}|\s+represented by\b|\s+located at\b|\s+for (?:the|a) (?:property|premises)\b|\s+\(Case\s*#|\s+\b(?:MBL|Zoning District|Location|Address|Phone|Email)\s*:",raw,flags=re.I)[0]
    raw=" ".join(raw.strip(" \t:;,.").split())
    if not 3<=len(raw)<=105 or not re.search(r"[A-Za-z]",raw): return None
    if re.search(r"@|https?://|\d{3}[-. )]+\d{3}|^\d|(?:\b(?:address|email|phone|fax|signature|date|not available|unknown|none|applicant|owner|representative|town clerk|property|street|road|avenue|location)\b\s*[:#])",raw,re.I): return None
    # Never treat a checkbox or instructional/template wording as a name.
    if raw.lower() in {"same","same as applicant","same as owner","n/a","na","not applicable","property","applicant","owner","business","address","name"}: return None
    if re.search(r"\b(?:shall|must|please|seeks?|requesting|submit|hereby|construction of|the subject|the application)\b",raw,re.I): return None
    if not re.fullmatch(r"""[A-Za-z0-9\u00C0-\u024F &.,’'()/-]+""",raw): return None
    return raw
def fields(text,address):
    if not address_present(text,address): return {}
    out={}
    for field,labels in (("applicant",r"Applicant(?:\s+Name)?|Petitioner"),("owner",r"Property\s+Owner(?:\s+Name)?|Owner\s+of\s+Record"),("business",r"Business\s+Name|Name\s+of\s+Business")):
        vals=set()
        for m in re.finditer(r"(?im)^\s*(?:"+labels+r")\s*:\s*([^\r\n]+)",text):
            val=clean_name(m.group(1))
            if val: vals.add(val)
        if len(vals)==1: out[field]=vals.pop()
    # ZBA hearing notices use a standardized sentence naming the requestor.
    if "applicant" not in out:
        m=re.search(r"\bon the request of\s+(.{3,130}?)\s*\(\s*Case\s*#",text,re.I|re.S)
        if m:
            val=clean_name(" ".join(m.group(1).split()))
            if val: out["applicant"]=val
    return out
def doc_enrich(r):
    if r.get("source")=="portal": return {}
    out={}
    for url in dict.fromkeys(r.get(k) for k in ("decision_url","notice_url","application_url")):
        if not safe_pdf(url): continue
        missing=[f for f in ("applicant","owner","business") if not r.get(f) and not out.get(f)]
        if not missing: break
        try:
            found=fields(pdf_text(url),r.get("address"))
        except Exception as e:
            print(f"::warning::Document read failed for {r.get('source')} ({type(e).__name__}); retained existing fields")
            continue
        for f in missing:
            if found.get(f):
                out[f]=found[f];out[f+"_source"]=quote_url(url)
    return out
def query_owners(records):
    # Only query street-number candidates for development records, never full-town ownership.
    wanted={norm(r.get("address")) for r in records if not r.get("owner")}
    wanted={s for s in wanted if re.match(r"^\d+\S*\s+\S+",s)}
    prefixes=sorted({re.match(r"^\d+\S*\s+\S+",s).group(0) for s in wanted})
    rows=[]
    for i in range(0,len(prefixes),18):
        batch=prefixes[i:i+18]
        # Normalize abbreviations locally. A first street word is a candidate filter only.
        clauses=[]
        for p in batch:
            safe=p.replace("'","''")
            if "%" in safe or "_" in safe: continue
            clauses.append("SITE_ADDR LIKE '"+safe+"%'")
        if not clauses: continue
        q=urllib.parse.urlencode({"where":"CITY = 'NORWOOD' AND ("+" OR ".join(clauses)+")","outFields":"OWNER1,SITE_ADDR,FY","returnGeometry":"false","resultRecordCount":"2000","f":"json"})
        data=json.loads(get(ASSESS+"?"+q,limit=4_000_000,timeout=50))
        if data.get("error") or data.get("exceededTransferLimit"): raise ValueError("Assessor query incomplete")
        rows.extend(f.get("attributes",{}) for f in data.get("features",[]))
    grouped={}
    for row in rows:
        a=norm(row.get("SITE_ADDR"));owner=" ".join(str(row.get("OWNER1") or "").split())
        if a not in wanted or not owner or len(owner)>200: continue
        grouped.setdefault(a,set()).add((owner,str(row.get("FY") or "")))
    out={}
    for a,values in grouped.items():
        names={v[0] for v in values}
        if len(names)!=1: continue
        out[a]={"assessor_owner":next(iter(names)),"assessor_owner_year":", ".join(sorted({v[1] for v in values if v[1]})),"assessor_owner_checked":TODAY,"assessor_owner_source":"https://www.mass.gov/info-details/massgis-data-property-tax-parcels"}
    return out
def self_test():
    src="Applicant: Sample Business LLC, represented by Counsel\nProperty Owner: Example Realty LLC\nLocation: 238 Pleasant St\n"
    assert fields(src,"238 Pleasant Street")=={"applicant":"Sample Business LLC","owner":"Example Realty LLC"}
    assert fields(src,"239 Pleasant Street")=={}
    assert fields("Certificate - Site Plan Approval\n"+src,"238 Pleasant Street")["applicant"]=="Sample Business LLC"
    assert fields("Notice on the request of Example Applicant (Case # 1) at 39 Chickering Rd","39 Chickering Road")["applicant"]=="Example Applicant"
    assert clean_name("Property address: 34 Street") is None
def main():
    self_test()
    data=json.loads(FILE.read_text());records=data["records"]
    before=json.dumps(data,sort_keys=True)
    # Prefer newly listed / active cases. Bound the initial backfill to avoid hammering town servers.
    eligible=[r for r in records if r.get("source")!="portal" and not r.get("not_in_latest_listing") and (not r.get("applicant") or not r.get("owner")) and not r.get("document_names_checked")]
    eligible.sort(key=lambda r:(not bool(r.get("decision")),r.get("hearing_date") or "9999"),reverse=True)
    # On each run process a bounded batch; failed requests retry after seven days.
    batch=eligible[:24]
    with cf.ThreadPoolExecutor(max_workers=3) as pool:
        for r,updates in zip(batch,pool.map(doc_enrich,batch)):
            r.update(updates)
            r["document_names_checked"]=TODAY
    # Retry missing identities after seven days.
    for r in records:
        if r.get("document_names_checked") and r["document_names_checked"]<TODAY:
            try:
                age=(datetime.fromisoformat(TODAY)-datetime.fromisoformat(r["document_names_checked"])).days
                if age>=7 and (not r.get("owner") or not r.get("applicant")): r.pop("document_names_checked",None)
            except ValueError: pass
    try:
        owners=query_owners(records)
        for r in records:
            if not r.get("owner") and norm(r.get("address")) in owners: r.update(owners[norm(r.get("address"))])
        data.setdefault("checked",{})["assessor"]=TODAY
        print(f"Matched assessor owner on {len(owners)} distinct addresses.")
    except Exception as e:
        print(f"::warning::Assessor source failed ({type(e).__name__}); retained last-good owner identities.")
    print(f"Document pass: {len(batch)} cases; {sum(bool(r.get('applicant')) for r in records)} applicants; {sum(bool(r.get('owner') or r.get('assessor_owner')) for r in records)} property owners.")
    if json.dumps(data,sort_keys=True)!=before:
        tmp=FILE.with_suffix(".tmp");tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n");tmp.replace(FILE)
if __name__=="__main__": main()
