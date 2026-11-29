"""
convert_data.py
Converts ISPU DKI Jakarta CSV files to JSON for dashboard consumption.
Outputs:
  - data_jakarta.json  : aggregated Jakarta-wide data (ispu_dki_all.csv)
  - data_stasiun.json  : per-station data (ispu_dki1–5.csv combined)
"""

import csv
import json
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def parse_float(val):
    """Return float or None for empty/blank values."""
    if val is None or str(val).strip() == "":
        return None
    try:
        return float(val)
    except ValueError:
        return None


def parse_row(row):
    """Parse a CSV row dict into a cleaned record. Returns None if no-data row."""
    categori = row.get("categori", "").strip()
    max_val = parse_float(row.get("max"))

    # Exclude "TIDAK ADA DATA" rows and rows where max = 0 with that category
    if categori == "TIDAK ADA DATA":
        return None

    tanggal = row.get("tanggal", "").strip()
    stasiun = row.get("stasiun", "").strip()

    # Special case: 31 May 2022 has no station name
    if tanggal == "2022-05-31" and stasiun == "":
        stasiun = "Tidak diketahui"

    return {
        "tanggal": tanggal,
        "stasiun": stasiun if stasiun else None,
        "pm25": parse_float(row.get("pm25")),
        "pm10": parse_float(row.get("pm10")),
        "so2": parse_float(row.get("so2")),
        "co": parse_float(row.get("co")),
        "o3": parse_float(row.get("o3")),
        "no2": parse_float(row.get("no2")),
        "max": max_val,
        "critical": row.get("critical", "").strip() or None,
        "categori": categori if categori else None,
    }


def read_csv(filepath):
    """Read CSV and return list of cleaned records."""
    records = []
    with open(filepath, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            parsed = parse_row(row)
            if parsed is not None:
                records.append(parsed)
    return records


# ── 1. data_jakarta.json ───────────────────────────────────────────────────────
print("Processing ispu_dki_all.csv …")
jakarta_data = read_csv(os.path.join(BASE_DIR, "ispu_dki_all.csv"))
out_jakarta = os.path.join(BASE_DIR, "data_jakarta.json")
with open(out_jakarta, "w", encoding="utf-8") as f:
    json.dump(jakarta_data, f, ensure_ascii=False, separators=(",", ":"))
print(f"  -> {len(jakarta_data)} valid records -> data_jakarta.json")


# ── 2. data_stasiun.json ───────────────────────────────────────────────────────
station_files = [
    ("ispu_dki1.csv", "DKI1 (Bunderan HI)"),
    ("ispu_dki2.csv", "DKI2 (Kelapa Gading)"),
    ("ispu_dki3.csv", "DKI3 (Jagakarsa)"),
    ("ispu_dki4.csv", "DKI4 (Lubang Buaya)"),
    ("ispu_dki5.csv", "DKI5 (Kebon Jeruk)"),
]

print("Processing station CSVs …")
all_station_data = []
for filename, station_label in station_files:
    path = os.path.join(BASE_DIR, filename)
    rows = read_csv(path)
    # Ensure each row has the correct station label (some rows may be blank)
    for r in rows:
        if not r["stasiun"]:
            r["stasiun"] = station_label
    all_station_data.extend(rows)
    print(f"  {filename}: {len(rows)} valid records")

out_stasiun = os.path.join(BASE_DIR, "data_stasiun.json")
with open(out_stasiun, "w", encoding="utf-8") as f:
    json.dump(all_station_data, f, ensure_ascii=False, separators=(",", ":"))
print(f"  -> {len(all_station_data)} total station records -> data_stasiun.json")

print("\nDone! Files created:")
print(f"  {out_jakarta}")
print(f"  {out_stasiun}")
