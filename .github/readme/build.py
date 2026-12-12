"""README graphics for Bridge Kit, built with the premium-readme skill (Chosen-3/premium-readme).

Started from its STARTER for one project's README graphics.

Copy to <repo>/.github/readme/build.py, with readme_kit.py (unchanged) beside it.

Sections 1 and 2 are blank on purpose, and the build refuses to run until every value
is filled from the target repo: its own words, its own colours, its own typefaces.
Nothing here has a default look to fall back on, so nothing from another project can
leak in. Section 3 is scaffolding: five plain panels that prove the pipeline end to end.
Reshape them to the project, drop the ones it has no use for, and add at least one
panel only this project could have (the thing it does, drawn). For technique, read
examples/iad-defense/build.py; take nothing else from it.

    py -m pip install fonttools brotli uharfbuzz pillow          (Python 3.10+)
    py .github/readme/build.py                  # every panel, then the checks
    py .github/readme/build.py hero footer      # only the named panels
"""

import sys
from pathlib import Path

from readme_kit import T, Theme, d, document, eyebrow, face, label, para, photo, run, runs, setup, toks

HERE = Path(__file__).resolve().parent

# ================================================================ 1. the project
# Every line traces to the truth inventory (SKILL.md step 1) and comes from the word list
# written and run through the humanizer in SKILL.md step 4.
NAME = "Bridge Kit"             # as the repo writes it, capitalisation included
KIND = "Claude Code plugin"             # what kind of thing it is, 1-3 words, shown small under the name
HEADLINE = "Your Claude Code setup, *ready for Projects*"         # up to ~9 words; put *stars* round the phrase that carries the point
TAGLINE = "Reads your skills, MCP servers and repos, drafts a claude.ai Project for them, and sets it up with you one confirmed step at a time."          # one sentence: what it does, for whom
STACK = ["Claude Code plugin", "Node.js 18+", "No npm dependencies", "7 skills", "MIT licence"]            # what it is really built with, versions from the manifest: ["Rust 1.82", ...]
FLOW_LABEL = "What one run does"       # the name of the pipeline section: "How it works", "The request path", ...
STAGES = [
    ("Read", "Scan", "Lists skills, MCP servers, settings and repos by name. Secret values stay out."),
    ("Teach", "Explain", "Says in plain words what a Project changes for your setup."),
    ("Draft", "Suggest", "Writes instructions, memory, scheduled tasks and skill bundles to edit."),
    ("Check", "Flag", "Finds leaked keys, .env files git would commit, skills claude.ai refuses."),
    ("Ask", "Set up", "Shows each change and waits for a yes. Uploads stay yours to click."),
]           # 3-6 real stages, in order: [("Tag", "Title", "One plain sentence."), ...]
FOOT = "MIT licence"             # the licence or status the repo actually has: "MIT licence", "Private repository"
HERO_IMAGE = ""       # optional: "src/<name>.jpg", an original image (references/imagery.md)

# ================================================================ 2. the look
# From the project's own design system (theme file, CSS variables, app UI, logo, docs
# site). No design system: derive the palette from the product itself and write down
# where each colour came from. One accent.
BG = "#0b1020"        # night terminal; no design system in the repo, chosen for a CLI tool (brief, 2026-12-12)               # panel background
SURFACE = "#0f172a"          # card fill, one step off BG
LINE = "#1f2a44"             # hairlines
HEAD = "#e2e8f0"             # headline text
DIM = "#94a3b8"              # secondary text
FAINT = "#64748b"            # labels and captions
ACCENT = "#5eead4"    # terminal prompt teal; kept away from Anthropic orange so it never reads as official           # the single accent

# The project's own typefaces (what its UI, docs or logo are set in), from Google Fonts.
# FAMILIES maps a family to its css2 query; FACES pins one instance per role, e.g.
#   FAMILIES = {"Fraunces": "Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900"}
#   FACES    = {"head": ("Fraunces", "normal", {"wght": 500, "opsz": 72}), ...}
FAMILIES = {
    "Geist": "Geist:wght@100..900",
    "Geist Mono": "Geist+Mono:wght@100..900",
}
FACES = {            # a terminal tool: grotesk for prose, its mono twin for everything typed
    "head": ("Geist", "normal", {"wght": 600}),
    "head-i": ("Geist", "normal", {"wght": 600}),   # no italic: emphasis is the accent colour
    "body": ("Geist", "normal", {"wght": 400}),
    "label": ("Geist Mono", "normal", {"wght": 500}),
    "label-b": ("Geist Mono", "normal", {"wght": 700}),
    "mono": ("Geist Mono", "normal", {"wght": 400}),
}
SUBSETS = {}          # non-latin text only: {family: (css2 query, "the exact characters")}

W = 1280
X = 64                # panel side margin


def configure():
    """Refuse to build until sections 1 and 2 are filled in from the target repo."""
    blank = [n for n in ("NAME", "KIND", "HEADLINE", "TAGLINE", "STACK", "FLOW_LABEL", "STAGES", "FOOT",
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


# ================================================================ 3. panels (scaffolding)
def hero():
    """Name, headline with one emphasised phrase revealed line by line, tagline. With
    HERO_IMAGE set, the right side carries the image and the text keeps the left column."""
    image = HERE / HERO_IMAGE if HERO_IMAGE else None
    if image and not image.exists():
        raise SystemExit(f"HERO_IMAGE is set but {image} does not exist (references/imagery.md)")
    px = 700 if image else W                         # where the image panel starts
    colw = px - X - (48 if image else X)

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

    body, defs, css = [], [], ""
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
    if image:
        defs.append(f'<linearGradient id="seam" x1="0" x2="1"><stop offset="0" stop-color="{BG}"/>'
                    f'<stop offset="1" stop-color="{BG}" stop-opacity="0"/></linearGradient>')
        css = (".kb{transform-box:fill-box;transform-origin:50% 45%;animation:kb 2.4s cubic-bezier(.2,.7,.2,1) both}"
               "@keyframes kb{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:none}}")
        body.insert(0, f'<image class="kb" x="{px}" y="0" width="{W - px}" height="{h}" '
                       f'preserveAspectRatio="xMidYMid slice" href="{photo(image, W - px, h)}"/>'
                       f'<rect x="{px}" width="200" height="{h}" fill="url(#seam)"/>')
    document("hero.svg", h, f"{NAME}. {plain(HEADLINE)}. {TAGLINE}", "".join(body), css, "".join(defs))


def stack():
    """One strip: what the project is built with."""
    h, size, tr = 104, 14.5, 0.2
    lab, _, lw = label("Built with", 48, 60, size=12)
    x0, x1 = 48 + lw + 52, W - 48
    f = face("label")
    widths = [f.width(t.upper(), size, tr * size) for t in STACK]
    gap = (x1 - x0 - sum(widths)) / max(len(STACK) - 1, 1)
    if gap < 28:
        raise SystemExit("STACK does not fit one strip; keep the five to nine entries that matter.")
    body = [lab, f'<line x1="{48 + lw + 26:.1f}" y1="34" x2="{48 + lw + 26:.1f}" y2="70" stroke="{LINE}"/>']
    x = x0
    for i, (t, w) in enumerate(zip(STACK, widths, strict=True)):
        body.append(f'<g class="up" {d(.1 + i * .06)}>{T("label", size, t.upper(), x, 60, HEAD, track=tr)[0]}</g>')
        if i < len(STACK) - 1:
            body.append(f'<circle cx="{x + w + gap / 2:.1f}" cy="55" r="2" fill="{ACCENT}" class="fade" {d(.4 + i * .06)}/>')
        x += w + gap
    document("stack.svg", h, "Built with " + ", ".join(STACK) + ".", "".join(body))


def flow():
    """The real pipeline as a row of cards on a rail, with a pulse travelling stage to stage."""
    n, gap, top = len(STAGES), 16, 150
    cw = (W - 2 * X - gap * (n - 1)) / n
    tsize = 30
    while max(face("head").width(title, tsize) for _, title, _ in STAGES) > cw - 48 and tsize > 20:
        tsize -= 1
    blurbs = [para("body", 16.5, blurb, 0, 0, cw - 48, 25, DIM) for _, _, blurb in STAGES]
    ch = 150 + max(lines for _, lines in blurbs) * 25
    rail_y = top + ch + 44
    span = W - 2 * X
    css = [".pulse{animation:pulse 8s linear 1.2s infinite}"
           f"@keyframes pulse{{from{{transform:translateX(0)}}to{{transform:translateX({span}px)}}}}"]
    body = [eyebrow("01", FLOW_LABEL, X, 96),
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


def divider():
    """Decorative rule between sections (empty alt)."""
    body = (f'<line x1="0" y1="20" x2="{W}" y2="20" stroke="{LINE}"/>'
            f'<line class="spark" x1="0" y1="20" x2="{W}" y2="20" stroke="{ACCENT}" stroke-width="2" '
            f'stroke-dasharray="90 {W * 2}" stroke-linecap="round"/>')
    css = f".spark{{animation:spark 6s cubic-bezier(.5,0,.5,1) infinite}}@keyframes spark{{from{{stroke-dashoffset:90}}to{{stroke-dashoffset:-{W}}}}}"
    document("divider.svg", 40, "", body, css, card=False)


def footer():
    body = [f'<line x1="{X}" y1="40.5" x2="{W - X}" y2="40.5" stroke="{LINE}" class="grow" {d(.2)}/>',
            f'<g class="fade" {d(.5)}>{T("head", 28, NAME, X, 88, HEAD)[0]}'
            f'{label(FOOT, W - X, 86, size=11.5, anchor="end")[0]}</g>']
    document("footer.svg", 128, f"{NAME}. {FOOT}.", "".join(body))


# ---------------------------------------------------------------- signature panel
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
    """The thing only this project does: an advise run, typed and answered line by line, on a loop."""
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
           + runs([("body", "Next:  ", ACCENT), ("body", RUN_NEXT + "  ", HEAD), ("body", RUN_NEXT_NOTE, DIM)], 18, X, 0)[0])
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
    "stack": stack,
    "flow": flow,
    "session": session,
    "footer": footer,
}

if __name__ == "__main__":
    configure()
    run(PANELS, sys.argv[1:])
