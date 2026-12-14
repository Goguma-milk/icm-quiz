"""Extract all 2021-2025 ICM exam questions and images into raw_extracted.json."""
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(__file__).resolve().parents[1]
IMG_DIR = OUT_DIR / "images"
SCRIPTS_DIR = Path(__file__).resolve().parent


def ensure_dir(path: Path):
    path.mkdir(parents=True, exist_ok=True)


def extract_page_text_with_gaps(page) -> str:
    """Reconstruct missing spaces in PDF text using glyph x-coordinate gaps."""
    rd = page.get_text("rawdict")
    lines_out = []
    for block in rd.get("blocks", []):
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            parts = []
            prev_x1 = None
            prev_size = None
            for span in line.get("spans", []):
                size = span.get("size", 12.0) or 12.0
                for ch in span.get("chars", []):
                    c = ch["c"]
                    x0, _, x1, _ = ch["bbox"]
                    if prev_x1 is not None and c != " ":
                        gap = x0 - prev_x1
                        thresh = max(1.8, min(size, prev_size or size) * 0.15)
                        if gap > thresh and (not parts or parts[-1] != " "):
                            parts.append(" ")
                    parts.append(c)
                    prev_x1 = x1
                    prev_size = size
            line_str = "".join(parts).strip()
            if line_str:
                lines_out.append(line_str)
    return "\n".join(lines_out)


def save_pdf_image(doc, xref: int, out_path: Path) -> str | None:
    """Save embedded PDF image xref to disk; returns relative path from icm-quiz/."""
    try:
        img = doc.extract_image(xref)
    except Exception:
        return None
    if not img or not img.get("image"):
        return None
    w, h = img.get("width", 0), img.get("height", 0)
    if min(w, h) <= 12 or max(w, h) <= 30:
        return None
    ext = img.get("ext", "png")
    if ext == "jpeg":
        ext = "jpg"
    final_path = out_path.with_suffix(f".{ext}")
    ensure_dir(final_path.parent)
    final_path.write_bytes(img["image"])
    return final_path.relative_to(OUT_DIR).as_posix()


def parse_choices_from_lines(lines: list[str]):
    """Split stem lines and numbered choices (1..5) from text lines."""
    stem_lines = []
    choices = []
    current_choice = None
    in_choices = False

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            continue
        if re.match(r"^하나\s*(?:이상)?[을를]?\s*선택하세요\.?$", line):
            in_choices = True
            continue
        m = re.match(r"^([1-5])\s*[\.\)]\s*(.*)$", line)
        if m:
            num = int(m.group(1))
            rest = m.group(2).strip()
            expected_num = (len(choices) + 1) if current_choice is None else (len(choices) + 2)
            if num == expected_num:
                in_choices = True
                if current_choice is not None:
                    choices.append(current_choice.strip())
                current_choice = rest
                continue
        m_bare = re.match(r"^([1-5])[\.\)]?$", line)
        if m_bare and in_choices:
            num = int(m_bare.group(1))
            expected_num = (len(choices) + 1) if current_choice is None else (len(choices) + 2)
            if num == expected_num:
                if current_choice is not None:
                    choices.append(current_choice.strip())
                current_choice = ""
                continue

        if current_choice is not None:
            current_choice = (current_choice + " " + line).strip()
        else:
            stem_lines.append(line)

    if current_choice is not None:
        choices.append(current_choice.strip())

    return "\n".join(stem_lines).strip(), choices


def strip_2021_2024_template_placeholder(text: str) -> str:
    """Remove leftover template slide placeholder text ('4. 뇌의 MRI나 CT...')."""
    compact = text.replace(" ", "")
    if "뇌의MRI나CT" not in compact and "신호강도의기준이되는조직" not in compact:
        return text
    lines = text.splitlines()
    cleaned = []
    skip_q_block = False
    for line in lines:
        s = line.strip()
        sc = s.replace(" ", "")
        if re.match(r"^4\.뇌의MRI", sc):
            skip_q_block = True
            continue
        if skip_q_block:
            if re.match(r"^[1-5]\)(지방|백색질|회백질|근육|뇌척수액)", sc) or "000" in sc or sc == "(1/3)":
                if "000" in sc or sc == "(1/3)":
                    skip_q_block = False
                continue
            else:
                skip_q_block = False
        if re.match(r"^답:x번", sc) or "신호강도의기준이되는조직은" in sc or "000교수님강의록" in sc or "000교수님" in sc:
            continue
        cleaned.append(line)
    return "\n".join(cleaned).strip()


def extract_slide_pdf(pdf_path: Path, year: int):
    """Extract 2021 or 2024 slide-style PDF."""
    doc = pymupdf.open(pdf_path)
    pages_data = []
    for pi, page in enumerate(doc):
        raw_text = extract_page_text_with_gaps(page)
        text = strip_2021_2024_template_placeholder(raw_text)
        if not text and "뇌의MRI" in raw_text.replace(" ", ""):
            for line in raw_text.splitlines():
                if "교수님" in line and "000" not in line:
                    text = line.strip()
        m_frac = re.search(r"\((\d+)/(\d+)\)", text)
        if not m_frac:
            m_frac = re.search(r"\((\d+)/(\d+)\)", raw_text)
        frac = (int(m_frac.group(1)), int(m_frac.group(2))) if m_frac else None

        imgs = []
        seen_xrefs = set()
        for info in page.get_image_info(xrefs=True):
            xref = info["xref"]
            if xref in seen_xrefs:
                continue
            if min(info["width"], info["height"]) <= 15 or max(info["width"], info["height"]) <= 30:
                continue
            seen_xrefs.add(xref)
            imgs.append(xref)

        pages_data.append({
            "page": pi + 1,
            "text": text,
            "raw_text": raw_text,
            "frac": frac,
            "xrefs": imgs,
        })

    groups = []
    cur = []
    for pd in pages_data:
        t = pd["text"].strip()
        frac = pd["frac"]
        prev_pd = cur[-1] if cur else None

        starts_new = False
        if not cur:
            starts_new = True
        elif frac is not None:
            if frac[0] == 1:
                if prev_pd and prev_pd["frac"] and prev_pd["frac"][0] == 1:
                    m_prev = re.search(r"(?m)^(\d+)\.", prev_pd["text"])
                    m_curr = re.search(r"(?m)^(\d+)\.", t)
                    if m_prev and m_curr and m_prev.group(1) == m_curr.group(1):
                        starts_new = False
                    else:
                        starts_new = True
                else:
                    starts_new = True
            else:
                starts_new = False
        else:
            prev_is_ans_or_slide = bool(
                prev_pd and (
                    re.search(r"(?m)^(?:정답|답)\s*[:\)]", prev_pd["text"])
                    or "강의록" in prev_pd["text"]
                    or re.search(r"교수님-|\d+\s*p\b", prev_pd["text"], re.I)
                    or (prev_pd["frac"] and prev_pd["frac"][0] >= 2)
                )
            )
            # Check if this is purely a lecture slide reference page (no question number, no choices)
            has_choices = bool(re.search(r"(?m)^1\s*[\.\)]", t))
            is_slide_ref_only = (
                not has_choices
                and pd["xrefs"]
                and (
                    re.search(r"강의록|접근과\s*실습|p\.\s*\d+|\d+\s*p\b|\d+p,", t, re.I)
                    or ("교수님-" in t)
                    or len(t) < 100
                )
            )
            has_qnum = bool(re.search(r"(?m)^\d+\s*[\.번]", t)) and not is_slide_ref_only
            if prev_is_ans_or_slide and not is_slide_ref_only and not re.match(r"^(?:정답|답)\s*[:\)]", t):
                if has_qnum or re.match(r"^.+교수님", t):
                    starts_new = True

        if starts_new and cur:
            groups.append(cur)
            cur = []
        cur.append(pd)
    if cur:
        groups.append(cur)

    questions = []
    for gi, grp in enumerate(groups, 1):
        stem_pages = []
        exp_pages = []
        in_exp = False
        for idx, pd in enumerate(grp):
            t = pd["text"]
            is_ans_page = bool(re.search(r"(?m)^(?:정답|답)\s*[:\)]|답은\s*\d+", t))
            if not in_exp and idx > 0 and (is_ans_page or (pd["frac"] and pd["frac"][0] >= 2)):
                in_exp = True
            if in_exp:
                exp_pages.append(pd)
            else:
                stem_pages.append(pd)

        stem_raw = "\n".join(p["text"] for p in stem_pages)
        exp_raw = "\n".join(p["text"] for p in exp_pages)

        stem_clean = re.sub(r"\(\d+/\d+\)", "", stem_raw).strip()
        exp_clean = re.sub(r"\(\d+/\d+\)", "", exp_raw).strip()
        exp_clean = re.sub(r"\(강의록\s*사진\)", "", exp_clean).strip()

        prof = ""
        prof_lines = []
        stem_body_lines = []
        for line in stem_clean.splitlines():
            s = line.strip()
            if not s:
                continue
            if re.match(r"^.{1,30}교수님(?:\s*->\s*.+교수님|\s*→\s*.+교수님)?$", s) or re.match(r"^황성욱$", s):
                prof_lines.append(s)
                continue
            stem_body_lines.append(s)
        if prof_lines:
            last_p = prof_lines[-1]
            if "->" in last_p or "→" in last_p:
                last_p = re.split(r"->|→", last_p)[-1].strip()
            prof = re.sub(r"\s*교수님.*", "", last_p).strip()
        if not prof:
            m_prof = re.search(r"([가-힣]{2,4})\s*교수님", stem_clean + "\n" + exp_clean)
            if m_prof:
                prof = m_prof.group(1)

        q_num = gi
        if stem_body_lines:
            m_q = re.match(r"^(\d+)\s*(?:번\.?|\.)\s*(.*)", stem_body_lines[0])
            if m_q:
                q_num = int(m_q.group(1))
                rest = m_q.group(2).strip()
                if rest:
                    stem_body_lines[0] = rest
                else:
                    stem_body_lines = stem_body_lines[1:]
        stem_text, choice_texts = parse_choices_from_lines(stem_body_lines)

        answers = []
        no_answer = False
        no_answer_reason = ""
        multi_select = False

        m_ans_line = re.search(r"(?m)^(?:정답|답)\s*[:\)]\s*(.*)$", exp_clean)
        if not m_ans_line:
            m_ans_line = re.search(r"답은\s*([^\n]+)", exp_clean)

        ans_str = m_ans_line.group(1).strip() if m_ans_line else ""
        if not ans_str or ans_str in ["번", "없음", "x번", "X"] or "영상" in ans_str or "복원" in ans_str:
            if (
                any(k in exp_clean for k in ["영상", "답을 낼 수 없", "풀이할 수 없", "풀이를 할 수", "답: 없음"])
                or re.search(r"(?m)^(?:정답|답)\s*:\s*$", exp_clean)
            ):
                no_answer = True
                no_answer_reason = "영상 자료 또는 복원 정보 부족으로 정답 미확정"

        if not no_answer and ans_str:
            m_multi = re.match(r"^([1-5](?:\s*[,/·&]\s*[1-5])+)\s*번?", ans_str)
            if m_multi:
                nums = [int(x) for x in re.findall(r"[1-5]", m_multi.group(1))]
                answers = [n - 1 for n in nums]
                multi_select = len(answers) > 1
            else:
                m_single = re.match(r"^([1-5])(?:\s*번|\s*[\.\)]|\s|$)", ans_str)
                if m_single:
                    answers = [int(m_single.group(1)) - 1]
                elif choice_texts:
                    ans_compact = ans_str.replace(" ", "")
                    for ci, ct in enumerate(choice_texts):
                        ct_compact = ct.replace(" ", "")
                        if ct_compact and (ct_compact in ans_compact or ans_compact in ct_compact):
                            answers.append(ci)

        if year == 2024 and q_num == 35:
            answers = [1]

        q_imgs = []
        seen_q_xref = set()
        for p in stem_pages:
            for k, xref in enumerate(p["xrefs"]):
                if xref in seen_q_xref:
                    continue
                seen_q_xref.add(xref)
                rel = save_pdf_image(doc, xref, IMG_DIR / str(year) / f"q{gi:02d}_p{p['page']}_i{k+1}")
                if rel:
                    q_imgs.append(rel)

        exp_imgs = []
        seen_e_xref = set()
        for p in exp_pages:
            for k, xref in enumerate(p["xrefs"]):
                if xref in seen_e_xref or xref in seen_q_xref:
                    continue
                seen_e_xref.add(xref)
                rel = save_pdf_image(doc, xref, IMG_DIR / str(year) / f"q{gi:02d}_exp_p{p['page']}_i{k+1}")
                if rel:
                    exp_imgs.append(rel)

        if "모두 고르" in stem_text or "모두고르" in stem_text or len(answers) > 1:
            multi_select = True

        tags = []
        if no_answer:
            tags.append("영상누락/정답없음")
        if multi_select:
            tags.append("복수정답")

        p_start, p_end = grp[0]["page"], grp[-1]["page"]
        questions.append({
            "id": f"{year}-{gi:02d}",
            "year": year,
            "number": q_num,
            "seq": gi,
            "professor": prof,
            "question": stem_text,
            "questionImages": q_imgs,
            "choices": [{"text": c, "image": None} for c in choice_texts],
            "answers": answers,
            "multiSelect": multi_select,
            "noAnswer": no_answer,
            "noAnswerReason": no_answer_reason,
            "explanation": exp_clean,
            "explanationImages": exp_imgs,
            "isAiGenerated": False,
            "tags": tags,
            "sourceRef": f"{pdf_path.name} (p.{p_start}-{p_end})",
            "_needs_image_ocr": (not stem_text or len(choice_texts) < 2) and len(q_imgs) > 0,
        })

    return questions


def clean_iclass_text(s: str) -> str:
    s = s.replace('#."', "#. ")
    s = s.replace('"', " ")
    s = re.sub(r"#(?!\.)", " ", s)
    s = re.sub(r"[ ]{2,}", " ", s)
    return s.strip()


def extract_iclass_pdf(pdf_path: Path, year: int):
    """Extract 2022 or 2023 I-Class quiz review PDF."""
    doc = pymupdf.open(pdf_path)

    if year == 2022:
        checked_xrefs = {14, 219}
        unchecked_xrefs = {13, 218}
    else:
        checked_xrefs = {17, 209}
        unchecked_xrefs = {16, 208}

    anchors = []
    meta_lines = []
    stream_items = []

    for pi, page in enumerate(doc):
        # Collect light-blue box y-bands (including thin border lines when tall boxes split)
        blue_ybands = []
        for d in page.get_drawings():
            fill = d.get("fill")
            r = d["rect"]
            if fill and abs(fill[0] - 0.74) < 0.05 and abs(fill[1] - 0.91) < 0.05:
                if r.x0 < 280 and (r.y1 - r.y0) > 5:
                    blue_ybands.append((r.y0 - 4, r.y1 + 4))

        rd = page.get_text("dict")
        for b in rd.get("blocks", []):
            if b.get("type") != 0:
                continue
            bx0, by0, bx1, by1 = b["bbox"]
            if bx0 < 190:
                continue
            block_lines = []
            for l in b.get("lines", []):
                txt = "".join(s["text"] for s in l["spans"])
                cleaned = clean_iclass_text(txt)
                if not cleaned:
                    continue
                if any(k in cleaned for k in ["https://learn.inha.ac.kr", "인하대학교 I-Class", "Page "]):
                    continue
                if re.match(r"^\d{4}/\d{2}/\d{2}\s+\d+:\d+\s+[AP]M", cleaned):
                    continue
                if pi == 0 and by0 < 185:
                    continue
                block_lines.append((l["bbox"], cleaned))

            if not block_lines:
                continue

            if 190 <= bx0 < 265:
                for (lx0, ly0, lx1, ly1), cleaned in block_lines:
                    meta_lines.append((pi, ly0, cleaned))
            elif bx0 >= 265:
                for (lx0, ly0, lx1, ly1), cleaned in block_lines:
                    yc = (ly0 + ly1) / 2
                    in_blue = any(y0 <= yc <= y1 for y0, y1 in blue_ybands)
                    stream_items.append({
                        "type": "line",
                        "page": pi,
                        "y": yc,
                        "y0": ly0,
                        "x0": lx0,
                        "text": cleaned,
                        "in_blue": in_blue,
                    })

        for info in page.get_image_info(xrefs=True):
            xref = info["xref"]
            x0, y0, x1, y1 = info["bbox"]
            if x0 < 265:
                continue
            w, h = info["width"], info["height"]
            yc = (y0 + y1) / 2
            in_blue = any(by0 <= yc <= by1 for by0, by1 in blue_ybands)
            if max(w, h) <= 30 or xref in checked_xrefs or xref in unchecked_xrefs:
                if xref in checked_xrefs or xref in unchecked_xrefs:
                    stream_items.append({
                        "type": "icon",
                        "page": pi,
                        "y": yc,
                        "checked": xref in checked_xrefs,
                        "is_checkbox": xref in {218, 219, 208, 209},
                        "in_blue": in_blue,
                    })
            else:
                stream_items.append({
                    "type": "image",
                    "page": pi,
                    "y": yc,
                    "y0": y0,
                    "y1": y1,
                    "xref": xref,
                    "in_blue": in_blue,
                })

    # Group meta_lines by 문제 N anchors (each anchor's status/score lines lie within dy <= 60 below it)
    meta_lines.sort(key=lambda x: (x[0], x[1]))
    for idx, (pi, y0, txt) in enumerate(meta_lines):
        m_q = re.match(r"^문제\s*(\d+)$", txt)
        if m_q:
            q_num = int(m_q.group(1))
            nearby = [
                t2 for (p2, y2, t2) in meta_lines[idx : idx + 6]
                if p2 == pi and 0 <= y2 - y0 <= 65 and (y2 == y0 or not re.match(r"^문제\s*\d+$", t2))
            ]
            full_meta = "\n".join(nearby)
            is_wrong = ("틀림" in full_meta) or ("0.00 점" in full_meta) or ("0.00점" in full_meta)
            is_partial = "부분" in full_meta
            anchors.append({
                "page": pi,
                "y0": y0 - 4.0,
                "q_num": q_num,
                "is_wrong": is_wrong,
                "is_partial": is_partial,
                "meta_text": full_meta,
            })

    anchors.sort(key=lambda a: (a["page"], a["y0"]))
    stream_items.sort(key=lambda it: (it["page"], it["y"]))

    questions = []
    for ai, anc in enumerate(anchors):
        next_anc = anchors[ai + 1] if ai + 1 < len(anchors) else None
        q_items = []
        for it in stream_items:
            pos = (it["page"], it["y"])
            if pos < (anc["page"], anc["y0"]):
                continue
            if next_anc and pos >= (next_anc["page"], next_anc["y0"]):
                continue
            q_items.append(it)

        blue_lines = [it for it in q_items if it["type"] == "line" and it["in_blue"]]
        exp_lines = [it for it in q_items if it["type"] == "line" and not it["in_blue"]]
        icons = [it for it in q_items if it["type"] == "icon" and it["in_blue"]]
        images = [it for it in q_items if it["type"] == "image"]

        stem_lines = []
        choices = []
        in_choices = False
        multi_select = False
        cur_choice = None

        for it in blue_lines:
            line = it["text"]
            if re.match(r"^하나\s*(?:이상)?[을를]?\s*선택하세요\.?$", line):
                in_choices = True
                if "이상" in line:
                    multi_select = True
                continue

            m = re.match(r"^([1-5])\.\s*(.*)$", line)
            if m:
                num = int(m.group(1))
                rest = m.group(2).strip()
                expected_num = (len(choices) + 1) if cur_choice is None else (len(choices) + 2)
                if num == expected_num:
                    if cur_choice is not None:
                        choices.append(cur_choice)
                    in_choices = True
                    cur_choice = {
                        "text": rest,
                        "page": it["page"],
                        "y0": it["y0"],
                        "y1": it["y0"] + 12,
                        "image": None,
                    }
                    continue

            if cur_choice is not None:
                cur_choice["text"] = (cur_choice["text"] + " " + line).strip()
                if it["page"] == cur_choice["page"]:
                    cur_choice["y1"] = max(cur_choice["y1"], it["y0"] + 12)
            else:
                stem_lines.append(line)

        if cur_choice is not None:
            choices.append(cur_choice)

        q_imgs = []
        exp_imgs = []
        blue_imgs = [im for im in images if im["in_blue"]]
        non_blue_imgs = [im for im in images if not im["in_blue"]]
        seen_xref = set()

        # Process question/choice images FIRST so duplicate answer thumbnails in explanation never hide choice 1's image
        if choices and all(not ch["text"] for ch in choices) and len(blue_imgs) == len(choices):
            for ci, im in enumerate(blue_imgs):
                xref = im["xref"]
                if xref in seen_xref:
                    continue
                seen_xref.add(xref)
                rel = save_pdf_image(doc, xref, IMG_DIR / str(year) / f"q{anc['q_num']:02d}_i{ci+1}")
                if rel:
                    choices[ci]["image"] = rel
        else:
            for k, im in enumerate(blue_imgs):
                xref = im["xref"]
                matched_ci = None
                if choices:
                    for ci, ch in enumerate(choices):
                        next_y0 = choices[ci + 1]["y0"] if ci + 1 < len(choices) and choices[ci + 1]["page"] == ch["page"] else 9999
                        if im["page"] == ch["page"] and ch["y0"] - 10 <= im["y"] < next_y0 - 2:
                            if not ch["text"] or len(ch["text"]) <= 4:
                                matched_ci = ci
                                break
                if xref in seen_xref:
                    continue
                seen_xref.add(xref)
                rel = save_pdf_image(doc, xref, IMG_DIR / str(year) / f"q{anc['q_num']:02d}_i{k+1}")
                if rel:
                    if matched_ci is not None:
                        choices[matched_ci]["image"] = rel
                    else:
                        q_imgs.append(rel)

        for k, im in enumerate(non_blue_imgs):
            xref = im["xref"]
            if xref not in seen_xref:
                seen_xref.add(xref)
                rel = save_pdf_image(doc, xref, IMG_DIR / str(year) / f"q{anc['q_num']:02d}_exp_i{k+1}")
                if rel:
                    exp_imgs.append(rel)

        checked_indices = []
        for ic in icons:
            if ic["checked"]:
                best_ci = None
                best_dist = 999
                for ci, ch in enumerate(choices):
                    if ch["page"] == ic["page"]:
                        dist = abs(ic["y"] - (ch["y0"] + 5))
                        if dist < best_dist:
                            best_dist = dist
                            best_ci = ci
                if best_ci is not None and best_ci not in checked_indices:
                    checked_indices.append(best_ci)

        exp_clean_lines = []
        explicit_ans_text = ""
        for it in exp_lines:
            line = it["text"]
            if line in ["답이 맞습니다.", "답이 틀립니다."]:
                continue
            if line.startswith("정답 :"):
                explicit_ans_text = line[len("정답 :"):].strip()
                continue
            if explicit_ans_text:
                explicit_ans_text += " " + line
                continue
            exp_clean_lines.append(line)

        exp_text = "\n".join(exp_clean_lines).strip()

        answers = []
        if year == 2023:
            if not anc["is_wrong"] and not anc["is_partial"] and checked_indices:
                answers = checked_indices
            elif explicit_ans_text:
                exp_compact = explicit_ans_text.replace(" ", "")
                for ci, ch in enumerate(choices):
                    c_compact = ch["text"].replace(" ", "")
                    if c_compact and c_compact == exp_compact:
                        answers = [ci]
                        break
                if not answers:
                    for ci, ch in enumerate(choices):
                        c_compact = ch["text"].replace(" ", "")
                        if c_compact and c_compact in exp_compact:
                            answers.append(ci)
            if not answers and not anc["is_wrong"]:
                answers = checked_indices
        else:
            if not anc["is_wrong"] and not anc["is_partial"]:
                answers = checked_indices

        if len(answers) > 1:
            multi_select = True
        tags = []
        if multi_select:
            tags.append("복수정답")

        questions.append({
            "id": f"{year}-{anc['q_num']:02d}",
            "year": year,
            "number": anc["q_num"],
            "seq": anc["q_num"],
            "professor": "",
            "question": "\n".join(stem_lines).strip(),
            "questionImages": q_imgs,
            "choices": [{"text": ch["text"], "image": ch["image"]} for ch in choices],
            "answers": answers,
            "multiSelect": multi_select,
            "noAnswer": False,
            "noAnswerReason": "",
            "explanation": exp_text,
            "explanationImages": exp_imgs,
            "isAiGenerated": False,
            "tags": tags,
            "sourceRef": f"{pdf_path.name} (p.{anc['page']+1})",
            "_is_wrong_in_pdf": anc["is_wrong"],
            "_is_partial_in_pdf": anc["is_partial"],
            "_checked_in_pdf": checked_indices,
            "_explicit_ans_2023": explicit_ans_text,
        })

    return questions


def extract_2025_docx(docx_path: Path):
    """Extract 2025 restoration DOCX with exact image-to-question/choice mapping."""
    with zipfile.ZipFile(docx_path) as z:
        doc_xml = z.read("word/document.xml")
        rels_xml = z.read("word/_rels/document.xml.rels")
        rels = {r.attrib["Id"]: r.attrib["Target"] for r in ET.fromstring(rels_xml)}

        media_map = {}
        dest_2025 = IMG_DIR / "2025"
        ensure_dir(dest_2025)
        for target in set(rels.values()):
            if target.startswith("media/"):
                zip_member = "word/" + target
                fname = Path(target).name
                (dest_2025 / fname).write_bytes(z.read(zip_member))
                media_map[target] = f"images/2025/{fname}"

    ns = {
        "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
        "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
        "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    }
    root = ET.fromstring(doc_xml)
    paras = root.findall(".//w:body/w:p", ns)

    items = []
    for idx, p in enumerate(paras):
        txt = "".join(t.text or "" for t in p.findall(".//w:t", ns))
        txt = txt.replace("\u200b", "").strip()
        imgs = []
        for b in p.findall(".//a:blip", ns):
            rid = b.attrib.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed", "")
            target = rels.get(rid, "")
            if target in media_map:
                imgs.append(media_map[target])
        if txt or imgs:
            items.append((idx, txt, imgs))

    start_idx = 0
    for i, (_, txt, _) in enumerate(items):
        if txt.startswith("-----"):
            start_idx = i + 1
            break

    questions_raw = []
    cur = None
    expected_q = 1
    seen_choices_in_cur = 0
    in_choices_cur = False
    shared_video_note = ""

    for p_idx, txt, imgs in items[start_idx:]:
        # Shared header like "57~62. [김원형] 다음 동영상을 보고 아래 물음에 답하시오."
        if re.match(r"^57~62\.", txt):
            shared_video_note = txt
            continue

        m_q = re.match(r"^(\d{1,2})(?:\.|\s+(?=다음의\s*수혈))\s*(.*)$", txt)
        is_new_q = False
        if m_q:
            num = int(m_q.group(1))
            rest = m_q.group(2).strip()
            has_prof_tag = rest.startswith("[")
            if num == 1 and cur is None:
                is_new_q = True
            elif num == expected_q:
                if num > 5 or has_prof_tag or seen_choices_in_cur >= 5 or not in_choices_cur:
                    is_new_q = True
            elif num > expected_q and num <= expected_q + 2 and num > 5:
                is_new_q = True

        if is_new_q:
            if cur:
                questions_raw.append(cur)
            q_n = int(m_q.group(1))
            cur = {"number": q_n, "entries": [(txt, imgs)]}
            expected_q = q_n + 1
            seen_choices_in_cur = 0
            in_choices_cur = False
        elif cur is not None:
            cur["entries"].append((txt, imgs))
            if re.match(r"^하나\s*(?:이상)?[을를]?\s*선택하세요\.?$", txt):
                in_choices_cur = True
            elif re.match(r"^([1-5])\s*[\.\),]\s*", txt):
                c_n = int(re.match(r"^([1-5])", txt).group(1))
                if c_n == seen_choices_in_cur + 1:
                    in_choices_cur = True
                    seen_choices_in_cur = c_n

    if cur:
        questions_raw.append(cur)

    questions = []
    for q in questions_raw:
        q_num = q["number"]
        stem_lines = []
        q_imgs = []
        choices = []
        orphan_choice_imgs = []
        in_choices = False
        prof = ""

        for ei, (txt, imgs) in enumerate(q["entries"]):
            if ei == 0:
                txt = re.sub(r"^\d{1,2}(?:\.|\s+(?=다음의\s*수혈))\s*", "", txt).strip()
                m_p = re.match(r"^\[([가-힣]{2,4})\]\s*(.*)$", txt)
                if m_p:
                    prof = m_p.group(1)
                    txt = m_p.group(2).strip()

            if re.match(r"^하나\s*(?:이상)?[을를]?\s*선택하세요\.?$", txt):
                in_choices = True
                continue

            # Match numbered choice (including "1, 0" typo in Q57)
            m_c = re.match(r"^([1-5])(?:\s*[\.\)]|,\s*(?=\d))\s*(.*)$", txt)
            if m_c and int(m_c.group(1)) == len(choices) + 1:
                in_choices = True
                choices.append({"text": m_c.group(2).strip(), "image": None})
                if imgs:
                    choices[-1]["image"] = imgs[0]
                continue

            if imgs and not txt:
                if choices:
                    if choices[-1]["image"] is None:
                        choices[-1]["image"] = imgs[0]
                    else:
                        orphan_choice_imgs.extend(imgs)
                elif in_choices:
                    orphan_choice_imgs.extend(imgs)
                else:
                    q_imgs.extend(imgs)
                continue

            if txt:
                if choices:
                    choices[-1]["text"] = (choices[-1]["text"] + " " + txt).strip()
                else:
                    stem_lines.append(txt)
            if imgs:
                q_imgs.extend(imgs)

        # Case 1: 5 image-only choices (Q67)
        if not choices and len(orphan_choice_imgs) == 5:
            choices = [{"text": "", "image": im} for im in orphan_choice_imgs]
            orphan_choice_imgs = []
        elif orphan_choice_imgs:
            q_imgs.extend(orphan_choice_imgs)

        # Case 2: Unnumbered 5-choice questions (Q5, Q30, Q33, Q34, Q35, Q58, Q61, Q62, Q64)
        if not choices and len(stem_lines) >= 6:
            choices = [{"text": line, "image": None} for line in stem_lines[-5:]]
            stem_lines = stem_lines[:-5]

        # Attach 57~62 shared note
        if 57 <= q_num <= 62:
            if not prof:
                prof = "김원형"
            stem_lines.insert(0, "[공통] 다음 동영상을 보고 아래 물음에 답하시오.")

        stem_text = "\n".join(stem_lines).strip()
        no_answer = 57 <= q_num <= 62
        no_answer_reason = "원본 복원 자료에 K-MMSE-2 동영상 내용이 누락되어 정답을 확정할 수 없습니다." if no_answer else ""
        multi_select = "모두 고르" in stem_text

        tags = ["AI 추정"] if not no_answer else ["영상누락/정답없음"]
        if multi_select:
            tags.append("복수정답")

        questions.append({
            "id": f"2025-{q_num:02d}",
            "year": 2025,
            "number": q_num,
            "seq": q_num,
            "professor": prof,
            "question": stem_text,
            "questionImages": q_imgs,
            "choices": choices,
            "answers": [],
            "multiSelect": multi_select,
            "noAnswer": no_answer,
            "noAnswerReason": no_answer_reason,
            "explanation": "",
            "explanationImages": [],
            "isAiGenerated": not no_answer,
            "tags": tags,
            "sourceRef": f"{docx_path.name} (#{q_num})",
        })

    return questions


def main():
    ensure_dir(IMG_DIR)
    q21 = extract_slide_pdf(ROOT / "2. 족보" / "2021 ICM 족보 풀이.pdf", 2021)
    q22 = extract_iclass_pdf(ROOT / "2. 족보" / "2022 임상의학입문 원본.pdf", 2022)
    q23 = extract_iclass_pdf(ROOT / "2. 족보" / "2023 ICM 필기 원본.pdf", 2023)
    q24 = extract_slide_pdf(ROOT / "2. 족보" / "2024 임상의학입문 족보 풀이.pdf", 2024)
    q25 = extract_2025_docx(ROOT / "2. 족보" / "2025 임상의학입문 문제 복원.docx")

    all_q = q21 + q22 + q23 + q24 + q25
    out_file = SCRIPTS_DIR / "raw_extracted.json"
    out_file.write_text(json.dumps(all_q, ensure_ascii=False, indent=2), encoding="utf-8")

    print("=== EXTRACTION SUMMARY ===")
    for yr, qs in [(2021, q21), (2022, q22), (2023, q23), (2024, q24), (2025, q25)]:
        no_ch = [q["id"] for q in qs if len(q["choices"]) != 5]
        no_ans = [q["id"] for q in qs if not q["answers"] and not q["noAnswer"]]
        img_ocr = [q["id"] for q in qs if q.get("_needs_image_ocr")]
        print(f"Year {yr}: total={len(qs)}, !=5 choices={no_ch}, missing_ans={no_ans}, needs_img_ocr={img_ocr}")


if __name__ == "__main__":
    main()
