"""Merge raw extractions, overrides, 2025 AI answers; classify 2026 topics; cluster duplicates; emit JS data."""
import json
import re
from collections import defaultdict
from pathlib import Path

try:
    import pymupdf
except ImportError:  # pragma: no cover
    pymupdf = None

SCRIPTS_DIR = Path(__file__).resolve().parent
OUT_DIR = SCRIPTS_DIR.parent
DATA_DIR = OUT_DIR / "data"

# 2026 curriculum topics based on 임상의학입문 시간표(1208).pdf (2=환자상태 보고하기, 6=임상실습 감염 주의사항)
TOPICS = [
    {"id": 1, "numLabel": "1", "title": "임상실습에 들어가는 의대생들을 위한 의료윤리 특강", "professor": "최규진", "dept": "의학교육 및 의료인문학교실"},
    {"id": 2, "numLabel": "2", "title": "환자상태 보고하기", "professor": "김아름", "dept": "응급의학과"},
    {"id": 3, "numLabel": "3", "title": "조직병리(외과병리) 진단의 이해", "professor": "최석진", "dept": "병리과"},
    {"id": 4, "numLabel": "4", "title": "병력청취와 신체검사, POMR", "professor": "조진현", "dept": "혈액종양내과"},
    {"id": 5, "numLabel": "5", "title": "수술 및 시술 동의서 작성하기", "professor": "최윤미", "dept": "외과"},
    {"id": 6, "numLabel": "6", "title": "임상실습 감염 주의사항", "professor": "임재형", "dept": "감염내과"},
    {"id": 7, "numLabel": "7·8", "title": "성적병력청취 및 산부인과 질환의 접근과 실습(자궁경부펴바름/질분비물 검사)", "professor": "장신아", "dept": "산부인과"},
    {"id": 9, "numLabel": "9", "title": "소아 환자의 접근과 실습", "professor": "김효빈", "dept": "소아청소년과"},
    {"id": 10, "numLabel": "10", "title": "중추신경계 질환의 접근과 실습: 신경학적 검사, 두통, 근력 감각 이상, 손떨림증", "professor": "박희권", "dept": "신경과"},
    {"id": 11, "numLabel": "11", "title": "임신부 복부 진찰과 태아 심박동 청취, 분만 진행단계 진찰", "professor": "최수란", "dept": "산부인과"},
    {"id": 12, "numLabel": "12", "title": "환자안전", "professor": "박미화", "dept": "입원의학과"},
    {"id": 13, "numLabel": "13", "title": "호흡기계 질환의 접근과 실습: 폐진찰", "professor": "박미화", "dept": "입원의학과"},
    {"id": 14, "numLabel": "14", "title": "이비인후과 질환의 접근과 실습: 이경검사, 목부위 진찰", "professor": "김현지", "dept": "이비인후과"},
    {"id": 15, "numLabel": "15", "title": "팔다리(상지, 하지) 부목고정", "professor": "류동진", "dept": "정형외과"},
    {"id": 16, "numLabel": "16", "title": "소화기계 질환의 접근과 실습: 복부진찰", "professor": "고윤미", "dept": "소화기내과"},
    {"id": 17, "numLabel": "17", "title": "소화기계 질환의 접근과 실습: 항문직장진찰", "professor": "최문석", "dept": "외과"},
    {"id": 18, "numLabel": "18", "title": "임상의사예절", "professor": "임현경", "dept": "마취통증의학과"},
    {"id": 19, "numLabel": "19", "title": "신장 및 비뇨기계 질환의 접근과 실습: 도뇨관 삽입술(남/여)", "professor": "김종원", "dept": "비뇨의학과"},
    {"id": 20, "numLabel": "20", "title": "안과 질환의 접근과 실습: 안저검사, 시력검사", "professor": "이강훈", "dept": "안과"},
    {"id": 21, "numLabel": "21", "title": "외과 관련 술기: 봉합술, 상처치료, 화상드레싱, 국소마취", "professor": "이수영", "dept": "외과"},
    {"id": 22, "numLabel": "22", "title": "순환기계 질환의 접근과 실습: 심장진찰, 혈압측정, 심전도 검사", "professor": "최성환", "dept": "심장내과"},
    {"id": 23, "numLabel": "23", "title": "성인 기본소생술", "professor": "강수", "dept": "응급의학과"},
    {"id": 24, "numLabel": "24", "title": "사지말초신경과 척추진찰", "professor": "권순욱", "dept": "신경과"},
    {"id": 25, "numLabel": "25", "title": "성인 전문소생술, 전기제세동법", "professor": "이제섭", "dept": "응급의학과"},
    {"id": 26, "numLabel": "26", "title": "성인 기관내 삽관, 기관내 흡인", "professor": "김현주", "dept": "마취통증의학과"},
    {"id": 27, "numLabel": "27", "title": "정맥내관 삽입술, 안전수혈술기", "professor": "임주한", "dept": "혈액종양내과"},
    {"id": 28, "numLabel": "28", "title": "동맥혈 채혈", "professor": "김아름", "dept": "응급의학과"},
    {"id": 29, "numLabel": "29", "title": "정신과 질환의 접근과 실습: 간이정신상태 검사(MMSE)", "professor": "김원형", "dept": "정신건강의학과"},
    {"id": 30, "numLabel": "30", "title": "정맥혈 채혈, 혈액배양을 위한 채혈", "professor": "이세주", "dept": "감염내과"},
    {"id": 31, "numLabel": "31", "title": "유방진찰", "professor": "박신영", "dept": "외과"},
    {"id": 0, "numLabel": "미편성", "title": "2026 미편성 (기타 과거 주제)", "professor": "기타", "dept": "기타"},
]

TOPIC_MAP = {t["id"]: t for t in TOPICS}

# Ordered specific rules: (topic_id, list of regexes searched in question+choices+explanation)
TOPIC_RULES = [
    (29, [r"K-?MMSE", r"MMSE", r"기억등록", r"기억회상", r"시간\s*지남력", r"장소\s*지남력", r"주의집중\s*및\s*계산", r"시공간\s*구성", r"간이정신상태"]),
    (3, [r"조직병리", r"동결절편", r"OCT\s*compound", r"포르말린", r"세포병리", r"Cytospin", r"FFP", r"박절", r"고정과정", r"육안검사", r"진단적\s*부위"]),
    (2, [r"구두\s*보고", r"구두로\s*환자\s*보고", r"환자\s*상태\s*보고", r"구두\s*보고를\s*할\s*때"]),
    (4, [r"POMR", r"문제\s*목록", r"SOAP", r"의무기록", r"병력\s*청취", r"현병력", r"계통\s*문진", r"유도\s*질문", r"의학\s*면담"]),
    (5, [r"동의서", r"법적\s*보호자", r"대리\s*서명"]),
    (6, [r"손\s*위생", r"손씻기", r"손마찰", r"handwashing", r"handrubbing", r"격리병실", r"개인보호구", r"전파\s*경로", r"공기\s*매개", r"접촉\s*격리", r"N95", r"respirator", r"WHO.*손위생", r"C\.?\s*diff"]),
    (12, [r"환자\s*안전", r"적신호\s*사건", r"위해\s*사건", r"근접\s*오류", r"환자안전법", r"의료분쟁조정법", r"신해철법", r"구두처방", r"sign\s*out", r"time\s*out"]),
    (18, [r"병원\s*폐기물", r"의료폐기물", r"비의료폐기물", r"Hospital\s*waste", r"임상의사예절", r"의사\s*예절"]),
    (7, [r"성적\s*병력", r"성폭행", r"성폭력", r"성매개", r"매독", r"클라미디아", r"임질", r"HBIG", r"penicillin\s*G", r"Acyclovir", r"파트너", r"콘돔", r"성병", r"질\s*분비물", r"질염", r"Bacterial\s*vaginosis", r"Clue\s*cell", r"Whiff", r"Fishy", r"자궁경부\s*펴바름", r"자궁경부\s*세포", r"처녀막", r"항문경유\s*초음파", r"질\s*세척", r"Douching", r"트리코모나스", r"칸디다", r"Strawberry\s*cervix"]),
    (11, [r"레오폴드", r"Leopold", r"Height\s*of\s*Fundus", r"\bHOF\b", r"임신\s*\d+", r"임산부", r"임신부", r"태아\s*심박동", r"태아\s*심음", r"Doppler", r"태축", r"태위", r"태향", r"시상봉합", r"sagittal\s*suture", r"자궁목", r"분만", r"다분만부", r"초임부", r"제왕절개", r"양막"]),
    (9, [r"가계도", r"pedigree", r"근친결혼", r"이란성\s*쌍둥이", r"소아\s*환자", r"예방접종", r"가와사키", r"영아", r"신생아", r"신경\s*반사", r"Babinski\s*reflex", r"Moro\s*reflex", r"수두", r"고샅부위", r"체중.*남아", r"개월\s*(?:남아|여아)", r"생후\s*\d+", r"청진기를\s*사용함에\s*있어\s*권고되는\s*기구"]),
    (10, [r"척추\s*천자", r"요추천자", r"구음\s*장애", r"혀를\s*내밀", r"뇌신경", r"눈꺼풀\s*처짐", r"안검하수", r"혼수\s*상태", r"Doll", r"대광\s*반사", r"각막\s*반사", r"Glasgow\s*Coma", r"decorticate", r"의식\s*수준", r"식물인간", r"인지\s*기능", r"인지\s*저하", r"지갑을\s*주웠", r"거꾸로\s*말해", r"떨림", r"두통"]),
    (24, [r"바빈스키", r"Babinski\s*sign", r"편마비", r"MRC", r"Romberg", r"근력\s*평가", r"심부건", r"DTR", r"Jendrassik", r"반사\s*검사", r"척수\s*분절", r"cord\s*segment", r"Myotonic", r"Duchenne", r"Fasciculation", r"Large\s*fiber", r"rigidity", r"신경학적\s*검진과\s*연관된", r"신경학적\s*검사시\s*주의", r"위약이\s*발", r"우측\s*팔다리"]),
    (13, [r"mMRC", r"mMCR", r"호흡곤란", r"폐쇄성\s*폐질환", r"천식", r"협착음", r"특발성\s*폐섬유증", r"청진음", r"Crackle", r"Wheezing", r"Stridor", r"객혈", r"기관지동맥\s*색전술", r"흉부\s*타진", r"폐진찰", r"기침을\s*한다며"]),
    (14, [r"이경\s*검사", r"중이염", r"귓물", r"고막", r"진주종", r"이루", r"이통", r"턱밑이\s*자주\s*붓", r"타석", r"목\s*진찰", r"림프절.*경부"]),
    (15, [r"부목", r"splint", r"Colles", r"Sugar\s*[Tt]ong", r"발목", r"손목", r"무릎", r"peroneal\s*nerve", r"골절", r"접질"]),
    (16, [r"복부\s*진찰", r"복부\s*촉진", r"복부\s*근육", r"복부\s*통증", r"간경화", r"거미혈관", r"맹장염", r"충수", r"우하복부", r"우상복부", r"Murphy", r"Courvoisier", r"Virchow", r"쇄골\s*상부", r"통증의\s*양상", r"그래프(?:의)?\s*[ABCD]"]),
    (17, [r"항문", r"직장\s*수지", r"Anal\s*clock", r"항문연", r"jack\s*knife", r"Left\s*lateral"]),
    (19, [r"도뇨관", r"Foley", r"요폐", r"구부요도", r"음경을\s*30", r"요도\s*손상", r"배뇨"]),
    (20, [r"안저", r"시력", r"검안경", r"망막", r"녹내장", r"스넬렌", r"Snellen", r"근시", r"LASIK", r"LASEK", r"PPV", r"안과", r"광선"]),
    (21, [r"봉합", r"suture", r"흡수성", r"multifilament", r"vicryl", r"창상", r"화상", r"Subcutaneous\s*fat", r"국소\s*마취", r"리도카인", r"프로카인", r"에피네프린", r"Adson", r"forceps", r"Needle\s*holder", r"Cutting\s*needle", r"바늘"]),
    (22, [r"심음", r"심잡음", r"ASD", r"심방중격결손", r"심방사이막결손", r"Lead\s*reversal", r"Limb\s*lead", r"심전도\s*리드", r"심전도\s*이상", r"혈압\s*측정", r"순환기계"]),
    (26, [r"기도\s*관리", r"어려운\s*기도", r"기관내\s*삽관", r"기관삽관", r"호기말\s*이산화탄소", r"ETCO2", r"안면마스크", r"코인두", r"nasal\s*airway", r"메킨토시", r"밀러날", r"Mallampati", r"Cormack", r"각성기관내삽관"]),
    (25, [r"전문소생술", r"ACLS", r"제세동(?!기)", r"심실세동", r"심실빈맥", r"무수축", r"asystole", r"PEA", r"pulseless", r"아미오다론", r"율동\s*전환", r"맥박이\s*없는\s*환자"]),
    (23, [r"기본소생술", r"BLS", r"자동제세동기", r"AED", r"가슴압박", r"흉부\s*압박", r"인공호흡", r"심폐소생술", r"병원\s*밖", r"백화점", r"길에서\s*의식이", r"병원\s*강당"]),
    (27, [r"수혈", r"농축\s*적혈구", r"혈색소치", r"FNHTR", r"TRALI", r"정맥내관"]),
    (28, [r"동맥혈\s*채혈", r"ABGA", r"Allen\s*test", r"헤파린", r"캡핑", r"요골\s*동맥"]),
    (30, [r"혈액\s*배양", r"혈액배양", r"무산소배지", r"유산소배지", r"클로르헥시딘", r"대퇴\s*동맥", r"대퇴정맥", r"중심정맥도관", r"상재균", r"정맥혈\s*채혈"]),
    (31, [r"유방", r"유두", r"유선염", r"유방농양", r"유방암", r"겨드랑이", r"중심침생검"]),
    (1, [r"의료윤리", r"최규진"]),
]

# Historical professor -> 2026 professor / default topic fallback
PROF_DEFAULT_TOPIC = {
    "최규진": (1, "최규진"),
    "최석진": (3, "최석진"),
    "조진현": (4, "조진현"),
    "임재형": (6, "임재형"),
    "백지현": (6, "임재형"),
    "박수연": (7, "장신아"),
    "황성욱": (7, "장신아"),
    "김효빈": (9, "김효빈"),
    "김동현": (9, "김효빈"),
    "박희권": (10, "박희권"),
    "박희건": (10, "박희권"),
    "최수란": (11, "최수란"),
    "김정수": (13, "박미화"),
    "김현지": (14, "김현지"),
    "김지원": (14, "김현지"),
    "류동진": (15, "류동진"),
    "전윤상": (15, "류동진"),
    "신종범": (16, "고윤미"),
    "고윤미": (16, "고윤미"),
    "최문석": (17, "최문석"),
    "정성택": (17, "최문석"),
    "김종원": (19, "김종원"),
    "류지간": (19, "김종원"),
    "이강훈": (20, "이강훈"),
    "이동현": (20, "이강훈"),
    "이수영": (21, "이수영"),
    "최성환": (22, "최성환"),
    "백용수": (22, "최성환"),
    "강수": (23, "강수"),
    "권순욱": (24, "권순욱"),
    "이제섭": (25, "이제섭"),
    "김지혜": (25, "이제섭"),
    "이유진": (25, "이제섭"),
    "김현주": (26, "김현주"),
    "신헬렌키": (26, "김현주"),
    "임주한": (27, "임주한"),
    "김원형": (29, "김원형"),
    "이세주": (30, "이세주"),
    "박신영": (31, "박신영"),
}


# Explicit topic overrides correcting keyword-collision misclassifications across 2021-2025
EXACT_TOPIC_OVERRIDES = {
    # #26 성인 기관내 삽관, 기관내 흡인
    "2021-37": 26, "2021-38": 26,
    "2022-41": 26, "2022-42": 26,
    "2023-40": 26, "2023-41": 26, "2023-43": 26,
    "2024-29": 26,
    "2025-65": 26, "2025-66": 26,
    # #16 소화기계: 복부진찰
    "2022-10": 16, "2023-07": 16, "2024-14": 16, "2025-14": 16,
    # #10 중추신경계 질환의 접근과 실습
    "2022-45": 10, "2023-45": 10, "2023-47": 10, "2024-04": 10, "2025-46": 10,
    # #9 소아 환자의 접근과 실습
    "2021-42": 9, "2021-44": 9,
    "2022-19": 9, "2023-21": 9, "2025-18": 9,
    # #24 사지말초신경과 척추진찰
    "2021-17": 24, "2021-18": 24, "2022-58": 24, "2023-54": 24, "2024-22": 24,
    # #13 호흡기계 질환의 접근과 실습: 폐진찰
    "2021-19": 13, "2021-24": 13, "2023-60": 13, "2025-28": 13,
    # #22 순환기계 질환의 접근과 실습
    "2021-15": 22, "2022-17": 22, "2025-31": 22,
    # #28 동맥혈 채혈
    "2021-49": 28, "2023-65": 28, "2025-72": 28,
    # #30 정맥혈 채혈, 혈액배양을 위한 채혈
    "2023-62": 30, "2025-52": 30, "2025-53": 30,
    # #23 성인 기본소생술
    "2023-35": 23, "2025-24": 23, "2025-26": 23,
    # #25 성인 전문소생술, 전기제세동법
    "2021-39": 25, "2023-70": 25, "2025-67": 25,
    # #14 이비인후과 질환의 접근과 실습
    "2024-27": 14,
    # #7·8 성적병력청취 및 산부인과 질환의 접근과 실습
    "2021-77": 7, "2021-78": 7, "2021-79": 7, "2024-08": 7, "2025-10": 7, "2025-11": 7, "2025-12": 7,
    # #12 환자안전
    "2021-12": 12,
    # #27 정맥내관 삽입술, 안전수혈술기
    "2021-48": 27, "2022-62": 27,
    # #21 외과 관련 술기
    "2021-70": 21,
    # #18 임상의사예절
    "2023-32": 18,
}

# Year + topicId -> actual exam professor overrides from official timetables when different from 2026 curriculum
EXAM_PROF_BY_YEAR_TOPIC = {
    2021: {
        6: "백지현", 7: "황성욱", 9: "이주영",
        12: "김철우", 13: "김정수", 15: "전윤상",
        16: "신종범", 17: "정성택", 19: "류지간", 20: "정지원",
        21: "최윤미", 23: "임현경", 25: "이유진",
        26: "신헬렌키", 28: "임주한",
    },
    2022: {
        6: "백지현", 7: "황성욱", 9: "김동현",
        11: "장신아", 12: "이주영", 13: "김정수", 16: "신종범",
        20: "이동현", 21: "최윤미", 23: "임현경", 25: "김지혜",
        26: "신헬렌키", 28: "임주한", 30: "임주한",
    },
    2023: {
        6: "백지현", 9: "김동현", 12: "이주영", 16: "신종범",
        20: "이동현", 21: "최윤미", 25: "이유진", 26: "신헬렌키",
    },
    2024: {
        4: "김지혜", 6: "백지현", 9: "김동현", 14: "김지원",
        16: "신종범", 20: "정소연", 21: "최윤미", 25: "이유진",
    },
    2025: {
        6: "백지현", 16: "신종범",
    },
}

EXAM_PROF_BY_QID = {}


def resolve_exam_professor(qid: str, year: int, tid: int, prof_2026: str):
    """Return (exam_professor, is_inferred) from official timetables."""
    inferred = False
    if qid in EXAM_PROF_BY_QID:
        return EXAM_PROF_BY_QID[qid], inferred
    yr_map = EXAM_PROF_BY_YEAR_TOPIC.get(year, {})
    if tid in yr_map:
        return yr_map[tid], inferred
    return prof_2026, inferred


def classify_question(q: dict):
    """Return (topic_id, prof_2026, exam_prof, exam_prof_inferred) for a question."""
    qid = q["id"]
    year = q["year"]
    parts = [
        q.get("question", ""),
        " ".join(c.get("text", "") for c in q.get("choices", [])),
    ]
    if year != 2025:
        parts.append(q.get("explanation", ""))
    full_text = "\n".join(parts)
    full_compact = full_text.replace("\n", "")
    raw_prof = (q.get("professor") or "").strip()

    if qid in EXACT_TOPIC_OVERRIDES:
        matched_tid = EXACT_TOPIC_OVERRIDES[qid]
    else:
        matched_tid = None
        for tid, patterns in TOPIC_RULES:
            for pat in patterns:
                if re.search(pat, full_text, re.I) or re.search(pat, full_compact, re.I):
                    matched_tid = tid
                    break
            if matched_tid is not None:
                break

        # Specific disambiguation for edge cases
        if matched_tid == 6 and ("고압" in full_text or "멸균" in full_text) and "청진기" in full_text:
            matched_tid = 9
        if matched_tid == 18 and "심폐소생술" in full_text:
            matched_tid = 23

        if matched_tid is None:
            if raw_prof in PROF_DEFAULT_TOPIC:
                matched_tid, _ = PROF_DEFAULT_TOPIC[raw_prof]
            elif raw_prof == "김아름":
                matched_tid = 28 if "채혈" in full_text else 2
            elif raw_prof == "최윤미":
                matched_tid = 5 if "동의서" in full_text else 21
            elif raw_prof == "임현경":
                matched_tid = 18 if "폐기물" in full_text else 23
            elif raw_prof == "박미화":
                matched_tid = 12 if "안전" in full_text else 13
            elif raw_prof == "장신아":
                matched_tid = 7
            elif raw_prof == "이주영":
                matched_tid = 12
            else:
                matched_tid = 0

    topic = TOPIC_MAP.get(matched_tid, TOPIC_MAP[0])
    prof_2026 = topic["professor"]
    exam_prof, inferred = resolve_exam_professor(qid, year, matched_tid, prof_2026)
    return matched_tid, prof_2026, exam_prof, inferred


def char_trigrams(text: str) -> set[str]:
    norm = re.sub(r"[^가-힣a-z0-9]", "", text.lower())
    if len(norm) < 3:
        return {norm} if norm else set()
    return {norm[i : i + 3] for i in range(len(norm) - 2)}


def jaccard(a: set[str], b: set[str]) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def compute_image_dhash(rel_path: str):
    """Compute 64-bit difference hash (dHash) of an image under icm-quiz/ without PIL."""
    if pymupdf is None:
        return None
    img_path = OUT_DIR / rel_path
    if not img_path.exists():
        return None
    pix = pymupdf.Pixmap(str(img_path))
    if pix.n >= 4:
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    w, h, n = pix.width, pix.height, pix.n
    buf = pix.samples
    grid = []
    for r in range(8):
        y0 = int(r * h / 8)
        y1 = max(int((r + 1) * h / 8), y0 + 1)
        row = []
        for c in range(9):
            x0 = int(c * w / 9)
            x1 = max(int((c + 1) * w / 9), x0 + 1)
            tot = 0
            cnt = 0
            step_y = max(1, (y1 - y0) // 8)
            step_x = max(1, (x1 - x0) // 8)
            for y in range(y0, y1, step_y):
                base = y * w * n
                for x in range(x0, x1, step_x):
                    idx = base + x * n
                    if n >= 3:
                        tot += (buf[idx] * 299 + buf[idx + 1] * 587 + buf[idx + 2] * 114) // 1000
                    else:
                        tot += buf[idx]
                    cnt += 1
            row.append(tot / max(cnt, 1))
        grid.append(row)
    bits = 0
    for r in range(8):
        for c in range(8):
            if grid[r][c] > grid[r][c + 1]:
                bits |= 1 << (r * 8 + c)
    return bits


def hamming_dist(a: int, b: int) -> int:
    return (a ^ b).bit_count()


def load_cluster_overrides():
    path = SCRIPTS_DIR / "cluster_overrides.json"
    if not path.exists():
        return [], set()
    cfg = json.loads(path.read_text(encoding="utf-8"))
    force_merge = cfg.get("forceMerge", [])
    split_pairs = set()
    for pair in cfg.get("forceSplit", []):
        if len(pair) == 2:
            split_pairs.add(tuple(sorted(pair)))
    return force_merge, split_pairs


def build_clusters(questions: list[dict]):
    """Cluster duplicate/similar questions across years using text trigrams, image dHash, and explicit overrides."""
    force_merge, split_pairs = load_cluster_overrides()

    # Precompute trigram sets for stem + choice texts, and dHashes for question images
    grams = []
    stems_norm = []
    q_img_hashes = []
    for q in questions:
        stem = q.get("question", "")
        # Strip shared generic prompt from 2021/2025 K-MMSE video items so they don't over-merge different sub-questions
        stem_clean = stem.replace("[공통] 다음 동영상을 보고 아래 물음에 답하시오.", "").strip()
        ch_txt = " ".join(c.get("text", "") for c in q.get("choices", []))
        combined = (stem_clean + " " + ch_txt).strip()
        grams.append(char_trigrams(combined))
        stems_norm.append(char_trigrams(stem_clean))
        hashes = [h for p in q.get("questionImages", []) if (h := compute_image_dhash(p)) is not None]
        q_img_hashes.append(hashes)

    n = len(questions)
    parent = list(range(n))
    id_to_idx = {q["id"]: idx for idx, q in enumerate(questions)}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    mmse_keys = ["기억등록", "시간지남력", "장소지남력", "기억회상", "주의집중", "이름대기", "읽기", "총점"]

    for i in range(n):
        for j in range(i + 1, n):
            if questions[i]["year"] == questions[j]["year"]:
                continue
            if questions[i]["topicId"] != questions[j]["topicId"]:
                continue
            pair_key = tuple(sorted((questions[i]["id"], questions[j]["id"])))
            if pair_key in split_pairs:
                continue

            # Guard MMSE sub-questions by domain so distinct domains or combined-sum items never cross-merge
            if questions[i]["topicId"] == 29:
                si = questions[i]["question"].replace(" ", "")
                sj = questions[j]["question"].replace(" ", "")
                if "합" in si or "합" in sj:
                    continue
                ki = next((k for k in mmse_keys if k in si), None)
                kj = next((k for k in mmse_keys if k in sj), None)
                if ki is not None and ki == kj:
                    union(i, j)
                continue

            # Signal 1: Near-identical question image (perceptual dHash <= 8)
            if q_img_hashes[i] and q_img_hashes[j]:
                best_d = min(hamming_dist(a, b) for a in q_img_hashes[i] for b in q_img_hashes[j])
                if best_d <= 8:
                    union(i, j)
                    continue

            # Signal 2: Text trigram Jaccard similarity
            if len(grams[i]) < 12 or len(grams[j]) < 12:
                continue
            sim = jaccard(grams[i], grams[j])
            stem_sim = (
                jaccard(stems_norm[i], stems_norm[j])
                if len(stems_norm[i]) >= 15 and len(stems_norm[j]) >= 15
                else 0.0
            )
            if sim >= 0.50 or stem_sim >= 0.65:
                union(i, j)

    # Apply explicit curated merge groups from cluster_overrides.json
    for group in force_merge:
        exp_tid = group["topicId"]
        qids = group["questionIds"]
        for qid in qids:
            assert qid in id_to_idx, f"Unknown qid in cluster_overrides.json: {qid}"
            actual_tid = questions[id_to_idx[qid]]["topicId"]
            assert actual_tid == exp_tid, (
                f"Topic mismatch in cluster_overrides.json for {qid}: expected {exp_tid}, got {actual_tid}"
            )
        base_idx = id_to_idx[qids[0]]
        for qid in qids[1:]:
            union(base_idx, id_to_idx[qid])

    groups = defaultdict(list)
    for i in range(n):
        groups[find(i)].append(i)

    clusters = []
    cid_num = 1
    for idxs in groups.values():
        if len(idxs) < 2:
            continue
        # Ensure at least 2 distinct years
        years = {questions[i]["year"] for i in idxs}
        if len(years) < 2:
            continue
        idxs.sort(key=lambda i: (questions[i]["year"], questions[i]["seq"]))
        cid = f"cluster-{cid_num:03d}"
        cid_num += 1
        rep_q = questions[idxs[-1]]
        snippet = rep_q["question"].replace("\n", " ").strip()
        if len(snippet) > 48:
            snippet = snippet[:48] + "…"
        qids = [questions[i]["id"] for i in idxs]
        clusters.append({
            "id": cid,
            "topicId": rep_q["topicId"],
            "label": snippet or f"{TOPIC_MAP[rep_q['topicId']]['title']} 유사 문항",
            "questionIds": qids,
        })
        for i in idxs:
            questions[i]["clusterId"] = cid

    clusters.sort(key=lambda c: (-len(c["questionIds"]), c["questionIds"][0]))
    return clusters


def main():
    raw = json.loads((SCRIPTS_DIR / "raw_extracted.json").read_text(encoding="utf-8"))
    overrides = json.loads((SCRIPTS_DIR / "overrides_2021_2024.json").read_text(encoding="utf-8"))
    ans25 = json.loads((SCRIPTS_DIR / "answers_2025.json").read_text(encoding="utf-8"))

    final_questions = []
    for q in raw:
        qid = q["id"]
        # Apply 2021-2024 overrides (only missing/wrong/image-transcription fixes)
        if qid in overrides:
            ov = overrides[qid]
            for k, v in ov.items():
                q[k] = v

        # Apply 2025 AI answers & explanations ONLY to 2025
        if q["year"] == 2025 and qid in ans25:
            q["answers"] = ans25[qid]["answers"]
            q["explanation"] = ans25[qid]["explanation"]

        # Remove internal debug fields
        clean_q = {k: v for k, v in q.items() if not k.startswith("_")}
        clean_q.pop("seq", None)

        tid, prof_2026, exam_prof, exam_inferred = classify_question(clean_q)
        clean_q["topicId"] = tid
        clean_q["professor"] = prof_2026
        clean_q["examProfessor"] = exam_prof
        clean_q["examProfessorInferred"] = exam_inferred
        clean_q["clusterId"] = None
        clean_q["_seq"] = q.get("seq", q["number"])

        if tid == 0 and "2026 미편성" not in clean_q["tags"]:
            clean_q["tags"].append("2026 미편성")

        final_questions.append(clean_q)

    # Restore seq temporarily for cluster sorting, then drop _seq
    for q in final_questions:
        q["seq"] = q.pop("_seq")

    clusters = build_clusters(final_questions)

    for q in final_questions:
        q.pop("seq", None)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    (DATA_DIR / "topics.js").write_text(
        "window.ICM_TOPICS = " + json.dumps(TOPICS, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    (DATA_DIR / "questions.js").write_text(
        "window.ICM_QUESTIONS = "
        + json.dumps(final_questions, ensure_ascii=False, indent=2)
        + ";\n\nwindow.ICM_CLUSTERS = "
        + json.dumps(clusters, ensure_ascii=False, indent=2)
        + ";\n",
        encoding="utf-8",
    )

    # Print summary
    print(f"Total questions: {len(final_questions)}")
    print(f"Total clusters (2+ years): {len(clusters)}")
    by_topic = defaultdict(int)
    for q in final_questions:
        by_topic[q["topicId"]] += 1
    print("\nTopic breakdown:")
    for t in TOPICS:
        print(f"  [{t['numLabel']:>3s}] {t['title'][:36]:36s} ({t['professor']}): {by_topic[t['id']]}")
    unassigned = [q for q in final_questions if q["topicId"] == 0]
    if unassigned:
        print("\nTopic 0 (미편성) items:")
        for q in unassigned:
            print(" ", q["id"], q["professor"], q["question"][:60])
    print("\nTop 10 clusters:")
    for c in clusters[:10]:
        print(" ", c["id"], len(c["questionIds"]), c["questionIds"], c["label"][:45])


if __name__ == "__main__":
    main()
