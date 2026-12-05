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


def records_from_export(raw: bytes) -> list[dict[str, str]]:
    if raw.startswith(b"PK"):
        workbook = load_workbook(BytesIO(raw), read_only=True, data_only=True)
        rows = []
        for sheet in workbook.worksheets:
            values = sheet.iter_rows(values_only=True)
            try:
                headers = [normalize(x) for x in next(values)]
            except StopIteration:
                continue
            for row in values:
                rows.append(dict(zip(headers, row)))
        workbook.close()
    else:
        decoded = raw.decode("utf-8-sig", "replace")
        if "<html" in decoded[:500].lower() or "<!doctype" in decoded[:500].lower():
            raise RuntimeError("The ABCC portal returned a web page instead of its license export.")
        rows = []
        for row in csv.reader(StringIO(decoded)):
            if row:
                rows.append({normalize(key): value for key, value in zip(rows[0].keys() if rows else [], row)})
        if rows and not any("licensenumber" in key or key == "license" for key in rows[0]):
            header = [normalize(x) for x in next(csv.reader(StringIO(decoded)))]
            rows = [
                dict(zip(header, values))
                for values in list(csv.reader(StringIO(decoded)))[1:]
                if values
            ]

    def value(row: dict[str, object], field: str) -> str:
        for key in ALIASES[field]:
            if key in row:
                return clean(row[key])
        return ""

    output = []
    for row in rows:
        output.append({
            field: value(row, field)
            for field in ("license", "status", "type", "name", "dba", "city")
        })
    if not output or not any(row["license"] for row in output):
        raise RuntimeError("The ABCC export did not contain license-number records.")
    return output


def fetch_license_export(license_type: str) -> bytes:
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
    result, content_type = post_form(
        opener, fields, "ctl00$PlaceHolderMain$btnNewSearch"
    )
    result_page = result.decode("utf-8", "replace")
    if "gdvRefLicenseeList" not in result_page:
        raise RuntimeError(
            f"The ABCC portal search returned no license results ({content_type})."
        )
    export_fields = form_fields(result_page)
    export, export_type = post_form(opener, export_fields, EXPORT_TARGET)
    if len(export) < 100 or "html" in export_type.lower():
        preview = export[:120].decode("utf-8", "replace").replace("\n", " ")
        raise RuntimeError(
            f"The ABCC portal did not return its license export ({export_type}): {preview}"
        )
    return export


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
        raw = fetch_license_export(license_type)
        digests.append(raw)
        parsed = records_from_export(raw)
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
