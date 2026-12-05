#!/usr/bin/env python3
"""Refresh the Norwood Super Map liquor-license snapshot from the public ABCC search portal."""
from __future__ import annotations

import csv
import hashlib
import json
import re
import urllib.parse
import urllib.request
from datetime import datetime
from html.parser import HTMLParser
from io import BytesIO, StringIO
from pathlib import Path
from zoneinfo import ZoneInfo

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "liquor-licenses.json"
PORTAL_URL = "https://elicensing21.mass.gov/CitizenAccess/GeneralProperty/PropertyLookUp.aspx?isLicensee=Y&TabName=APO"
SOURCE_PAGE = "https://www.mass.gov/info-details/abcc-active-licenses"
SOURCE_PORTAL = "https://elicensing21.mass.gov/CitizenAccess/Welcome.aspx"
EXPORT_TARGET = (
    "ctl00$PlaceHolderMain$refLicenseeList$gdvRefLicenseeList$"
    "gdvRefLicenseeListtop4btnExport"
)
MIN_RECORDS = 30
MAX_RECORDS = 150
LICENSE_TYPES = ("Off Premise Retail", "On Premise Retail")
INACTIVE_STATUS = {
    "cancelled", "canceled", "denied", "expired", "inactive", "revoked",
    "suspended", "surrendered", "withdrawn",
}
ALIASES = {
    "license": {"licensenumber", "abcclicensenumber", "licenseno", "licensereferencenumber"},
    "status": {"status", "licensestatus"},
    "type": {"licensetype", "type", "licensecategory", "category"},
    "name": {"businessname", "entityname", "licenseename", "name"},
    "dba": {"dbaname", "doingbusinessas", "tradename"},
    "city": {"city", "citytown", "municipality", "town"},
}


def normalize(value: object) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(value or "").strip().lower())


def clean(value: object) -> str:
    value = str(value or "").replace("\u200b", "").replace("\ufeff", "")
    return re.sub(r"\s+", " ", value).strip()


class FormParser(HTMLParser):
    """Collect the public ASP.NET form controls needed for the portal's own search/export."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.fields: dict[str, str] = {}
        self._select_name: str | None = None
        self._option_value: str | None = None
        self._option_selected = False
        self._option_text: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        attr = dict(attrs)
        if tag == "input" and attr.get("name"):
            self.fields[attr["name"]] = attr.get("value", "")
        elif tag == "select" and attr.get("name"):
            self._select_name = attr["name"]
        elif tag == "option" and self._select_name:
            self._option_value = attr.get("value", "")
            self._option_selected = "selected" in attr
            self._option_text = []

    def handle_data(self, data: str) -> None:
        if self._select_name and self._option_value is not None:
            self._option_text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "option" and self._select_name and self._option_value is not None:
            if self._option_selected and self._select_name not in self.fields:
                self.fields[self._select_name] = self._option_value or clean("".join(self._option_text))
            self._option_value = None
            self._option_text = []
            self._option_selected = False
        elif tag == "select":
            self._select_name = None
            self._option_value = None


def form_fields(page: str) -> dict[str, str]:
    parser = FormParser()
    parser.feed(page)
    if "__VIEWSTATE" not in parser.fields:
        raise RuntimeError("The ABCC portal did not return its public search form.")
    return parser.fields


def post_form(opener, fields: dict[str, str], target: str) -> tuple[bytes, str]:
    payload = dict(fields)
    payload["__EVENTTARGET"] = target
    payload["__EVENTARGUMENT"] = ""
    request = urllib.request.Request(
        PORTAL_URL,
        data=urllib.parse.urlencode(payload).encode("utf-8"),
        headers={
            "Accept": "text/html,application/xhtml+xml,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,*/*",
            "Content-Type": "application/x-www-form-urlencoded",
            "Origin": "https://elicensing21.mass.gov",
            "Referer": PORTAL_URL,
            "User-Agent": "Norwood.ma public-data refresh (https://www.norwood.ma)",
        },
    )
    with opener.open(request, timeout=60) as response:
        return response.read(), response.headers.get("Content-Type", "")


class ResultParser(HTMLParser):
    """Read visible rows and the public Next link from one portal results page."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.rows: list[list[str]] = []
        self.next_target: str | None = None
        self._table_depth = 0
        self._in_results = False
        self._in_row = False
        self._in_cell = False
        self._cell: list[str] = []
        self._row: list[str] = []
        self._anchor_href = ""
        self._anchor_text: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        attr = dict(attrs)
        if tag == "table":
            if "gdvRefLicenseeList" in attr.get("id", ""):
                self._in_results = True
                self._table_depth = 1
            elif self._in_results:
                self._table_depth += 1
        elif self._in_results and tag == "tr":
            self._in_row = True
            self._row = []
        elif self._in_results and tag in {"td", "th"} and self._in_row:
            self._in_cell = True
            self._cell = []
        if tag == "a":
            self._anchor_href = attr.get("href", "")
            self._anchor_text = []

    def handle_data(self, data: str) -> None:
        if self._in_cell:
            self._cell.append(data)
        if self._anchor_href:
            self._anchor_text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if self._in_results and tag in {"td", "th"} and self._in_cell:
            self._row.append(clean("".join(self._cell)))
            self._cell = []
            self._in_cell = False
        elif self._in_results and tag == "tr" and self._in_row:
            if self._row:
                self.rows.append(self._row)
            self._row = []
            self._in_row = False
        elif tag == "table" and self._in_results:
            self._table_depth -= 1
            if self._table_depth <= 0:
                self._in_results = False
        elif tag == "a" and self._anchor_href:
            text = clean("".join(self._anchor_text)).casefold()
            if text in {"next >", "next"}:
                match = re.search(
                    r"__doPostBack\('([^']+)','([^']*)'\)",
                    self._anchor_href,
                )
                if match:
                    self.next_target = match.group(1)
            self._anchor_href = ""
            self._anchor_text = []


def records_from_results_page(page: str) -> tuple[list[dict[str, str]], str | None]:
    parser = ResultParser()
    parser.feed(page)
    records = []
    for row in parser.rows:
        if len(row) < 14 or not re.fullmatch(r"[A-Z0-9]+-[A-Z0-9]+-\\d{4}", row[0], re.I):
            continue
        records.append({
            "license": row[0],
            "type": row[1],
            "status": row[3],
            "name": row[4],
            "dba": row[5],
            "city": row[12],
        })
    return records, parser.next_target


def fetch_license_records(license_type: str) -> tuple[list[dict[str, str]], bytes]:
    cookie_jar = urllib.request.HTTPCookieProcessor()
    opener = urllib.request.build_opener(cookie_jar)
    request = urllib.request.Request(
        PORTAL_URL,
        headers={
            "Accept": "text/html,application/xhtml+xml,*/*",
            "User-Agent": "Norwood.ma public-data refresh (https://www.norwood.ma)",
        },
    )
    with opener.open(request, timeout=60) as response:
        page = response.read().decode("utf-8", "replace")
    fields = form_fields(page)
    fields.update({
        "ctl00$PlaceHolderMain$refLicenseeSearchForm$ddlLicensingBoard":
            "Alcoholic Beverages Control Commission",
        "ctl00$PlaceHolderMain$refLicenseeSearchForm$ddlLicenseType": license_type,
        "ctl00$PlaceHolderMain$refLicenseeSearchForm$txtCity": "Norwood",
    })
    page_bytes, _content_type = post_form(
        opener, fields, "ctl00$PlaceHolderMain$btnNewSearch"
    )
    all_records = []
    digests = []
    result_page = page_bytes.decode("utf-8", "replace")
    for _ in range(30):
        if "gdvRefLicenseeList" not in result_page:
            raise RuntimeError("The ABCC portal search returned no license-results table.")
        digests.append(page_bytes)
        records, next_target = records_from_results_page(result_page)
        all_records.extend(records)
        if not next_target:
            break
        page_fields = form_fields(result_page)
        page_bytes, _content_type = post_form(opener, page_fields, next_target)
        result_page = page_bytes.decode("utf-8", "replace")
    else:
        raise RuntimeError("The ABCC portal returned too many result pages.")
    if not all_records:
        raise RuntimeError(f"The ABCC portal returned no {license_type} records for Norwood.")
    return all_records, b"\n".join(digests)


def classify(license_number: str, license_type: str) -> str:
    if "-PK-" in license_number.upper() or "off premise" in license_type.lower():
        return "off"
    return "on"


def refresh_records(previous: list[list[str]]) -> tuple[list[list[str]], bytes]:
    locations = {
        clean(row[2]).upper(): clean(row[1])
        for row in previous
        if len(row) >= 4 and clean(row[2]) and clean(row[1])
    }
    all_exports = []
    digests = []
    for license_type in LICENSE_TYPES:
        parsed, raw = fetch_license_records(license_type)
        digests.append(raw)
        all_exports.extend(
            row for row in parsed
            if normalize(row["city"]) == "norwood"
            and normalize(row["status"]) not in INACTIVE_STATUS
            and normalize(row["type"]) == normalize(license_type)
        )

    by_license: dict[str, list[str]] = {}
    unknown = []
    for record in all_exports:
        number = record["license"].upper()
        if not number:
            continue
        address = locations.get(number)
        if not address:
            unknown.append((number, record["dba"] or record["name"]))
            continue
        name = record["dba"] or record["name"]
        if name:
            by_license[number] = [
                name, address, number, classify(number, record["type"])
            ]

    if unknown:
        sample = ", ".join(f"{number} ({name})" for number, name in unknown[:5])
        raise RuntimeError(
            f"{len(unknown)} active Norwood license(s) have no existing mapped address "
            f"({sample}). The previous map data was preserved."
        )

    result = sorted(
        by_license.values(),
        key=lambda row: (row[0].casefold(), row[1].casefold(), row[2]),
    )
    if not MIN_RECORDS <= len(result) <= MAX_RECORDS:
        raise RuntimeError(
            f"The ABCC portal returned {len(result)} mapped active Norwood licenses; "
            f"expected {MIN_RECORDS}–{MAX_RECORDS}. Snapshot was not changed."
        )
    return result, b"\n".join(digests)


def main() -> None:
    current = json.loads(OUTPUT.read_text(encoding="utf-8"))
    licenses, raw = refresh_records(current.get("licenses", []))
    checked = datetime.now(ZoneInfo("America/New_York")).date().isoformat()
    data = {
        "source": "Massachusetts ABCC Active Retail Licenses",
        "source_url": SOURCE_PAGE,
        "source_search_url": SOURCE_PORTAL,
        "source_checked": checked,
        "download_sha256": hashlib.sha256(raw).hexdigest(),
        "licenses": licenses,
    }
    OUTPUT.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    on_premises = sum(row[3] == "on" for row in licenses)
    off_premises = sum(row[3] == "off" for row in licenses)
    print(
        f"Validated {len(licenses)} mapped active Norwood licenses "
        f"({on_premises} on-premises, {off_premises} off-premises); "
        f"checked {checked}."
    )


if __name__ == "__main__":
    main()
