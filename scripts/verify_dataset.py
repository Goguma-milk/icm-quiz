"""Comprehensive dataset, image, and web-app consistency audit."""
import json
import re
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = APP_DIR / "data"


def load_js_var(path: Path, prefix: str):
    txt = path.read_text(encoding="utf-8")
    assert txt.startswith(prefix), f"{path.name} missing prefix {prefix}"
    # Strip leading assignment and trailing semicolon
    body = txt[len(prefix):].strip()
    if body.endswith(";"):
        body = body[:-1].strip()
    return json.loads(body)


def main():
    topics = load_js_var(DATA_DIR / "topics.js", "window.ICM_TOPICS = ")
    q_text = (DATA_DIR / "questions.js").read_text(encoding="utf-8")
    m = re.match(
        r"^window\.ICM_QUESTIONS\s*=\s*(\[.*\]);\s*window\.ICM_CLUSTERS\s*=\s*(\[.*\]);\s*$",
        q_text,
        re.S,
    )
    assert m, "questions.js format mismatch"
    questions = json.loads(m.group(1))
    clusters = json.loads(m.group(2))

    # 1. Counts per year
    by_year = {}
    for q in questions:
        by_year[q["year"]] = by_year.get(q["year"], 0) + 1
    print("Counts by year:", dict(sorted(by_year.items())), "Total:", len(questions))
    assert by_year == {2021: 81, 2022: 69, 2023: 79, 2024: 35, 2025: 74}, f"Unexpected counts: {by_year}"

    # 2. Image existence check & tiny icon check
    missing_imgs = []
    img_count = 0
    for q in questions:
        all_imgs = list(q["questionImages"]) + list(q["explanationImages"]) + [
            c["image"] for c in q["choices"] if c.get("image")
        ]
        for rel in all_imgs:
            img_count += 1
            p = APP_DIR / rel
            if not p.exists() or p.stat().st_size == 0:
                missing_imgs.append((q["id"], rel))
    assert not missing_imgs, f"Missing images: {missing_imgs}"
    print(f"All {img_count} referenced image files exist on disk.")

    # 3. Uncleaned quote/hash spacing glitches in 2022/2023
    glitches = []
    for q in questions:
        if q["year"] in (2022, 2023):
            txt = q["question"] + "\n" + "\n".join(c["text"] for c in q["choices"]) + "\n" + q["explanation"]
            if re.search(r"[가-힣a-zA-Z]\"[가-힣a-zA-Z]", txt) or re.search(r"[가-힣a-zA-Z]#[가-힣a-zA-Z]", txt):
                glitches.append(q["id"])
    assert not glitches, f"Uncleaned 2022/2023 spacing glitches: {glitches}"
    print("0 uncleaned quote/hash glitches in 2022/2023.")

    # 4. Valid answers for all gradable questions
    bad_ans = []
    for q in questions:
        if not q["noAnswer"]:
            if not q["answers"]:
                bad_ans.append((q["id"], "empty answers"))
            elif any(a < 0 or a >= len(q["choices"]) for a in q["answers"]):
                bad_ans.append((q["id"], f"out-of-range answer {q['answers']} vs {len(q['choices'])} choices"))
        if q["isAiGenerated"] and q["year"] != 2025:
            bad_ans.append((q["id"], "AI flag outside 2025"))
    assert not bad_ans, f"Invalid answers/AI flags: {bad_ans}"
    print("All gradable questions have valid in-range answers; AI flag restricted to 2025.")

    # 5. Valid topicIds, dual professors, corrected overrides, and clusters
    topic_map = {t["id"]: t for t in topics}
    cluster_map = {c["id"]: c for c in clusters}
    q_map = {q["id"]: q for q in questions}

    expected_topic_fixes = {
        "2021-37": 26, "2021-38": 26, "2022-41": 26, "2022-42": 26,
        "2023-40": 26, "2023-41": 26, "2023-43": 26, "2024-29": 26, "2025-65": 26, "2025-66": 26,
        "2022-10": 16, "2023-07": 16, "2024-14": 16, "2025-14": 16,
        "2022-45": 10, "2023-45": 10, "2023-47": 10, "2024-04": 10, "2025-46": 10,
        "2021-42": 9, "2021-44": 9, "2022-19": 9, "2023-21": 9, "2025-18": 9,
        "2021-17": 24, "2021-18": 24, "2022-58": 24, "2023-54": 24, "2024-22": 24,
        "2021-19": 13, "2021-24": 13, "2023-60": 13, "2025-28": 13,
        "2021-15": 22, "2022-17": 22, "2025-31": 22,
        "2021-49": 28, "2023-65": 28, "2025-72": 28,
        "2023-62": 30, "2025-52": 30, "2025-53": 30,
        "2023-35": 23, "2025-24": 23, "2025-26": 23,
        "2021-39": 25, "2023-70": 25, "2025-67": 25,
        "2024-27": 14,
        "2021-77": 7, "2021-78": 7, "2021-79": 7, "2024-08": 7, "2025-10": 7, "2025-11": 7, "2025-12": 7,
        "2021-12": 12, "2021-48": 27, "2022-62": 27, "2021-70": 21, "2023-32": 18,
    }
    for qid, exp_tid in expected_topic_fixes.items():
        assert q_map[qid]["topicId"] == exp_tid, f"{qid} expected topic {exp_tid}, got {q_map[qid]['topicId']}"

    assert 8 not in topic_map, "Topic 8 should be merged into Topic 7"
    assert all(q["topicId"] != 8 for q in questions), "No question should have topicId 8"

    diff_prof_counts = {}
    for q in questions:
        assert q["number"] == int(q["id"].split("-")[1]), f"Question number mismatch on {q['id']}: {q['number']}"
        assert q["topicId"] in topic_map, f"Invalid topicId {q['topicId']} on {q['id']}"
        assert q["topicId"] != 0, f"Unexpected Topic 0 item: {q['id']}"
        assert q["professor"] == topic_map[q["topicId"]]["professor"], (
            f"{q['id']} professor {q['professor']} != 2026 topic prof {topic_map[q['topicId']]['professor']}"
        )
        ep = q.get("examProfessor", "")
        assert ep and "(25)" not in ep and "교수" not in ep, f"Bad examProfessor on {q['id']}: {ep!r}"
        assert q.get("examProfessorInferred") is False, f"Bad inferred flag on {q['id']}"
        if ep != q["professor"]:
            diff_prof_counts[q["year"]] = diff_prof_counts.get(q["year"], 0) + 1
        if q["clusterId"] is not None:
            assert q["clusterId"] in cluster_map, f"Missing cluster {q['clusterId']}"
            assert q["id"] in cluster_map[q["clusterId"]]["questionIds"]

    # Targeted assertions for 2021 split, timetable updates, and overrides
    q18 = q_map["2021-18"]
    assert q18["topicId"] == 24 and q18["professor"] == "권순욱" and q18["examProfessor"] == "권순욱"
    assert q18["answers"] == [1] and "신경학적 검진" in q18["question"], f"Unexpected 2021-18: {q18}"
    for qid in ["2021-11", "2021-12"]:
        assert q_map[qid]["examProfessor"] == "김철우", f"{qid} examProfessor mismatch"
    for qid in ["2021-15", "2021-16"]:
        assert q_map[qid]["examProfessor"] == "최성환", f"{qid} examProfessor mismatch"
    for qid in ["2021-33", "2021-34", "2021-35", "2021-36"]:
        assert q_map[qid]["examProfessor"] == "신종범", f"{qid} examProfessor mismatch"
    for qid in ["2021-39", "2021-40", "2021-41"]:
        assert q_map[qid]["examProfessor"] == "이유진", f"{qid} examProfessor mismatch"
    for qid in ["2021-42", "2021-43", "2021-44", "2021-45", "2021-46", "2021-47"]:
        assert q_map[qid]["examProfessor"] == "이주영", f"{qid} examProfessor mismatch"
    for qid in ["2021-66", "2021-67"]:
        assert q_map[qid]["examProfessor"] == "최수란", f"{qid} examProfessor mismatch"

    assert q_map["2022-62"]["topicId"] == 27 and q_map["2022-62"]["professor"] == "임주한" and q_map["2022-62"]["examProfessor"] == "임주한"
    assert q_map["2023-47"]["topicId"] == 10 and q_map["2023-47"]["professor"] == "박희권" and q_map["2023-47"]["examProfessor"] == "박희권"
    assert q_map["2024-01"]["topicId"] == 4 and q_map["2024-01"]["professor"] == "조진현" and q_map["2024-01"]["examProfessor"] == "김지혜"
    assert q_map["2024-08"]["topicId"] == 7 and q_map["2024-08"]["professor"] == "장신아" and q_map["2024-08"]["examProfessor"] == "장신아"

    for qid in ["2021-40", "2021-58", "2021-65", "2021-66"]:
        assert len(q_map[qid]["choices"]) == 5 and q_map[qid]["question"].strip(), f"Override check failed on {qid}"

    for c in clusters:
        assert len(c["questionIds"]) >= 2, f"Cluster <2 items: {c['id']}"
        for qid in c["questionIds"]:
            assert qid in q_map

    # 5b. Verify 2025 topic blocks remain contiguous (no topic split across distant numbers)
    qs25 = sorted((q for q in questions if q["year"] == 2025), key=lambda x: x["number"])
    seen_2025_tids = set()
    prev_tid = None
    for q in qs25:
        if q["topicId"] != prev_tid:
            assert q["topicId"] not in seen_2025_tids, f"2025 non-contiguous topicId {q['topicId']} at {q['id']}"
            seen_2025_tids.add(q["topicId"])
            prev_tid = q["topicId"]

    # 5c. Verify cluster_overrides.json integrity & key regression groups
    co_path = APP_DIR / "scripts" / "cluster_overrides.json"
    if co_path.exists():
        co = json.loads(co_path.read_text(encoding="utf-8"))
        for grp in co.get("forceMerge", []):
            qids = grp["questionIds"]
            cids = {q_map[qid]["clusterId"] for qid in qids}
            assert len(cids) == 1 and None not in cids, f"forceMerge broken for {qids}: {cids}"
            tids = {q_map[qid]["topicId"] for qid in qids}
            assert tids == {grp["topicId"]}, f"forceMerge topic mismatch for {qids}: {tids}"
        for pair in co.get("forceSplit", []):
            if len(pair) == 2 and q_map[pair[0]]["clusterId"] is not None:
                assert q_map[pair[0]]["clusterId"] != q_map[pair[1]]["clusterId"], f"forceSplit violated: {pair}"
    assert q_map["2021-25"]["clusterId"] == q_map["2022-56"]["clusterId"] == q_map["2023-52"]["clusterId"] == q_map["2025-74"]["clusterId"]
    assert q_map["2021-26"]["clusterId"] == q_map["2022-57"]["clusterId"] == q_map["2023-53"]["clusterId"] == q_map["2025-73"]["clusterId"]

    print(f"All topicIds (0..31, #7/#8 merged), dual professors (diff counts by year={dict(sorted(diff_prof_counts.items()))}), and {len(clusters)} clusters verified.")

    # 6. Verify all DOM element IDs referenced in app.js exist in index.html
    html = (APP_DIR / "index.html").read_text(encoding="utf-8")
    js = (APP_DIR / "app.js").read_text(encoding="utf-8")
    html_ids = set(re.findall(r'id="([^"]+)"', html))
    js_ids = set(re.findall(r'\$\("([^"]+)"\)', js))
    missing_dom = js_ids - html_ids
    assert not missing_dom, f"DOM IDs referenced in app.js missing from index.html: {missing_dom}"
    print(f"All {len(js_ids)} DOM IDs referenced in app.js exist in index.html.")
    print("AUDIT PASSED 100%!")


if __name__ == "__main__":
    main()
