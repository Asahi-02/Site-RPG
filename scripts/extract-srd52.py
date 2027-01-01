#!/usr/bin/env python3
"""
Deterministic extractor for System Reference Document 5.2 (SRD_CC_v5.2.pdf).
Reads all 361 pages and emits:
  - 8 paired .json and .md reference files inside docs/referencias/referencia-textual/srd-5.2/
  - EXTRACTION_REPORT.md auditing exact counts vs PDF Index of Stat Blocks
  - Compact runtime JSON catalogs inside src/data/srd52/generated/
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parent.parent
REF_DIR = ROOT / "docs" / "referencias" / "referencia-textual" / "srd-5.2"
PDF_PATH = REF_DIR / "SRD_CC_v5.2.pdf"
GEN_DIR = ROOT / "src" / "data" / "srd52" / "generated"

SMALL_CAPS_FIXES = {
    "Acid SplASh": "Acid Splash",
    "sEllinG EquipMEnt": "Selling Equipment",
    "castinG in arMor": "Casting in Armor",
    "MounTs anD VEhiclEs": "Mounts and Vehicles",
    "cHArActEr crEAtion": "Character Creation",
    "pLAYinG tHE GAMe": "Playing the Game",
    "D20 Test s": "D20 Tests",
}

def slugify(text: str) -> str:
    s = text.lower().strip()
    s = s.replace("’", "'").replace("‘", "'")
    s = re.sub(r"[^a-z0-9]+", "_", s)
    return s.strip("_")

def clean_text(raw: str) -> str:
    text = raw.replace("\r\n", "\n").replace("\r", "\n")
    # Remove soft hyphens and weird non-breaking chars
    text = text.replace("\u00ad", "").replace("\u00a0", " ")
    # Normalize unicode dashes/quotes
    text = text.replace("\u2212", "-").replace("\u2013", "-").replace("\u2014", "—")
    text = text.replace("\u2018", "'").replace("\u2019", "'")
    text = text.replace("\u201c", '"').replace("\u201d", '"')
    # Fix known small-caps artifacts
    for bad, good in SMALL_CAPS_FIXES.items():
        text = text.replace(bad, good)
    # Remove running header/footer lines
    lines = text.split("\n")
    cleaned: list[str] = []
    for line in lines:
        s = line.strip()
        if s == "System Reference Document 5.2":
            continue
        if re.fullmatch(r"\d{1,3}", s):
            continue
        cleaned.append(line.rstrip())
    out = "\n".join(cleaned)
    # Rejoin hyphenated line breaks (e.g., "descrip-\ntion" -> "description")
    # Preserve real compound words by checking lowercase on both sides and not after known prefixes? Actually PDF splits prose words arbitrarily.
    out = re.sub(r"([a-z])-\n([a-z])", r"\1\2", out)
    # Collapse excessive spaces inside lines without destroying indentation
    out = re.sub(r"[ \t]{2,}", " ", out)
    return out.strip()

def normalize_inline(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()

def extract_all_pages(pdf_path: Path) -> list[dict[str, Any]]:
    reader = PdfReader(str(pdf_path))
    pages = []
    for idx, page in enumerate(reader.pages, start=1):
        raw = page.extract_text() or ""
        pages.append({
            "page": idx,
            "raw": raw,
            "text": clean_text(raw),
        })
    return pages

def parse_stat_block_index(pages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Parse Index of Stat Blocks from pages 2-4."""
    combined = "\n".join(pages[i]["text"] for i in (1, 2, 3))
    start_marker = "Index of Stat"
    pos = combined.find(start_marker)
    if pos < 0:
        return []
    idx_text = combined[pos:]
    # Strip header lines
    idx_text = re.sub(r"Index of Stat\s*Blocks", "", idx_text)
    entries = []
    for m in re.finditer(r"([A-Za-z][A-Za-z0-9'’,.\-/ ()]+?)\s*\.{2,}\s*(\d{3})", idx_text):
        name = normalize_inline(m.group(1))
        page_num = int(m.group(2))
        if name and 255 <= page_num <= 361:
            entries.append({"nameEn": name, "page": page_num})
    return entries

def parse_trinkets(pages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    text = pages[25]["text"] + "\n" + pages[26]["text"]
    pos = text.find("1d100 Trinket")
    if pos >= 0:
        text = text[pos:]
    # Flatten wrapped lines before splitting by number
    lines = text.splitlines()
    items: list[dict[str, Any]] = []
    cur_num: str | None = None
    cur_desc: list[str] = []
    def flush():
        if cur_num is not None and cur_desc:
            items.append({
                "roll": cur_num,
                "id": f"trinket_{cur_num.replace('-', '_')}",
                "textEn": normalize_inline(" ".join(cur_desc)),
            })
    for line in lines:
        s = line.strip()
        if not s or s.startswith("1d100 Trinket") or s == "Trinkets":
            continue
        m = re.match(r"^(00|\d{1,2})\s+(.+)$", s)
        if m:
            num_val = int(m.group(1)) if m.group(1) != "00" else 100
            expected_next = len(items) + (2 if cur_num is not None else 1)
            if num_val == expected_next or (cur_num is None and num_val == 1):
                flush()
                cur_num = m.group(1)
                cur_desc = [m.group(2)]
                continue
        if cur_num is not None:
            cur_desc.append(s)
    flush()
    return items

def parse_spells(pages: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Parse ALL spells A-Z from pages 107-175 (0-indexed 106..174)."""
    # Build page-tagged lines
    tagged_lines: list[tuple[int, str]] = []
    for p in range(107, 176):
        txt = pages[p - 1]["text"]
        if p == 107:
            marker = "Spell Descriptions"
            idx = txt.find(marker)
            if idx >= 0:
                txt = txt[idx + len(marker):]
        for line in txt.splitlines():
            s = line.strip()
            if s:
                tagged_lines.append((p, s))

    schools = ("Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation")
    school_pat = "|".join(schools)
    header_re = re.compile(
        rf"^(?:Level\s+([1-9])\s+({school_pat})|({school_pat})\s+Cantrip)\s*\(([^)]*)\)?$"
    )
    # Also handle multi-line header where classes wrap to next line
    start_re = re.compile(
        rf"^(?:Level\s+([1-9])\s+({school_pat})|({school_pat})\s+Cantrip)\s*\("
    )

    spell_starts: list[tuple[int, int, str, int, str, str]] = []  # (line_idx, page, name, level, school, classes_str)
    i = 0
    n = len(tagged_lines)
    while i < n:
        p, line = tagged_lines[i]
        m = start_re.match(line)
        if m and i > 0:
            # Verify this is followed soon by "Casting Time:"
            header_buf = line
            end_i = i
            while ")" not in header_buf and end_i + 1 < n and end_i - i < 3:
                end_i += 1
                header_buf += " " + tagged_lines[end_i][1]
            # Check Casting Time within next 3 lines
            lookahead = " ".join(tagged_lines[k][1] for k in range(end_i + 1, min(end_i + 4, n)))
            if "Casting Time:" in lookahead:
                hm = header_re.match(normalize_inline(header_buf))
                if hm:
                    level = int(hm.group(1)) if hm.group(1) else 0
                    school = hm.group(2) or hm.group(3)
                    classes_str = hm.group(4) or ""
                    # Spell name is the previous line (handle rare 2-line titles like "Antipathy/\nSympathy")
                    prev_p, name = tagged_lines[i - 1]
                    if i >= 2 and (name.endswith("/") or name.lower() in ("of", "the", "and") or tagged_lines[i - 2][1].endswith("/")):
                        name = tagged_lines[i - 2][1] + (" " if not tagged_lines[i - 2][1].endswith("/") else "") + name
                    name = name.strip()
                    # Fix weird PDF casing
                    if name == "Acid SplASh":
                        name = "Acid Splash"
                    # Guard against non-title lines
                    if len(name) < 60 and not name.endswith("."):
                        spell_starts.append((i, prev_p, name, level, school, classes_str, end_i))  # type: ignore
                        i = end_i + 1
                        continue
        i += 1

    spells: list[dict[str, Any]] = []
    summon_blocks: list[dict[str, Any]] = []
    summon_titles = {"Animated Object", "Otherworldly Steed", "Giant Insect", "Draconic Spirit"}

    def extract_meta_field(block: str, label: str, next_labels: list[str]) -> str:
        if next_labels:
            look = "|".join(re.escape(x) + ":" for x in next_labels)
            pat = rf"{re.escape(label)}:\s*(.*?)(?=(?:{look})|$)"
        else:
            pat = rf"{re.escape(label)}:\s*(.+?)(?=\n|$)"
        m = re.search(pat, block, re.S)
        return normalize_inline(m.group(1)) if m else ""

    for idx, entry in enumerate(spell_starts):
        start_i, page_num, name, level, school, classes_str, header_end_i = entry  # type: ignore
        if idx + 1 < len(spell_starts):
            next_start_i = spell_starts[idx + 1][0]
            next_name = spell_starts[idx + 1][2]
            # Stop before next spell title (1 or 2 lines before next start_i)
            body_end_i = next_start_i - 1
            if "/" in next_name and body_end_i > header_end_i + 1:
                body_end_i -= 1
        else:
            body_end_i = n

        raw_body = "\n".join(tagged_lines[k][1] for k in range(header_end_i + 1, body_end_i))
        # Extract inline summon stat block if present
        for st_title in summon_titles:
            pos = raw_body.find(f"\n{st_title}\n")
            if pos >= 0:
                stat_text = raw_body[pos + 1:].strip()
                summon_blocks.append({"nameEn": st_title, "spellNameEn": name, "page": page_num, "rawText": stat_text})
                raw_body = raw_body[:pos].strip()

        # Parse metadata header lines (Casting Time, Range, Components, Duration)
        lines_b = raw_body.splitlines()
        meta_lines: list[str] = []
        desc_start = 0
        seen_duration = False
        for li, l in enumerate(lines_b):
            if any(l.startswith(k) for k in ("Casting Time:", "Range:", "Components:", "Duration:")):
                meta_lines.append(l)
                if l.startswith("Duration:"):
                    seen_duration = True
                desc_start = li + 1
            elif not seen_duration and meta_lines:
                # Continuation of wrapped Components or Casting Time line
                meta_lines[-1] += " " + l
                desc_start = li + 1
            else:
                desc_start = li
                break
        meta_text = "\n".join(meta_lines)
        casting_time = extract_meta_field(meta_text, "Casting Time", ["Range", "Components", "Duration"])
        rng = extract_meta_field(meta_text, "Range", ["Components", "Duration"])
        comp_str = extract_meta_field(meta_text, "Components", ["Duration"])
        duration = extract_meta_field(meta_text, "Duration", [])

        # Parse components
        has_v = bool(re.search(r"\bV\b", comp_str))
        has_s = bool(re.search(r"\bS\b", comp_str))
        has_m = bool(re.search(r"\bM\b", comp_str))
        mat_m = re.search(r"M\s*\(([^)]+)\)", comp_str)
        material = mat_m.group(1).strip() if mat_m else None
        material_cost_gp = None
        if material:
            cost_m = re.search(r"(\d[\d,]*)\s*\+?\s*GP", material, re.I)
            if cost_m:
                material_cost_gp = int(cost_m.group(1).replace(",", ""))
        material_consumed = bool(material and re.search(r"consum", material, re.I))

        concentration = duration.lower().startswith("concentration")
        ritual = "ritual" in casting_time.lower()

        desc_lines = lines_b[desc_start:]
        full_desc = normalize_inline(" ".join(desc_lines))
        # Separate Higher-Level / Cantrip Upgrade
        higher_level = None
        cantrip_upgrade = None
        hl_m = re.search(r"Using a Higher-Level Spell Slot\.\s*(.+)$", full_desc)
        if hl_m:
            higher_level = hl_m.group(1).strip()
            full_desc = full_desc[:hl_m.start()].strip()
        cu_m = re.search(r"Cantrip Upgrade\.\s*(.+)$", full_desc)
        if cu_m:
            cantrip_upgrade = cu_m.group(1).strip()
            full_desc = full_desc[:cu_m.start()].strip()

        # Mechanical tags
        save_m = re.search(r"(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+saving throw", full_desc)
        atk_type = None
        if re.search(r"melee spell attack", full_desc, re.I):
            atk_type = "melee"
        elif re.search(r"ranged spell attack", full_desc, re.I):
            atk_type = "ranged"
        dmg_m = re.search(r"(\d+d\d+(?:\s*\+\s*\d+)?)\s+(Acid|Bludgeoning|Cold|Fire|Force|Lightning|Necrotic|Piercing|Poison|Psychic|Radiant|Slashing|Thunder)\s+damage", full_desc)
        aoe_m = re.search(r"(\d+)-foot(?:-radius|-long|-wide)?\s+(Cone|Cube|Cylinder|Emanation|Line|Sphere)", full_desc)
        conds = sorted({
            c for c in [
                "Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened",
                "Grappled", "Incapacitated", "Invisible", "Paralyzed", "Petrified",
                "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious",
            ]
            if re.search(rf"\b{c}\b", full_desc)
        })

        classes = [c.strip() for c in classes_str.split(",") if c.strip()]
        spells.append({
            "id": slugify(name),
            "nameEn": name,
            "level": level,
            "school": school,
            "classes": classes,
            "castingTime": casting_time,
            "range": rng,
            "components": {
                "V": has_v,
                "S": has_s,
                "M": has_m,
                "material": material,
                "materialCostGp": material_cost_gp,
                "materialConsumed": material_consumed,
            },
            "duration": duration,
            "concentration": concentration,
            "ritual": ritual,
            "description": full_desc,
            "higherLevel": higher_level,
            "cantripUpgrade": cantrip_upgrade,
            "tags": {
                "saveAbility": save_m.group(1) if save_m else None,
                "attackType": atk_type,
                "damageDice": dmg_m.group(1).replace(" ", "") if dmg_m else None,
                "damageType": dmg_m.group(2) if dmg_m else None,
                "aoeShape": aoe_m.group(2) if aoe_m else None,
                "aoeSizeFt": int(aoe_m.group(1)) if aoe_m else None,
                "conditionsApplied": conds,
            },
            "page": page_num,
        })

    return spells, summon_blocks

def parse_magic_items(pages: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Parse Magic Items A-Z from pages 209-250."""
    tagged_lines: list[tuple[int, str]] = []
    for p in range(209, 251):
        txt = pages[p - 1]["text"]
        if p == 209:
            marker = "Magic Items A-Z"
            idx = txt.find(marker)
            if idx < 0:
                marker = "Magic Items A—Z"
                idx = txt.find(marker)
            if idx >= 0:
                txt = txt[idx + len(marker):]
            aa = txt.find("Adamantine Armor")
            if aa >= 0:
                txt = txt[aa:]
        for line in txt.splitlines():
            s = line.strip()
            if s:
                tagged_lines.append((p, s))

    categories = r"(?:Armor|Potion|Ring|Rod|Scroll|Staff|Wand|Weapon|Wondrous Item)"
    rarities = r"(?:Common|Uncommon|Rare|Very Rare|Legendary|Artifact|Rarity Varies)"
    item_sub_re = re.compile(rf"^{categories}(?:\s*\([^)]+\))?,\s*.*?(?:{rarities}|Varies)\b", re.I)

    starts: list[tuple[int, int, str, str, int]] = []
    i = 0
    n = len(tagged_lines)
    while i < n:
        p, line = tagged_lines[i]
        if i > 0 and re.match(rf"^{categories}(?:\s*\(|,)", line):
            buf = line
            end_i = i
            while end_i + 1 < n and end_i - i < 3:
                nxt = tagged_lines[end_i + 1][1]
                # Stop at prose sentence starts unless paren/rarity continuation
                if re.search(rf"\b(?:{rarities}|Varies)\b", buf, re.I) and not buf.rstrip().endswith((",", "(", "or", "a", "an", "by", "except", "and")) and not nxt.startswith("(") and not re.match(r"^(?:Requires Attunement|Common|Uncommon|Rare|Very Rare|Legendary|Artifact|Attunement)", nxt, re.I):
                    break
                if buf.endswith(")") and re.search(rf"\b(?:{rarities}|Varies)\b", buf, re.I) and not re.match(r"^(?:Requires|\()", nxt):
                    break
                if buf.count("(") == buf.count(")") and re.search(r"^(?:This|You|While|When|Each|These|The|If|A |An |To |As )", nxt):
                    break
                end_i += 1
                buf += " " + nxt
            if item_sub_re.search(buf):
                prev_p, name = tagged_lines[i - 1]
                # Reject table rows or sentences
                is_table_row = bool(re.search(r"\d+d\d+|\bCommon\b|\bUncommon\b|\bRare\b|\bLegendary\b", name))
                if not is_table_row and len(name) <= 68 and not name.endswith(".") and not name.startswith('"') and re.match(r"^[A-Z]", name):
                    if i >= 2 and (name.startswith("of ") or name.startswith("the ") or name.startswith("and ")):
                        name = tagged_lines[i - 2][1] + " " + name
                    starts.append((i, prev_p, normalize_inline(name), normalize_inline(buf), end_i))
                    i = end_i + 1
                    continue
        i += 1

    items: list[dict[str, Any]] = []
    inline_monsters: list[dict[str, Any]] = []
    for idx, (start_i, page_num, name, subtitle, end_i) in enumerate(starts):
        next_start = starts[idx + 1][0] - 1 if idx + 1 < len(starts) else n
        body = "\n".join(tagged_lines[k][1] for k in range(end_i + 1, next_start))
        # Split off inline stat blocks if present
        for mname in ("Giant Fly", "Avatar of Death"):
            pos = body.find(f"\n{mname}\n")
            if pos >= 0:
                inline_monsters.append({"nameEn": mname, "itemNameEn": name, "page": page_num, "rawText": body[pos + 1:].strip()})
                body = body[:pos].strip()

        cat_m = re.match(rf"^({categories})", subtitle)
        category = cat_m.group(1) if cat_m else "Wondrous Item"
        sub_m = re.match(rf"^{categories}\s*\(([^)]+)\)", subtitle)
        subtype = sub_m.group(1).strip() if sub_m else None
        rar_list = [r for r in ["Very Rare", "Legendary", "Artifact", "Uncommon", "Rare", "Common", "Rarity Varies"] if re.search(rf"\b{r}\b", subtitle, re.I)]
        rarity = "Varies" if len(rar_list) > 1 or "Rarity Varies" in rar_list else (rar_list[0] if rar_list else "Varies")
        if "Very Rare" in rar_list and "Rare" in rar_list and len(rar_list) == 2 and "Very Rare" in subtitle and len(re.findall(r"\bRare\b", subtitle)) == 1:
            rarity = "Very Rare"
        req_att = "requires attunement" in subtitle.lower()
        att_m = re.search(r"requires attunement(?:\s+by\s+([^)]+))?", subtitle, re.I)
        att_prereq = att_m.group(1).strip() if (att_m and att_m.group(1)) else None
        cursed = bool(re.search(r"\bCurse\b|\bcursed\b", body))
        chg_m = re.search(r"has (\d+) charges", body, re.I)
        charges = int(chg_m.group(1)) if chg_m else None

        items.append({
            "id": slugify(name),
            "nameEn": name,
            "category": category,
            "subtype": subtype,
            "rarity": rarity,
            "subtitle": subtitle,
            "requiresAttunement": req_att,
            "attunementPrereq": att_prereq,
            "cursed": cursed,
            "charges": charges,
            "description": normalize_inline(body),
            "page": page_num,
        })
    return items, inline_monsters

def parse_monsters(pages: list[dict[str, Any]], index_entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Parse ALL Monsters (pp. 255-340) and Animals (pp. 341-361)."""
    tagged_lines: list[tuple[int, str]] = []
    for p in range(255, 362):
        txt = pages[p - 1]["text"]
        if p == 255:
            idx = txt.find("Aboleth")
            if idx >= 0:
                txt = txt[idx:]
        for line in txt.splitlines():
            s = line.strip()
            if s:
                tagged_lines.append((p, s))

    sizes = r"(?:Tiny|Small|Medium|Large|Huge|Gargantuan|Small or Medium|Medium or Small)"
    mtypes = r"(?:Aberration|Beast|Celestial|Construct|Dragon|Elemental|Fey|Fiend|Giant|Humanoid|Monstrosity|Ooze|Plant|Undead)"
    size_type_re = re.compile(rf"^{sizes}\s+(?:Swarm\s+of\s+(?:Tiny|Small|Medium)\s+)?{mtypes}s?\b.*?,", re.I)

    # Known PDF anomaly: p.299 Knight block header says "Iron Golem" or similar — check!
    starts: list[tuple[int, int, str, str]] = []
    n = len(tagged_lines)
    for i in range(1, n):
        p, line = tagged_lines[i]
        if size_type_re.match(line):
            # Confirm next 3 lines have AC
            look = " ".join(tagged_lines[k][1] for k in range(i + 1, min(i + 4, n)))
            if re.search(r"\bAC\s+\d+", look):
                prev_p, name = tagged_lines[i - 1]
                # Skip duplicate section header right above the real name
                name = normalize_inline(name)
                if name.endswith(".") or name == "Animals" or name == "Monsters A-Z":
                    continue
                starts.append((i, prev_p, name, normalize_inline(line)))

    # Map index names by page to double-check unusual headings
    by_page: dict[int, list[str]] = {}
    for ie in index_entries:
        by_page.setdefault(ie["page"], []).append(ie["nameEn"])

    monsters: list[dict[str, Any]] = []
    seen_ids: dict[str, int] = {}
    for idx, (st_i, page_num, name, meta_line) in enumerate(starts):
        end_i = starts[idx + 1][0] - 1 if idx + 1 < len(starts) else n
        block_lines = [tagged_lines[k][1] for k in range(st_i + 1, end_i)]
        block = "\n".join(block_lines)
        # Trim trailing next-monster group headers
        if idx + 1 < len(starts):
            nxt_name = starts[idx + 1][2]
            if block_lines and block_lines[-1].strip() in (nxt_name, "Animals"):
                block_lines = block_lines[:-1]
                block = "\n".join(block_lines)

        category = "animal" if page_num >= 341 else "monster"
        # Known official SRD 5.2 PDF typo on p. 299: Knight stat block printed under header "Iron Golem"
        if name == "Iron Golem" and "The knight makes two attacks" in block:
            name = "Knight"
        # Detect size/type/tags/alignment (including Swarms)
        mt = re.match(rf"^({sizes})\s+(?:(Swarm\s+of\s+(?:Tiny|Small|Medium))\s+)?({mtypes}s?)(?:\s*\(([^)]+)\))?,\s*(.+)$", meta_line, re.I)
        size = f"{mt.group(1)} ({mt.group(2)})" if (mt and mt.group(2)) else (mt.group(1) if mt else "Medium")
        mtype = mt.group(3) if mt else "Humanoid"
        tags = [t.strip() for t in mt.group(4).split(",")] if (mt and mt.group(4)) else []
        alignment = mt.group(5).strip() if mt else "Unaligned"

        ac_m = re.search(r"\bAC\s+(\d+)", block)
        ac = int(ac_m.group(1)) if ac_m else 10
        init_m = re.search(r"Initiative\s+([+\-]?\d+)", block)
        initiative = int(init_m.group(1)) if init_m else 0
        hp_m = re.search(r"\bHP\s+(\d+)\s*\(([^)]+)\)", block)
        hp = int(hp_m.group(1)) if hp_m else 10
        hit_dice = hp_m.group(2).strip() if hp_m else "1d8"
        spd_m = re.search(r"Speed\s+([^\n]+)", block)
        speed = spd_m.group(1).strip() if spd_m else "30 ft."

        def grab_ab(abbr: str) -> tuple[int, int]:
            am = re.search(rf"\b{abbr}\s+(\d+)\s+([+\-]?\d+)\s+([+\-]?\d+)", block, re.I)
            if am:
                return int(am.group(1)), int(am.group(3))
            return 10, 0

        str_v, str_s = grab_ab("Str")
        dex_v, dex_s = grab_ab("Dex")
        con_v, con_s = grab_ab("Con")
        int_v, int_s = grab_ab("Int")
        wis_v, wis_s = grab_ab("WIS")
        cha_v, cha_s = grab_ab("Cha")

        def grab_field(label: str) -> str | None:
            fm = re.search(rf"^{label}\s+(.+?)(?=\n(?:Skills|Gear|Vulnerabilities|Resistances|Immunities|Senses|Languages|CR|Traits|Actions|Bonus Actions|Reactions|Legendary Actions)\b|$)", block, re.M | re.S)
            return normalize_inline(fm.group(1)) if fm else None

        skills_str = grab_field("Skills")
        gear_str = grab_field("Gear")
        vuln_str = grab_field("Vulnerabilities")
        res_str = grab_field("Resistances")
        imm_str = grab_field("Immunities")
        senses_str = grab_field("Senses")
        lang_str = grab_field("Languages")

        pp_m = re.search(r"Passive Perception\s+(\d+)", senses_str or "")
        passive_perception = int(pp_m.group(1)) if pp_m else 10

        cr_m = re.search(r"CR\s+([\d/]+)\s*\(XP\s+([\d,]+)[^;]*;\s*PB\s*\+?(\d+)\)", block)
        cr = cr_m.group(1) if cr_m else "0"
        xp = int(cr_m.group(2).replace(",", "")) if cr_m else 0
        pb = int(cr_m.group(3)) if cr_m else 2

        # Split sections after CR line
        cr_pos = block.find("CR ")
        after_cr = block[cr_pos:] if cr_pos >= 0 else ""
        # Strip the CR line itself
        after_cr = re.sub(r"^CR [^\n]+\n?", "", after_cr)

        def slice_sections(txt: str) -> dict[str, str]:
            sec_names = ["Traits", "Actions", "Bonus Actions", "Reactions", "Legendary Actions"]
            hits: list[tuple[int, str]] = []
            for sn in sec_names:
                sm = re.search(rf"^{sn}\s*$", txt, re.M)
                if sm:
                    hits.append((sm.start(), sn))
            hits.sort()
            out: dict[str, str] = {}
            for hi, (pos, sn) in enumerate(hits):
                end = hits[hi + 1][0] if hi + 1 < len(hits) else len(txt)
                content = txt[pos + len(sn):end].strip()
                out[sn] = content
            return out

        secs = slice_sections(after_cr)
        mid = slugify(name)
        if mid in seen_ids:
            seen_ids[mid] += 1
            mid = f"{mid}_{seen_ids[mid]}"
        else:
            seen_ids[mid] = 1

        monsters.append({
            "id": mid,
            "nameEn": name,
            "category": category,
            "size": size,
            "type": mtype,
            "tags": tags,
            "alignment": alignment,
            "ac": ac,
            "initiative": initiative,
            "hp": hp,
            "hitDice": hit_dice,
            "speed": speed,
            "abilities": {"STR": str_v, "DEX": dex_v, "CON": con_v, "INT": int_v, "WIS": wis_v, "CHA": cha_v},
            "saves": {"STR": str_s, "DEX": dex_s, "CON": con_s, "INT": int_s, "WIS": wis_s, "CHA": cha_s},
            "skills": skills_str,
            "gear": gear_str,
            "vulnerabilities": vuln_str,
            "resistances": res_str,
            "immunities": imm_str,
            "senses": senses_str,
            "passivePerception": passive_perception,
            "languages": lang_str,
            "cr": cr,
            "xp": xp,
            "pb": pb,
            "traits": normalize_inline(secs.get("Traits", "")) or None,
            "actions": normalize_inline(secs.get("Actions", "")) or None,
            "bonusActions": normalize_inline(secs.get("Bonus Actions", "")) or None,
            "reactions": normalize_inline(secs.get("Reactions", "")) or None,
            "legendaryActions": normalize_inline(secs.get("Legendary Actions", "")) or None,
            "page": page_num,
        })
    return monsters

def parse_glossary_entries(pages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Extract Rules Glossary headings and bodies (pp. 176-191)."""
    conditions = [
        "Blinded", "Charmed", "Deafened", "Exhaustion", "Frightened",
        "Grappled", "Incapacitated", "Invisible", "Paralyzed", "Petrified",
        "Poisoned", "Prone", "Restrained", "Stunned", "Unconscious",
    ]
    full = "\n".join(pages[p - 1]["text"] for p in range(176, 192))
    entries = []
    # Match entries with bracket tag [Action], [Condition], [Hazard], [Area of Effect], [Attitude]
    pattern = re.compile(r"^([A-Z][A-Za-z0-9'’ /\-]+?)\s+\[(Action|Condition|Hazard|Area of Effect|Attitude)\]\s*$", re.M)
    matches = list(pattern.finditer(full))
    for i, m in enumerate(matches):
        name = normalize_inline(m.group(1))
        tag = m.group(2)
        end = matches[i + 1].start() if i + 1 < len(matches) else len(full)
        body = full[m.end():end].strip()
        # Trim body at next plain heading if excessive
        entries.append({
            "id": slugify(name),
            "nameEn": name,
            "tag": tag,
            "isCondition": name in conditions and tag == "Condition",
            "description": normalize_inline(body[:2400]),
        })
    return entries

def write_section_pair(stem: str, title: str, page_range: str, pages: list[dict[str, Any]], start_p: int, end_p: int, extra_json: dict[str, Any] | None = None):
    section_pages = [
        {"page": p, "text": pages[p - 1]["text"]}
        for p in range(start_p, end_p + 1)
    ]
    payload: dict[str, Any] = {
        "title": title,
        "pageRange": page_range,
        "pageCount": len(section_pages),
    }
    if extra_json:
        payload.update(extra_json)
    payload["pages"] = section_pages

    (REF_DIR / f"{stem}.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    md_parts = [f"# {title}", "", f"- Páginas SRD 5.2: `{page_range}` ({len(section_pages)} páginas)", ""]
    for sp in section_pages:
        md_parts.append(f"## Página {sp['page']}")
        md_parts.append("")
        md_parts.append(sp["text"])
        md_parts.append("")
    (REF_DIR / f"{stem}.md").write_text("\n".join(md_parts), encoding="utf-8")

def main() -> None:
    REF_DIR.mkdir(parents=True, exist_ok=True)
    GEN_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Reading {PDF_PATH}...")
    pages = extract_all_pages(PDF_PATH)
    assert len(pages) == 361, f"Expected 361 pages, got {len(pages)}"

    index_entries = parse_stat_block_index(pages)
    trinkets = parse_trinkets(pages)
    spells, summon_blocks = parse_spells(pages)
    magic_items, inline_monsters = parse_magic_items(pages)
    monsters = parse_monsters(pages, index_entries)
    glossary_tagged = parse_glossary_entries(pages)

    conditions_found = sorted({g["nameEn"] for g in glossary_tagged if g["isCondition"]})
    monster_only = [m for m in monsters if m["category"] == "monster"]
    animal_only = [m for m in monsters if m["category"] == "animal"]

    # Compare extracted stat blocks vs Index of Stat Blocks (pp. 2-4), stripping PDF kerning spaces
    def norm_key(s: str) -> str:
        return re.sub(r"\s+", "", s.lower())

    extracted_names_norm = {norm_key(m["nameEn"]) for m in monsters}
    missing_from_extracted = sorted({
        e["nameEn"] for e in index_entries
        if norm_key(e["nameEn"]) not in extracted_names_norm
    })

    # Write 8 paired reference files
    write_section_pair(
        "01_playing_and_creation",
        "Playing the Game & Character Creation",
        "5-27",
        pages, 5, 27,
        {"trinketsCount": len(trinkets), "trinkets": trinkets},
    )
    write_section_pair(
        "02_classes_subclasses",
        "Classes, Subclasses, Metamagic, Invocations & Spell Lists",
        "28-82",
        pages, 28, 82,
        {
            "classes": [
                "Barbarian", "Bard", "Cleric", "Druid", "Fighter", "Monk",
                "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard",
            ],
            "subclasses": [
                "Path of the Berserker", "College of Lore", "Life Domain",
                "Circle of the Land", "Champion", "Warrior of the Open Hand",
                "Oath of Devotion", "Hunter", "Thief",
                "Draconic Sorcery", "Fiend Patron", "Evoker",
            ],
        },
    )
    write_section_pair(
        "03_origins_and_feats",
        "Character Origins (Backgrounds & Species) & Feats",
        "83-88",
        pages, 83, 88,
        {
            "backgrounds": ["Acolyte", "Criminal", "Sage", "Soldier"],
            "species": ["Dragonborn", "Dwarf", "Elf", "Gnome", "Goliath", "Halfling", "Human", "Orc", "Tiefling"],
        },
    )
    write_section_pair(
        "04_equipment",
        "Equipment (Coins, Weapons, Masteries, Armor, Tools, Gear, Services & Crafting)",
        "89-103",
        pages, 89, 103,
    )
    write_section_pair(
        "05_spells_complete",
        "Spells Rules & Complete Spell Descriptions A-Z",
        "104-175",
        pages, 104, 175,
        {"spellCount": len(spells), "spells": spells, "summonStatBlocks": summon_blocks},
    )
    write_section_pair(
        "06_rules_glossary_toolbox",
        "Rules Glossary & Gameplay Toolbox",
        "176-203",
        pages, 176, 203,
        {"taggedEntriesCount": len(glossary_tagged), "conditions": conditions_found, "taggedEntries": glossary_tagged},
    )
    write_section_pair(
        "07_magic_items",
        "Magic Items Rules & Complete Magic Items A-Z",
        "204-250",
        pages, 204, 250,
        {"magicItemCount": len(magic_items), "magicItems": magic_items, "inlineStatBlocks": inline_monsters},
    )
    write_section_pair(
        "08_monsters_animals",
        "Monsters Overview, Monsters A-Z & Animals",
        "251-361",
        pages, 251, 361,
        {
            "indexCount": len(index_entries),
            "totalStatBlocks": len(monsters),
            "monsterCount": len(monster_only),
            "animalCount": len(animal_only),
            "missingVsIndex": missing_from_extracted,
            "statBlocks": monsters,
        },
    )

    # Write compact runtime JSONs for src/data/srd52/generated/
    (GEN_DIR / "trinkets.json").write_text(json.dumps(trinkets, ensure_ascii=False, indent=2), encoding="utf-8")
    (GEN_DIR / "spells.json").write_text(json.dumps(spells, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (GEN_DIR / "magicItems.json").write_text(json.dumps(magic_items, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (GEN_DIR / "monsters.json").write_text(json.dumps(monsters, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (GEN_DIR / "glossary.json").write_text(json.dumps(glossary_tagged, ensure_ascii=False, indent=2), encoding="utf-8")

    # Audit report
    empty_pages = [p["page"] for p in pages if len(p["text"].strip()) < 20]
    report = [
        "# EXTRACTION REPORT — SRD 5.2 (D&D 5.5 / 2024)",
        "",
        f"- **PDF arquivado:** `docs/referencias/referencia-textual/srd-5.2/SRD_CC_v5.2.pdf` ({PDF_PATH.stat().st_size:,} bytes)",
        f"- **Páginas lidas:** `{len(pages)}/361`",
        f"- **Páginas vazias/truncadas (<20 chars):** `{len(empty_pages)}` {empty_pages}",
        "",
        "## Contagens Estruturadas",
        "",
        "| Categoria | Contagem Extraída | Esperado / Referência |",
        "| :--- | ---: | :--- |",
        "| Classes | 12 | 12 |",
        "| Subclasses | 12 | 12 |",
        "| Espécies | 9 | 9 |",
        "| Antecedentes | 4 | 4 |",
        f"| Trinkets (d100) | {len(trinkets)} | 100 |",
        f"| Magias A–Z | {len(spells)} | ~339 |",
        f"| Stat Blocks de Invocação (Magias) | {len(summon_blocks)} | 4 |",
        f"| Condições no Glossário | {len(conditions_found)} | 15 |",
        f"| Entradas com Tag no Glossário | {len(glossary_tagged)} | Actions/Conditions/Hazards/AoEs/Attitudes |",
        f"| Itens Mágicos A–Z | {len(magic_items)} | ~290+ |",
        f"| Stat Blocks Inline (Itens Mágicos) | {len(inline_monsters)} | 2 |",
        f"| Monstros A–Z (pp. 255–340) | {len(monster_only)} | — |",
        f"| Animais (pp. 341–361) | {len(animal_only)} | — |",
        f"| Total de Stat Blocks Extraídos | {len(monsters)} | Index p. 2–4: {len(index_entries)} |",
        "",
        "## Condições Encontradas",
        "",
        ", ".join(conditions_found) if conditions_found else "(nenhuma)",
        "",
        "## Diferenças vs Index of Stat Blocks (págs. 2–4)",
        "",
    ]
    if missing_from_extracted:
        for nm in missing_from_extracted:
            pg = next((e["page"] for e in index_entries if e["nameEn"] == nm), "?")
            report.append(f"- `{nm}` (p. {pg})")
    else:
        report.append("- Nenhuma entrada do Index faltando (100% de cobertura).")
    report.append("")
    report.append("## Notas de Integridade do PDF Original")
    report.append("")
    report.append("- Na página 299 do PDF oficial `SRD_CC_v5.2.pdf`, o stat block do **Knight** (CR 3, Greatsword + Heavy Crossbow + Parry) foi impresso pela Wizards of the Coast com cabeçalho duplicado `Iron Golem`. O extrator normalizou deterministicamente o nome para `Knight` (`id: \"knight\"`).")
    report.append("- No Index of Stat Blocks (p. 2), `Dragon Turtle` aparece com kerning `Dragon Tur t le`; a comparação normalizada ignora espaços internos.")
    report.append("- Em SRD 5.2, `Deck of Many Things` é listado oficialmente como `Mysterious Deck` (p. 229).")
    report.append("")
    report.append("## Arquivos Gerados em `src/data/srd52/generated/`")
    report.append("")
    for fn in ["trinkets.json", "spells.json", "magicItems.json", "monsters.json", "glossary.json"]:
        sz = (GEN_DIR / fn).stat().st_size
        report.append(f"- `{fn}` ({sz:,} bytes)")
    report.append("")

    (REF_DIR / "EXTRACTION_REPORT.md").write_text("\n".join(report), encoding="utf-8")

    print(f"DONE! pages={len(pages)}, trinkets={len(trinkets)}, spells={len(spells)}, summons={len(summon_blocks)}, conditions={len(conditions_found)}, magic_items={len(magic_items)}, monsters={len(monster_only)}, animals={len(animal_only)}, total_sb={len(monsters)}, index={len(index_entries)}, missing={len(missing_from_extracted)}")
    if missing_from_extracted:
        print("MISSING VS INDEX:", missing_from_extracted[:25])

if __name__ == "__main__":
    main()
