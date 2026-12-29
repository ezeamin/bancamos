// Six phone mockups side by side (390x844 each). Rendered to one PNG used as a sprite by the PDF.
import { BASE_CSS, DECK_INK, FONT_LINK, pinta, thumb } from "./base.mjs";

export const PHONES = 6;

const status = `<div class="status"><span>21:47</span><span class="bat"></span></div>`;
const AV = ["#FFC72C", "#8FD3FF", "#FF9FB0", "#B9F0C9", "#FFD9A0", "#D5C7FF", "#9FE7E0", "#F7B7E2"];
const NAMES = ["Caro", "Nico", "Juli", "Tomi", "Sofi", "Fede", "Mica", "Santi"];
const av = (i, cls = "") => `<span class="av ${cls}" style="background:${AV[i]}">${NAMES[i][0]}</span>`;

const card = (deck, name, breaks, text, cls = "") => `
  <div class="card ${cls}" style="--ink:${DECK_INK[deck]};--paper:#fff">
    ${pinta(breaks)}<span class="deck">${name}</span><p>${text}</p>
  </div>`;

// Decorative QR-like grid for the lobby mockup (not a scannable code).
const qr = () => {
  let s = 7, cells = "";
  const finder = (x, y) => [[0, 0], [14, 0], [0, 14]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    if (!finder(x, y) && s % 100 < 48) cells += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
  }
  const f = (x, y) => `<path fill-rule="evenodd" d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  return `<svg viewBox="0 0 21 21" fill="#0A2A21">${cells}${f(0, 0)}${f(14, 0)}${f(0, 14)}</svg>`;
};

const google = `<svg width="22" height="22" viewBox="0 0 48 48"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.7-.4-4H24v7.3h12c-.2 2-1.500 5-4.500 7l6.700 5.200C42.300 36.300 45 31 45 24.500z"/><path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-6.900-5.400c-1.900 1.300-4.300 2.200-7.600 2.200-5.800 0-10.700-3.800-12.500-9.100l-7.100 5.500C8 41 15.400 46 24 46z"/><path fill="#FBBC05" d="M11.500 28.400c-.5-1.400-.7-2.900-.7-4.400s.3-3 .7-4.400l-7.100-5.500C2.900 17.100 2 20.500 2 24s.9 6.900 2.400 9.900z"/><path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.200 29.900 2 24 2 15.400 2 8 7 4.400 14.100l7.100 5.500c1.800-5.300 6.700-9.100 12.500-9.100z"/></svg>`;

const voteBar = (lens) => `
  <div class="glass votebar ${lens}">
    <span class="lens"></span>
    <span class="opt no">${thumb(true)}No banco</span>
    <span class="opt si">${thumb()}Banco</span>
  </div>`;

const topbar = (right) => `<div class="top"><span class="glass pill">QMTR</span><span class="count">Carta 12</span>${right}</div>`;

const s1 = `<section class="ph felt">${status}
  <div class="hero"><h1 class="wide">¿Bancás<br>o no<br>bancás?</h1><p>Sale una frase. Todos votan desde su celular. Después, a defender lo que votaste.</p></div>
  <div class="stackcards">${card("muy-argento", "Muy argento", 5, "", "k1")}${card("polemica", "Polémica", 1, "", "k2")}${card("la-banda", "La banda", 0, "Irte de un cumpleaños sin saludar a nadie.", "k3")}</div>
  <div class="foot"><span class="btn white">${google} Entrar con Google</span><small>Para mayores de 18</small></div></section>`;

const deckRow = (id, name, n, on) => `<div class="deckrow ${on ? "on" : ""}" style="--ink:${DECK_INK[id]};--paper:#fff"><span class="mini">${pinta(n)}</span><b>${name}</b><span class="check">${on ? "✓" : ""}</span></div>`;
const s2 = `<section class="ph felt">${status}
  <div class="pad"><h2 class="wide">Armá la sala</h2>
  <label>Tu nombre en la mesa</label><div class="input">Caro</div>
  <label>Mazos</label>
  ${deckRow("la-banda", "La banda", 0, 1)}${deckRow("polemica", "Polémica", 1, 1)}${deckRow("y-si", "¿Y si…?", 2, 1)}${deckRow("en-pareja", "En pareja", 3, 0)}${deckRow("subidita", "Subidita", 4, 0)}${deckRow("muy-argento", "Muy argento", 5, 1)}</div>
  <div class="foot"><span class="btn gold">Crear sala con 200 cartas</span></div></section>`;

const s3 = `<section class="ph felt">${status}
  <div class="pad center"><p class="lead">Entren con este código</p><div class="code wide">QMTR</div>
  <div class="qr">${qr()}</div><span class="glass pill big">Compartir link</span>
  <div class="people">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<span>${av(i, "l")}<em>${NAMES[i]}</em></span>`).join("")}</div></div>
  <div class="foot"><span class="btn gold">Empezar con 8 jugadores</span></div></section>`;

const ring = (n, frac) => `<span class="ring"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" stroke="#ffffff30"/><circle cx="30" cy="30" r="26" stroke="#FFC72C" stroke-dasharray="${163.4 * frac} 200" transform="rotate(-90 30 30)" stroke-linecap="round"/></svg><b>${n}</b></span>`;
const seats = (voted) => `<div class="seats">${NAMES.map((_, i) => av(i, voted.includes(i) ? "l ok" : "l wait")).join("")}</div>`;

const s4 = `<section class="ph felt">${status}${topbar(ring(8, 0.8))}
  ${card("polemica", "Polémica", 1, "La suerte pesa más que el esfuerzo.", "main")}
  ${seats([1, 4])}<p class="hint">Votaron 2 de 8</p>${voteBar("none")}</section>`;

const s5 = `<section class="ph felt">${status}${topbar(ring(3, 0.3))}
  ${card("polemica", "Polémica", 1, "La suerte pesa más que el esfuerzo.", "main")}
  ${seats([0, 1, 2, 4, 5, 6])}<p class="hint">Votaron 6 de 8. Podés cambiar tu voto.</p>${voteBar("on-si")}</section>`;

const who = (i) => `<span class="who">${av(i)}${NAMES[i]}</span>`;
const s6 = `<section class="ph reveal">
  <div class="side si"><div class="status"><span>21:47</span><span class="bat"></span></div>
    <div class="pct wide">71%</div><div class="lab">${thumb()} Banca</div><div class="whos">${[0, 1, 4, 5, 6].map(who).join("")}</div></div>
  <div class="side no"><div class="pct wide">29%</div><div class="lab">${thumb(true)} No banca</div><div class="whos">${[2, 3].map(who).join("")}</div>
    <p class="late">Santi no llegó a votar</p></div>
  <div class="strip">La suerte pesa más que el esfuerzo.</div>
  <div class="glass revealbar"><span>Arranca la minoría: <b>Juli y Tomi</b></span><span class="btn dark">Siguiente carta</span></div></section>`;

export const pantallasHtml = () => `<!doctype html><html lang="es"><meta charset="utf-8">${FONT_LINK}<style>${BASE_CSS}
body{width:${390 * PHONES}px;height:844px;display:flex;overflow:hidden;background:#072E24}
.ph{width:390px;height:844px;position:relative;overflow:hidden;color:#fff;flex:none}
.felt{background:radial-gradient(120% 60% at 50% 38%,#1B7D64 0%,#0F5341 48%,#082F25 100%)}
.status{display:flex;justify-content:space-between;align-items:center;padding:17px 30px 0;font-weight:650;font-size:16px;height:48px}
.bat{width:25px;height:12px;border-radius:4px;border:1.5px solid currentColor;position:relative}.bat:after{content:"";position:absolute;inset:1.5px 6px 1.5px 1.5px;background:currentColor;border-radius:1.5px}
.glass{background:linear-gradient(160deg,#ffffff4d,#ffffff14 45%,#ffffff26);backdrop-filter:blur(7px) saturate(1.7) brightness(1.08);border-radius:99px;box-shadow:inset 1.5px 1.5px 1px #ffffffa6,inset -1.5px -1.5px 1px #ffffff59,inset 0 0 16px #ffffff2e,0 12px 32px #00000047}
.pill{padding:10px 18px;font-weight:750;font-size:17px}.pill.big{padding:14px 26px;display:inline-block}
.btn{display:flex;align-items:center;justify-content:center;gap:12px;height:60px;border-radius:30px;font-weight:750;font-size:18px}
.white{background:#fff;color:#0A2A21}.gold{background:var(--banco);color:#0A2A21}.dark{background:#0A2A21;color:#fff;height:52px;padding:0 20px;font-size:16px;flex:none}
.foot{position:absolute;left:24px;right:24px;bottom:34px;text-align:center}.foot small{display:block;margin-top:14px;font-size:14px;color:#ffffffc4}
.hero{padding:26px 28px 0}.hero h1{font-size:62px}.hero p{font-size:18px;line-height:1.4;margin-top:18px;max-width:310px;color:#ffffffe0}
.card{--inset:11px;--line:2px;--rad:13px;--cut:16px;background:#fff;border-radius:22px;color:var(--tinta);position:absolute;box-shadow:0 18px 40px #00000059}
.card .deck{position:absolute;left:30px;top:28px;color:var(--ink);font-weight:750;font-size:17px}
.card p{position:absolute;left:30px;right:26px;font-weight:800;letter-spacing:-.02em}
.stackcards .card{width:206px;height:276px;left:92px;top:436px}.stackcards .card p{font-size:23px;line-height:1.12;top:104px;left:26px;right:20px}.stackcards .deck{left:26px}
.k1{transform:rotate(15deg) translate(66px,6px)}.k2{transform:rotate(-13deg) translate(-62px,4px)}.k3{transform:rotate(2deg)}
.pad{padding:18px 24px}.pad h2{font-size:38px;margin-bottom:24px}.center{text-align:center}
label{display:block;font-size:15px;font-weight:600;margin:0 0 9px;color:#ffffffd6}
.input{background:#ffffff1f;border:1.5px solid #ffffff66;border-radius:16px;height:54px;line-height:51px;padding:0 18px;font-size:19px;font-weight:650;margin-bottom:22px}
.deckrow{display:flex;align-items:center;gap:15px;height:64px;font-size:19px;border-top:1px solid #ffffff2b;opacity:.72}.deckrow.on{opacity:1}
.mini{--inset:4px;--line:1.5px;--rad:4px;--cut:3px;width:36px;height:50px;background:#fff;border-radius:7px;position:relative}
.check{margin-left:auto;width:30px;height:30px;border-radius:50%;border:2px solid #ffffff8c;display:grid;place-items:center;font-weight:900;font-size:17px}.on .check{background:var(--banco);border-color:var(--banco);color:#0A2A21}
.lead{font-size:18px;color:#ffffffe0}.code{font-size:84px;margin:4px 0 18px;letter-spacing:.02em}
.qr{width:206px;height:206px;background:#fff;border-radius:24px;padding:20px;margin:0 auto 18px}
.people{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 0;margin-top:24px}.people em{display:block;font-style:normal;font-size:15px;margin-top:5px;font-weight:600}
.av{width:28px;height:28px;border-radius:50%;display:inline-grid;place-items:center;color:#0A2A21;font-weight:800;font-size:14px;flex:none}.av.l{width:38px;height:38px;font-size:17px}.people .av.l{width:46px;height:46px;font-size:20px}
.top{display:flex;justify-content:space-between;align-items:center;padding:8px 22px}.count{font-weight:650;font-size:17px}
.ring{position:relative;width:60px;height:60px;display:grid;place-items:center;font-size:27px}.ring b{font-weight:850}.ring svg{position:absolute;inset:0;fill:none;stroke-width:5}
.main{left:32px;right:32px;top:142px;height:430px}.main p{font-size:42px;line-height:1.04;top:128px}
.seats{position:absolute;top:606px;left:0;right:0;display:flex;justify-content:center;gap:5px}
.wait{opacity:.42}.ok{box-shadow:0 0 0 3px #0C4636,0 0 0 5.5px #fff}
.hint{position:absolute;top:664px;left:0;right:0;text-align:center;font-size:16px;font-weight:600;color:#ffffffeb}
.votebar{position:absolute;left:18px;right:18px;bottom:32px;height:88px;display:flex}
.opt{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;font-size:21px;font-weight:800;position:relative}.opt .thumb{width:28px;height:28px}
.opt.si{color:var(--banco)}.opt.no{color:#FFB3BD}
.lens{position:absolute;display:none;top:-7px;bottom:-7px;width:184px;right:-5px;border-radius:99px;background:linear-gradient(165deg,#FFE48F,#FFC72C 50%,#FFB400);box-shadow:inset 2px 2px 2px #ffffffd9,inset -2px -3px 3px #ffffff80,0 12px 34px #FFC72C73}
.on-si .lens{display:block}.on-si .opt.si{color:#0A2A21}
.reveal .side{position:absolute;left:0;right:0;padding:0 28px}.side.si{top:0;height:446px;background:var(--banco);color:#0A2A21}.side.si .status{margin:0 -28px}
.side.no{top:446px;bottom:0;background:var(--nobanco);color:#fff;padding-top:54px}
.pct{font-size:136px;margin-top:20px}.no .pct{font-size:66px;margin-top:0;float:left;margin-right:14px}.lab{font-size:25px;font-weight:800;margin:6px 0 20px}.no .lab{margin:0 0 18px;line-height:66px;font-size:21px;white-space:nowrap}
.whos{display:flex;flex-wrap:wrap;gap:9px;clear:both}.who{background:#ffffff8f;border-radius:99px;padding:5px 15px 5px 5px;display:flex;align-items:center;gap:8px;font-size:17px;font-weight:700;color:#0A2A21}.no .who{background:#fffffff0}
.late{margin-top:13px;font-size:15px;font-weight:600}
.strip{position:absolute;top:415px;left:24px;right:24px;height:62px;border-radius:16px;background:#fff;color:#0A2A21;display:grid;place-items:center;font-weight:800;font-size:17px;box-shadow:0 10px 26px #00000038}
.revealbar{position:absolute;left:16px;right:16px;bottom:26px;height:76px;display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 24px;font-size:15px;line-height:1.3;color:#fff}.revealbar b{display:block}
</style><body>${s1}${s2}${s3}${s4}${s5}${s6}</body></html>`;
