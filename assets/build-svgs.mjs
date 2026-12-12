// Builds assets/hero.svg and assets/advise-run.svg (CSS-animated, reduced-motion aware) from a
// real advise run. Usage: node assets/build-svgs.mjs <advice-kit-dir> assets
import { readFileSync, writeFileSync } from 'node:fs';
const [kit, outDir] = process.argv.slice(2);
const advice = JSON.parse(readFileSync(`${kit}/advice.json`, 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SANS = `-apple-system,'Segoe UI',Inter,Helvetica,Arial,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace`;
const reduce = `@media (prefers-reduced-motion: reduce){*{animation:none!important}.r{opacity:1!important}}`;

// ---------- hero: five steps lit in turn, a bar sweeping under them ----------
{
  const W = 1200, H = 420, cycle = 10;
  const steps = [['Scan', ['skills, MCP servers,', 'settings, your repos']], ['Explain', ['how a Project, memory', 'and tasks help you']], ['Suggest', ['instructions, memory,', 'tasks, skill bundles']], ['Flag', ['leaked keys, .env in git,', 'skills claude.ai refuses']], ['Set up', ['one step at a time,', 'a yes before each change']]];
  const cw = 206, gap = 16, x0 = 52, y0 = 250, ch = 126;
  const slot = 100 / (steps.length + 1);
  let css = `${reduce}
  .t{font-family:${SANS}}text.t:not([fill]){fill:#e2e8f0}.m{font-family:${MONO}}
  .card{fill:#0f172a;stroke:#1f2a44;stroke-width:1.2}
  .glow{fill:none;stroke:#5eead4;stroke-width:1.6;opacity:0}
  .bar{fill:#5eead4;transform-box:fill-box;transform-origin:left center;animation:bar ${cycle}s linear infinite}
  @keyframes bar{0%{transform:scaleX(0)}${(slot * steps.length).toFixed(1)}%{transform:scaleX(1)}92%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}`;
  steps.forEach((_, i) => {
    const a = (slot * i).toFixed(1), b = (slot * (i + 1)).toFixed(1);
    css += `\n  .g${i}{animation:g${i} ${cycle}s ease-in-out infinite}@keyframes g${i}{0%,${a}%{opacity:0}${(+a + 3).toFixed(1)}%,${b}%{opacity:1}${(+b + 6).toFixed(1)}%,100%{opacity:.25}}`;
    css += `\n  .n${i}{animation:n${i} ${cycle}s ease-in-out infinite}@keyframes n${i}{0%,${a}%{fill:#475569}${(+a + 3).toFixed(1)}%,100%{fill:#5eead4}}`;
  });
  const cards = steps.map(([t, d], i) => {
    const x = x0 + i * (cw + gap);
    return `<rect class="card" x="${x}" y="${y0}" width="${cw}" height="${ch}" rx="12"/><rect class="glow g${i}" x="${x}" y="${y0}" width="${cw}" height="${ch}" rx="12"/>
  <text class="t m n${i}" x="${x + 16}" y="${y0 + 28}" font-size="12">0${i + 1}</text>
  <text class="t" x="${x + 16}" y="${y0 + 54}" font-size="19" font-weight="600">${t}</text>
  ${d.map((l, j) => `<text class="t" x="${x + 16}" y="${y0 + 82 + j * 19}" font-size="13" fill-opacity=".62">${esc(l)}</text>`).join('')}`;
  }).join('\n  ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Bridge Kit: scan, explain, suggest, flag, set up">
  <title>Bridge Kit: scan, explain, suggest, flag, set up</title>
  <style>${css}</style>
  <defs><radialGradient id="bg" cx="8%" cy="-15%" r="95%"><stop offset="0" stop-color="#1e3a5f"/><stop offset=".62" stop-color="#0b1020"/></radialGradient></defs>
  <rect width="${W}" height="${H}" rx="16" fill="url(#bg)"/>
  <text class="t m" x="52" y="68" font-size="14" fill="#5eead4" letter-spacing="1">/bridge-kit:advise</text>
  <text class="t" x="50" y="124" font-size="44" font-weight="700" letter-spacing="-1">Bridge Kit</text>
  <text class="t" x="52" y="166" font-size="19" fill-opacity=".62">Sets up claude.ai Projects from the Claude Code setup you already have,</text>
  <text class="t" x="52" y="192" font-size="19" fill-opacity=".62">and tells you what to fix first.</text>
  ${cards}
  <rect x="${x0}" y="${y0 + ch + 18}" width="${5 * cw + 4 * gap}" height="3" rx="1.5" fill="#1f2a44"/>
  <rect class="bar" x="${x0}" y="${y0 + ch + 18}" width="${5 * cw + 4 * gap}" height="3" rx="1.5"/>
</svg>\n`;
  writeFileSync(`${outDir}/hero.svg`, svg);
}

// ---------- terminal: the command types, then the real findings appear line by line ----------
{
  const W = 1100, cycle = 14;
  const sevColor = { high: '#f87171', medium: '#fbbf24' };
  const fix = advice.gaps.filter((g) => g.severity === 'high' || g.severity === 'medium');
  const lines = []; let y = 92;
  const push = (html, dy = 28) => { lines.push({ y, html }); y += dy; };
  push(`<text class="t m" x="32" font-size="13" fill-opacity=".5">Scanned 11 skills, 2 MCP servers, 1 repo (acme/acme-web)</text>`, 40);
  push(`<text class="t" x="32" font-size="15" font-weight="600">Fix first</text>`, 30);
  for (const g of fix) {
    const what = g.what.replace(/^Repo [^:]+: /, '').replace(/ Fix:.*/, '');
    push(`<text class="t m" x="32" font-size="12" fill="${sevColor[g.severity]}">${g.severity.toUpperCase()}</text><text class="t" x="112" font-size="14">${esc(what.length > 110 ? what.slice(0, 108) + '…' : what)}</text>`, 26);
  }
  y += 14;
  push(`<text class="t" x="32" font-size="15" font-weight="600">Suggested scheduled tasks</text>`, 30);
  for (const t of advice.tasks) push(`<text class="t" x="32" font-size="14">${esc(t.title)}</text><text class="t m" x="330" font-size="12" fill-opacity=".5">${esc(t.when.replace(/ \S+\/\S+$| UTC$/, ''))}</text>`, 24);
  y += 18;
  push(`<rect x="24" y="-20" width="${W - 48}" height="34" rx="8" fill="#0c1426" stroke="#1f2a44"/><text class="t" x="38" font-size="14"><tspan fill="#5eead4">Next:</tspan> add .env* to .gitignore in acme-web? <tspan fill-opacity=".55">Nothing changes until you say yes.</tspan></text>`, 30);
  const H = y + 20;
  const typeEnd = 12, start = 16, span = 66;
  let css = `${reduce}
  .t{font-family:${SANS}}text.t:not([fill]){fill:#e2e8f0}.m{font-family:${MONO}}
  .type{animation:type ${cycle}s steps(18,end) infinite}
  @keyframes type{0%{width:0}${typeEnd}%,100%{width:190px}}
  .cur{animation:blink 1s step-end infinite}@keyframes blink{50%{opacity:0}}`;
  const rows = lines.map((l, i) => {
    const p = (start + (span * i) / lines.length).toFixed(1);
    css += `\n  .r${i}{animation:r${i} ${cycle}s ease-out infinite}@keyframes r${i}{0%,${p}%{opacity:0;transform:translateY(6px)}${(+p + 2.5).toFixed(1)}%,94%{opacity:1;transform:none}100%{opacity:0}}`;
    return `<g transform="translate(0 ${l.y})"><g class="r r${i}">${l.html}</g></g>`;
  }).join('\n  ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + 24}" width="${W}" height="${H + 24}" role="img" aria-label="A /bridge-kit:advise run: fix-first list, suggested scheduled tasks, and the first setup step waiting for a yes">
  <title>A /bridge-kit:advise run on a demo setup</title>
  <style>${css}</style>
  <defs><clipPath id="c"><rect class="type" x="50" y="58" width="0" height="26"/></clipPath></defs>
  <rect width="${W}" height="${H + 24}" rx="14" fill="#0f172a" stroke="#1f2a44"/>
  <path d="M0 14a14 14 0 0 1 14-14h${W - 28}a14 14 0 0 1 14 14v30H0z" fill="#0c1426"/>
  <circle cx="22" cy="22" r="6" fill="#334155"/><circle cx="42" cy="22" r="6" fill="#334155"/><circle cx="62" cy="22" r="6" fill="#334155"/>
  <text class="t m" x="84" y="27" font-size="13" fill-opacity=".45">claude · ~/code/acme-web</text>
  <text class="t m" x="32" y="76" font-size="15" fill="#5eead4">›</text>
  <text class="t m" x="50" y="76" font-size="15" clip-path="url(#c)">/bridge-kit:advise</text>
  <g transform="translate(0 24)">
  ${rows}
  </g>
</svg>\n`;
  writeFileSync(`${outDir}/advise-run.svg`, svg);
}
console.log('ok');
