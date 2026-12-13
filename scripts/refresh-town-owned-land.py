"""Build the Super Map layer from the official Norwood assessor/parcel download."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
from urllib.request import Request, urlopen
from zipfile import ZipFile

URL = "https://s3.dualstack.us-east-1.amazonaws.com/download.massgis.digital.mass.gov/gdbs/l3parcels/M220_parcels_gdb.zip"
SOURCE = "https://www.mass.gov/info-details/massgis-data-property-tax-parcels#downloads"
# Explicit assessor aliases. A private party containing "Norwood", or a
# different public entity such as the housing authority, is not the Town.
OWNERS = (
    "NORWOOD, TOWN OF", "TOWN OF NORWOOD", "NORWOOD TOWN OF",
    "THE INHABITANTS OF THE TOWN OF NORWOOD", "NORWOOD,TOWN OF",
    "NORWOOD, TOWN", "NORWOOD TOWN OF AIRPORT",
    "NORWOOD MUNICIPAL LIGHT DEPARTMENT",
)
CONTROLS = {"566 WASHINGTON STREET", "33 WALPOLE STREET", "245 NICHOLS STREET"}
PRIVATE_CONTROL = "75 DAY ST"

def build(archive, destination):
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        zipped = work / "source.zip"
        if archive is None:
            request = Request(URL, headers={"User-Agent": "Norwood.ma parcel snapshot/1.0"})
            with urlopen(request, timeout=45) as response:
                data = response.read(32_000_001)
                if len(data) > 32_000_000:
                    raise RuntimeError("Unexpected parcel download size")
                zipped.write_bytes(data)
        else:
            zipped = archive
        # Extract only flat FileGDB contents from the town archive.
        with ZipFile(zipped) as source:
            members = [p for p in source.namelist()
                       if len(Path(p).parts) == 2 and Path(p).parts[0].endswith(".gdb")
                       and ".." not in Path(p).parts and not Path(p).is_absolute()]
            if not members:
                raise RuntimeError("MassGIS archive has no expected geodatabase")
            source.extractall(work, members)
        gdbs = list(work.glob("M220_*.gdb"))
        if len(gdbs) != 1:
            raise RuntimeError("Expected one Norwood geodatabase")
        gdb = gdbs[0]
        aliases = ", ".join("'" + owner.replace("'", "''") + "'" for owner in OWNERS)
        matching_owner = f"UPPER(TRIM(OWNER1)) IN ({aliases})"
        # Exclude unlotted rights-of-way, ambiguous shared ownership records, and
        # out-of-town polygons. It is not a survey or a public-access register.
        sql = f"""
            WITH municipal AS (
                SELECT LOC_ID, MAX(TRIM(OWNER1)) AS OWNER1,
                       MAX(SITE_ADDR) AS SITE_ADDR, MAX(FY) AS FY
                FROM M220Assess
                WHERE TOWN_ID = 220 AND LOC_ID IS NOT NULL AND LENGTH(TRIM(LOC_ID)) > 0
                GROUP BY LOC_ID
                HAVING MIN(CASE WHEN {matching_owner} THEN 1 ELSE 0 END) = 1
            )
            SELECT p.SHAPE AS geometry, p.LOC_ID, m.OWNER1, m.SITE_ADDR, m.FY
            FROM M220TaxPar p JOIN municipal m ON m.LOC_ID = p.LOC_ID
            WHERE p.TOWN_ID = 220 AND p.POLY_TYPE IN ('FEE', 'TAX')
            ORDER BY p.LOC_ID, p.MAP_PAR_ID
        """
        raw = work / "joined.geojson"
        subprocess.run([
            "ogr2ogr", "-f", "GeoJSON", "-t_srs", "EPSG:4326",
            "-lco", "RFC7946=YES", "-lco", "COORDINATE_PRECISION=6",
            "-dialect", "SQLite", "-sql", sql,
            str(raw), str(gdb),
        ], check=True)
        features = json.loads(raw.read_text())["features"]
        addresses = {f["properties"].get("SITE_ADDR") for f in features}
        years = sorted({f["properties"].get("FY") for f in features})
        if not 100 <= len(features) <= 500 or not CONTROLS <= addresses or PRIVATE_CONTROL in addresses:
            raise RuntimeError("Municipal coverage controls failed; keeping the previous snapshot")
        for feature in features:
            geometry = feature.get("geometry") or {}
            p = feature["properties"]
            if geometry.get("type") not in {"Polygon", "MultiPolygon"} or not geometry.get("coordinates"):
                raise RuntimeError("Missing expected municipal geometry")
            if not p.get("LOC_ID") or str(p["OWNER1"]).strip().upper() not in OWNERS:
                raise RuntimeError("Unexpected public ownership fields")
        result = dict(type="FeatureCollection", source=SOURCE, sourceArchive=gdb.name,
                      assessmentFiscalYears=years, features=features)
        destination.parent.mkdir(parents=True, exist_ok=True)
        staged = destination.with_suffix(".tmp")
        staged.write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
        staged.replace(destination)
        print(f"Verified {len(features)} polygon features from {gdb.name}; fiscal years {years}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--archive", type=Path, help="Use a previously downloaded MassGIS Norwood archive")
    parser.add_argument("--output", type=Path, default=Path("data/town-owned-land.geojson"))
    args = parser.parse_args()
    build(args.archive, args.output)
