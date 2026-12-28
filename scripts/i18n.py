"""사이트를 여러 언어로 만든다.

app.js 는 한국어로 쓰고, 올릴 때 이 스크립트가 언어마다 app.<언어>.js 를 만든다.
  - /*L10N*/ ~ /*L10N-END*/ 블록(숫자가 들어간 문장)은 i18n/<언어>.js 로 통째로 바꾼다.
  - 나머지 한국어 문구는 i18n/<언어>.json 사전({"한국어": "번역"})으로 바꾼다.
  - 영웅 한국어 이름표(HERO)는 비우고, 게임 이름은 whiteoutstats 의 언어별 이름 파일을 쓴다.

쓰는 법:
  python scripts/i18n.py <사이트 폴더>        app.js 를 읽어 app.<언어>.js 를 쓴다
  python scripts/i18n.py --keys              번역할 문구 목록(i18n/keys.json)을 새로 만든다
  python scripts/i18n.py --check             사전에 빠진 문구와 '데이터 분석' 글의 틀린 곳을 언어별로 보여 준다
"""
import json
import re
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
I18N = ROOT / "i18n"
URL = "https://wos-status.vercel.app/"  # 구글에 보일 대표 주소
LANGS = ["en", "es", "pt", "fr", "de", "ru", "tr", "zh-CN", "zh-TW", "ja", "it", "pl", "th", "id", "ar"]  # ko 는 원문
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


def pages(site):
    """언어별 주소(/en, /es …)로 열리는 <언어>.html 과 sitemap.xml 을 만든다. 구글이 언어마다 따로 찾게 한다."""
    meta = json.loads((I18N / "meta.json").read_text(encoding="utf-8"))
    html = (site / "index.html").read_text(encoding="utf-8")
    links = "".join(f'<link rel="alternate" hreflang="{l}" href="{URL}{l}">' for l in meta)
    links += f'<link rel="alternate" hreflang="x-default" href="{URL}">'

    def swap(s, pattern, new):
        s, n = re.subn(pattern, lambda m: m.group(1) + new + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit(f"index.html 에서 찾지 못함: {pattern}")
        return s

    html = swap(html, r'(<link rel="canonical" href="[^"]*">)()', links)
    (site / "index.html").write_text(html, encoding="utf-8")
    for lang, m in meta.items():
        title, desc = escape(m["title"]), escape(m["desc"])
        s = swap(html, r'(<html lang=")[^"]*(")', f'{lang}" data-lang="{lang}')
        s = swap(s, r"(<title>)[^<]*(</title>)", title)
        s = swap(s, r'(<meta name="description" content=")[^"]*(")', desc)
        s = swap(s, r'(<link rel="canonical" href=")[^"]*(")', URL + lang)
        s = swap(s, r'(<meta property="og:url" content=")[^"]*(")', URL + lang)
        s = swap(s, r'(<meta property="og:title" content=")[^"]*(")', title)
        s = swap(s, r'(<meta property="og:description" content=")[^"]*(")', desc)
        (site / f"{lang}.html").write_text(s, encoding="utf-8")
    urls = "".join(f"<url><loc>{URL}{l}</loc><changefreq>daily</changefreq></url>\n" for l in ["", *meta])
    (site / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n", encoding="utf-8")


def text_diff(a, b, at=""):
    """'데이터 분석' 글(analysis/text.<언어>.json)이 한국어 원문과 짝이 맞는지 본다. 틀린 곳을 돌려준다."""
    if type(a) is not type(b):
        return [f"{at}: 값의 종류가 다름"]
    if isinstance(a, dict):
        if a.keys() != b.keys():
            return [f"{at}: 항목이 다름 {sorted(a.keys() ^ b.keys())}"]
        return [x for k in a for x in text_diff(a[k], b[k], f"{at}.{k}" if at else k)]
    if isinstance(a, list):
        if len(a) != len(b):
            return [f"{at}: 개수가 다름 {len(a)} / {len(b)}"]
        return [x for i, (p, q) in enumerate(zip(a, b)) for x in text_diff(p, q, f"{at}[{i}]")]
    if not isinstance(a, str):
        return [] if a == b else [f"{at}: {a} 이어야 함"]
    if re.search(r"^topics\[\d+\]\.id$|^items\[\d+\]\.(verdict|sql\[\d+\])$", at):  # 코드가 쓰는 값
        return [] if a == b else [f"{at}: {a} 이어야 함"]
    out = [f"{at}: 빈 글"] if a.strip() and not b.strip() else []
    if re.search(HANGUL, b):
        out.append(f"{at}: 한국어가 남음")
    if re.search(r"<\w", b):
        out.append(f"{at}: 태그가 들어감")
    spots = [set(re.findall(r"\{(\w+)\}", x)) for x in (a, b)]
    if spots[0] != spots[1] and at != "million":  # million 은 언어마다 단위가 다르다
        out.append(f"{at}: 숫자 자리가 다름 {sorted(spots[0] ^ spots[1])}")
    return out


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
        read = lambda lang: json.loads((ROOT / "analysis" / f"text.{lang}.json").read_text(encoding="utf-8"))
        ko = read("ko")
        for lang in LANGS:
            if not (ROOT / "analysis" / f"text.{lang}.json").exists():
                print(lang, "데이터 분석 글 없음 (영어로 보임)")
                continue
            try:
                bad = text_diff(ko, read(lang))
            except (OSError, ValueError) as e:
                bad = [f"{type(e).__name__}: {e}"]
            print(lang, "데이터 분석 글 틀린 곳", len(bad), *bad[:30], sep="\n  " if bad else " ")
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
    pages(site)
    print("  언어별 사이트", len(LANGS) + 1, "개")


if __name__ == "__main__":
    main()
