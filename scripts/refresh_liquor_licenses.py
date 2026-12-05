#!/usr/bin/env python3
"""Refresh the Norwood Super Map liquor-license snapshot from the ABCC workbook."""
from __future__ import annotations

import hashlib
import json
import re
import urllib.request
from datetime import datetime
from io import BytesIO
from pathlib import Path
from zoneinfo import ZoneInfo

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "liquor-licenses.json"
SOURCE_URL = "https://www.mass.gov/doc/abcc-active-retail-licenses/download"
SOURCE_PAGE = "https://www.mass.gov/info-details/abcc-active-licenses"
NORWOOD_CODE = "0914"
MIN_RECORDS = 30
MAX_RECORDS = 150

ALIASES = {
    "license": {
        "licensenumber", "abcclicensenumber", "licenseno", "abcclicenseno",
        "licenseid", "licence", "licencenumber"
    },
    "name": {"licenseename", "businessname", "entityname", "licensee", "name"},
    "dba": {"dba", "dbaname", "doingbusinessas", "tradename"},
    "address": {"premisesaddress", "licensedpremisesaddress", "address", "streetaddress"},
    "city": {"citytown", "municipality", "city", "town"},
    "status": {"licensestatus", "status"},
    "type": {"licensetype", "type", "licensecategory", "category"},
}

INACTIVE_STATUS = {
    "cancelled", "canceled", "denied", "expired", "inactive", "revoked",
    "suspended", "surrendered", "withdrawn"
}


def normalize(value: object) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(value or "").strip().lower())


def text(value: object) -> str:
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def columns_for(row: tuple[object, ...]) -> dict[str, int]:
    found: dict[str, int] = {}
    for index, cell in enumerate(row):
        header = normalize(cell)
        if not header:
            continue
        for field, aliases in ALIASES.items():
            if header in aliases and field not in found:
                found[field] = index
    return found


def find_tables(workbook):
    tables = []
    for sheet in workbook.worksheets:
        limit = min(sheet.max_row or 0, 25)
        for header_row, values in enumerate(
            sheet.iter_rows(min_row=1, max_row=limit, values_only=True), start=1
        ):
            columns = columns_for(values)
            if "license" in columns and "address" in columns and (
                "city" in columns or "name" in columns or "dba" in columns
            ):
                tables.append((sheet, header_row, columns))
                break
    if not tables:
        sheet_details = []
        for sheet in workbook.worksheets:
            preview = next(sheet.iter_rows(min_row=1, max_row=1, values_only=True), ())
            sheet_details.append(f"{sheet.title}: {[text(v) for v in preview if v is not None]}")
        raise RuntimeError("Could not identify the ABCC license-table headers. " + " | ".join(sheet_details))
    return tables


def cell(row: tuple[object, ...], columns: dict[str, int], field: str) -> str:
    index = columns.get(field)
    return text(row[index]) if index is not None and index < len(row) else ""


def clean_address(address: str) -> str:
    address = re.sub(r",\s*Norwood(?:\s*,|\s+).*?$", "", address, flags=re.IGNORECASE)
    address = re.sub(r",?\s*MA\s+\d{5}(?:-\d{4})?$", "", address, flags=re.IGNORECASE)
    return address.strip(" ,")


def classify(license_number: str, license_type: str) -> str:
    match = re.search(r"-([A-Z0-9]+)-\d{4}$", license_number.upper())
    code = match.group(1) if match else ""
    kind = license_type.lower()
    if code == "PK" or any(term in kind for term in ("off-prem", "off premise", "package")):
        return "off"
    return "on"


def parse_workbook(raw: bytes) -> list[list[str]]:
    workbook = load_workbook(BytesIO(raw), read_only=True, data_only=True)
    records: dict[str, list[str]] = {}
    for sheet, header_row, columns in find_tables(workbook):
        for row in sheet.iter_rows(min_row=header_row + 1, values_only=True):
            license_number = cell(row, columns, "license").upper()
            address = clean_address(cell(row, columns, "address"))
            if not license_number or not address:
                continue
            town = cell(row, columns, "city")
            if town:
                if "norwood" not in town.casefold():
                    continue
            elif not license_number.endswith("-" + NORWOOD_CODE):
                continue
            status = normalize(cell(row, columns, "status"))
            if status in INACTIVE_STATUS:
                continue
            if re.search(r"\b(?:p\.?\s*o\.?\s*box|post office box)\b", address, re.IGNORECASE):
                continue
            dba = cell(row, columns, "dba")
            name = dba if dba and normalize(dba) not in {"unknown", "notspecified", "none"} else cell(row, columns, "name")
            if not name:
                continue
            records[license_number] = [name, address, license_number, classify(license_number, cell(row, columns, "type"))]
    workbook.close()
    result = sorted(records.values(), key=lambda row: (row[0].casefold(), row[1].casefold(), row[2]))
    if not MIN_RECORDS <= len(result) <= MAX_RECORDS:
        raise RuntimeError(f"ABCC download produced {len(result)} Norwood licenses; expected {MIN_RECORDS}–{MAX_RECORDS}. Snapshot was not changed.")
    return result


def main() -> None:
    request = urllib.request.Request(
        SOURCE_URL,
        headers={
            "Accept": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream,*/*",
            "User-Agent": "Norwood.ma public-data refresh (https://www.norwood.ma)"
        },
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        raw = response.read()
        content_type = response.headers.get("Content-Type", "")
        last_modified = response.headers.get("Last-Modified", "")
    if len(raw) < 1000:
        raise RuntimeError(f"ABCC download is unexpectedly small ({len(raw)} bytes; {content_type}). Snapshot was not changed.")
    if not raw.startswith(b"PK"):
        preview = raw[:160].decode("utf-8", "replace").replace("\n", " ")
        raise RuntimeError(f"ABCC download was not an Excel workbook ({content_type}); response begins: {preview}")
    licenses = parse_workbook(raw)
    checked = datetime.now(ZoneInfo("America/New_York")).date().isoformat()
    data = {
        "source": "Massachusetts ABCC Active Retail Licenses",
        "source_url": SOURCE_PAGE,
        "source_download_url": SOURCE_URL,
        "source_checked": checked,
        "source_last_modified": last_modified or None,
        "download_sha256": hashlib.sha256(raw).hexdigest(),
        "licenses": licenses,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    on_premises = sum(row[3] == "on" for row in licenses)
    off_premises = sum(row[3] == "off" for row in licenses)
    print(f"Validated {len(licenses)} Norwood licenses: {on_premises} on-premises, {off_premises} off-premises.")
    print(f"Source checked {checked}; workbook SHA-256 {data['download_sha256']}.")
    summary = Path(__import__("os").environ.get("GITHUB_STEP_SUMMARY", "/dev/null"))
    if str(summary) != "/dev/null":
        with summary.open("a", encoding="utf-8") as output:
            output.write("## Norwood liquor-license refresh\n\n")
            output.write(f"- Source check: {checked}\n")
            output.write(f"- Records: {len(licenses)} ({on_premises} on-premises, {off_premises} off-premises)\n")
            output.write(f"- Source: [Massachusetts ABCC active licenses]({SOURCE_PAGE})\n")


if __name__ == "__main__":
    main()
