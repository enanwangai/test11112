const { useState, useEffect, useRef, useCallback } = React;

/* Module labels resolve through the brand's terminology map, so a
   licensee renaming "Clients" to "Matters" relabels the whole nav. */
const MODULES_BASE = [
  {id:"dashboard", label:"Executive", glyph:"◆"},
  {id:"clients",   term:"clients", label:"Clients",   glyph:"●"},
  {id:"team",      label:"Team & Capacity", glyph:"▲"},
  {id:"pipeline",  label:"Pipeline",  glyph:"◇"},
  {id:"finance",   label:"Finance",   glyph:"○"},
  {id:"reporting", term:"reports", label:"Reporting", glyph:"▤"},
  {id:"content",   label:"Content",   glyph:"▢"},
  {id:"tasks",     label:"Tasks",     glyph:"☑"},
  {id:"requests",  label:"Service Requests", glyph:"✉"},
  {id:"chat",      label:"Team Chat", glyph:"◭"},
  {id:"reimbursements", label:"Reimbursements", glyph:"⛁"},
  {id:"admin",     label:"Admin",      glyph:"⚙"},
  {id:"bi",        label:"Analytics",  glyph:"◫"},
  {id:"calendar",  label:"Calendar",  glyph:"▦"},
  {id:"audit",     label:"Audit Log", glyph:"▥"},
  {id:"ops",       label:"Ops Controls", glyph:"△"},
  {id:"portal",    label:"My Project", glyph:"◈"},
];
function resolveModules(){
  return MODULES_BASE.map(m=>({...m, label: m.term ? window.jdT(m.term, m.label) : m.label}));
}
let MODULES = resolveModules();
window.addEventListener("jdos-brand-change", ()=>{ MODULES = resolveModules(); });

/* Subscribes a component to brand changes so a Theme Studio save
   re-renders labels immediately instead of waiting for a navigation. */
function useBrandVersion(){
  const [v,setV] = useState(0);
  useEffect(()=>{
    const bump = ()=>setV(n=>n+1);
    window.addEventListener("jdos-brand-change", bump);
    return ()=>window.removeEventListener("jdos-brand-change", bump);
  },[]);
  return v;
}

function useNav(){
  const [view,setView] = useState(()=>{ try{return localStorage.getItem("jdos_view")||"dashboard";}catch{return "dashboard";} });
  const [params,setParams] = useState({});
  const go = useCallback((id,p={})=>{
    setView(id); setParams(p);
    try{localStorage.setItem("jdos_view",id);}catch{}
  },[]);
  return { view, params, go };
}

/* Minimalist icon rail — expands to labels on hover, cmd-K style quick jump, role-filtered */
function Rail({ view, go }){
  const { role, roleKey, ROLE_DEFS, actions, state } = useJDOS();
  const [expanded,setExpanded] = useState(false);
  const [paletteOpen,setPaletteOpen] = useState(false);
  const [roleOpen,setRoleOpen] = useState(false);
  const [query,setQuery] = useState("");
  useBrandVersion(); // re-render rail labels the moment branding is saved

  const visibleModules = resolveModules().filter(m=>role.modules.includes(m.id));
  const staffRoles = Object.entries(ROLE_DEFS).filter(([,r])=>r.kind==="staff");
  const clientRoles = Object.entries(ROLE_DEFS).filter(([,r])=>r.kind==="client");

  useEffect(()=>{
    const onKey = e=>{
      if((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==="k"){ e.preventDefault(); setPaletteOpen(o=>!o); }
      if(e.key==="Escape"){ setPaletteOpen(false); setRoleOpen(false); }
    };
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);
  },[]);

  const filtered = visibleModules.filter(m=>m.label.toLowerCase().includes(query.toLowerCase()));
  const brand = window.JDOS_BRAND;
  const [dark,setDark] = useState(brand.theme==="dark");

  useEffect(()=>{ document.documentElement.setAttribute("data-module", view); },[view]);

  function toggleDark(){
    const next = !dark;
    setDark(next);
    window.saveJDOSBrand({ theme: next?"dark":"light" });
  }

  return (
    <>
      <nav className={"jd-rail"+(expanded?" expanded":"")}
           onMouseEnter={()=>setExpanded(true)} onMouseLeave={()=>{setExpanded(false);setRoleOpen(false);}}>
        <div className="jd-rail__brand">
          <img className="jd-rail__mark" src={state.companySettings.logoDataUrl||brand.logoUrl||"assets/logo.png"} alt="Logo"/>
          {expanded && <span className="jd-rail__name">{brand.productName}</span>}
        </div>
        <div className="jd-rail__items">
          {visibleModules.map(m=>(
            <button key={m.id} className={"jd-rail__item"+(view===m.id?" active":"")}
                    onClick={()=>go(m.id)} title={m.label} aria-label={m.label} aria-current={view===m.id?"page":undefined}>
              <span className="jd-rail__glyph" aria-hidden="true">{m.glyph}</span>
              {expanded && <span className="jd-rail__label">{m.label}</span>}
            </button>
          ))}
        </div>
        <button className="jd-rail__search" onClick={toggleDark} aria-label="Toggle dark mode" title={dark?"Switch to light":"Switch to dark"}>
          <span className="jd-rail__glyph" aria-hidden="true">{dark?"◑":"◐"}</span>
          {expanded && <span className="jd-rail__label" style={{fontSize:11.5}}>{dark?"Light mode":"Dark mode"}</span>}
        </button>
        <button className="jd-rail__search" onClick={()=>setPaletteOpen(true)} aria-label="Jump to module (Command K)">
          <span className="jd-rail__glyph" aria-hidden="true">⌕</span>
          {expanded && <span className="jd-rail__label mono" style={{fontSize:10,letterSpacing:".08em"}}>⌘K JUMP TO</span>}
        </button>
        <div className="jd-rail__role-wrap">
          <button className="jd-rail__role" onClick={()=>setRoleOpen(o=>!o)} aria-haspopup="listbox" aria-expanded={roleOpen} title="Switch demo role">
            <span className="jd-rail__glyph" aria-hidden="true">◈</span>
            {expanded && <span className="jd-rail__label" style={{fontSize:11}}>{role.label}</span>}
          </button>
          {roleOpen && (
            <div className="jd-rail__role-menu" role="listbox">
              <div className="jd-rail__role-group mono">DEMO · SWITCH STAFF ROLE</div>
              {staffRoles.map(([k,r])=>(
                <button key={k} role="option" aria-selected={roleKey===k}
                        className={"jd-rail__role-opt"+(roleKey===k?" on":"")}
                        onClick={()=>{ actions.setRole(k); go(r.landing); setRoleOpen(false); }}>
                  {r.label}
                </button>
              ))}
              <div className="jd-rail__role-group mono">DEMO · VIEW AS CLIENT</div>
              {clientRoles.map(([k,r])=>(
                <button key={k} role="option" aria-selected={roleKey===k}
                        className={"jd-rail__role-opt"+(roleKey===k?" on":"")}
                        onClick={()=>{ actions.setRole(k); go(r.landing); setRoleOpen(false); }}>
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="jd-rail__search jd-rail__logout" onClick={()=>{ if(confirm("Log out of "+brand.productName+"?")) actions.logout(); }} aria-label="Log out">
          <span className="jd-rail__glyph" aria-hidden="true">⏻</span>
          {expanded && <span className="jd-rail__label" style={{fontSize:11.5}}>Log out</span>}
        </button>
      </nav>

      {paletteOpen && (
        <div className="jd-palette-backdrop" onClick={()=>setPaletteOpen(false)}>
          <div className="jd-palette" onClick={e=>e.stopPropagation()}>
            <input autoFocus placeholder="Jump to a module…" value={query}
                   onChange={e=>setQuery(e.target.value)}
                   onKeyDown={e=>{ if(e.key==="Enter" && filtered[0]){ go(filtered[0].id); setPaletteOpen(false); setQuery(""); } }}/>
            <div className="jd-palette__list">
              {filtered.map(m=>(
                <button key={m.id} onClick={()=>{go(m.id);setPaletteOpen(false);setQuery("");}}>
                  <span>{m.glyph}</span><span>{m.label}</span>
                </button>
              ))}
              {filtered.length===0 && <div className="jd-palette__empty">No accessible module matches.</div>}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jd-rail{position:fixed;left:0;top:0;bottom:0;z-index:50;width:66px;background:var(--brand-ink);color:var(--onDark);display:flex;flex-direction:column;padding:1rem .55rem;gap:.25rem;transition:width .26s var(--ease);overflow:visible;border-right:1px solid rgba(255,255,255,.06)}
        [data-theme="dark"] .jd-rail{background:#071310;border-right-color:rgba(255,255,255,.05)}
        .jd-rail.expanded{width:204px}
        .jd-rail__brand{display:flex;align-items:center;gap:.65rem;padding:.35rem .35rem 1.2rem;white-space:nowrap;overflow:hidden}
        .jd-rail__mark{width:32px;height:32px;border-radius:10px;object-fit:contain;background:#FDFDFC;flex-shrink:0;padding:3px}
        .jd-rail__name{font-family:var(--font-display);font-weight:500;font-size:16px;letter-spacing:-.015em;color:#FDFDFC}
        .jd-rail__items{display:flex;flex-direction:column;gap:.12rem;flex:1;overflow-y:auto;overflow-x:hidden}
        .jd-rail__items::-webkit-scrollbar{width:0}
        .jd-rail__item{display:flex;align-items:center;gap:.75rem;padding:.55rem .6rem;border-radius:var(--radius-sm);color:rgba(243,242,238,.52);white-space:nowrap;transition:background .18s,color .18s;position:relative}
        .jd-rail__item:hover,.jd-rail__item:focus-visible{background:rgba(255,255,255,.055);color:#FDFDFC}
        .jd-rail__item.active{background:rgba(255,255,255,.09);color:#FDFDFC;font-weight:600}
        .jd-rail__item.active::before{content:"";position:absolute;left:-.55rem;top:22%;bottom:22%;width:2.5px;border-radius:0 2px 2px 0;background:var(--brand-2)}
        .jd-rail__glyph{width:18px;text-align:center;flex-shrink:0;font-size:13px}
        .jd-rail__label{font-size:12.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis}
        .jd-rail__search{display:flex;align-items:center;gap:.75rem;padding:.5rem .6rem;border-radius:var(--radius-sm);color:rgba(243,242,238,.46);transition:.18s;white-space:nowrap;overflow:hidden}
        .jd-rail__search:hover,.jd-rail__search:focus-visible{color:#FDFDFC;background:rgba(255,255,255,.055)}
        .jd-rail__role-wrap{position:relative;margin-top:.5rem;padding-top:.6rem;border-top:1px solid rgba(255,255,255,.08)}
        .jd-rail__role{display:flex;align-items:center;gap:.75rem;padding:.5rem .6rem;border-radius:var(--radius-sm);color:var(--brand-2);width:100%;white-space:nowrap;overflow:hidden;transition:.18s}
        .jd-rail__role:hover{background:rgba(255,255,255,.055)}
        .jd-rail__role-menu{position:absolute;bottom:0;left:100%;margin-left:10px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);min-width:250px;max-height:70vh;overflow-y:auto;z-index:60;padding:.3rem;animation:jdPop .26s var(--spring)}
        .jd-rail__role-group{padding:.65rem .8rem .3rem;font-size:9px;letter-spacing:.15em;text-transform:uppercase;color:var(--muted);font-weight:700}
        .jd-rail__role-opt{display:block;width:100%;text-align:left;padding:.55rem .8rem;font-size:12.5px;color:var(--ink);border-radius:var(--radius-sm);transition:.14s}
        .jd-rail__role-opt:hover,.jd-rail__role-opt:focus-visible{background:var(--surface-2)}
        .jd-rail__role-opt.on{background:var(--brand);color:#FDFDFC;font-weight:600}
        .jd-rail__logout{color:rgba(212,113,90,.8)}
        .jd-rail__logout:hover{color:#fff;background:var(--heart)}

        .jd-palette input{width:100%;padding:1rem 1.2rem;border:none;border-bottom:1px solid var(--border);font-size:15px;outline:none;background:var(--surface);color:var(--ink);font-family:var(--font-body)}
        .jd-palette__list{max-height:320px;overflow-y:auto;padding:.4rem}
        .jd-palette__list button{display:flex;align-items:center;gap:.8rem;width:100%;padding:.65rem .8rem;border-radius:var(--radius-sm);text-align:left;font-size:13.5px;color:var(--ink);transition:.14s}
        .jd-palette__list button:hover,.jd-palette__list button:focus-visible{background:var(--surface-2)}
        .jd-palette__empty{padding:1rem;color:var(--muted);font-size:13px;text-align:center}

        @media(max-width:900px){ .jd-rail{width:56px} .jd-rail.expanded{width:186px} }
        @media(max-width:640px){
          .jd-rail{width:52px;padding:.7rem .3rem}
          .jd-rail__items{gap:.1rem}
          .jd-rail__item,.jd-rail__search,.jd-rail__role,.jd-rail__logout{padding:.7rem .4rem;justify-content:center}
          .jd-rail__glyph{font-size:15px}
        }
      `}</style>
    </>
  );
}

/* ── Top bar: breadcrumb, notification bell, status legend, user ── */
function TopBar({ title, sub, crumbs, go }){
  const { role, notifications, STATUS_LEGEND } = useJDOS();
  useBrandVersion(); // headings using jdT() refresh on a branding save
  const [bellOpen,setBellOpen] = useState(false);
  const [legendOpen,setLegendOpen] = useState(false);

  return (
    <div className="jd-topbar">
      <div style={{minWidth:0}}>
        {crumbs && crumbs.length>0 && (
          <nav className="jd-crumbs mono" aria-label="Breadcrumb">
            {crumbs.map((c,i)=>(
              <span key={i}>
                {i>0 && <span className="jd-crumbs__sep">/</span>}
                {c.onClick ? <button onClick={c.onClick}>{c.label}</button> : <span className="jd-crumbs__current">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <div className="eyebrow eyebrow--accent">{sub}</div>
        <h1 style={{fontSize:"clamp(1.55rem,2.4vw,2.15rem)",marginTop:".3rem",fontWeight:400}}>{title}</h1>
      </div>

      <div className="jd-topbar__right">
        <div className="jd-topbar__icon-wrap">
          <button className="jd-topbar__icon" onClick={()=>{setLegendOpen(o=>!o);setBellOpen(false);}} aria-label="Status legend">?</button>
          {legendOpen && (
            <div className="jd-popover">
              <span className="eyebrow">Status Legend</span>
              <div className="jd-popover__list">
                {STATUS_LEGEND.map(l=>(
                  <div key={l.tone}><span className={"dot dot--"+l.tone}/><span>{l.label}</span></div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="jd-topbar__icon-wrap">
          <button className="jd-topbar__icon" onClick={()=>{setBellOpen(o=>!o);setLegendOpen(false);}} aria-label={`Notifications (${notifications.length})`}>
            ⚑{notifications.length>0 && <span className="jd-badge">{notifications.length}</span>}
          </button>
          {bellOpen && (
            <div className="jd-popover jd-popover--wide">
              <span className="eyebrow">Needs Attention ({notifications.length})</span>
              <div className="jd-popover__list jd-popover__list--notif">
                {notifications.length===0 && <div style={{color:"var(--muted)",fontSize:12.5,padding:".5rem 0"}}>All clear.</div>}
                {notifications.map(n=>(
                  <button key={n.id} className="jd-notif" onClick={()=>{go(n.link,n.params);setBellOpen(false);}}>
                    <span className={"dot dot--"+n.severity}/>
                    <span>{n.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="jd-topbar__user">
          <div className="jd-topbar__avatar">{role.label.split(" ").filter(w=>w[0]===w[0].toUpperCase()).slice(0,2).map(s=>s[0]).join("")}</div>
          <div>
            <div style={{fontSize:12.5,fontWeight:600,color:"var(--ink)"}}>{role.label}</div>
            <div className="mono" style={{fontSize:9.5,color:"var(--muted)",letterSpacing:".08em"}}>SIGNED IN</div>
          </div>
        </div>
      </div>

      <style>{`
        .jd-topbar{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:1.7rem;padding-bottom:1.1rem;gap:1rem;flex-wrap:wrap;border-bottom:1px solid var(--border);position:relative}
        .jd-topbar::after{content:"";position:absolute;bottom:-1px;left:0;width:56px;height:2px;background:var(--accent)}
        .jd-crumbs{display:flex;gap:.35rem;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:.5rem}
        .jd-crumbs button{color:var(--accent);text-decoration:none;border-bottom:1px solid transparent;transition:.15s}
        .jd-crumbs button:hover{border-bottom-color:var(--accent)}
        .jd-crumbs__sep{margin:0 .1rem;opacity:.5}
        .jd-crumbs__current{color:var(--ink);font-weight:700}

        .jd-topbar__right{display:flex;gap:.6rem;align-items:center}
        .jd-topbar__icon-wrap{position:relative}
        .jd-topbar__icon{width:35px;height:35px;border-radius:50%;background:var(--surface);border:1px solid var(--border);display:grid;place-items:center;font-size:13px;color:var(--ink);position:relative;box-shadow:var(--shadow-sm);transition:.18s var(--ease)}
        .jd-topbar__icon:hover,.jd-topbar__icon:focus-visible{border-color:var(--accent);color:var(--accent);transform:translateY(-1px)}
        .jd-badge{position:absolute;top:-4px;right:-4px;background:var(--heart);color:#fff;font-size:9px;font-family:var(--font-mono);min-width:16px;height:16px;padding:0 3px;border-radius:8px;display:grid;place-items:center;border:1.5px solid var(--field)}

        .jd-popover{position:absolute;top:44px;right:0;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);box-shadow:var(--shadow);padding:.9rem;min-width:230px;z-index:60;animation:jdPop .26s var(--spring)}
        .jd-popover--wide{min-width:310px}
        .jd-popover__list{margin-top:.7rem;display:flex;flex-direction:column;gap:.35rem}
        .jd-popover__list>div{display:flex;align-items:center;gap:.55rem;font-size:12px;color:var(--ink)}
        .jd-popover__list--notif{max-height:280px;overflow-y:auto}
        .jd-notif{display:flex;align-items:flex-start;gap:.6rem;text-align:left;font-size:12px;padding:.55rem;border-radius:var(--radius-sm);color:var(--ink);line-height:1.45;transition:.14s}
        .jd-notif:hover,.jd-notif:focus-visible{background:var(--surface-2)}
        .jd-notif .dot{margin-top:5px;flex-shrink:0}

        .jd-topbar__user{display:flex;align-items:center;gap:.7rem}
        .jd-topbar__avatar{width:38px;height:38px;border-radius:50%;background:var(--brand);color:#FDFDFC;display:grid;place-items:center;font-family:var(--font-body);font-weight:700;font-size:12.5px;letter-spacing:.02em}
        @media(max-width:640px){
          .jd-topbar{gap:.6rem}
          .jd-topbar__user div:last-child{display:none}
          h1{font-size:1.15rem!important}
        }
      `}</style>
    </div>
  );
}

function StubView({ label }){
  return (
    <div style={{display:"grid",placeItems:"center",height:"60vh",textAlign:"center"}}>
      <div>
        <div className="eyebrow eyebrow--accent">Not available for this role</div>
        <h2 style={{marginTop:".6rem"}}>{label}</h2>
        <p style={{color:"var(--muted)",marginTop:".5rem",maxWidth:380}}>Switch roles from the rail to access this module, or contact your administrator.</p>
      </div>
    </div>
  );
}

const AVATAR_COLORS = ["#164E45","#E8751A","#7E4E8F","#2F8F6A","#C9992F","#E0362C","#1F6660","#B15E1E"];
function avatarColor(name){
  let h=0; for(let i=0;i<(name||"").length;i++) h = (h*31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[Math.abs(h)];
}
function Avatar({ name, size }){
  const initials = (name||"?").split(" ").filter(Boolean).slice(0,2).map(s=>s[0]).join("").toUpperCase();
  return <span className={"jd-avatar"+(size==="lg"?" jd-avatar--lg":"")} style={{background:avatarColor(name)}} title={name}>{initials}</span>;
}

/* Accordion disclosure — reusable "see more" pattern for dense rows */
function Disclosure({ summary, children, defaultOpen }){
  const [open,setOpen] = useState(!!defaultOpen);
  return (
    <div className={"jdx-disclose"+(open?" open":"")}>
      <button className="jdx-disclose__head" onClick={()=>setOpen(o=>!o)} aria-expanded={open}>
        {summary}
        <span className="jdx-disclose__chevron">›</span>
      </button>
      {open && <div className="jdx-disclose__body">{children}</div>}
    </div>
  );
}

function DocLetterhead({ children }){
  const { state } = useJDOS();
  const cs = state.companySettings;
  return (
    <div className="jd-letterhead">
      <div className="jd-letterhead__header">
        <img src={cs.logoDataUrl||"assets/logo.png"} alt={cs.name}/>
        <div className="jd-letterhead__contact">
          {cs.address && <div><span className="jd-letterhead__lbl">ADDRESS</span><span>{cs.address}</span></div>}
          {cs.phone && <div><span className="jd-letterhead__lbl">TEL</span><span>{cs.phone}</span></div>}
          {cs.supportEmail && <div><span className="jd-letterhead__lbl">EMAIL</span><span>{cs.supportEmail}</span></div>}
          {cs.website && <div><span className="jd-letterhead__lbl">WEB</span><span>{cs.website}</span></div>}
        </div>
      </div>
      <div className="jd-letterhead__body">{children}</div>
      <div className="jd-letterhead__footer">{window.JDOS_BRAND.showPlatformCredit!==false ? window.JDOS_BRAND.platformCredit : ""}</div>
      <style>{`
        .jd-letterhead{background:#fff;color:#1a1a1a;max-width:800px;margin:0 auto;position:relative;padding-bottom:2.5rem}
        .jd-letterhead__header{display:flex;align-items:center;justify-content:space-between;gap:1.5rem;border-bottom:2px solid var(--teal-ink,#164E45);padding-bottom:1.1rem;margin-bottom:1.6rem}
        .jd-letterhead__header img{height:64px;object-fit:contain;display:block}
        .jd-letterhead__contact{display:flex;flex-direction:column;align-items:flex-end;gap:.35rem;text-align:right}
        .jd-letterhead__contact div{display:flex;gap:.5rem;align-items:baseline}
        .jd-letterhead__contact span:last-child{font-size:11px;color:#333}
        .jd-letterhead__lbl{font-size:9px;color:var(--orange,#FF7A00);letter-spacing:.12em;font-weight:700}
        .jd-letterhead__footer{position:absolute;left:0;right:0;bottom:0;padding-top:.6rem;border-top:1px solid #ddd;font-size:9.5px;color:#999;text-align:center}
        @media print{ .jd-letterhead{max-width:100%} .jd-letterhead__footer{position:fixed;bottom:0} }
      `}</style>
    </div>
  );
}

Object.assign(window,{ MODULES, MODULES_BASE, resolveModules, useBrandVersion, useNav, Rail, TopBar, StubView, Avatar, avatarColor, Disclosure, DocLetterhead });
