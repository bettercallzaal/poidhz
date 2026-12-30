#!/usr/bin/env python3
"""Does the public site still say things that stopped being true?

Two rules, both entrant-facing, both found live on 2026-09-08:

  1. NO INVITATION TO A CLOSED ROUND. poidhz.com/hub carried "Round 2 - Live now",
     "Closes Fri May 22" and a "Submit on POIDH" button for bounty 1166, which closed
     2026-05-22. It had been inviting submissions to a closed bounty for 15 weeks. The
     ZABAL Gamez brand kit - a CC-BY page other people mirror - said "Active bounty ...
     closes Sun Jun 14" for bounty 1180 for nearly three months.

  2. NO DEAD INTERNAL LINK. That same card linked /poidh-round2-judging.html and
     /poidh-bounty-best-practices.html, both pre-migration paths, both 404 in production,
     verified with curl the same day.

Why a script rather than a fix: each one was fixed by hand, and a hand fix is only as
durable as the next person's memory. The repo has measured that enforced rules run at
about 100% and honor-system rules at 3-40%.

Round state comes from data/rounds-live.json, which refresh-rounds.py regenerates from
chain every 6h - so this cannot disagree with poidh unless poidh does. That file exists
because bounty 1249 sat marked LIVE for six weeks after it was canceled.

    python3 scripts/check-site-claims.py
    python3 scripts/check-site-claims.py --selftest    # offline, no network
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

# A round can honestly ask for a submission in exactly these two states. Anything else -
# WINNER SET, CLOSED, CANCELED, UNKNOWN - must not sit next to an invitation.
CAN_SUBMIT = frozenset({"OPEN", "VOTING"})

# Phrases that ask the reader to act on a round NOW. "View the bounty" and "See the
# submissions" are deliberately absent: linking to a closed round is fine, inviting
# someone into it is not.
INVITATION = re.compile(
    r"(?i)\bsubmit (?:your|on|it|here)\b|\bbe the first\b|\benter now\b|\blive now\b"
    r"|\bclos(?:es|ing)\b\s+(?:on\s+)?(?:mon|tue|wed|thu|fri|sat|sun)"
    r"|\bactive bounty\b|\bopen now\b"
)

# How far either side of a bounty link to look for an invitation. Wide enough to catch a
# CTA in the same card, narrow enough not to reach the next section.
WINDOW = 320


def load_round_status() -> dict[int, str]:
    p = REPO_ROOT / "data" / "rounds-live.json"
    feed = json.loads(p.read_text())
    return {r["bounty_id"]: r.get("status", "UNKNOWN")
            for r in feed.get("rounds", []) if r.get("bounty_id")}


def snapshot_age_hours() -> float | None:
    """How old the round-state snapshot is, or None when it cannot be read.

    THIS CHECKER DOES NOT READ THE CHAIN, and until 2026-09-26 it said it did - the header
    line claimed "N round(s) with a known on-chain state" while loading a local JSON file
    that a workflow refreshes on a schedule. `gallery.html` is generated from THAT SAME FILE,
    so a clean sweep can mean the page and the snapshot agree while both are hours behind
    the chain. Two outputs of one input agreeing is not evidence.

    Demonstrated the night resolveVote(426) landed: the sweep correctly reported
    "bounty 1412 is WINNER SET but the page says OPEN NOW" - but only because the snapshot
    had been refreshed and the page had not. Forcing the snapshot back to OPEN and rebuilding
    the page made the sweep print clean while the page advertised a settled round as open.

    So the age is now printed beside the count, and the header names the file. It is NOT a
    pass/fail gate, and that was tried and rejected the same hour: `pr-checks.yml` runs this
    script on every pull request, and `generated_at` is the timestamp of the last SUBSTANTIVE
    refresh rather than the last run - refresh-bounty-dashboard.yml runs hourly but its commit
    step discards a timestamp-only diff, so a quiet stretch leaves this field hours old while
    every run succeeded. Failing on age would therefore block unrelated PRs on a healthy repo,
    which is the crying-wolf failure this repo has already paid for elsewhere. The age is
    reported so a reader can judge it; it cannot be thresholded from this field alone.
    """
    p = REPO_ROOT / "data" / "rounds-live.json"
    try:
        ts = json.loads(p.read_text()).get("generated_at")
        if not ts:
            return None
        gen = dt.datetime.fromisoformat(ts.replace("Z", "+00:00"))
        if gen.tzinfo is None:
            gen = gen.replace(tzinfo=dt.timezone.utc)
        return (dt.datetime.now(dt.timezone.utc) - gen).total_seconds() / 3600.0
    except Exception:
        return None




def strip_comments(html: str) -> str:
    """HTML comments explain the fix and quote the old wording, so they trip every rule
    they document. The comment on the hub card contains the literal string this checker
    bans, which made the checker fail on the very change that fixed the bug."""
    html = re.sub(r"<!--.*?-->", " ", html, flags=re.S)
    # Same for a JS line comment, for the same reason: the comment explaining why "Be the
    # first" was removed contains "Be the first", and the checker flagged its own fix.
    # Only a line that STARTS with // is dropped, so "https://..." inside code survives.
    return re.sub(r"(?m)^[ \t]*//.*$", " ", html)


def stale_invitations(html: str, status: dict[int, str], *, flavor: str = "html") -> list[str]:
    """flavor='md' bounds the window to the containing LINE.

    The character window is right for HTML, where a card spans many lines, and wrong for
    markdown, where one line is one row or one bullet. Measured on this repo's own README:
    a +-320 char window reached from R5's table row into R6's, and reported R6's planned
    "closes Wed Sep 30" as an invitation attached to bounty 1330. Four of the five markdown
    hits in the first run were false like that, and a check that fires on correct content
    gets muted - which then mutes it on the one hit that was real.

    A WINDOW IS THE WRONG INSTRUMENT ON A PAGE THAT DECLARES ITS OWN SECTIONS, and this cost
    a real miss on 2026-09-26. `gallery.html` renders one `<section class="round">` per round
    carrying that round's OPEN NOW tag and that round's bounty links. When bounty 1412 settled,
    the sweep reported the page correctly - and after the page was rebuilt it went silent on
    the same disagreement, because the nearest 1412 link had moved to 458 characters from the
    nearest "OPEN NOW" and the window is 320. The Daily 3 section alone is 1,930 characters, so
    a section's tag and its own links are ROUTINELY further apart than the window. The catch was
    luck of layout, and a rebuild spent it.

    So when a page declares round sections, each section is its own segment - the whole section,
    however long. The window stays for pages that declare nothing, where it is the best guess
    available."""
    text = strip_comments(html)
    out = []
    sections = _round_sections(text) if flavor == "html" else []
    for m in re.finditer(r"poidh\.xyz/\w+/bounty/(\d+)", text):
        bid = int(m.group(1))
        st = status.get(bid)
        if st is None or st in CAN_SUBMIT:
            continue
        if flavor == "md":
            ls = text.rfind("\n", 0, m.start()) + 1
            le = text.find("\n", m.end())
            seg = text[ls:le if le != -1 else len(text)]
        else:
            seg = _enclosing_section(text, sections, m.start())
            if seg is None:
                seg = text[max(0, m.start() - WINDOW):m.end() + WINDOW]
        hit = INVITATION.search(seg)
        if hit:
            out.append(f"bounty {bid} is {st} but the page says {hit.group(0)!r} beside it")
    return sorted(set(out))


SECTION_OPEN = re.compile(r'<section[^>]*class="[^"]*\bround\b[^"]*"[^>]*>')


def _round_sections(text: str) -> list[tuple[int, int]]:
    """(start, end) of each `<section class="round">` block, ending where the next one starts.

    Deliberately NOT a real HTML parse. It only needs to know which round's block a position
    falls in, and a generated page emits these siblings in order. A page with no such sections
    returns [], and the caller falls back to the character window.
    """
    starts = [m.start() for m in SECTION_OPEN.finditer(text)]
    return [(s, starts[i + 1] if i + 1 < len(starts) else len(text))
            for i, s in enumerate(starts)]


def _enclosing_section(text: str, sections: list[tuple[int, int]], pos: int) -> str | None:
    """The whole round section containing `pos`, or None when it falls in none of them."""
    for start, end in sections:
        if start <= pos < end:
            return text[start:end]
    return None


# Claims that a round is running right now. Checked against the feed rather than against a
# nearby link, because the worst instance had no link at all: /about's meta description and
# og:description said "Currently R5 active ... through Sun Aug 30, 2026" - the text search
# results and link previews show, cached by other people's systems, with nothing on the page
# to reveal it had gone stale.
#
# "live leaderboard", "live from poidh" and "read live" are ordinary and must not match, so
# every pattern here ties the word to a ROUND or a bounty, never to data.
LIVE_CLAIMS = [
    r"(?i)\bcurrently R\d+\b",
    r"(?i)\bR\d+\b[^.]{0,40}\b(?:is live|active|live through)\b",
    r"(?i)\blive now\b",
    r"(?i)\bactive bounty\b",
    r"(?i)\bbounty\b[^.]{0,30}\blive through\b",
]


# Markdown prose says "live now" about things that are not rounds - "poidhz.com is live now"
# in the Kenny note is true and was flagged by the HTML pattern. In prose the claim only
# counts when a round or bounty is named in the same breath, so the loose forms are dropped
# and the rest must sit beside a round token.
LIVE_CLAIMS_MD = [
    r"(?i)\bcurrently R\d+\b",
    r"(?i)\bR\d+\b[^.\n]{0,40}\b(?:is live|active|live through|live now)\b",
    r"(?i)\bbounty\b[^.\n]{0,30}\b(?:is live|live through|live now)\b",
    r"(?i)\bactive bounty\b",
]

# Copy that RECORDS a post rather than making a claim - a cast that went out in May still
# says "Closes Sun Jun 14" because that is what was posted, and rewriting it would falsify
# the record. Exempt, but only when the file SAYS so on its first lines, so the exemption is
# claimed explicitly rather than inferred from a path. An unmarked file is checked.
ARCHIVE_MARKER = re.compile(
    r"(?im)^#.*\b(?:posted|sent|published)\b\s+\d{4}-\d{2}-\d{2}"
    r"|^\W*\*\*(?:DRAFT, unsent|ARCHIVED|POSTED)\b"
    r"|^<!--\s*COPY:")


# A file is outbound copy if it is held by a send gate or says it has not been sent. Those
# must not be servable. Found 2026-09-09: docs/owed-credit.md and rounds/r5/winner-announce.md
# were both returning 200 on poidhz.com - a draft naming a winner who had not been told yet.
UNSENT_MARKER = re.compile(
    r"(?im)^<!--\s*SEND-GATE:|\bDRAFT, unsent\b|\bunsent\b.*\bOutbound is"
    # A file can be plainly unsent without using either of the two phrases above.
    # rounds/daily/d01/winner-announce.md opens "NOTHING HERE HAS BEEN POSTED" and was
    # SERVING 200 on poidhz.com - an unsent announcement naming a paid winner, public, and
    # this checker said nothing because it was matching wording rather than meaning.
    #
    # THE ADDED PHRASES ARE ANCHORED TO A HEADING OR A BOLD OPENING, and the first draft of
    # them was not. Unanchored, they flagged rounds/r3/README.md and rounds/r5/README.md,
    # which are records that MENTION unsent copy ("Copy is written and unsent at ...") rather
    # than being unsent copy. A rule that fires on a file correctly describing the problem is
    # the shape that gets checks switched off.
    r"|^#[^\n]*\bUNSENT\b"
    r"|^\W{0,4}\*\*[^*\n]{0,80}\bNOTHING HERE HAS BEEN POSTED\b"
    r"|^\W{0,4}\*\*[^*\n]{0,80}\bhas not been (?:sent|posted)\b")

# AND BY SHAPE, NOT ONLY BY WHAT THE FILE SAYS ABOUT ITSELF. .vercelignore's own header says
# the rule is by shape "so a draft written next week is covered the moment it is created
# rather than when someone remembers to add it" - but nothing enforced that, so the enforcement
# depended on the author remembering to write a marker. These filenames are outbound copy
# whatever is inside them, and a servable one is a finding.
OUTBOUND_NAMES = frozenset({
    "winner-announce.md", "promo-cast.md", "ANNOUNCE.md", "FEEDBACK.md", "REVIEW.md",
})


def vercelignore_patterns() -> list[str]:
    p = REPO_ROOT / ".vercelignore"
    if not p.exists():
        return []
    return [ln.strip() for ln in p.read_text().splitlines()
            if ln.strip() and not ln.startswith("#")]


def is_unserved(rel: str, patterns: list[str]) -> bool:
    """Does .vercelignore cover this path? Directory entries cover everything beneath."""
    import fnmatch
    for pat in patterns:
        pat = pat.rstrip("/")
        if fnmatch.fnmatch(rel, pat) or fnmatch.fnmatch(rel, pat + "/*"):
            return True
        # a pattern with no slash matches at any depth, as .vercelignore does
        if "/" not in pat and fnmatch.fnmatch(Path(rel).name, pat):
            return True
    return False


def is_unsent_draft(text: str) -> bool:
    return bool(UNSENT_MARKER.search(text[:2000]))


def is_archived_copy(text: str) -> bool:
    """True if the file declares itself a record of copy, in its first 400 characters."""
    return bool(ARCHIVE_MARKER.search(text[:400]))


def unsupported_live_claims(html: str, any_open: bool, *, flavor: str = "html") -> list[str]:
    """Liveness claims on a site with no open round. Silent when one is genuinely open -
    this rule is about a claim outliving its round, not about the wording."""
    if any_open:
        return []
    text = strip_comments(html)
    if flavor == "md":
        # Wording in double quotes is being QUOTED, not asserted. The README's own
        # correction reads: Said "R3 (active)" until 2026-09-09 - and the checker flagged
        # the sentence that fixed the bug, which is the third time tonight a note
        # explaining a removal tripped the rule it documents.
        text = re.sub(r'"[^"\n]{0,200}"', " ", text)
    out = []
    for pat in (LIVE_CLAIMS_MD if flavor == "md" else LIVE_CLAIMS):
        for m in re.finditer(pat, text):
            ls = text.rfind("\n", 0, m.start()) + 1
            le = text.find("\n", m.end())
            line = text[ls:le if le != -1 else len(text)]
            # A claim that carries its own date is not a stale claim - it is a record of
            # when it was true, which is the thing this repo keeps asking people to write.
            # docs/RECAP.md is a dated log and every entry in it would otherwise fail.
            if re.search(r"(?i)\bas of\b\s*\d{4}-\d{2}-\d{2}|\bas of\b\s*\w+ \d{1,2}", line):
                continue
            out.append(f"says {m.group(0).strip()!r} but no round is OPEN or VOTING")
            break
    return sorted(set(out))


def rewrite_matchers(vercel: dict) -> list[re.Pattern]:
    """vercel.json rewrite sources as regexes, with :params standing for one segment."""
    pats = []
    for rw in vercel.get("rewrites", []):
        src = rw.get("source", "")
        pats.append(re.compile("^" + re.sub(r":\w+", r"[^/]+", re.escape(src)
                                            .replace(r"\:", ":")) + "$"))
    return pats


def resolves(path: str, matchers: list[re.Pattern], exists) -> bool:
    """cleanUrls is on, so /docs/about is served from docs/about.html.

    `/api/<name>` is a Vercel serverless function at `api/<name>.mjs`, not a page. Before this
    branch existed the checker called every one of them a dead link, because it only looked for
    .html, /index.html and .md - so linking a working endpoint from a page was reported as
    something an entrant would hit a 404 on. Measured 2026-09-25 on /api/claim-meta, which has
    been live and in use for weeks.
    """
    if any(p.match(path) for p in matchers):
        return True
    rel = path.lstrip("/")
    if rel.startswith("api/") and exists(rel + ".mjs"):
        return True
    # /api/pic/<ipfs id> is a route in the web app, one file for every id. A malformed id is
    # still a dead link: the route answers it with a 404.
    if (re.fullmatch(r"api/pic/(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-z2-7]{50,70})", rel)
            and exists("web/app/api/pic/[cid]/route.ts")):
        return True
    return any(exists(c) for c in (rel, rel + ".html", rel + "/index.html", rel + ".md"))


def dead_links(html: str, matchers: list[re.Pattern], exists) -> list[str]:
    text = strip_comments(html)
    out = []
    ids = set(re.findall(r'id="([^"]+)"', text))
    # src too, not just href. The ZABAL Gamez brand kit renders its own logo from
    # /assets/zabal-games-brand/logo.png, a pre-migration path that 404s in production -
    # a broken image on a page whose entire job is handing out that image, and an
    # href-only check walked straight past it.
    for href in set(re.findall(r'(?:href|src)="([^"]+)"', text)):
        if href.startswith("#"):
            if href[1:] and href[1:] not in ids:
                out.append(f"in-page anchor {href} has no matching id")
        elif href.startswith("/") and not href.startswith("//"):
            clean = href.split("#")[0].split("?")[0]
            if clean and not resolves(clean, matchers, exists):
                out.append(f"internal link {href} resolves to nothing")
    return sorted(set(out))


def _selftest() -> bool:
    passed = True

    def check(label: str, cond) -> None:
        nonlocal passed
        print(f"  {'ok  ' if cond else 'FAIL'} {label}")
        passed = passed and bool(cond)

    pic = "/api/pic/QmNPmi3dAv6nY7ibc2USqBs3sD52M7zH32X8soNZk4kX9c"
    route = {"web/app/api/pic/[cid]/route.ts"}.__contains__
    check("a claim picture resolves while its route exists", resolves(pic, [], route))
    check("a claim picture is dead without its route", not resolves(pic, [], lambda p: False))
    check("a malformed claim picture is dead", not resolves("/api/pic/nope", [], route))

    st = {1166: "WINNER SET", 9999: "OPEN"}
    closed_card = ('<a href="https://poidh.xyz/base/bounty/1166">Submit on POIDH</a>')
    check("an invitation beside a settled bounty is caught",
          stale_invitations(closed_card, st))

    # THE MISS OF 2026-09-26, pinned. A round section is longer than the character window, so
    # a window-only check goes silent on exactly this page while the page lies to entrants.
    filler = "<figure>" + ("x" * 700) + "</figure>"
    far = ('<section class="round"><h2>Daily 3<span class="tag open">OPEN NOW</span></h2>'
           + filler + '<a href="https://poidh.xyz/base/bounty/1166">on poidh</a></section>')
    gap = far.index("poidh.xyz") - far.index("OPEN NOW")
    check(f"the tag really is outside the {WINDOW}-char window in this fixture ({gap} chars)",
          gap > WINDOW)
    check("a settled round is caught even when its tag is far from its link",
          stale_invitations(far, st))

    # The control that stops the section rule blaming the wrong round: an OPEN round's tag must
    # not attach to a settled round in a DIFFERENT section.
    two = ('<section class="round"><h2>Daily 3</h2>'
           + '<a href="https://poidh.xyz/base/bounty/1166">on poidh</a></section>'
           + '<section class="round"><h2>Daily 5<span class="tag open">OPEN NOW</span></h2>'
           + '<a href="https://poidh.xyz/base/bounty/9999">on poidh</a></section>')
    check("an OPEN round's tag does not leak into the settled round's section",
          stale_invitations(two, st) == [])
    check("and the open round itself is still not reported",
          not any("9999" in m for m in stale_invitations(two, st)))

    # A page that declares no sections keeps the window, which is all it has.
    check("a page with no round sections still uses the window",
          stale_invitations(closed_card, st) and _round_sections(closed_card) == [])
    check("the same invitation beside an OPEN bounty is fine",
          not stale_invitations(closed_card.replace("1166", "9999"), st))
    check("linking to a closed bounty without inviting is fine",
          not stale_invitations(
              '<a href="https://poidh.xyz/base/bounty/1166">View the bounty</a>', st))
    check("'Live now' counts as an invitation",
          stale_invitations('<div>Round 2 - Live now</div>'
                            '<a href="https://poidh.xyz/base/bounty/1166">x</a>', st))
    # The comment on the real fix quotes the banned wording. Without strip_comments the
    # checker fails on the commit that fixes the bug, which is the fastest way to get a
    # checker deleted.
    check("wording quoted inside an HTML comment is not a hit",
          not stale_invitations(
              '<!-- this used to say Submit on POIDH -->'
              '<a href="https://poidh.xyz/base/bounty/1166">View the bounty</a>', st))
    check("an unknown bounty id is not guessed at",
          not stale_invitations(
              '<a href="https://poidh.xyz/base/bounty/4242">Submit on POIDH</a>', st))

    matchers = rewrite_matchers({"rewrites": [
        {"source": "/round/:n/judging"}, {"source": "/best-practices"}]})
    have = {"docs/about.html", "index.html"}
    ex = lambda c: c in have
    check("a rewrite source resolves", resolves("/round/2/judging", matchers, ex))
    check("cleanUrls finds docs/about.html", resolves("/docs/about", matchers, ex))
    check("a pre-migration path is caught",
          not resolves("/poidh-round2-judging.html", matchers, ex))
    check("a dangling in-page anchor is caught",
          dead_links('<a href="#leaderboard">x</a><div id="lb-table"></div>', matchers, ex))
    check("an anchor that exists is fine",
          not dead_links('<a href="#lb-table">x</a><div id="lb-table"></div>', matchers, ex))
    check("an external link is not checked",
          not dead_links('<a href="https://example.com/nope">x</a>', matchers, ex))
    check("a broken image src is caught, not just a href",
          dead_links('<img src="/assets/zabal-games-brand/logo.png">', matchers, ex))

    meta = '<meta name="description" content="Currently R5 active: best clip, through Sun Aug 30.">'
    check("a stale liveness claim in metadata is caught",
          unsupported_live_claims(meta, any_open=False))
    check("the same claim is fine while a round is genuinely open",
          not unsupported_live_claims(meta, any_open=True))
    check("'live leaderboard' is not a liveness claim about a round",
          not unsupported_live_claims('<h2>Live leaderboard</h2><p>read live from poidh</p>',
                                      any_open=False))
    check("'Live now' is caught with no open round",
          unsupported_live_claims('<h2>Live now</h2>', any_open=False))
    check("wording quoted in a JS line comment is not a hit",
          not stale_invitations(
              '<script>\n  // "Be the first" invited submissions to a closed round\n'
              '  var u = "https://poidh.xyz/base/bounty/1166";\n</script>', st))
    check("a URL inside code is not mistaken for a comment",
          dead_links('<script>\n  var x = 1; // note\n</script>'
                     '<a href="/poidh-round2-judging.html">x</a>', matchers, ex))

    # Markdown. Every case here is a real line from this repo, and four of the five are
    # things the HTML rules got WRONG on their first run over markdown.
    md_rows = ("| R5 | [1330](https://poidh.xyz/base/bounty/1330) | paid, claim 7795 |\n"
               "| R6 | not cast | DRAFT, closes Wed Sep 30 |\n")
    check("a window does not reach across markdown table rows",
          not stale_invitations(md_rows, {1330: "WINNER SET"}, flavor="md"))
    check("the same wording ON the row is still caught",
          stale_invitations("| R5 | [1330](https://poidh.xyz/base/bounty/1330) | closes Wed |\n",
                            {1330: "WINNER SET"}, flavor="md"))
    check("'poidhz.com is live now' is not a claim about a round",
          not unsupported_live_claims("poidhz.com is live now and he said he would use it",
                                      any_open=False, flavor="md"))
    check("'R3 (active)' IS a claim about a round",
          unsupported_live_claims("- brand kit - for R3 (active) and future bounties",
                                  any_open=False, flavor="md"))
    check("wording quoted in prose is not asserted",
          not unsupported_live_claims('Said "R3 (active)" until 2026-09-09.',
                                      any_open=False, flavor="md"))
    check("a claim carrying its own date is not stale",
          not unsupported_live_claims("bounty/1330) is LIVE as of 2026-08-21, deadline Aug 30",
                                      any_open=False, flavor="md"))
    check("copy that declares itself is skipped",
          is_archived_copy("<!-- COPY: text to post when this round is live -->\n# R5 promo"))
    check("an undeclared file is not skipped",
          not is_archived_copy("# R5 promo casts\n\nThe bounty is live now.\n"))

    # Unsent drafts must not be servable.
    pats = ["rounds/*/cast-templates/", "docs/owed-credit.md", "rounds/*/winner-announce.md"]
    check("a send-gated file is recognised as unsent",
          is_unsent_draft("<!-- SEND-GATE: round=5 -->\n# copy\n"))
    check("a DRAFT, unsent file is recognised",
          is_unsent_draft("# R5 winner announcement\n\n**DRAFT, unsent.** Outbound is Zaal's tap.\n"))
    # THE REAL LEAK, pinned. rounds/daily/d01/winner-announce.md opened "NOTHING HERE HAS
    # BEEN POSTED" and served 200 because neither the marker nor .vercelignore reached it.
    check("a file whose bold opening says nothing has been posted IS a draft",
          is_unsent_draft("# Round one - winner announcement, UNSENT\n\n"
                          "**NOTHING HERE HAS BEEN POSTED.** Zaal posts.\n"))
    check("UNSENT in the title alone is enough",
          is_unsent_draft("# Round one - winner announcement, UNSENT\n\nbody\n"))
    # AND THE FALSE POSITIVE THAT COST A PASS, pinned the other way: a record that MENTIONS
    # unsent copy is not unsent copy, and the first version of the rule above flagged two.
    check("a record that merely mentions unsent copy is NOT a draft",
          not is_unsent_draft("# R5\n\nCopy is written and unsent at winner-announce.md; "
                              "it has not gone out.\n"))
    check("outbound copy is recognised by filename whatever it says inside",
          "winner-announce.md" in OUTBOUND_NAMES and "ANNOUNCE.md" in OUTBOUND_NAMES
          and "README.md" not in OUTBOUND_NAMES)
    check("an ordinary doc is not treated as a draft",
          not is_unsent_draft("# Promise audit\n\nR1 kept every promise.\n"))
    check("a directory entry covers files beneath it",
          is_unserved("rounds/r3/cast-templates/femmie-dm.md", pats))
    check("an exact path is covered",
          is_unserved("docs/owed-credit.md", pats))
    check("a glob in the middle is covered",
          is_unserved("rounds/r5/winner-announce.md", pats))
    check("an unrelated doc is NOT reported unserved",
          not is_unserved("docs/PROMISE-AUDIT.md", pats))
    return passed


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()

    if args.selftest:
        print("check-site-claims selftest")
        okd = _selftest()
        print("selftest:", "passed" if okd else "FAILED")
        return 0 if okd else 1

    status = load_round_status()
    vercel = json.loads((REPO_ROOT / "vercel.json").read_text())
    matchers = rewrite_matchers(vercel)
    exists = lambda rel: (REPO_ROOT / rel).exists()

    pages = sorted(p for p in REPO_ROOT.glob("**/*.html")
                   if ".git" not in p.parts and "node_modules" not in p.parts)
    if not pages:
        print("FAIL no HTML pages found - this check would pass on an empty repo")
        return 1

    any_open = any(s in CAN_SUBMIT for s in status.values())
    problems = 0
    age = snapshot_age_hours()
    # Name the surface in the sentence that carries the claim. This reads a snapshot, not the
    # chain, and the old wording said otherwise.
    if age is None:
        age_note = "snapshot age UNKNOWN"
    else:
        age_note = f"snapshot {age:.1f}h old"
    print(f"Site claim sweep - {len(pages)} page(s), "
          f"{len(status)} round(s) from data/rounds-live.json ({age_note}), "
          f"{'a round is OPEN' if any_open else 'none open'}\n")
    print("  NOTE   this sweep compares pages against that file, not against the chain, and "
          "gallery.html is generated from it - so a clean result means the pages agree with the "
          "snapshot. Run refresh-rounds.py first if you need it to mean more.\n")
    for p in pages:
        html = p.read_text()
        rel = p.relative_to(REPO_ROOT)
        for msg in stale_invitations(html, status):
            print(f"  STALE  {rel}: {msg}")
            problems += 1
        for msg in unsupported_live_claims(html, any_open):
            print(f"  CLAIM  {rel}: {msg}")
            problems += 1
        for msg in dead_links(html, matchers, exists):
            print(f"  DEAD   {rel}: {msg}")
            problems += 1

    # Markdown is served too, and `/round/:n` maps straight onto a round README. Measured
    # against production 2026-09-09: text/markdown 200 for /round/2, /round/3, /round/5,
    # /docs/*.md, /rounds/*/*.md, /assets/**/*.md, /pipeline/*.md and /CONTRIBUTING.md.
    # The single exception is the root /README.md, which 404s - so it is scanned for
    # GitHub's sake, where it is the repo's front page, rather than for the site's.
    # Only the claim rules run here: markdown links are a different syntax and resolving
    # them is a separate job from checking what a page asserts.
    docs = sorted(p for p in REPO_ROOT.glob("**/*.md")
                  if not {".git", "node_modules", ".handoffs"} & set(p.parts))
    ignore = vercelignore_patterns()
    skipped = 0
    for p in docs:
        text = p.read_text()
        rel_s = str(p.relative_to(REPO_ROOT))
        outbound_by_shape = p.name in OUTBOUND_NAMES
        if (is_unsent_draft(text) or outbound_by_shape) and not is_unserved(rel_s, ignore):
            why = ("outbound copy by filename" if outbound_by_shape and not is_unsent_draft(text)
                   else "unsent draft")
            print(f"  PUBLIC {rel_s}: {why} is servable - add it to .vercelignore")
            problems += 1
        if is_archived_copy(text):
            skipped += 1
            continue
        rel = p.relative_to(REPO_ROOT)
        for msg in stale_invitations(text, status, flavor="md"):
            print(f"  STALE  {rel}: {msg}")
            problems += 1
        for msg in unsupported_live_claims(text, any_open, flavor="md"):
            print(f"  CLAIM  {rel}: {msg}")
            problems += 1
    # "scanned", not "served". Measured 2026-09-09 against production: every markdown file
    # in the repo returns 200 as text/markdown - docs/, rounds/, assets/, pipeline/,
    # CONTRIBUTING.md - EXCEPT the root README.md, which 404s. So one of these is checked
    # for GitHub's sake rather than the site's, and a label saying "served" would be a
    # claim this script cannot support about the one file it is wrong for.
    print(f"  ({len(docs)} markdown file(s) scanned, {skipped} declared copy or draft)")

    print()
    if problems:
        print(f"{problems} problem(s). Every one of these is what an entrant sees.")
        return 1
    print("No page invites anyone into a closed round, and no internal link is dead.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
