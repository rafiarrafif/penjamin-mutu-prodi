#!/usr/bin/env python3
"""
Parser Excel Pendataan Rutin (17 sheet detail + 1 kategori ringkasan) -> JSON + Laporan Validasi.
Mengikuti aturan transformasi Fase 4 Implementation Plan SIMUTU.
"""

from __future__ import annotations

import argparse
import json
import re
import unicodedata
from pathlib import Path
from typing import Any

MATHJS_RESERVED = {
    "e", "i", "pi", "tau", "phi", "true", "false", "null",
    "mean", "avg", "average", "count", "countd", "distinct", "sum",
    "min", "max", "round", "floor", "ceil", "abs", "sqrt", "pow",
    "clamp", "iif", "zn", "percentage",
}

NUMBER_HINTS = re.compile(
    r"(jumlah|persentase|tahun|nilai|total|dana|biaya|peringkat|skor|rasio|ipk|sks|lama|durasi)",
    re.IGNORECASE,
)
BOOL_HINTS = re.compile(r"(ya\s*/\s*tidak|status\s+aktif|apakah)", re.IGNORECASE)
DOKUMEN_HINTS = re.compile(r"(sk\s+rektor|dokumen|bukti|sertifikat|surat\s+keputusan|cpl\s+complex)", re.IGNORECASE)


def slugify_column(raw: str, existing: set[str], collisions: list[dict[str, str]], sheet: str) -> str:
    normalized = unicodedata.normalize("NFKD", raw).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "_", normalized.lower()).strip("_")
    if not slug:
        slug = "kolom"
    if slug[0].isdigit():
        slug = f"c_{slug}"
    if slug in MATHJS_RESERVED:
        collisions.append({"sheet": sheet, "original": raw, "reason": f"Bentrok mathjs '{slug}' -> '{slug}_val'"})
        slug = f"{slug}_val"
    base = slug
    idx = 2
    while slug in existing:
        slug = f"{base}_{idx}"
        idx += 1
    if slug != base:
        collisions.append({"sheet": sheet, "original": raw, "reason": f"Duplikat dalam kebutuhan -> '{slug}'"})
    existing.add(slug)
    return slug


def infer_column_type(label: str) -> tuple[str, bool]:
    if BOOL_HINTS.search(label):
        return "boolean", True
    if NUMBER_HINTS.search(label):
        return "number", True
    return "string", False


def map_frequency(raw_period: str) -> str:
    p = raw_period.strip().lower()
    if "3 tahun" in p or "tiga tahun" in p:
        return "per_3_tahun"
    if "3 bulan" in p or "triwulan" in p or "kuartal" in p:
        return "quarterly"
    if "semester" in p or "6 bulan" in p:
        return "semester"
    return "yearly"


def parse_workbook(xlsx_path: Path) -> dict[str, Any]:
    try:
        import openpyxl  # type: ignore
    except ImportError as exc:
        raise RuntimeError("openpyxl belum terpasang. Jalankan: pip install openpyxl") from exc

    wb = openpyxl.load_workbook(xlsx_path, data_only=True)
    categories: list[dict[str, Any]] = []
    requirements: list[dict[str, Any]] = []
    collisions: list[dict[str, str]] = []
    guessed_types: list[dict[str, str]] = []
    skipped_rows: list[dict[str, Any]] = []

    for sheet_name in wb.sheetnames:
        if sheet_name.strip().lower() == "kebutuhan data":
            continue
        ws = wb[sheet_name]
        cat_slug = re.sub(r"[^a-z0-9]+", "-", sheet_name.lower()).strip("-")
        categories.append({"slug": cat_slug, "name": sheet_name})

        current_parent: dict[str, Any] | None = None
        for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
            cells = [str(c).strip() if c is not None else "" for c in row]
            if not any(cells):
                skipped_rows.append({"sheet": sheet_name, "row": row_idx, "reason": "Baris kosong"})
                continue
            joined = " ".join(cells)
            if "sop pendataan" in joined.lower() or joined.lower().startswith("catatan:"):
                skipped_rows.append({"sheet": sheet_name, "row": row_idx, "reason": "SOP / Catatan"})
                continue

            no_col = cells[0] if len(cells) > 0 else ""
            title = cells[1] if len(cells) > 1 else ""
            fields_raw = cells[2] if len(cells) > 2 else ""
            period_raw = cells[3] if len(cells) > 3 else "Tahunan"
            owner_raw = cells[4] if len(cells) > 4 else "Prodi"
            source_raw = cells[5] if len(cells) > 5 else ""

            # Sub-butir tanpa nomor digabung ke butir induk
            if not no_col and title.startswith("-") and current_parent is not None:
                extra_fields = [f.strip() for f in fields_raw.split(";") if f.strip()] or [title.lstrip("- ")]
                existing_slugs = {c["slug"] for c in current_parent["columns"]}
                for f_label in extra_fields:
                    slug = slugify_column(f_label, existing_slugs, collisions, sheet_name)
                    col_type, guessed = infer_column_type(f_label)
                    if guessed:
                        guessed_types.append({"sheet": sheet_name, "column": f_label, "type": col_type})
                    current_parent["columns"].append({"slug": slug, "label": f_label, "type": col_type})
                continue

            if not title:
                skipped_rows.append({"sheet": sheet_name, "row": row_idx, "reason": "Judul kebutuhan kosong"})
                continue

            is_doc = bool(DOKUMEN_HINTS.search(title)) and not fields_raw
            existing_slugs: set[str] = set()
            cols: list[dict[str, str]] = []
            if not is_doc:
                for f_label in [f.strip() for f in fields_raw.split(";") if f.strip()]:
                    slug = slugify_column(f_label, existing_slugs, collisions, sheet_name)
                    col_type, guessed = infer_column_type(f_label)
                    if guessed:
                        guessed_types.append({"sheet": sheet_name, "column": f_label, "type": col_type})
                    cols.append({"slug": slug, "label": f_label, "type": col_type})

            req = {
                "category_slug": cat_slug,
                "item_no": no_col or str(len(requirements) + 1),
                "name": title,
                "frequency_code": map_frequency(period_raw),
                "scope": "FAKULTAS" if "fak" in owner_raw.lower() and "prodi" not in owner_raw.lower() else "PRODI",
                "source_systems": source_raw,
                "submission_type": "DOKUMEN" if is_doc else "CSV",
                "columns": cols,
            }
            requirements.append(req)
            current_parent = req

    # Kategori ke-18 dari ringkasan bila belum ada
    if not any(c["slug"] == "bukti-keberdampakan" for c in categories):
        categories.append({"slug": "bukti-keberdampakan", "name": "18_Bukti Keberdampakan"})
        requirements.append({
            "category_slug": "bukti-keberdampakan",
            "item_no": "18.1",
            "name": "Bukti Keberdampakan (Dokumen & Proof Link)",
            "frequency_code": "yearly",
            "scope": "PRODI",
            "source_systems": "MANUAL",
            "submission_type": "DOKUMEN",
            "columns": [],
        })

    return {
        "categories": categories,
        "requirements": requirements,
        "validation_report": {
            "total_categories": len(categories),
            "total_requirements": len(requirements),
            "total_columns": sum(len(r["columns"]) for r in requirements),
            "slug_collisions": collisions,
            "guessed_types": guessed_types,
            "skipped_rows": skipped_rows,
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Parse Excel Pendataan Rutin SIMUTU")
    parser.add_argument("xlsx", type=Path, help="Path ke file Excel Pendataan Rutin")
    parser.add_argument("--out", type=Path, default=Path("seed-pendataan-rutin.json"))
    args = parser.parse_args()

    result = parse_workbook(args.xlsx)
    args.out.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Selesai: {result['validation_report']['total_categories']} kategori, "
          f"{result['validation_report']['total_requirements']} kebutuhan -> {args.out}")


if __name__ == "__main__":
    main()
