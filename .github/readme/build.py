"""README graphics for Bridge Kit.

Started from the premium-readme starter (scripts/build_readme.py), with readme_kit.py
(unchanged) beside it. Sections 1 and 2 come from the repo: the words from the README
word list, the colours from .claude-plugin/icon.png, the faces from the publisher's
wordmark. Section 3 draws the icon's arch in four panels; session.svg replays an advise run.

    py -m pip install fonttools brotli uharfbuzz pillow          (Python 3.10+)
    py .github/readme/build.py                  # every panel, then the checks
    py .github/readme/build.py hero footer      # only the named panels
"""

import sys
from pathlib import Path

from readme_kit import T, Theme, d, document, eyebrow, face, label, para, qwrap, run, runs, setup, toks

HERE = Path(__file__).resolve().parent

# ================================================================ 1. the project
# Every line traces to the truth inventory and the humanized word list.
NAME = "Bridge Kit"
KIND = "Claude Code plugin"
HEADLINE = "Your local Claude Code setup, *packed for claude.ai*"
TAGLINE = ("Reads your skills, MCP servers and repos, suggests how to set up a claude.ai Project, "
           "and packs each piece where claude.ai can load it, checked for secrets first.")
FLOW_LABEL = "One run of /bridge-kit:bridge"
STAGES = [
    ("names only", "Inventory", "Lists your setup by name. Server env and headers show as key names only."),
    ("9 places", "Sort", "A read-only agent gives each item one destination and a one-line reason."),
    ("kit folder", "Build", "Writes skill zips, a repo .claude/ folder, a connector list and draft instructions."),
    ("13 rules", "Secret check", "Scans every file. A hit blocks that zip and shows only path:line rule."),
    ("your call", "Checklist", "Stops at UPLOAD-CHECKLIST.md. You upload from your browser, when you say go."),
]
FOOT = "MIT License"

# The signature panel (bridge.svg)
BRIDGE_NUM, BRIDGE_LABEL = "01", "Where each piece goes"
BRIDGE_HEAD = "Each item gets *one place to live*"
LOCAL_TITLE = "On this computer"
LOCAL = ["Skills", "Agents and commands", "Plugins", "MCP servers", "Settings and hooks", "CLAUDE.md files",
         "Auto memory"]
CLOUD_TITLE = "On claude.ai and in the cloud"
CLOUD = ["Skill upload", "Plugin marketplace", "Repo .claude/ folder", "Connectors", "Environment setup",
         "CI and env variables", "Project memory", "Already there"]
GATE_LABEL, GATE_RULES = "Secret check", "13 rules"
BLOCK_LABEL, BLOCK_NOTE = "Blocked", "path:line rule · no zip"
STAY_LABEL = "Stays here"
STAY_BODY = "Anything that needs this machine: stdio MCP servers, GPU work, desktop apps, LAN devices."
BRIDGE_ALT = ("Where each piece goes. Each item gets one place to live. On this computer: "
              "skills, agents and commands, plugins, MCP servers, settings and hooks, CLAUDE.md files, auto memory. "
              "On claude.ai and in the cloud: skill upload, plugin marketplace, repo .claude/ folder, connectors, "
              "environment setup, CI and env variables, project memory, already there. A secret check with 13 rules "
              "sits at the top of the bridge; an item with a secret is blocked there, reported as path:line rule, "
              "and gets no zip. Anything that needs this machine stays here: stdio MCP servers, GPU work, desktop "
              "apps, LAN devices.")
FLOW_NUM = "02"
FOOT_LEFT, FOOT_RIGHT = "~/.claude", "claude.ai"      # mono labels under the hero arch's feet

# ================================================================ 2. the look
BG = "#12161e"        # icon.png background pixel
SURFACE = "#1a1e26"   # BG mixed 4% toward HEAD
LINE = "#2b3037"      # BG mixed 12% toward HEAD
HEAD = "#ebebe6"      # icon.png arch pixel
DIM = "#a6a7a6"       # 68% toward HEAD
FAINT = "#747678"     # 45% toward HEAD
ACCENT = "#c8281e"    # Chosen Systems vermilion (publisher mark)
# Accent rule: 3.2:1 on BG, so strokes, dots, the pulse, the blocked mark, large numbers and
# headline emphasis (60 px and up) only; never running text or labels under 28 px (bar the
# kit's eyebrow number). Grain off: a true dark ground, like the icon.

FAMILIES = {
    "Newsreader": "Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800",
    "JetBrains Mono": "JetBrains+Mono:wght@100..800",
}
FACES = {
    "head": ("Newsreader", "normal", {"wght": 500, "opsz": 60}),
    "head-i": ("Newsreader", "italic", {"wght": 500, "opsz": 60}),
    "body": ("Newsreader", "normal", {"wght": 400, "opsz": 16}),
    "label": ("JetBrains Mono", "normal", {"wght": 500}),
    "label-b": ("JetBrains Mono", "normal", {"wght": 700}),
    "mono": ("JetBrains Mono", "normal", {"wght": 400}),
}
SUBSETS = {}

W = 1280
X = 64                # panel side margin

# The arch, traced from .claude-plugin/icon.png (512 px): a half circle centred at (256, 300)
# with outer radius 179 and inner 150 (mid radius 164.5, stroke 29); the deck from y 300 to
# 322 spanning x 76..436; posts 19 wide, centred 160 from the axis, rising to y 190.
# Everything below is in units of the mid radius r.
ARCH_SW = 29 / 164.5
DECK_H = 22 / 164.5
DECK_HALF = 180 / 164.5
POST_W = 19 / 164.5
POST_X = 160 / 164.5
POST_TOP = 110 / 164.5


def configure():
    """Refuse to build until sections 1 and 2 are filled in from the target repo."""
    blank = [n for n in ("NAME", "KIND", "HEADLINE", "TAGLINE", "FLOW_LABEL", "STAGES", "FOOT",
                         "BG", "SURFACE", "LINE", "HEAD", "DIM", "FAINT", "ACCENT", "FAMILIES", "FACES")
             if not globals()[n]]
    if blank:
        raise SystemExit("build.py is not filled in yet: " + ", ".join(blank) + ".\n"
                         "Sections 1 and 2 come from the target repo (SKILL.md steps 1 and 2); "
                         "there are no defaults.")
    if "body" not in FACES:
        raise SystemExit("FACES needs a 'body' role for running text.")
    if not 3 <= len(STAGES) <= 6:
        raise SystemExit(f"STAGES has {len(STAGES)} entries; the flow panel takes 3 to 6.")
    setup(HERE, Theme(bg=BG, line=LINE, head=HEAD, dim=DIM, faint=FAINT, accent=ACCENT, width=W),
          FACES, FAMILIES, SUBSETS)


def plain(text):
    return text.replace("*", "")


def f1(v):
    return f"{v:.1f}"


# ================================================================ the arch
def arch(cx, cy, r, motion=None):
    """The icon's arch on a deck with its two posts. cy is the deck's top edge (the arch's
    feet and the circle centre). motion = (arch_delay, deck_delay, post_delay) or None.
    Returns (arch_svg, deck_svg, posts_svg) so callers can layer travellers between them."""
    sw = r * ARCH_SW
    if motion:
        da, dd, dp = motion
        acls = f'class="draw" {d(da)} pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" '
        dcls, pcls = f'class="grow" {d(dd)} ', f'class="fade" {d(dp)}'
    else:
        acls = dcls = pcls = ""
    a = (f'<path {acls}d="M{f1(cx - r)} {f1(cy)}A{f1(r)} {f1(r)} 0 0 1 {f1(cx + r)} {f1(cy)}" '
         f'fill="none" stroke="{HEAD}" stroke-width="{f1(sw)}"/>')
    dh = r * DECK_HALF
    deck = f'<rect {dcls}x="{f1(cx - dh)}" y="{f1(cy)}" width="{f1(2 * dh)}" height="{f1(r * DECK_H)}" fill="{HEAD}"/>'
    pw, pt = r * POST_W, r * POST_TOP
    posts = "".join(f'<rect x="{f1(cx + s * r * POST_X - pw / 2)}" y="{f1(cy - pt)}" width="{f1(pw)}" '
                    f'height="{f1(pt)}" fill="{HEAD}"/>' for s in (-1, 1))
    return a, deck, f'<g {pcls}>{posts}</g>' if pcls else posts


def bead(cx, cy, r, fill, cls, delay=None, extra=""):
    """A dot riding the arch's stroke: placed at the left foot, rotated about the circle centre.
    A BG ring keeps it legible on the HEAD stroke."""
    sw = r * ARCH_SW
    dr, ring = sw * .22, sw * .08
    st = f' {d(delay)}' if delay is not None else ""
    return (f'<g class="{cls}"{st}><circle {extra}cx="{f1(cx - r)}" cy="{f1(cy)}" r="{f1(dr)}" fill="{fill}" '
            f'stroke="{BG}" stroke-width="{f1(ring)}"/></g>')


def blurb(text, size, maxw, lh, fill, key="body"):
    """Wrapped paragraph like the kit's para(), except a word wider than the column breaks
    after its hyphens (UPLOAD-CHECKLIST.md would otherwise run out of a flow card).
    Returns (svg, line_count)."""
    f = face(key)
    toks_ = []                                       # (text, joins the previous token without a space)
    for word in text.split():
        if f.width(word, size) > maxw and "-" in word:
            parts = word.split("-")
            toks_ += [(p + "-", i > 0) for i, p in enumerate(parts[:-1])] + [(parts[-1], True)]
        else:
            toks_.append((word, False))
    lines, cur = [], ""
    for t, glued in toks_:
        trial = cur + t if glued or not cur else f"{cur} {t}"
        if cur and f.width(trial, size) > maxw:
            lines.append(cur)
            cur = t
        else:
            cur = trial
    lines.append(cur)
    too_wide = [ln for ln in lines if f.width(ln, size) > maxw]
    if too_wide:
        raise SystemExit(f"blurb line wider than {maxw:.0f}px at {size}px: {too_wide}")
    return "".join(T(key, size, ln, 0, i * lh, fill)[0] for i, ln in enumerate(lines)), len(lines)


def rot_css(cls, cx, cy):
    return f".{cls}{{transform-box:view-box;transform-origin:{f1(cx)}px {f1(cy)}px}}"


# ================================================================ 3. panels
def hero():
    """Name, headline revealed line by line, tagline in the left column; the icon's arch on
    the right, drawn in, with one dot crossing it every 7 s."""
    px = 700                                         # the text column ends here
    colw = px - X - 48

    def lines_at(size):
        out, cur, w = [], [], 0.0
        for key, word, fill in toks(HEADLINE):
            ww = face(key).width(word + " ", size)
            if cur and w + ww > colw:
                out.append(cur)
                cur, w = [], 0.0
            cur.append((key, word + " ", fill))
            w += ww
        return out + [cur]

    size = 84
    while len(lines_at(size)) > 3 and size > 40:     # shrink until the headline sits in three lines
        size -= 2
    lines = lines_at(size)
    lh = size * 1.08
    base = [150 + size + i * lh for i in range(len(lines))]

    body, defs = [], []
    name, _, _ = T("head", 40, NAME, X, 84, HEAD)
    body.append(f'<g class="fade" {d(.15)}>{name}{label(KIND, X + 2, 112, size=12)[0]}</g>')
    for i, (parts, y) in enumerate(zip(lines, base, strict=True)):
        defs.append(f'<clipPath id="ln{i}"><rect x="0" y="{y - size:.0f}" width="{px}" height="{size * 1.3:.0f}"/></clipPath>')
        body.append(f'<g clip-path="url(#ln{i})"><g class="rise" {d(.4 + i * .13)}>{runs(parts, size, X, y)[0]}</g></g>')
    ty = base[-1] + 72
    tag, n = para("body", 22, TAGLINE, X, ty, min(colw, 640), 33, DIM)
    body.append(f'<g class="up" {d(1.1)}>{tag}</g>')
    h = round(ty + (n - 1) * 33 + 76)
    body.append(f'<line class="grow" {d(1.4)} x1="{X}" y1="{h - 40.5}" x2="{X + 120}" y2="{h - 40.5}" '
                f'stroke="{ACCENT}" stroke-width="2"/>')

    # the arch, centred in the right-hand area (760..1216)
    r = 176
    cx = (760 + W - X) / 2
    top, below = r * (1 + ARCH_SW / 2), r * DECK_H + 44     # extent above and below the deck line
    cy = round((h - top - below) / 2 + top)
    a, deck, posts = arch(cx, cy, r, motion=(.5, 1.35, 1.75))
    lab_y = cy + r * DECK_H + 38
    feet = "".join(T("label", 16, t, cx + s * r, lab_y, DIM, anchor="middle", track=.02)[0]
                   for t, s in ((FOOT_LEFT, -1), (FOOT_RIGHT, 1)))
    period, start = 7, 3.2
    css = (rot_css("hdot", cx, cy)
           + f".hdot{{animation:hdot {period}s {start}s infinite both}}"
           "@keyframes hdot{0%{transform:rotate(0deg);opacity:0;animation-timing-function:linear}"
           "20%{opacity:1}44%{opacity:1}64%{transform:rotate(180deg);opacity:0}100%{transform:rotate(180deg);opacity:0}}"
           "@media (prefers-reduced-motion:reduce){.hdot{display:none}}")
    body.append(a + bead(cx, cy, r, HEAD, "hdot") + deck + posts)
    body.append(f'<g class="fade" {d(2.15)}>{feet}</g>')
    document("hero.svg", h, f"{NAME}. {plain(HEADLINE)}. {TAGLINE}", "".join(body), css, "".join(defs))


def bridge():
    """The signature panel: your setup on one bank, claude.ai on the other, the arch between
    them, and a secret check at its crown that stops one item."""
    body = [eyebrow(BRIDGE_NUM, BRIDGE_LABEL, X, 72)]
    q, last = qwrap(toks(BRIDGE_HEAD), 42, X, 128, W - 2 * X, 50, delay=.25)
    body.append(q)

    title_y = last + 78
    row0, pitch = title_y + 50, 38
    ty = 21.5

    def bank(title, items, x0, delay):
        # tracked caps at the kit's label size, tracking eased so the cloud title fits its bank
        out = [f'<g class="up" {d(delay)}>{T("label", 12 * 1.18, title.upper(), x0, title_y, FAINT, track=.1)[0]}</g>']
        for i, item in enumerate(items):
            y = row0 + i * pitch
            out.append(f'<g class="up" {d(delay + .15 + i * .08)}>'
                       f'<rect x="{x0}" y="{y - 11}" width="8" height="8" fill="{LINE}"/>'
                       f'{T("body", ty, item, x0 + 22, y, HEAD)[0]}</g>')
        return "".join(out)

    right_x = 920
    body.append(bank(LOCAL_TITLE, LOCAL, X, .5))
    body.append(bank(CLOUD_TITLE, CLOUD, right_x, .7))

    # the arch: feet at the banks' inner edges, deck along the bottom
    deck_y = row0 + (len(CLOUD) - 1) * pitch + 8
    cx = W / 2
    r = round((cx - 380) / DECK_HALF)
    sw = r * ARCH_SW
    a, deck, posts = arch(cx, deck_y, r, motion=(.4, 1.25, 1.6))
    outer, inner = deck_y - r - sw / 2, deck_y - r + sw / 2

    # travellers: 7 slots on a 9 s loop, slot 0 is the blocked (accent) item
    period, slots, start = 9.0, 7, -.8               # negative: the first block lands ~5 s in
    beads = []
    for k in range(1, slots):
        delay = start + period * k / slots - 2 * period
        beads.append(bead(cx, deck_y, r, HEAD, "bd", delay))
    drop = sw / 2 + 26
    blk = (f'<g class="blk">{bead(cx, deck_y, r, ACCENT, "blkdot", extra="")}</g>')
    # blocked callout under the crown
    dot_y = deck_y - r + drop
    call = (f'<circle cx="{f1(cx)}" cy="{f1(dot_y)}" r="{f1(sw * .22 + 9)}" fill="none" stroke="{ACCENT}" '
            f'stroke-opacity=".45" stroke-width="1.5"/>'
            + label(BLOCK_LABEL, cx, dot_y + 44, HEAD, size=12, anchor="middle", key="label-b")[0]
            + T("mono", 15, BLOCK_NOTE, cx, dot_y + 70, DIM, anchor="middle")[0])

    gap = sw * .22 + sw * .08 + 7
    ticks = "".join(f'<line x1="{f1(cx + s * gap)}" y1="{f1(outer - 12)}" x2="{f1(cx + s * gap)}" '
                    f'y2="{f1(inner + 6)}" stroke="{ACCENT}" stroke-width="3"/>' for s in (-1, 1))
    gate_lbl = (label(GATE_LABEL, cx, outer - 50, HEAD, size=12, anchor="middle", key="label-b")[0]
                + T("mono", 15, GATE_RULES, cx, outer - 26, DIM, anchor="middle")[0])

    p = period
    css = [rot_css("bd", cx, deck_y), rot_css("blk", cx, deck_y),
           f".bd{{animation:bd {p}s linear infinite both}}"
           "@keyframes bd{0%{transform:rotate(0deg);opacity:0}13%{opacity:0}20%{opacity:1}80%{opacity:1}"
           "87%,100%{opacity:0}100%{transform:rotate(180deg)}}",
           # slot 0 rides at the same speed to the crown (50%), waits, drops out of the lane
           f".blk{{transform:rotate(90deg);animation:blk {p}s linear {start}s infinite both}}"
           "@keyframes blk{0%{transform:rotate(0deg)}50%,100%{transform:rotate(90deg)}}",
           f".blkdot{{transform:translateX({f1(drop)}px);animation:blkdot {p}s {start}s infinite both}}"
           "@keyframes blkdot{0%,13%{transform:none;opacity:0}20%{opacity:1}53%{transform:none;"
           "animation-timing-function:cubic-bezier(.5,0,.3,1)}59%{transform:translateX(" + f1(drop) + "px)}"
           "88%{opacity:1}94%,100%{opacity:0;transform:translateX(" + f1(drop) + "px)}}",
           f".call{{animation:call {p}s {start}s infinite both}}"
           "@keyframes call{0%,56%{opacity:0}62%,88%{opacity:1}94%,100%{opacity:0}}",
           "@media (prefers-reduced-motion:reduce){.bd{display:none}}"]

    body.append(a)
    body.append(f'<g class="fade" {d(1.2)}>{"".join(beads)}</g>')
    body.append(deck + posts)
    body.append(f'<g class="fade" {d(1.9)}>{ticks}{gate_lbl}</g>')
    body.append(f'<g class="fade" {d(1.2)}>{blk}<g class="call">{call}</g></g>')

    # stays-local strip
    rule_y = deck_y + r * DECK_H + 44
    sy = rule_y + 44
    sl, _, sw_l = label(STAY_LABEL, X, sy, FAINT, size=11)
    body.append(f'<line class="grow" {d(2.0)} x1="{X}" y1="{rule_y + .5}" x2="{W - X}" y2="{rule_y + .5}" stroke="{LINE}"/>')
    body.append(f'<g class="up" {d(2.2)}>{sl}{T("body", 19, STAY_BODY, X + sw_l + 28, sy + 1, DIM)[0]}</g>')
    document("bridge.svg", round(sy + 40), BRIDGE_ALT, "".join(body), "\n".join(css))


def flow():
    """The real pipeline as a row of cards on a rail, with a pulse travelling stage to stage."""
    n, gap, top = len(STAGES), 16, 150
    cw = (W - 2 * X - gap * (n - 1)) / n
    tsize = 30
    while max(face("head").width(title, tsize) for _, title, _ in STAGES) > cw - 48 and tsize > 20:
        tsize -= 1
    blurbs = [blurb(text, 16.5, cw - 48, 25, DIM) for _, _, text in STAGES]
    ch = 150 + max(lines for _, lines in blurbs) * 25
    rail_y = top + ch + 44
    span = W - 2 * X
    css = [".pulse{animation:pulse 8s linear 1.2s infinite}"
           f"@keyframes pulse{{from{{transform:translateX(0)}}to{{transform:translateX({span}px)}}}}"]
    body = [eyebrow(FLOW_NUM, FLOW_LABEL, X, 96),
            f'<line class="grow" {d(.4)} x1="{X}" y1="{rail_y}" x2="{W - X}" y2="{rail_y}" stroke="{LINE}"/>']
    for i, (tag, title, _) in enumerate(STAGES):
        x = X + i * (cw + gap)
        cx, dl = x + cw / 2, .4 + i * .14
        at = (cx - X) / span * 100                   # when the pulse passes this card, as a % of the loop
        css.append(f"@keyframes lit{i}{{0%,{max(at - 6, 0):.1f}%{{opacity:0}}{at:.1f}%{{opacity:1}}"
                   f"{min(at + 16, 99):.1f}%,100%{{opacity:0}}}}.lit{i}{{animation:lit{i} 8s linear 1.2s infinite;opacity:0}}")
        card = [f'<rect x="{x:.1f}" y="{top}" width="{cw:.1f}" height="{ch}" rx="14" fill="{SURFACE}" stroke="{LINE}"/>',
                f'<rect class="lit{i}" x="{x:.1f}" y="{top}" width="{cw:.1f}" height="{ch}" rx="14" fill="{ACCENT}" '
                f'fill-opacity=".07" stroke="{ACCENT}" stroke-opacity=".8"/>',
                T("label-b", 14, f"{i + 1:02d}", x + 24, top + 44, ACCENT, track=.1)[0],
                label(tag, x + cw - 24, top + 44, size=12, anchor="end")[0],
                T("head", tsize, title, x + 24, top + 100, HEAD)[0],
                f'<g transform="translate({x + 24:.1f} {top + 136})">{blurbs[i][0]}</g>']
        body.append(f'<g class="up" {d(dl)}>{"".join(card)}</g>')
        body.append(f'<circle cx="{cx:.1f}" cy="{rail_y}" r="4" fill="{BG}" stroke="{DIM}" stroke-width="1.5" class="fade" {d(dl)}/>')
    body.append(f'<g class="pulse"><circle cx="{X}" cy="{rail_y}" r="14" fill="{ACCENT}" opacity=".18"/>'
                f'<circle cx="{X}" cy="{rail_y}" r="4.5" fill="{ACCENT}"/></g>')
    alt = f"{FLOW_LABEL}: " + "; ".join(f"{i + 1}. {title}, {blurb}" for i, (_, title, blurb) in enumerate(STAGES))
    document("flow.svg", rail_y + 56, alt, "".join(body), "\n".join(css))


def footer():
    """Rule, the arch mark beside the name, the licence."""
    f = face("head")
    size, base = 28, 88
    cap = f.tt["OS/2"].sCapHeight * size / f.upem
    mid = base - cap / 2                             # the name's cap-height centre
    r = 15
    top, bot = r * (1 + ARCH_SW / 2), r * DECK_H     # mark extent above and below its deck line
    cy = mid + (top - bot) / 2
    mx = X + r * DECK_HALF
    a, deck, posts = arch(mx, cy, r)
    nx = X + 2 * r * DECK_HALF + 16
    body = [f'<line x1="{X}" y1="40.5" x2="{W - X}" y2="40.5" stroke="{LINE}" class="grow" {d(.2)}/>',
            f'<g class="fade" {d(.5)}>{a}{deck}{posts}{T("head", size, NAME, nx, base, HEAD)[0]}'
            f'{label(FOOT, W - X, 86, size=11.5, anchor="end")[0]}</g>']
    document("footer.svg", 128, f"{NAME}. {FOOT}.", "".join(body))


# ---------------------------------------------------------------- advise panel
# What a run prints, from /bridge-kit:advise on the demo setup in the README caption
# (11 skills, 2 MCP servers, one Next.js repo with Sentry and Netlify), 2026-12-12.
RUN_CWD = "~/code/acme-web"
RUN_CMD = "/bridge-kit:advise"
RUN_SCANNED = "Scanned 11 skills, 2 MCP servers, 1 repo (acme/acme-web)"
RUN_FIX = [
    ("high", ".env exists and .gitignore does not cover it"),
    ("medium", 'Skill "r3f-canvas" has < or > in its description'),
    ("medium", 'Skill "standup" uses a front-matter key claude.ai refuses: argument-hint'),
    ("medium", "Repo acme-web has no CLAUDE.md"),
]
RUN_TASKS = [("Morning brief", "weekdays 08:00"), ("Error triage", "daily 12:00"), ("Site health", "Thursdays 13:00"),
             ("Dependency and secrets sweep", "Wednesdays 15:00"), ("Claude config drift", "Mondays 14:00"),
             ("Project memory tidy", "1st of the month 16:00")]
RUN_NEXT = "Add .env* to .gitignore in acme-web?"
RUN_NEXT_NOTE = "Nothing changes until you say yes."
SEV = {"high": "#f87171", "medium": "#fbbf24"}   # severity is data, not decoration: red and amber only here


def session():
    """An advise run, typed and answered line by line, on a loop, in the terminal of the bridge look."""
    cycle, bar = 14, 52
    rows, y = [], 132

    def row(svg, dy):
        nonlocal y
        rows.append((y, svg))
        y += dy

    row(T("mono", 15, RUN_SCANNED, X, 0, FAINT)[0], 50)
    row(T("head", 19, "Fix first", X, 0, HEAD)[0], 38)
    for sev, what in RUN_FIX:
        row(label(sev, X, 0, SEV[sev], size=10.5)[0] + T("body", 18, what, X + 132, 0, HEAD)[0], 34)
    y += 18
    row(T("head", 19, "Suggested scheduled tasks", X, 0, HEAD)[0], 38)
    for title, when in RUN_TASKS:
        row(T("body", 18, title, X, 0, HEAD)[0] + T("mono", 15, when, X + 420, 0, FAINT)[0], 31)
    y += 22
    nxt = (f'<rect x="{X - 18}" y="-30" width="{W - 2 * X + 36}" height="48" rx="10" fill="{BG}" stroke="{LINE}"/>'
           + runs([("label-b", "NEXT  ", HEAD), ("body", RUN_NEXT + "  ", HEAD), ("body", RUN_NEXT_NOTE, DIM)], 18, X, 0)[0])
    row(nxt, 40)
    h = y + 28

    css = [f".type{{animation:type {cycle}s steps(18,end) infinite}}@keyframes type{{0%{{width:0}}12%,100%{{width:{W}px}}}}"]
    body = [f'<rect width="{W}" height="{bar}" fill="{BG}"/>',
            f'<line x1="0" y1="{bar}.5" x2="{W}" y2="{bar}.5" stroke="{LINE}"/>']
    body += [f'<circle cx="{28 + i * 22}" cy="{bar / 2}" r="6.5" fill="{LINE}"/>' for i in range(3)]
    body.append(T("mono", 14, f"claude  ·  {RUN_CWD}", 104, bar / 2 + 5, FAINT)[0])
    body.append(T("mono", 18, "›", X, 98, ACCENT)[0])
    body.append(f'<g clip-path="url(#typed)">{T("mono", 18, RUN_CMD, X + 24, 98, HEAD)[0]}</g>')
    span = 70
    for i, (ry, svg) in enumerate(rows):
        p = 16 + span * i / len(rows)
        css.append(f"@keyframes r{i}{{0%,{p:.1f}%{{opacity:0;transform:translateY(8px)}}{p + 2.5:.1f}%,94%{{opacity:1;transform:none}}100%{{opacity:0}}}}"
                   f".r{i}{{animation:r{i} {cycle}s ease-out infinite}}")
        body.append(f'<g transform="translate(0 {ry})"><g class="r{i}">{svg}</g></g>')
    defs = f'<clipPath id="typed"><rect class="type" x="{X + 20}" y="76" width="{W}" height="32"/></clipPath>'
    alt = (f"A {RUN_CMD} run on a demo setup. {RUN_SCANNED}. Fix first: "
           + "; ".join(f"{s}: {w}" for s, w in RUN_FIX) + ". Suggested scheduled tasks: "
           + "; ".join(f"{t}, {w}" for t, w in RUN_TASKS) + f". Next: {RUN_NEXT} {RUN_NEXT_NOTE}")
    document("session.svg", h, alt, "".join(body), "\n".join(css), defs, bg=SURFACE)


PANELS = {
    "hero": hero,
    "bridge": bridge,
    "flow": flow,
    "session": session,
    "footer": footer,
}

if __name__ == "__main__":
    configure()
    run(PANELS, sys.argv[1:])
