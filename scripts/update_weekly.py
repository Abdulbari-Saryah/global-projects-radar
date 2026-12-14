# -*- coding: utf-8 -*-
"""Weekly updater for Global Projects Radar.

Usage:
  python scripts/update_weekly.py --csv path/to/latest.csv
  python scripts/update_weekly.py --csv path/to/latest.csv --push
"""
from __future__ import annotations

import argparse
import csv
import datetime
import json
import pathlib
import re
import subprocess

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "data"
PROJECTS_JSON = DATA_DIR / "projects.json"
META_JSON = DATA_DIR / "meta.json"
PENDING_JSON = DATA_DIR / "pending_translations.json"

COUNTRY_MAP = {
    "🇸🇦 السعودية": "SA",
    "🇦🇪 الإمارات": "AE",
    "🇸🇬 سنغافورة": "SG",
    "🇭🇰 هونغ كونغ": "HK",
    "🇹🇭 تايلاند": "TH",
    "🇮🇩 إندونيسيا": "ID",
    "🇰🇭 كمبوديا": "KH",
    "🇲🇻 المالديف": "MV",
    "🇺🇿 أوزبكستان": "UZ",
    "🇧🇾 بيلاروسيا": "BY",
    "🇪🇹 إثيوبيا": "ET",
    "🇩🇯 جيبوتي": "DJ",
}

CAT_MAP = {
    "مطارات وحظائر طيران (أسقف معدنية وأغلفة)": "CAT_AVIATION",
    "محطات القطارات السريعة ومستودعات النقل": "CAT_RAIL",
    "مراكز المعارض والمؤتمرات الكبرى": "CAT_CONVENTION",
    "الملاعب والصالات الرياضية والمجمعات الأولمبية": "CAT_STADIUM",
    "المصانع والمستودعات والأسقف والواجهات المعدنية": "CAT_INDUSTRIAL",
    "الطاقة الشمسية المدمجة والأسطح (BIPV / Solar PV)": "CAT_BIPV",
    "معالجة التربة والمياه الجوفية الملوثة": "CAT_SOIL",
    "حواجز الصوت للقطارات السريعة والطرق": "CAT_NOISE",
    "منظومات الطاقة الذكية والتخزين والشبكات المصغرة (光储充)": "CAT_MICROGRID",
}

MEGA_EXPLICIT_CLOSING_REFS = {
    "MOS-WC2034-45K-PQQ-2026",
    "ERC-2030-TECH-ADAPT-2026",
    "ERC-2030-WISDOM-2027",
    "KSIA-T6-MAIN-RFP-2026",
    "EDD-AFDB-SOLAR-BESS-2026",
}


def sanitize_text(s: str) -> str:
    s = re.sub(r"\(مع استبعاد[^)]*\)", "", s or "")
    for pat, repl in [
        ("للسنتي", "للمتخصصين"),
        ("لسنتي", "للمتخصصين"),
        ("مجموعة سينتي", "الشركات المتخصصة"),
        ("لسنتر", "للمقاولين المتخصصين"),
        ("سنتر", "الشركة المتخصصة"),
    ]:
        s = s.replace(pat, repl)
    return re.sub(r"\s{2,}", " ", s).strip()


def split_title_summary(text: str) -> tuple[str, str]:
    parts = (text or "").split(" — ", 1)
    if len(parts) == 2:
        return parts[0].strip(), parts[1].strip()
    return text.strip(), text.strip()


def load_existing_index() -> tuple[dict, dict]:
    if not PROJECTS_JSON.exists():
        return {}, {}
    items = json.loads(PROJECTS_JSON.read_text(encoding="utf-8"))
    by_ref = {it["ref"]: it for it in items if it.get("ref")}
    by_url = {it["url"]: it for it in items if it.get("url")}
    return by_ref, by_url


def main():
    parser = argparse.ArgumentParser(description="Update Global Projects Radar data from weekly CSV.")
    parser.add_argument("--csv", required=True, help="Path to weekly CSV file")
    parser.add_argument("--push", action="store_true", help="Git add, commit, and push updates to origin main")
    args = parser.parse_args()

    csv_path = pathlib.Path(args.csv).resolve()
    if not csv_path.exists():
        raise SystemExit(f"CSV file not found: {csv_path}")

    by_ref, by_url = load_existing_index()
    seen_keys = set()
    updated_items = []
    pending = []
    added_count = 0

    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            ref = (r.get("رقم المرجع") or "").strip()
            if ref == "SENTE-SINARMAS-LONGCENT-BIPV":
                ref = "SINARMAS-GREEN-BIPV-PARK-2026"
            elif ref == "SINARMAS-GIIC-LONGCENT-BIPV":
                ref = "SINARMAS-GIIC-BIPV-2026"
            url = (r.get("الرابط المباشر") or "").strip()
            if ref == "EMA-ITT-2026-0035" and url == "https://www.gebiz.gov.sg/":
                continue

            country_code = COUNTRY_MAP.get((r.get("الدولة") or "").strip(), "SA")
            category_code = CAT_MAP.get(
                (r.get("فئة سنتر المثبتة (≥2 مشروع 2016–2026)") or "").strip(), "CAT_INDUSTRIAL"
            )
            track = "OPEN_TENDER" if "مفتوحة" in (r.get("المسار") or "") else "MEGA_PROJECT"
            scale = (r.get("حجم الفرصة") or "LARGE").strip()
            timeline_raw = sanitize_text(r.get("الإغلاق / الجدول الزمني") or "")

            closing_date = None
            if track == "OPEN_TENDER" or ref in MEGA_EXPLICIT_CLOSING_REFS:
                m = re.search(r"(\d{4}-\d{2}-\d{2})", timeline_raw)
                if m:
                    closing_date = m.group(1)

            raw_title, raw_summary = split_title_summary(r.get("اسم المشروع ونبذة مختصرة وملاءمته لسنتر") or "")
            raw_title = sanitize_text(raw_title)
            raw_summary = sanitize_text(raw_summary)

            dedup_key = (country_code, ref, raw_title[:60])
            if dedup_key in seen_keys:
                continue
            seen_keys.add(dedup_key)

            existing = by_ref.get(ref) or by_url.get(url)
            idx = len(updated_items) + 1
            if existing:
                item = {
                    "id": f"PRJ-{idx:03d}",
                    "country_code": country_code,
                    "category_code": category_code,
                    "track": track,
                    "scale": scale,
                    "ref": ref,
                    "closing_date": closing_date,
                    "url": url,
                    "title": existing["title"],
                    "summary": existing["summary"],
                    "authority": existing["authority"],
                    "value": existing["value"],
                    "timeline": existing["timeline"],
                    "contact": existing["contact"],
                }
            else:
                added_count += 1
                item = {
                    "id": f"PRJ-{idx:03d}",
                    "country_code": country_code,
                    "category_code": category_code,
                    "track": track,
                    "scale": scale,
                    "ref": ref,
                    "closing_date": closing_date,
                    "url": url,
                    "title": {"ar": raw_title, "zh": raw_title, "en": raw_title},
                    "summary": {"ar": raw_summary, "zh": raw_summary, "en": raw_summary},
                    "authority": {
                        "ar": sanitize_text(r.get("الجهة الطارحة / المطوّر") or ""),
                        "zh": sanitize_text(r.get("الجهة الطارحة / المطوّر") or ""),
                        "en": sanitize_text(r.get("الجهة الطارحة / المطوّر") or ""),
                    },
                    "value": {
                        "ar": sanitize_text(r.get("القيمة التقديرية") or ""),
                        "zh": sanitize_text(r.get("القيمة التقديرية") or ""),
                        "en": sanitize_text(r.get("القيمة التقديرية") or ""),
                    },
                    "timeline": {"ar": timeline_raw, "zh": timeline_raw, "en": timeline_raw},
                    "contact": {
                        "ar": sanitize_text(r.get("التواصل / البوابة") or ""),
                        "zh": sanitize_text(r.get("التواصل / البوابة") or ""),
                        "en": sanitize_text(r.get("التواصل / البوابة") or ""),
                    },
                }
                pending.append(item)

            updated_items.append(item)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    PROJECTS_JSON.write_text(json.dumps(updated_items, ensure_ascii=False, indent=2), encoding="utf-8")
    PENDING_JSON.write_text(json.dumps(pending, ensure_ascii=False, indent=2), encoding="utf-8")

    today_str = datetime.date.today().isoformat()
    meta = {
        "last_updated": today_str,
        "total": len(updated_items),
        "open_tenders": sum(1 for x in updated_items if x["track"] == "OPEN_TENDER"),
        "mega_projects": sum(1 for x in updated_items if x["track"] == "MEGA_PROJECT"),
        "countries": 12,
        "sectors": 9,
        "added_this_week": added_count,
    }
    META_JSON.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

    print(
        f"UPDATED_WEEKLY: total={meta['total']} | open={meta['open_tenders']} | mega={meta['mega_projects']} | "
        f"added={added_count} | pending_translation={len(pending)}"
    )

    if args.push:
        subprocess.run(["git", "-C", str(REPO_ROOT), "add", "data/"], check=True)
        subprocess.run(
            ["git", "-C", str(REPO_ROOT), "commit", "-m", f"Weekly radar update ({today_str})"], check=True
        )
        subprocess.run(["git", "-C", str(REPO_ROOT), "push", "origin", "main"], check=True)
        print("GIT_PUSH_COMPLETE")


if __name__ == "__main__":
    main()
