"""사이트를 여러 언어로 만든다.

app.js 는 한국어로 쓰고, 올릴 때 이 스크립트가 언어마다 app.<언어>.js 를 만든다.
  - /*L10N*/ ~ /*L10N-END*/ 블록(숫자가 들어간 문장)은 i18n/<언어>.js 로 통째로 바꾼다.
  - 나머지 한국어 문구는 i18n/<언어>.json 사전({"한국어": "번역"})으로 바꾼다.
  - 영웅 한국어 이름표(HERO)는 비우고, 게임 이름은 whiteoutstats 의 언어별 이름 파일을 쓴다.

쓰는 법:
  python scripts/i18n.py <사이트 폴더>        app.js 를 읽어 app.<언어>.js 를 쓴다
  python scripts/i18n.py --keys              번역할 문구 목록(i18n/keys.json)을 새로 만든다
  python scripts/i18n.py --check             사전에 빠진 문구를 언어별로 보여 준다
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
I18N = ROOT / "i18n"
LANGS = ["en", "es", "pt", "fr", "de", "ru", "tr", "zh-CN", "zh-TW", "ja"]  # ko 는 원문
HANGUL = r"[가-힣]"
FRAG = re.compile(r"[^<>`'\"{}$\n]*" + HANGUL + r"[^<>`'\"{}$\n]*")
BLOCK = re.compile(r"/\*L10N\*/.*?/\*L10N-END\*/", re.S)


def code_lines(src):
    """주석 줄을 빼고 (시작 위치, 줄) 을 돌려준다."""
    pos = 0
    for line in src.split("\n"):
        if not line.lstrip().startswith("//"):
            yield pos, line
        pos += len(line) + 1


def fragments(src):
    """번역할 한국어 조각: (시작, 끝, 앞뒤 공백을 뺀 글자)."""
    body = BLOCK.sub(lambda m: " " * len(m.group()), src)
    for start, line in code_lines(body):
        for m in FRAG.finditer(line):
            core = m.group().strip()
            if not re.search(HANGUL, core) or "//" in core:  # 줄 끝 주석은 그대로
                continue
            a = start + m.start() + (len(m.group()) - len(m.group().lstrip()))
            yield a, a + len(core), core


def build(src, lang):
    src = re.sub(r"^const HERO = \{.*\};$", "const HERO = {};", src, count=1, flags=re.M)  # 영웅 이름은 게임 이름 파일로
    block = (I18N / f"{lang}.js").read_text(encoding="utf-8").strip()
    words = json.loads((I18N / f"{lang}.json").read_text(encoding="utf-8"))
    missing = []
    out, last = [], 0
    for a, b, core in fragments(src):
        if core in words:
            out.append(src[last:a])
            out.append(words[core].replace("'", "’").replace('"', "”").replace("`", "’"))  # 따옴표가 코드를 깨지 않게
            last = b
        else:
            missing.append(core)
    out.append(src[last:])
    js = "".join(out)
    js = BLOCK.sub(lambda m: block, js, count=1)
    return js, missing


def main():
    src = (ROOT / "app.js").read_text(encoding="utf-8")
    if sys.argv[1:] == ["--keys"]:
        keys = sorted({c for _, _, c in fragments(src)})
        (I18N / "keys.json").write_text(json.dumps(keys, ensure_ascii=False, indent=0), encoding="utf-8")
        print(len(keys), "문구")
        return
    if sys.argv[1:] == ["--check"]:
        for lang in LANGS:
            _, miss = build(src, lang)
            print(lang, "빠짐", len(set(miss)), sorted(set(miss))[:20])
        return
    site = Path(sys.argv[1])
    src = (site / "app.js").read_text(encoding="utf-8")
    (site / "app.ko.js").write_text(src, encoding="utf-8")
    for lang in LANGS:
        if not (I18N / f"{lang}.json").exists():
            print(f"  {lang}: 번역 파일 없음, 건너뜀")
            continue
        js, miss = build(src, lang)
        (site / f"app.{lang}.js").write_text(js, encoding="utf-8")
        if miss:
            print(f"  {lang}: 번역 없는 문구 {len(set(miss))}개 (한국어로 둠)")
    print("  언어별 사이트", len(LANGS) + 1, "개")


if __name__ == "__main__":
    main()
