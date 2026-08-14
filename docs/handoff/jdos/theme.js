/* ═══════════════════════════════════════════════════════════════
   THEME / WHITELABEL LAYER
   The single source of truth for everything brand-specific. A reseller
   overrides JDOS_BRAND below (or via the Theme Studio in Admin, which
   persists an override into localStorage) and the entire OS — screens,
   generated PDFs, letterheads, emails — follows.
═══════════════════════════════════════════════════════════════ */
window.JDOS_BRAND_DEFAULT = {
  /* ── Identity ─────────────────────────────────────────── */
  productName: "JD OS",
  productTagline: "Digital Growth System",
  companyName: "Jameela DigiFirm",
  platformCredit: "Powered by JD Nexus",
  showPlatformCredit: true,
  logoUrl: "assets/logo.png",
  logoDataUrl: "",

  /* ── Palette ──────────────────────────────────────────── */
  brand: "#164E45",
  brandDeep: "#0E3B34",
  brandInk: "#0B2A26",
  brand2: "#B25A36",
  brand2Deep: "#96482A",

  /* ── Field / background preset ────────────────────────── */
  background: "stone",   // stone | slate | porcelain | archive | graphite
  theme: "light",        // light | dark
  density: "comfortable",// comfortable | compact
  moduleAccents: true,

  /* ── Type ─────────────────────────────────────────────── */
  fontDisplay: "'Newsreader',Georgia,'Times New Roman',serif",
  fontBody: "'Figtree',ui-sans-serif,system-ui,sans-serif",
  fontMono: "'JetBrains Mono',ui-monospace,monospace",
  radius: 12,

  /* ── Locale & money ───────────────────────────────────── */
  currency: "KES",
  currencySymbol: "KES",
  locale: "en-KE",
  fiscalYearStart: 1,

  /* ── Terminology (rename anything per instance) ────────── */
  terms: {
    client: "Client", clients: "Clients",
    package: "Package", packages: "Packages",
    accountManager: "Account Manager",
    headOfOps: "Head of Operations",
    director: "Director",
    strategyLead: "Strategy Lead",
    productionTeam: "Content Garage",
    report: "Report", reports: "Reports",
  },

  /* ── Statutory payroll ruleset ────────────────────────── */
  payrollPreset: "kenya",  // kenya | none | custom

  /* ── Leave policy ─────────────────────────────────────── */
  leaveAnnualDays: 21,
  leaveAccrualPerMonth: 1.75,
  leaveRolloverCap: 10,
};

window.JDOS_BG_PRESETS = [
  { id:"stone",     label:"Stone",     note:"Warm neutral \u2014 serious, the default", swatch:"#F1F0EC" },
  { id:"slate",     label:"Slate",     note:"Cool grey-green \u2014 most corporate",     swatch:"#EDEFEF" },
  { id:"porcelain", label:"Porcelain", note:"Near-white \u2014 crispest, most minimal",  swatch:"#F7F7F5" },
  { id:"archive",   label:"Archive",   note:"Warmest, with paper grain",              swatch:"#F0EDE6" },
  { id:"graphite",  label:"Graphite",  note:"Pure neutral grey \u2014 no warmth",        swatch:"#EAEAEA" },
];

window.JDOS_THEME_PRESETS = [
  { id:"jameela",  label:"Jameela DigiFirm", brand:"#164E45", brand2:"#B25A36", background:"stone",     fontDisplay:"'Newsreader',Georgia,serif", fontBody:"'Figtree',system-ui,sans-serif" },
  { id:"midnight", label:"Midnight Blue",    brand:"#1B3A5C", brand2:"#C08A3E", background:"slate",     fontDisplay:"'Newsreader',Georgia,serif", fontBody:"'Figtree',system-ui,sans-serif" },
  { id:"oxblood",  label:"Oxblood",          brand:"#5C2230", brand2:"#A67C3D", background:"archive",   fontDisplay:"'Newsreader',Georgia,serif", fontBody:"'Figtree',system-ui,sans-serif" },
  { id:"forest",   label:"Deep Forest",      brand:"#22402C", brand2:"#B07A3C", background:"porcelain", fontDisplay:"'Newsreader',Georgia,serif", fontBody:"'Figtree',system-ui,sans-serif" },
  { id:"graphite", label:"Graphite & Ink",   brand:"#2E2E2C", brand2:"#7C6A50", background:"graphite",  fontDisplay:"'Newsreader',Georgia,serif", fontBody:"'Figtree',system-ui,sans-serif" },
];

/* ── Load persisted overrides, merge over defaults ───────── */
(function(){
  let saved = {};
  try{ saved = JSON.parse(localStorage.getItem("jdos_brand")||"{}"); }catch{}
  window.JDOS_BRAND = { ...window.JDOS_BRAND_DEFAULT, ...saved,
    terms: { ...window.JDOS_BRAND_DEFAULT.terms, ...(saved.terms||{}) } };
})();

/* ── Apply brand to the document as CSS custom properties ──
   Colours go into a scoped <style> (NOT inline styles) so the
   [data-theme="dark"] block can still win, and dark derives its
   palette from whatever brand the licensee set.                  */
window.applyJDOSBrand = function(brand){
  const b = brand || window.JDOS_BRAND;
  const r = document.documentElement;
  r.setAttribute("data-bg", b.background||"stone");
  r.setAttribute("data-theme", b.theme||"light");
  r.setAttribute("data-density", b.density==="compact"?"compact":"comfortable");
  if(b.moduleAccents===false) r.setAttribute("data-flat-accent","1"); else r.removeAttribute("data-flat-accent");

  const rad = b.radius||12;
  const css = `
:root{
  --font-display:${b.fontDisplay};
  --font-body:${b.fontBody};
  --font-mono:${b.fontMono};
  --radius:${rad}px;--radius-lg:${rad+4}px;--radius-sm:${Math.max(4,rad-4)}px;
}
:root:not([data-theme="dark"]){
  --brand:${b.brand};
  --brand-deep:${b.brandDeep||b.brand};
  --brand-ink:${b.brandInk||b.brandDeep||b.brand};
  --brand-2:${b.brand2};
  --brand-2-deep:${b.brand2Deep||b.brand2};
  --brand-tint:color-mix(in oklab, ${b.brand} 9%, var(--surface));
  --brand-fill:${b.brand};
  --on-brand-fill:#FDFDFC;
  --panel-ink:${b.brandInk||b.brandDeep||b.brand};
  --on-panel-ink:#F3F2EE;
}
:root[data-theme="dark"]{
  --brand:color-mix(in oklab, ${b.brand} 46%, #EAF3F0);
  --brand-deep:color-mix(in oklab, ${b.brand} 68%, #EAF3F0);
  --brand-ink:#EDF1EF;
  --brand-2:color-mix(in oklab, ${b.brand2} 62%, #FFF1E6);
  --brand-2-deep:${b.brand2};
  --brand-tint:color-mix(in oklab, ${b.brand} 26%, var(--surface));
  --brand-fill:color-mix(in oklab, ${b.brand} 52%, #EAF3F0);
  --on-brand-fill:#08201C;
  --panel-ink:#081916;
  --on-panel-ink:#EDF1EF;
}`;
  let tag = document.getElementById("jdos-brand-vars");
  if(!tag){ tag = document.createElement("style"); tag.id="jdos-brand-vars"; document.head.appendChild(tag); }
  tag.textContent = css;
  document.title = `${b.productName} \u2014 ${b.companyName}`;
};

window.saveJDOSBrand = function(patch){
  window.JDOS_BRAND = { ...window.JDOS_BRAND, ...patch,
    terms: { ...window.JDOS_BRAND.terms, ...(patch.terms||{}) } };
  try{ localStorage.setItem("jdos_brand", JSON.stringify(window.JDOS_BRAND)); }catch{}
  window.applyJDOSBrand();
  window.dispatchEvent(new CustomEvent("jdos-brand-change"));
};

window.resetJDOSBrand = function(){
  try{ localStorage.removeItem("jdos_brand"); }catch{}
  window.JDOS_BRAND = { ...window.JDOS_BRAND_DEFAULT };
  window.applyJDOSBrand();
  window.dispatchEvent(new CustomEvent("jdos-brand-change"));
};

/* Term lookup helper — views call t("client") instead of hardcoding */
window.jdT = function(key, fallback){
  return (window.JDOS_BRAND.terms||{})[key] || fallback || key;
};

window.applyJDOSBrand();
