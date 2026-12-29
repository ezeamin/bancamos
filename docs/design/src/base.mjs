// Shared tokens and pieces for the mockups and the proposal PDF.
export const DECK_INK = {
  "la-banda": "#1D5BBF",
  polemica: "#C9283E",
  "y-si": "#0B7568",
  "en-pareja": "#B8357A",
  subidita: "#7A1230",
  "muy-argento": "#1F7FB8",
};

export const FONT_LINK = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..900&display=block" rel="stylesheet">`;

const THUMB =
  "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H7V10l5-8a3.13 3.13 0 0 1 3 3.88Z M2 11h3v11H2z";
export const thumb = (down = false, cls = "") =>
  `<svg class="thumb ${cls}" viewBox="0 0 24 24" ${down ? 'style="transform:rotate(180deg)"' : ""}><path d="${THUMB}" fill="currentColor"/></svg>`;

// The "pinta" of a Spanish playing card: the number of breaks in the frame tells the suit.
export const pinta = (breaks) => {
  const cuts = Array.from({ length: breaks }, (_, i) => {
    const offset = (i - (breaks - 1) / 2) * 2;
    return `<i style="left:calc(50% + ${offset} * var(--cut) - var(--cut) / 2)"></i>`;
  }).join("");
  return `<span class="pinta" aria-hidden="true"><b>${cuts}</b><b>${cuts}</b></span>`;
};

export const BASE_CSS = `
:root{
  --pano:#0C4636; --pano-hondo:#072E24; --pano-claro:#17705A;
  --naipe:#FFFFFF; --tinta:#0A2A21; --gris:#4C655D;
  --banco:#FFC72C; --nobanco:#E5354B;
}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:Archivo,sans-serif;color:var(--tinta)}
.wide{font-stretch:125%;font-weight:850;letter-spacing:-.025em;line-height:.98}
.thumb{width:1.2em;height:1.2em;display:inline-block;vertical-align:-.2em}
.pinta{position:absolute;inset:var(--inset);border:var(--line) solid var(--ink);border-radius:var(--rad);pointer-events:none}
.pinta b{position:absolute;left:0;right:0;height:calc(var(--line)*3);top:calc(var(--line)*-2)}
.pinta b+b{top:auto;bottom:calc(var(--line)*-2)}
.pinta i{position:absolute;top:0;bottom:0;width:var(--cut);background:var(--paper)}
`;
