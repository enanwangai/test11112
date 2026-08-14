/* ═══════════════════════════════════════════════════════════════
   THEME STUDIO — the whitelabel control room. Platform Owner (and
   Director, for their own instance) rebrand the entire OS here:
   identity, palette, field, type, density, terminology, locale,
   statutory presets. Everything writes through saveJDOSBrand() so
   screens, generated PDFs and letterheads all follow one source.
═══════════════════════════════════════════════════════════════ */
function ThemeStudio({ canFull }){
  const [b,setB] = useState({...window.JDOS_BRAND});
  const [section,setSection] = useState("identity");
  const [dirty,setDirty] = useState(false);
  const [toast,setToast] = useState("");
  const fileRef = useRef();
  const importRef = useRef();

  function set(patch){ setB(prev=>({...prev,...patch})); setDirty(true); }
  function setTerm(k,v){ setB(prev=>({...prev,terms:{...prev.terms,[k]:v}})); setDirty(true); }

  // Live preview: push to the document as the user edits, without persisting
  useEffect(()=>{ window.applyJDOSBrand(b); },[b]);

  function save(){ window.saveJDOSBrand(b); setDirty(false); flash("Theme saved and applied across the OS."); }
  function revert(){ setB({...window.JDOS_BRAND}); window.applyJDOSBrand(window.JDOS_BRAND); setDirty(false); }
  function factoryReset(){
    if(!confirm("Reset every branding value back to the shipped defaults?")) return;
    window.resetJDOSBrand(); setB({...window.JDOS_BRAND}); setDirty(false); flash("Reset to shipped defaults.");
  }
  function flash(m){ setToast(m); setTimeout(()=>setToast(""),3200); }

  function applyPreset(p){
    set({ brand:p.brand, brandDeep:shade(p.brand,-18), brandInk:shade(p.brand,-34),
          brand2:p.brand2, brand2Deep:shade(p.brand2,-16),
          background:p.background, fontDisplay:p.fontDisplay, fontBody:p.fontBody });
  }
  function shade(hex,pct){
    const n=parseInt(hex.slice(1),16); let r=(n>>16)&255,g=(n>>8)&255,bl=n&255;
    const f=1+pct/100; r=Math.max(0,Math.min(255,Math.round(r*f))); g=Math.max(0,Math.min(255,Math.round(g*f))); bl=Math.max(0,Math.min(255,Math.round(bl*f)));
    return "#"+[r,g,bl].map(v=>v.toString(16).padStart(2,"0")).join("").toUpperCase();
  }
  function handleLogo(e){
    const f=e.target.files[0]; if(!f) return;
    const rd=new FileReader(); rd.onload=()=>set({logoDataUrl:rd.result}); rd.readAsDataURL(f); e.target.value="";
  }
  function exportTheme(){
    const blob=new Blob([JSON.stringify(b,null,2)],{type:"application/json"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download=(b.productName||"theme").replace(/\s+/g,"-").toLowerCase()+"-theme.json"; a.click();
    flash("Theme exported as JSON.");
  }
  function importTheme(e){
    const f=e.target.files[0]; if(!f) return;
    const rd=new FileReader();
    rd.onload=()=>{ try{ const j=JSON.parse(rd.result); setB(prev=>({...prev,...j,terms:{...prev.terms,...(j.terms||{})}})); setDirty(true); flash("Theme file loaded — review, then Save."); }
      catch{ alert("That file isn't valid theme JSON."); } };
    rd.readAsText(f); e.target.value="";
  }

  if(!canFull) return <div className="jd-empty-state">Theme Studio is restricted to the Platform Owner and Director.</div>;

  const SECTIONS = [["identity","Identity"],["palette","Palette"],["field","Field & Mode"],["type","Type & Density"],["terms","Terminology"],["locale","Locale & Statutory"],["transfer","Export / Import"]];

  return (
    <div>
      {toast && <div className="jdp-toast">{toast}</div>}

      <div className="jdts-bar">
        <div className="jdfn__sections" style={{border:"none",padding:0}}>
          {SECTIONS.map(([k,l])=>(
            <button key={k} className={section===k?"on":""} onClick={()=>setSection(k)}>{l}</button>
          ))}
        </div>
        <div className="jdts-bar__actions">
          {dirty && <span className="jdts-dirty">Unsaved — previewing live</span>}
          <button className="btn btn--ghost btn--sm" onClick={revert} disabled={!dirty}>Revert</button>
          <button className="btn btn--primary btn--sm" onClick={save} disabled={!dirty}>Save theme</button>
        </div>
      </div>

      {section==="identity" && (
        <div className="jdts-grid">
          <div className="card">
            <span className="eyebrow eyebrow--accent">Product identity</span>
            <p className="jdts-note">What this instance calls itself. Appears in the sidebar, browser title, login screen and every generated document.</p>
            <div className="jdc-form-grid">
              <label>Product name<input value={b.productName} onChange={e=>set({productName:e.target.value})}/></label>
              <label>Tagline<input value={b.productTagline} onChange={e=>set({productTagline:e.target.value})}/></label>
              <label style={{gridColumn:"1/-1"}}>Operating company<input value={b.companyName} onChange={e=>set({companyName:e.target.value})}/></label>
            </div>
          </div>
          <div className="card">
            <span className="eyebrow eyebrow--accent">Logo</span>
            <p className="jdts-note">Used in the rail, on the login screen and on every letterhead. A square or wide transparent PNG works best.</p>
            <div className="jdts-logo">
              <div className="jdts-logo__pad"><img src={b.logoDataUrl||b.logoUrl||"assets/logo.png"} alt="Logo"/></div>
              <div style={{display:"flex",flexDirection:"column",gap:".4rem"}}>
                <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleLogo}/>
                <button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>Upload logo</button>
                {b.logoDataUrl && <button className="btn btn--ghost btn--sm" onClick={()=>set({logoDataUrl:""})}>Clear</button>}
              </div>
            </div>
          </div>
          <div className="card" style={{gridColumn:"1/-1"}}>
            <span className="eyebrow eyebrow--accent">Platform credit</span>
            <p className="jdts-note">The line printed at the foot of every generated PDF and Word document. Resellers licensing this OS can replace or remove it.</p>
            <div className="jdc-form-grid">
              <label style={{gridColumn:"1/-1"}}>Credit line<input value={b.platformCredit} onChange={e=>set({platformCredit:e.target.value})}/></label>
            </div>
            <label className="jdts-check"><input type="checkbox" checked={b.showPlatformCredit!==false} onChange={e=>set({showPlatformCredit:e.target.checked})}/> Show the credit line on generated documents</label>
          </div>
        </div>
      )}

      {section==="palette" && (
        <div>
          <div className="card" style={{marginBottom:"1rem"}}>
            <span className="eyebrow eyebrow--accent">Start from a preset</span>
            <p className="jdts-note">Each preset sets a primary, a secondary and a matching field. Fine-tune afterwards.</p>
            <div className="jdts-presets">
              {window.JDOS_THEME_PRESETS.map(p=>(
                <button key={p.id} className={"jdts-preset"+(b.brand.toUpperCase()===p.brand.toUpperCase()?" on":"")} onClick={()=>applyPreset(p)}>
                  <span className="jdts-preset__chips">
                    <i style={{background:p.brand}}/><i style={{background:p.brand2}}/><i style={{background:window.JDOS_BG_PRESETS.find(x=>x.id===p.background)?.swatch}}/>
                  </span>
                  <strong>{p.label}</strong>
                </button>
              ))}
            </div>
          </div>
          <div className="jdts-grid">
            <div className="card">
              <span className="eyebrow eyebrow--accent">Primary</span>
              <p className="jdts-note">Drives buttons, active states, links and module accents. Dark mode derives its own legible variant automatically.</p>
              <ColorField label="Primary" value={b.brand} onChange={v=>set({brand:v,brandDeep:shade(v,-18),brandInk:shade(v,-34)})}/>
              <ColorField label="Primary deep (hover)" value={b.brandDeep} onChange={v=>set({brandDeep:v})}/>
              <ColorField label="Primary ink (rail, dark panels)" value={b.brandInk} onChange={v=>set({brandInk:v})}/>
            </div>
            <div className="card">
              <span className="eyebrow eyebrow--accent">Secondary</span>
              <p className="jdts-note">Used sparingly for emphasis: alerts, the active rail marker, period toggles and attention borders.</p>
              <ColorField label="Secondary" value={b.brand2} onChange={v=>set({brand2:v,brand2Deep:shade(v,-16)})}/>
              <ColorField label="Secondary deep" value={b.brand2Deep} onChange={v=>set({brand2Deep:v})}/>
              <label className="jdts-check" style={{marginTop:".9rem"}}><input type="checkbox" checked={b.moduleAccents!==false} onChange={e=>set({moduleAccents:e.target.checked})}/> Give each module its own accent colour</label>
            </div>
          </div>
        </div>
      )}

      {section==="field" && (
        <div className="jdts-grid">
          <div className="card" style={{gridColumn:"1/-1"}}>
            <span className="eyebrow eyebrow--accent">Background field</span>
            <p className="jdts-note">The paper the whole OS sits on. This is the single biggest lever on how serious the product feels.</p>
            <div className="jdts-bgs">
              {window.JDOS_BG_PRESETS.map(p=>(
                <button key={p.id} className={"jdts-bg"+(b.background===p.id?" on":"")} onClick={()=>set({background:p.id})}>
                  <span className="jdts-bg__swatch" style={{background:p.swatch}}>
                    <i/><i/>
                  </span>
                  <strong>{p.label}</strong>
                  <span className="jdts-bg__note">{p.note}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="card">
            <span className="eyebrow eyebrow--accent">Appearance mode</span>
            <p className="jdts-note">Sets the default for new sessions. Anyone can still flip it from the sidebar.</p>
            <div className="jdtk-seg" style={{marginTop:".7rem"}}>
              <button className={b.theme!=="dark"?"on":""} onClick={()=>set({theme:"light"})}>◐ Light</button>
              <button className={b.theme==="dark"?"on":""} onClick={()=>set({theme:"dark"})}>◑ Dark</button>
            </div>
          </div>
          <div className="card">
            <span className="eyebrow eyebrow--accent">Corner radius</span>
            <p className="jdts-note">Lower is more institutional, higher is softer and more consumer.</p>
            <div className="jdts-slider">
              <input type="range" min="0" max="20" value={b.radius} onChange={e=>set({radius:Number(e.target.value)})}/>
              <span className="mono">{b.radius}px</span>
            </div>
            <div className="jdts-radius-demo"><div/><div/><div/></div>
          </div>
        </div>
      )}

      {section==="type" && (
        <div className="jdts-grid">
          <div className="card">
            <span className="eyebrow eyebrow--accent">Typeface pairing</span>
            <p className="jdts-note">Display carries headings and large figures; body carries everything else.</p>
            <div className="jdc-form-grid">
              <label style={{gridColumn:"1/-1"}}>Display
                <select value={b.fontDisplay} onChange={e=>set({fontDisplay:e.target.value})}>
                  <option value="'Newsreader',Georgia,'Times New Roman',serif">Newsreader — editorial serif</option>
                  <option value="Georgia,'Times New Roman',serif">Georgia — classic serif</option>
                  <option value="'Figtree',system-ui,sans-serif">Figtree — geometric sans</option>
                  <option value="ui-sans-serif,system-ui,sans-serif">System sans</option>
                </select>
              </label>
              <label style={{gridColumn:"1/-1"}}>Body
                <select value={b.fontBody} onChange={e=>set({fontBody:e.target.value})}>
                  <option value="'Figtree',ui-sans-serif,system-ui,sans-serif">Figtree — warm sans</option>
                  <option value="ui-sans-serif,system-ui,sans-serif">System sans</option>
                  <option value="'Newsreader',Georgia,serif">Newsreader — serif body</option>
                </select>
              </label>
            </div>
            <div className="jdts-typespec">
              <span className="eyebrow">Specimen</span>
              <h2 style={{fontSize:26,marginTop:".3rem"}}>Executive Command Centre</h2>
              <p style={{fontSize:13,marginTop:".3rem"}}>Eight active clients, two at risk. Portfolio value KES 4.18M with a 27.4% margin.</p>
              <strong style={{fontFamily:"var(--font-display)",fontSize:30,fontVariantNumeric:"tabular-nums"}}>KES 4.18M</strong>
            </div>
          </div>
          <div className="card">
            <span className="eyebrow eyebrow--accent">Density</span>
            <p className="jdts-note">Comfortable suits leadership review; compact fits far more rows for daily operators.</p>
            <div className="jdtk-seg" style={{marginTop:".7rem"}}>
              <button className={b.density!=="compact"?"on":""} onClick={()=>set({density:"comfortable"})}>Comfortable</button>
              <button className={b.density==="compact"?"on":""} onClick={()=>set({density:"compact"})}>Compact</button>
            </div>
            <div className="jdt-table" style={{marginTop:"1rem"}}>
              <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.6fr 1fr 1fr"}}><span>Client</span><span>Package</span><span>Health</span></div>
              <div className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr"}}><span className="jdt-name">Eyecare Consultants</span><span><span className="pill pill--gray">Momentum</span></span><span><span className="dot dot--green"/> Healthy</span></div>
              <div className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr"}}><span className="jdt-name">Keldine and Co.</span><span><span className="pill pill--gray">Mwanga</span></span><span><span className="dot dot--red"/> At Risk</span></div>
            </div>
          </div>
        </div>
      )}

      {section==="terms" && (
        <div className="card">
          <span className="eyebrow eyebrow--accent">Terminology</span>
          <p className="jdts-note">Rename the vocabulary to match the licensee's business. A law firm says “Matter” not “Client”; a consultancy may say “Engagement Lead” not “Account Manager”.</p>
          <div className="jdts-terms">
            {[["client","Client (singular)"],["clients","Clients (plural)"],["package","Package (singular)"],["packages","Packages (plural)"],
              ["accountManager","Account Manager"],["headOfOps","Head of Operations"],["director","Director"],["strategyLead","Strategy Lead"],
              ["productionTeam","Production team"],["report","Report (singular)"],["reports","Reports (plural)"]].map(([k,l])=>(
              <label key={k}>{l}<input value={(b.terms||{})[k]||""} onChange={e=>setTerm(k,e.target.value)}/></label>
            ))}
          </div>
        </div>
      )}

      {section==="locale" && (
        <div className="jdts-grid">
          <div className="card">
            <span className="eyebrow eyebrow--accent">Currency & locale</span>
            <p className="jdts-note">Formats every figure, invoice and statement in the OS.</p>
            <div className="jdc-form-grid">
              <label>Currency code<input value={b.currency} onChange={e=>set({currency:e.target.value})}/></label>
              <label>Display symbol<input value={b.currencySymbol} onChange={e=>set({currencySymbol:e.target.value})}/></label>
              <label>Locale<input value={b.locale} onChange={e=>set({locale:e.target.value})}/></label>
              <label>Fiscal year starts
                <select value={b.fiscalYearStart} onChange={e=>set({fiscalYearStart:Number(e.target.value)})}>
                  {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m,i)=><option key={m} value={i+1}>{m}</option>)}
                </select>
              </label>
            </div>
            <div className="jdts-typespec" style={{marginTop:"1rem"}}>
              <span className="eyebrow">Preview</span>
              <strong style={{fontFamily:"var(--font-display)",fontSize:24,display:"block",marginTop:".3rem"}}>{b.currencySymbol} 4,180,000</strong>
            </div>
          </div>
          <div className="card">
            <span className="eyebrow eyebrow--accent">Statutory & leave</span>
            <p className="jdts-note">Payroll deduction rules and leave accrual. Kenya ships configured; other jurisdictions start from Custom and set their own rates in Finance → Payroll.</p>
            <div className="jdc-form-grid">
              <label style={{gridColumn:"1/-1"}}>Payroll ruleset
                <select value={b.payrollPreset} onChange={e=>set({payrollPreset:e.target.value})}>
                  <option value="kenya">Kenya — PAYE, NSSF, SHA, Housing Levy, 5% WHT</option>
                  <option value="custom">Custom — define rates in Finance → Payroll</option>
                  <option value="none">None — no statutory deductions</option>
                </select>
              </label>
              <label>Annual leave (days)<input type="number" value={b.leaveAnnualDays} onChange={e=>set({leaveAnnualDays:Number(e.target.value)})}/></label>
              <label>Accrual / month<input type="number" step="0.25" value={b.leaveAccrualPerMonth} onChange={e=>set({leaveAccrualPerMonth:Number(e.target.value)})}/></label>
              <label>Rollover cap (days)<input type="number" value={b.leaveRolloverCap} onChange={e=>set({leaveRolloverCap:Number(e.target.value)})}/></label>
            </div>
          </div>
        </div>
      )}

      {section==="transfer" && (
        <div className="jdts-grid">
          <div className="card">
            <span className="eyebrow eyebrow--accent">Export theme</span>
            <p className="jdts-note">Download this instance's full branding as a single JSON file — the handover artefact when you license the OS to a client.</p>
            <button className="btn btn--primary btn--sm" style={{marginTop:".8rem"}} onClick={exportTheme}>Download theme JSON</button>
          </div>
          <div className="card">
            <span className="eyebrow eyebrow--accent">Import theme</span>
            <p className="jdts-note">Load a theme file to restyle this instance instantly. Review the live preview, then Save to commit.</p>
            <input ref={importRef} type="file" accept="application/json,.json" style={{display:"none"}} onChange={importTheme}/>
            <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem"}} onClick={()=>importRef.current.click()}>Choose theme file</button>
          </div>
          <div className="card card--accent-red" style={{gridColumn:"1/-1"}}>
            <span className="eyebrow" style={{color:"var(--heart)"}}>Factory reset</span>
            <p className="jdts-note">Discards every branding override and returns to the shipped Jameela defaults. Operational data is untouched.</p>
            <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem",color:"var(--heart)",borderColor:"var(--heart)"}} onClick={factoryReset}>Reset branding to defaults</button>
          </div>
        </div>
      )}

      <style>{`
        .jdts-bar{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1.2rem;padding-bottom:.9rem;border-bottom:1px solid var(--border)}
        .jdts-bar__actions{display:flex;align-items:center;gap:.55rem}
        .jdts-dirty{font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:var(--brand-2)}
        .jdts-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
        .jdts-note{font-size:12px;color:var(--muted);margin-top:.35rem;line-height:1.55;max-width:56ch}
        .jdts-check{display:flex;align-items:center;gap:.5rem;font-size:12.5px;color:var(--ink);margin-top:.8rem}

        .jdts-logo{display:flex;gap:1rem;align-items:center;margin-top:.9rem}
        .jdts-logo__pad{width:104px;height:78px;display:grid;place-items:center;background:#fff;border:1px dashed var(--border-strong);border-radius:var(--radius-sm);padding:.6rem}
        .jdts-logo__pad img{max-height:100%;max-width:100%;object-fit:contain}

        .jdts-presets{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.6rem;margin-top:.9rem}
        .jdts-preset{display:flex;flex-direction:column;gap:.5rem;align-items:flex-start;padding:.8rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);transition:.18s var(--ease)}
        .jdts-preset:hover{border-color:var(--border-strong);transform:translateY(-1px)}
        .jdts-preset.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
        .jdts-preset__chips{display:flex;gap:3px}
        .jdts-preset__chips i{width:17px;height:17px;border-radius:5px;display:block;border:1px solid rgba(0,0,0,.07)}
        .jdts-preset strong{font-size:12px;color:var(--ink);font-weight:600}

        .jdts-bgs{display:grid;grid-template-columns:repeat(auto-fit,minmax(158px,1fr));gap:.6rem;margin-top:.9rem}
        .jdts-bg{display:flex;flex-direction:column;gap:.4rem;align-items:flex-start;padding:.75rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);text-align:left;transition:.18s var(--ease)}
        .jdts-bg:hover{border-color:var(--border-strong);transform:translateY(-1px)}
        .jdts-bg.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
        .jdts-bg__swatch{width:100%;height:44px;border-radius:var(--radius-sm);border:1px solid var(--border);display:flex;align-items:center;gap:4px;padding:0 8px}
        .jdts-bg__swatch i{display:block;height:9px;border-radius:3px;background:rgba(0,0,0,.13)}
        .jdts-bg__swatch i:first-child{width:34%}
        .jdts-bg__swatch i:last-child{width:20%}
        .jdts-bg strong{font-size:12px;color:var(--ink)}
        .jdts-bg__note{font-size:10.5px;color:var(--muted);line-height:1.4}

        .jdts-slider{display:flex;align-items:center;gap:.8rem;margin-top:.9rem}
        .jdts-slider input[type="range"]{flex:1;accent-color:var(--accent)}
        .jdts-slider .mono{font-size:11.5px;color:var(--muted);min-width:38px;text-align:right}
        .jdts-radius-demo{display:flex;gap:.5rem;margin-top:.9rem}
        .jdts-radius-demo div{flex:1;height:38px;background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius)}

        .jdts-typespec{margin-top:1rem;padding:1rem;background:var(--surface-2);border-radius:var(--radius);border:1px solid var(--border)}
        .jdts-terms{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:.8rem;margin-top:1rem}
        .jdts-terms label{display:flex;flex-direction:column;gap:.3rem;font-size:9.5px;color:var(--muted);letter-spacing:.12em;text-transform:uppercase;font-weight:700}
        .jdts-terms input{padding:.55rem .7rem;border:1px solid var(--border);border-radius:var(--radius-sm);font-size:13px;font-weight:400;letter-spacing:0;text-transform:none;color:var(--ink);background:var(--surface)}
        .jdts-terms input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}

        .jdts-color{display:flex;align-items:center;gap:.7rem;margin-top:.8rem}
        .jdts-color__sw{width:38px;height:38px;border-radius:var(--radius-sm);border:1px solid var(--border-strong);flex-shrink:0;padding:0;overflow:hidden;cursor:pointer}
        .jdts-color__sw input{width:150%;height:150%;margin:-25%;border:none;padding:0;background:none;cursor:pointer}
        .jdts-color__meta{display:flex;flex-direction:column;gap:.15rem;min-width:0}
        .jdts-color__meta span{font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:700}
        .jdts-color__meta input{background:none;border:none;font-family:var(--font-mono);font-size:12.5px;color:var(--ink);padding:0;width:100px}
        @media(max-width:1000px){.jdts-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}

function ColorField({ label, value, onChange }){
  return (
    <div className="jdts-color">
      <label className="jdts-color__sw" style={{background:value}} title={label}>
        <input type="color" value={value} onChange={e=>onChange(e.target.value.toUpperCase())} aria-label={label}/>
      </label>
      <div className="jdts-color__meta">
        <span>{label}</span>
        <input value={value} onChange={e=>onChange(e.target.value.toUpperCase())} spellCheck="false"/>
      </div>
    </div>
  );
}

window.ThemeStudio = ThemeStudio;
window.ColorField = ColorField;
