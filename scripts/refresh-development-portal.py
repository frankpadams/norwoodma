#!/usr/bin/env python3
"""Refresh public Citizen Self Service planning records via the visible search UI.
No private endpoints, login, AI, or user credentials. Keep last-good data on failure.
"""
import json,re,sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

FILE=Path("data/development-activity.json")
URL="https://energovweb.norwoodma.gov/EnerGov_Prod/SelfService#/search"
TODAY=datetime.now(ZoneInfo("America/New_York")).date().isoformat()
ACTIVE=["In Review","Submitted","Submitted - Online","Fees Due","Fees Paid","In Appeal Period","Incomplete","On Hold"]
STABLE_RESULT=r"""status=>{
 const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.getAttribute('aria-hidden')!=='true';
 const msg=[...document.querySelectorAll('#moduleResultMessage label')].find(visible);
 if(!msg)return false;
 const rows=[...document.querySelectorAll('[id^=entityRecordDiv]')].filter(visible);
 if(/No results were found/i.test(msg.textContent))return rows.length===0;
 const m=msg.textContent.match(/Found\s+([\d,]+)\s+result/i);
 if(!m||!rows.length)return false;
 if(status && !rows.every(r=>r.querySelector('[name=label-Status] .margin-md-left')?.textContent.trim()===status))return false;
 return true;
}"""
ROW_READER=r"""()=>Array.from(document.querySelectorAll('[id^=entityRecordDiv]')).filter(r=>r.getClientRects().length).map(r=>{
 const val=n=>r.querySelector('[name=label-'+n+'] .margin-md-left')?.textContent.trim()||'';
 return {number:val('CaseNumber'),type:val('CaseType'),status:val('Status'),address:val('Address'),parcel:val('MainParcel'),project_name:val('Project'),description:val('Description'),applied_date:val('AppliedDate'),completion_date:val('CompleteDate'),expiration_date:val('ExpireDate'),url:r.querySelector('[name=label-CaseNumber] a')?.href||''};
})"""
def date(s):
    if not s:return None
    try:return datetime.strptime(s,"%m/%d/%Y").date().isoformat()
    except ValueError:return None
def sanitize(s):
    s=re.sub(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b","[contact omitted]",str(s or ""),flags=re.I)
    s=re.sub(r"(?<!\d)(?:\+?1[-. ]?)?\(?\d{3}\)?[-. ]+\d{3}[-. ]+\d{4}(?!\d)","[contact omitted]",s)
    return " ".join(s.split())[:1000]
def qualifying(r):
    t=r["type"].lower()
    return not any(x in t for x in ["abutter","test","zzz-","commercial pool"]) and any(x in t for x in ["conservation","notice of intent","subdivision","special permit","site plan review","variance","zba - appeal","approval not required"])
def prepare(r):
    r=dict(r)
    if not r["number"] or not r["type"] or not r["status"] or not re.fullmatch(r"https://energovweb\.norwoodma\.gov/[^#]+#/plan/[0-9a-f-]{36}",r["url"],re.I): raise ValueError("Unrecognized public record result")
    r["source"]="portal";r["last_seen"]=TODAY
    r["address"]=re.sub(r"\s+-\s+-\s*$","",r["address"]).strip()
    for field in ("description","project_name"):r[field]=sanitize(r[field])
    for field in ("applied_date","completion_date","expiration_date"):r[field]=date(r[field])
    if r["description"]:r["description_url"]=r["url"]
    return {k:v for k,v in r.items() if v not in ("",None)}
def query(page,status=None,number=None):
    page.goto(URL,wait_until="domcontentloaded",timeout=60000)
    page.locator("#SearchModule").wait_for(state="visible",timeout=30000)
    page.locator("#SearchModule").select_option(label="Plan")
    if not page.locator("#PlanCriteria_PlanStatusId").is_visible():page.locator("#button-Advanced").click()
    page.locator("#PlanCriteria_PlanStatusId").wait_for(state="visible",timeout=20000)
    page.wait_for_function("()=>document.querySelector('#PlanCriteria_PlanStatusId')?.options.length>5",timeout=20000)
    if status:page.locator("#PlanCriteria_PlanStatusId").select_option(label=status)
    if number:page.locator("#PlanCriteria_PlanNumber").fill(number)
    page.locator("#button-Search").click()
    page.wait_for_function(STABLE_RESULT,arg=status,timeout=60000)
    rows=page.evaluate(ROW_READER)
    if not rows:return []
    # Prefer 100 per page and validate reported total against all collected rows.
    total_text=page.locator("#moduleResultMessage label:visible").first.inner_text()
    m=re.search(r"Found\s+([\d,]+)\s+result",total_text,re.I)
    if not m:raise ValueError("Unexpected result count")
    total=int(m.group(1).replace(",",""))
    if total>500:raise ValueError("Result set exceeds safe daily bound")
    count=page.locator("#pageSizeList")
    if total>len(rows) and count.is_visible():
        count.select_option(label="100")
        page.wait_for_function("""n=>document.querySelectorAll('[id^=entityRecordDiv]').length===Math.min(n,100)""",arg=total,timeout=30000)
        page.wait_for_function(STABLE_RESULT,arg=status,timeout=30000)
        rows=page.evaluate(ROW_READER)
    seen={r["number"]:r for r in rows}
    while len(seen)<total:
        first=rows[0]["number"]
        page.locator("#link-NextPage").click(timeout=10000)
        page.wait_for_function("""n=>document.querySelector('[id^=entityRecordDiv] [name=label-CaseNumber] .margin-md-left')?.textContent.trim()!==n""",arg=first,timeout=30000)
        page.wait_for_function(STABLE_RESULT,arg=status,timeout=30000)
        rows=page.evaluate(ROW_READER)
        before=len(seen);seen.update({r["number"]:r for r in rows})
        if len(seen)<=before:raise ValueError("Pagination did not advance")
    if len(seen)!=total:raise ValueError("Incomplete result count")
    return list(seen.values())
def main():
    data=json.loads(FILE.read_text());old={r["number"]:r for r in data["records"] if r.get("source")=="portal" and r.get("number")}
    found={}
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        page=browser.new_page()
        for status in ACTIVE:
            rows=query(page,status=status)
            for row in rows:
                if qualifying(row):
                    r=prepare(row);found[r["number"]]=r
            print(f"{status}: {len(rows)} public results")
        # An active case dropping out is not proof of approval/denial. Verify its own current record.
        missing=[n for n,r in old.items() if n not in found and r.get("status") in ACTIVE]
        for n in missing[:30]:
            rows=query(page,number=n)
            exact=[r for r in rows if r["number"]==n and qualifying(r)]
            if len(exact)==1:found[n]=prepare(exact[0])
        browser.close()
    merged=[]
    for n,r in found.items():
        prev=old.get(n,{})
        # Retain verified short descriptions and sourced identities; new portal records get public description.
        merged_r={**prev,**r}
        if prev.get("description") and prev.get("description_url"):merged_r["description"]=prev["description"]
        if prev.get("address")!=merged_r.get("address") and prev.get("address"):
            for f in ("assessor_owner","assessor_owner_year","assessor_owner_checked","assessor_owner_source"):merged_r.pop(f,None)
        merged_r.pop("not_in_latest_listing",None)
        merged.append(merged_r)
    for n,r in old.items():
        if n not in found:
            if r.get("status") in ACTIVE:r={**r,"not_in_latest_listing":True}
            merged.append(r)
    data["records"]=[r for r in data["records"] if r.get("source")!="portal"]+merged
    data.setdefault("checked",{})["portal"]=TODAY
    tmp=FILE.with_suffix(".tmp");tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n");tmp.replace(FILE)
    print(f"Public portal: {len(found)} verified development records; {len(merged)} retained.")
if __name__=="__main__":main()
