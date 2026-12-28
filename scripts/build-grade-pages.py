#!/usr/bin/env python3
"""Render /feedback/<bounty id> for a bounty that has first grades from an AI agent.

The grades live in data/grades/<bounty id>.json. The bounty's own page, /b/<bounty id>, reads
the same file, so the two can't disagree. Entries are always listed by claim number: these are
an agent's first grades, not a ranking, and they don't decide who wins.

    python3 scripts/build-grade-pages.py            # write every page, then the /feedback index
    python3 scripts/build-grade-pages.py --check    # fail if a page differs from its data
    python3 scripts/build-grade-pages.py --selftest # the checks above, plus the data rules

Run scripts/sync-site-nav.py afterwards: it adds the menu bar to the new page.
"""
from __future__ import annotations

import argparse
import html
import importlib.util
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "data" / "grades"
OUT_DIR = REPO_ROOT / "feedback"

# The same words as web/lib/grades.ts. The selftest compares the two.
TITLE = "First grades, by an AI agent"
LINE = ("These are first grades from an AI agent. They aren't Zaal's pick, and they don't decide "
        "who wins. Zaal and the people who funded the bounty decide that.")
ASK = "Want more feedback? Tell Zaal where to send it"

# No money, and nothing that sounds like a result.
BANNED = re.compile(r"(?i)[$]\s?\d|\b\d[\d.,]*\s?(?:usd|eth|usdc|dollars?)\b"
                    r"|\b(?:winner|favou?rite|shortlist|front.?runner|zaal(?:'s)? (?:likes?|loves?|prefers?|picks?))\b")


def esc(s) -> str:
    return html.escape(str(s), quote=True)


def _load_feedback_builder():
    p = Path(__file__).resolve().parent / "build-feedback-pages.py"
    spec = importlib.util.spec_from_file_location("build_feedback_pages", p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def problems(d: dict, name: str) -> list[str]:
    """Everything wrong with one grades file."""
    out = []
    if str(d.get("bounty_id")) != name:
        out.append(f"bounty_id {d.get('bounty_id')} does not match the file name {name}.json")
    for k in ("bounty_url", "graded_on", "watched_by", "graded_by"):
        if not d.get(k):
            out.append(f"{k} is missing")
    entries = d.get("entries") or []
    if not entries:
        out.append("there are no entries")
    claims = [e.get("claim") for e in entries]
    if claims != sorted(claims):
        out.append("entries are not in claim number order")
    every = claims + [a for e in entries for a in e.get("also", [])]
    if len(every) != len(set(every)):
        out.append("a claim is listed twice")
    for e in entries:
        c, g = e.get("claim"), e.get("grade")
        if not e.get("title") or not e.get("next"):
            out.append(f"claim {c}: needs a title and one thing to try")
        if g is None and not e.get("reason"):
            out.append(f"claim {c}: not graded, and no reason given")
        if g is not None and (not 0 <= g <= 10 or g * 2 != int(g * 2) or not e.get("works")):
            out.append(f"claim {c}: a grade is 0 to 10 in halves, with one thing that works")
        for k in ("title", "works", "next", "reason"):
            if m := BANNED.search(e.get(k, "")):
                out.append(f"claim {c}: '{m.group(0)}' does not belong in {k}")
    return out


def render(d: dict) -> str:
    cards = []
    for e in sorted(d["entries"], key=lambda x: x["claim"]):
        nums = [e["claim"], *e.get("also", [])]
        label = ("Claims " if len(nums) > 1 else "Claim ") + " and ".join(map(str, nums))
        grade = "Not graded yet" if e["grade"] is None else f"{e['grade']:g} out of 10"
        body = f'<p>{esc(e["reason"])}</p>' if e.get("reason") else ""
        if e.get("works"):
            body += f'<p><strong>What works:</strong> {esc(e["works"])}</p>'
        body += f'<p><strong>Try next:</strong> {esc(e["next"])}</p>'
        cards.append(f'<li class="card"><div class="top"><span class="label">{label}</span>'
                     f'<span class="grade">{grade}</span></div><h2>{esc(e["title"])}</h2>{body}</li>')
    n = d["bounty_id"]
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{TITLE} - bounty {n} - poidhz</title>
<link rel="canonical" href="https://poidhz.com/feedback/{n}">
<meta name="description" content="First grades from an AI agent for every entry to bounty {n}, with one thing that works and one thing to try.">
<link rel="icon" type="image/png" href="/assets/brand-kits/zabal-games/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Outfit:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
*,*::before,*::after{{margin:0;padding:0;box-sizing:border-box}}
:root{{--bg:#070709;--surface:#111115;--orange:#ff6b35;--cyan:#00e5ff;--gold:#f5c842;
--text:#e4e2dd;--text-muted:#a3a1ad;--border:#1f1e26}}
body{{background:var(--bg);color:var(--text);font-family:'Outfit',sans-serif;line-height:1.6;
-webkit-font-smoothing:antialiased;min-height:100vh}}
a{{color:var(--cyan)}}
a:hover{{color:var(--orange)}}
.container{{max-width:760px;margin:0 auto;padding:0 1.5rem}}
.hero{{padding:2.5rem 0 1.75rem;border-bottom:1px solid var(--border)}}
h1{{font-family:'Syne',sans-serif;font-weight:800;font-size:clamp(1.6rem,5vw,2.3rem);
line-height:1.15;margin-bottom:.75rem}}
.hero p{{max-width:620px;margin-top:.6rem}}
.how{{color:var(--text-muted);font-size:.93rem}}
.list{{list-style:none;display:grid;gap:.75rem;margin-top:1.75rem;
grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))}}
.card{{padding:1.1rem 1.25rem;background:var(--surface);border:1px solid var(--border);border-radius:8px}}
.top{{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 .75rem;
font-family:'JetBrains Mono',monospace;font-size:.82rem}}
.label{{color:var(--text-muted)}}
.grade{{color:var(--gold)}}
.card h2{{font-size:1.05rem;font-weight:600;line-height:1.35;margin:.4rem 0;overflow-wrap:anywhere}}
.card p{{font-size:.93rem;margin-top:.35rem}}
footer{{padding:2rem 0 2.5rem;color:var(--text-muted);font-size:.9rem}}
</style>
</head>
<body>
<div class="hero"><div class="container">
  <h1>{TITLE}</h1>
  <p>{esc(LINE)}</p>
  <p class="how">Watched in full by {esc(d["watched_by"])}. Graded by {esc(d["graded_by"])}. Listed by claim number, not by grade.</p>
  <p><a href="{esc(d["bounty_url"])}">{ASK}</a></p>
</div></div>
<div class="container">
  <ul class="list">
    {(chr(10) + "    ").join(cards)}
  </ul>
  <footer><a href="https://poidhz.com/b/{n}">See the bounty and its entries</a></footer>
</div>
</body>
</html>
"""


def run(write: bool) -> tuple[bool, list[str]]:
    fb = _load_feedback_builder()
    files = sorted(DATA_DIR.glob("*.json"))
    if not files:
        return False, ["FAIL: data/grades has no files, so nothing was checked"]
    ok, out = True, []
    pages = {}
    for f in files:
        d = json.loads(f.read_text(encoding="utf-8"))
        if bad := problems(d, f.stem):
            ok = False
            out += [f"FAIL: {f.name}: {b}" for b in bad]
            continue
        pages[OUT_DIR / f.stem / "index.html"] = render(d)
    if not ok:
        return ok, out
    pages[OUT_DIR / "index.html"] = fb.render_top_index()
    for p, page in pages.items():
        rel = p.relative_to(REPO_ROOT).as_posix()
        if write:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(page, encoding="utf-8", newline="\n")
            out.append(f"     wrote {rel}")
            continue
        have = p.read_text(encoding="utf-8") if p.exists() else ""
        if not fb.has_nav(have):
            ok = False
            out.append(f"FAIL: {rel} is missing or has no menu bar")
        elif re.sub(r"\s+", " ", fb.without_nav(have)) != re.sub(r"\s+", " ", fb.without_nav(page)):
            ok = False
            out.append(f"FAIL: {rel} does not match its data. Rebuild it.")
    if write:
        out.append("     NEXT: run python3 scripts/sync-site-nav.py to add the menu bar")
    if ok:
        out.append(f"PASS: {len(files)} graded bounty page(s) and the /feedback index")
    return ok, out


def _selftest() -> bool:
    passed = True

    def c(label, cond):
        nonlocal passed
        print(f"  {'ok  ' if cond else 'FAIL'} {label}")
        passed = passed and bool(cond)

    def sample(**over):
        e = {"claim": 5, "title": "A <b>title</b>", "grade": 7, "works": "w", "next": "n"}
        e.update(over)
        return {"bounty_id": 9, "bounty_url": "u", "graded_on": "d", "watched_by": "x",
                "graded_by": "y", "entries": [e]}

    c("a good file has no problems", problems(sample(), "9") == [])
    c("the file name must match the bounty", problems(sample(), "8"))
    c("a grade over 10 is refused", problems(sample(grade=11), "9"))
    c("a missing grade needs a reason", problems(sample(grade=None), "9"))
    c("a missing grade with a reason is fine", problems(sample(grade=None, reason="r"), "9") == [])
    c("money is refused", problems(sample(works="Shows $40"), "9"))
    c("a hint about the result is refused", problems(sample(works="Zaal likes it"), "9"))
    two = sample()
    two["entries"] = [two["entries"][0], {**two["entries"][0], "claim": 4}]
    c("entries out of claim order are refused", problems(two, "9"))
    c("the page lists by claim number anyway", render(two).index("Claim 4") < render(two).index("Claim 5"))
    c("one entry can cover two claims", "Claims 5 and 6" in render(sample(also=[6])))
    c("entry text is escaped", "<b>title" not in render(sample()))
    ts = (REPO_ROOT / "web" / "lib" / "grades.ts").read_text(encoding="utf-8")
    c("the wording matches the bounty page", all(s in ts for s in (TITLE, LINE, ASK)))
    ok, out = run(write=False)
    for o in out:
        print("  " + o)
    c("every committed page matches its data", ok)
    return passed


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        return 0 if _selftest() else 1
    ok, out = run(write=not a.check)
    print("\n".join(out))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
