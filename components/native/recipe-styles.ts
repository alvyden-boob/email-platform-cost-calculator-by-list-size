// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `:root{
  --background:#0e181b; --surface:#172a2e; --text:#f1ede3; --text-soft:#b9c2ba;
  --accent:#e2a85c; --accent-solid:#8a5514; --accent-hold:#c9b28e; --on-accent:#241605;
  --paper:#f6f2e8; --paper-ink:#1d2b26; --paper-soft:#5c6b64; --paper-line:#d9d2c2;
  --input-edge:#6f786f; --input-edge-hover:#4c544c; --danger-field:#b4543f;
  --secondary:#8fb8ac; --line:#2a4046; --radius:6px; --radius-card:10px;
  --font-display:'Epilogue',sans-serif; --font-body:'Hanken Grotesk',sans-serif;
}
html{background:var(--background);}
body{margin:0;background:var(--background);color:var(--text);font-family:var(--font-body);font-size:16px;line-height:1.55;-webkit-font-smoothing:antialiased;}
h1,h2,h3{font-family:var(--font-display);letter-spacing:-0.015em;color:var(--text);margin:0;}
.ss-header,.ss-section,.ss-hero{border:0;}
.ss-section{background:transparent;}
.ss-section.tone{background:var(--surface);border-radius:var(--radius-card);}
.ss-tool{background:var(--paper);color:var(--paper-ink);border-radius:var(--radius-card);padding:24px 28px;}
.ss-field-control{background:#fff;border:1px solid var(--input-edge);border-radius:var(--radius);min-height:48px;font-size:16px;color:var(--paper-ink);padding:12px 14px;}
.ss-field-control:hover{border-color:var(--input-edge-hover);}
.ss-field.is-error .ss-field-control{border-color:var(--danger-field);}
.ss-field-error{color:var(--danger-field);font-size:13px;}
.ss-primary{border:0;border-radius:var(--radius);min-height:48px;font-weight:700;font-size:16px;cursor:pointer;}
.ss-primary{background:var(--accent);color:var(--on-accent);text-decoration:none;}
.ss-primary:hover{background:#ecb76f;color:var(--on-accent);}
.ss-primary:active{background:#d1974e;}
.ss-primary.on-paper{background:var(--accent-solid);color:#fff;}
.ss-primary.on-paper:hover{background:#9c6218;}
.ss-primary.on-paper:active{background:#74460f;}
.ss-primary.on-paper[aria-disabled="true"]{background:var(--accent-hold);color:#6b5324;}
.ss-primary.on-dark{background:var(--accent);color:var(--on-accent);}
.ss-primary.on-dark:hover{background:#ecb76f;}
.ss-primary.on-dark:active{background:#d1974e;}
.ss-header-cta{background:var(--accent);color:var(--on-accent);border:0;border-radius:var(--radius);min-height:44px;padding:12px 20px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;}
.ss-header-cta:hover{background:#ecb76f;}
input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible,.ss-field-control:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}
.ss-field-control.select{appearance:none;background-image:url(#ss-caret);background-repeat:no-repeat;background-position:right 14px center;padding-right:36px;}
.ss-receipt-row{border-bottom:1px dashed var(--paper-line);}
@media (max-width:560px){
  .ss-header-cta,.ss-header-links{display:none;}
  .ss-hero{padding:28px 20px 20px;}
  .ss-hero-head h1{font-size:30px;line-height:1.15;}
  .ss-tool{padding:20px;}
  .ss-tool-body{grid-template-columns:1fr;}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important;}}`;
