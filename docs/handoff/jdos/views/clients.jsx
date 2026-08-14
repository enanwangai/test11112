const HEALTH_OPTS = ["green","amber","red"];
const PACKAGE_OPTS = ["Mwanga","Momentum","Scale","Signature","Nexus"];

function emptyClient(){ return { name:"", package:"Mwanga", value:0, health:"green", start:"", renewal:"", am:"Derrick", contact:"",
  payment:"On time", communication:"Responsive", performance:"Steady", approvalSpeed:"Fast", deliverables:[], history:[], tags:[], ratings:[] }; }
function RevenueValue({ role, value, suffix }){
  if(role.canViewRevenue===false) return <span className="jdc-revenue-hidden" title="Hidden — you don't have permission to view client revenue">🔒 Hidden</span>;
  return <>{fmtKES(value)}{suffix||""}</>;
}

function Clients({ go, params }){
  const { state, actions, role, hasFeature } = useJDOS();
  const [selected,setSelected] = useState(params?.clientId || null);
  const [view,setView] = useState("list"); // list | renewals
  const [filter,setFilter] = useState("all");
  const [amFilter,setAmFilter] = useState("all");
  const [pkgFilter,setPkgFilter] = useState("all");
  const [search,setSearch] = useState("");
  const [sortBy,setSortBy] = useState("name");
  const [sortDir,setSortDir] = useState("asc");
  const [selectedIds,setSelectedIds] = useState([]);
  const [editing,setEditing] = useState(null);
  const [bulkAM,setBulkAM] = useState("Derrick");
  const [bulkTagText,setBulkTagText] = useState("");

  useEffect(()=>{ if(params?.clientId) setSelected(params.clientId); },[params]);

  const isAM = role.ownOnly;
  const canEdit = !isAM || true;
  const base = isAM ? state.clients.filter(c=>c.am===role.person) : state.clients;

  const filtered = base.filter(c=>{
    if(filter!=="all" && c.health!==filter) return false;
    if(amFilter!=="all" && c.am!==amFilter) return false;
    if(pkgFilter!=="all" && c.package!==pkgFilter) return false;
    if(search && !c.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const healthRank = {red:0,amber:1,green:2};
  const sorted = [...filtered].sort((a,b)=>{
    let av,bv;
    if(sortBy==="value"){ av=a.value; bv=b.value; }
    else if(sortBy==="renewal"){ av=a.renewal||""; bv=b.renewal||""; }
    else if(sortBy==="health"){ av=healthRank[a.health]; bv=healthRank[b.health]; }
    else { av=a.name.toLowerCase(); bv=b.name.toLowerCase(); }
    if(av<bv) return sortDir==="asc"?-1:1;
    if(av>bv) return sortDir==="asc"?1:-1;
    return 0;
  });

  const client = selected ? state.clients.find(c=>c.id===selected) : null;

  function toggleSort(col){
    if(sortBy===col) setSortDir(d=>d==="asc"?"desc":"asc");
    else { setSortBy(col); setSortDir("asc"); }
  }
  function saveEditing(){
    if(editing.id){ actions.updateClient(editing.id, editing); }
    else { actions.addClient(editing); }
    setEditing(null);
  }
  function toggleSelect(id){ setSelectedIds(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]); }

  if(client) return (
    <ClientProfile client={client} go={go} canEdit={canEdit}
      onBack={()=>setSelected(null)}
      onEdit={()=>setEditing({...client})}
      onDelete={()=>{ if(confirm(`Delete ${client.name}? This cannot be undone.`)){ actions.deleteClient(client.id); setSelected(null); } }}
    />
  );

  // Renewal pipeline buckets
  const today = new Date();
  function daysTo(dateStr){ return dateStr ? Math.round((new Date(dateStr)-today)/(1000*60*60*24)) : null; }
  const buckets = {
    "Next 30 days": base.filter(c=>{ const d=daysTo(c.renewal); return d!==null && d>=0 && d<=30; }),
    "31–60 days": base.filter(c=>{ const d=daysTo(c.renewal); return d!==null && d>30 && d<=60; }),
    "61–90 days": base.filter(c=>{ const d=daysTo(c.renewal); return d!==null && d>60 && d<=90; }),
  };

  return (
    <div>
      <TopBar title={jdT("client","Client")+" Management"} sub={isAM?`Your book — ${base.length} ${jdT("clients","clients").toLowerCase()}`:`${state.clients.length} ${jdT("clients","clients").toLowerCase()} on file`} go={go}/>

      <div className="jdr-tabs">
        <button className={view==="list"?"on":""} onClick={()=>setView("list")}>All {jdT("clients","Clients")}</button>
        {hasFeature(role,"clients","renewal_pipeline") && <button className={view==="renewals"?"on":""} onClick={()=>setView("renewals")}>Renewal Pipeline</button>}
        {hasFeature(role,"clients","packages") && <button className={view==="packages"?"on":""} onClick={()=>setView("packages")}>{jdT("packages","Packages")}</button>}
      </div>

      {view==="packages" && <PackagesPanel/>}

      {view!=="packages" && (view==="renewals" ? (
        <div>
          <div className="jdrn-summary">
            {Object.entries(buckets).map(([label,clients])=>{
              const val = clients.reduce((a,c)=>a+c.value,0);
              return (
                <div key={label} className="jdrn-summary__stat">
                  <span className="mono">{label.toUpperCase()}</span>
                  <strong>{clients.length}</strong>
                  <span className="jdrn-summary__val">{role.canViewRevenue===false?"🔒 Hidden":`${fmtKES(val)}/mo at stake`}</span>
                </div>
              );
            })}
          </div>
          <div className="jdrn-columns">
            {Object.entries(buckets).map(([label,clients])=>(
              <div key={label} className="jdrn-col">
                <div className="jdrn-col__head">{label}<span className="mono">{clients.length}</span></div>
                <div className="jdrn-col__list">
                  {[...clients].sort((a,b)=>(a.renewal||"").localeCompare(b.renewal||"")).map(c=>{
                    const days = daysTo(c.renewal);
                    const urgent = days<=14;
                    return (
                      <button key={c.id} className={"jdrn-item"+(urgent?" urgent":"")} onClick={()=>setSelected(c.id)}>
                        <Avatar name={c.name} size="sm"/>
                        <div className="jdrn-item__body">
                          <strong>{c.name}</strong>
                          <span className="mono"><RevenueValue role={role} value={c.value} suffix="/mo"/> · {c.package}</span>
                        </div>
                        <div className="jdrn-item__days">
                          <span className={"jdrn-days"+(urgent?" urgent":"")}>{days}d</span>
                          <span className={"dot dot--"+c.health}/>
                        </div>
                      </button>
                    );
                  })}
                  {clients.length===0 && <div className="jdrn-empty">Nothing in this window.</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
      <>
      <div className="jdc-toolbar">
        <input className="jdc-search" placeholder="Search clients…" value={search} onChange={e=>setSearch(e.target.value)} aria-label="Search clients"/>
        <div className="jdc-filters">
          {["all","green","amber","red"].map(f=>(
            <button key={f} className={"jdc-filter"+(filter===f?" on":"")} onClick={()=>setFilter(f)}>
              {f!=="all" && <span className={"dot dot--"+f}/>}
              {f==="all"?"All":f==="green"?"Healthy":f==="amber"?"Watch":"At Risk"}
            </button>
          ))}
        </div>
        {!isAM && (
          <select value={amFilter} onChange={e=>setAmFilter(e.target.value)} className="jdc-select">
            <option value="all">All AMs</option>
            {state.team.accountManagers.map(am=><option key={am.name} value={am.name}>{am.name}</option>)}
          </select>
        )}
        <select value={pkgFilter} onChange={e=>setPkgFilter(e.target.value)} className="jdc-select">
          <option value="all">All {jdT("packages","Packages")}</option>
          {PACKAGE_OPTS.map(p=><option key={p} value={p}>{p}</option>)}
        </select>
        <button className="btn btn--primary btn--sm" onClick={()=>setEditing(emptyClient())}>+ New client</button>
      </div>

      {selectedIds.length>0 && (
        <div className="jdc-bulkbar">
          <span className="mono">{selectedIds.length} selected</span>
          <select value={bulkAM} onChange={e=>setBulkAM(e.target.value)}>
            {state.team.accountManagers.map(am=><option key={am.name} value={am.name}>{am.name}</option>)}
          </select>
          <button className="btn btn--ghost btn--sm" onClick={()=>{actions.bulkReassignAM(selectedIds,bulkAM);setSelectedIds([]);}}>Reassign AM</button>
          <input placeholder="Tag…" value={bulkTagText} onChange={e=>setBulkTagText(e.target.value)} style={{width:120,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
          <button className="btn btn--ghost btn--sm" disabled={!bulkTagText} onClick={()=>{actions.bulkTag(selectedIds,bulkTagText);setBulkTagText("");setSelectedIds([]);}}>Apply tag</button>
          <button className="btn btn--ghost btn--sm" onClick={()=>setSelectedIds([])}>Clear</button>
        </div>
      )}

      <div className="jdc-table">
        <div className="jdc-row jdc-row--head">
          <span style={{flex:"0 0 24px"}}></span>
          <button className="jdc-sort" onClick={()=>toggleSort("name")}>Client {sortBy==="name"&&(sortDir==="asc"?"↑":"↓")}</button>
          <span>{jdT("package","Package")}</span>
          <button className="jdc-sort" onClick={()=>toggleSort("value")}>Monthly Value {sortBy==="value"&&(sortDir==="asc"?"↑":"↓")}</button>
          <button className="jdc-sort" onClick={()=>toggleSort("health")}>Health {sortBy==="health"&&(sortDir==="asc"?"↑":"↓")}</button>
          <span>AM</span>
          <button className="jdc-sort" onClick={()=>toggleSort("renewal")}>Renewal {sortBy==="renewal"&&(sortDir==="asc"?"↑":"↓")}</button>
          <span>Actions</span>
        </div>
        {sorted.map(c=>(
          <div key={c.id} className={"jdc-row jdc-row--health-"+c.health}>
            <span style={{flex:"0 0 24px"}}><input type="checkbox" checked={selectedIds.includes(c.id)} onChange={()=>toggleSelect(c.id)}/></span>
            <button className="jdc-name jdc-linklike" onClick={()=>setSelected(c.id)}>{c.name}</button>
            <span><span className={"jdc-pkg jdc-pkg--"+c.package.toLowerCase()}>{c.package}</span></span>
            <span className="mono"><RevenueValue role={role} value={c.value}/></span>
            <span><span className={"dot dot--"+c.health}/> {c.health==="green"?"Healthy":c.health==="amber"?"Watch":"At Risk"}</span>
          <span>{c.am}</span>
            <span className="mono" style={{color:"var(--muted)"}}>{c.renewal}</span>
            <span className="jdc-row__actions">
              <button className="jdc-iconbtn" title="Edit" onClick={()=>setEditing({...c})}>✎</button>
              <button className="jdc-iconbtn" title="Delete" onClick={()=>{ if(confirm(`Delete ${c.name}?`)) actions.deleteClient(c.id); }}>✕</button>
            </span>
          </div>
        ))}
        {sorted.length===0 && <div className="jd-empty-state">No clients match.</div>}
      </div>
      </>
      ))}

      {editing && (
        <ClientForm client={editing} onChange={setEditing} onSave={saveEditing} onCancel={()=>setEditing(null)}/>
      )}

      <style>{`
        .jdc-revenue-hidden{color:var(--muted);font-size:11px;font-style:italic}
        .jdc-toolbar{display:flex;gap:1rem;margin-bottom:1.2rem;flex-wrap:wrap;align-items:center}
        .jdc-search{flex:1;min-width:200px;padding:.6rem 1rem;border:1px solid var(--border);border-radius:8px;background:var(--surface);font-size:13px}
        .jdc-search:focus{outline:none;border-color:var(--teal)}
        .jdc-select{padding:.55rem .8rem;border:1px solid var(--border);border-radius:8px;background:var(--surface);font-size:12.5px;color:var(--teal-ink)}
        .jdc-filters{display:flex;gap:.4rem}
        .jdc-filter{display:flex;align-items:center;gap:.4rem;padding:.5rem .9rem;border:1px solid var(--border);border-radius:999px;background:var(--surface);font-size:12px;color:var(--muted)}
        .jdc-filter.on{background:var(--teal-ink);color:var(--snow);border-color:var(--teal-ink)}
        .jdc-bulkbar{display:flex;align-items:center;gap:.6rem;padding:.7rem 1rem;background:var(--surface-2);border:1px solid var(--orange);border-radius:10px;margin-bottom:.8rem;flex-wrap:wrap}
        .jdc-bulkbar select{padding:.4rem .6rem;border:1px solid var(--border);border-radius:6px;font-size:12px}
        .jdc-table{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);overflow:hidden}
        .jdc-row{display:grid;grid-template-columns:24px 2fr 1fr 1.1fr 1.2fr .9fr 1fr .8fr;gap:.8rem;padding:.8rem 1.2rem;align-items:center;text-align:left;font-size:13px;border-bottom:1px solid var(--border);border-left:3px solid transparent}
        .jdc-row--health-red{border-left-color:var(--heart)}
        .jdc-row--health-amber{border-left-color:var(--amber)}
        .jdc-row--health-green{border-left-color:var(--green)}
        .jdc-pkg{display:inline-block;padding:.25rem .65rem;border-radius:999px;font-size:11px;font-weight:600}
        .jdc-pkg--mwanga{background:color-mix(in oklab,var(--p-mwanga,var(--teal)) 14%,var(--surface-2));color:var(--teal)}
        .jdc-pkg--momentum{background:color-mix(in oklab,var(--orange) 14%,var(--surface-2));color:var(--orange-deep)}
        .jdc-pkg--scale{background:color-mix(in oklab,var(--amber) 16%,var(--surface-2));color:#8a6412}
        .jdc-pkg--signature{background:color-mix(in oklab,#7E4E8F 16%,var(--surface-2));color:#7E4E8F}
        .jdc-pkg--nexus{background:var(--surface-3);color:var(--teal-ink)}
        .jdc-row:last-child{border-bottom:none}
        .jdc-row:not(.jdc-row--head):hover{background:var(--surface-2)}
        .jdc-row--head{font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);border-bottom:1px solid var(--border-strong)}
        .jdc-sort{text-align:left;color:var(--muted);font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase}
        .jdc-sort:hover{color:var(--teal-ink)}
        .jdc-name{font-weight:600;color:var(--teal-ink)}
        .jdc-linklike{text-align:left;text-decoration:underline;text-underline-offset:2px}
        .jdc-row span{display:flex;align-items:center;gap:.4rem}
        .jdc-row__actions{gap:.3rem}
        .jdc-iconbtn{width:26px;height:26px;border-radius:6px;border:1px solid var(--border);background:var(--surface);font-size:12px}
        .jdc-iconbtn:hover,.jdc-iconbtn:focus-visible{border-color:var(--teal)}
        .jdc-renewal-list{margin-top:.8rem;display:flex;flex-direction:column;gap:.5rem}
        .jdc-renewal-item{display:flex;gap:.6rem;align-items:center;text-align:left;padding:.5rem;border-radius:8px}
        .jdc-renewal-item:hover{background:var(--surface-2)}
        .jdc-renewal-item strong{display:block;font-size:12.5px;color:var(--teal-ink)}
        .jdc-renewal-item span{font-size:11px;color:var(--muted)}

        .jdrn-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-bottom:1.2rem}
        .jdrn-summary__stat{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:1rem 1.2rem}
        .jdrn-summary__stat .mono{font-size:10px;color:var(--muted);letter-spacing:.08em}
        .jdrn-summary__stat strong{display:block;font-family:var(--font-display);font-size:28px;color:var(--teal-ink);margin-top:.3rem}
        .jdrn-summary__val{font-size:11.5px;color:var(--orange)}

        .jdrn-columns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}
        .jdrn-col{background:var(--surface-2);border-radius:var(--radius-lg);padding:.9rem}
        .jdrn-col__head{display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--teal-ink);font-weight:700;padding:.3rem .3rem .8rem}
        .jdrn-col__list{display:flex;flex-direction:column;gap:.5rem}
        .jdrn-item{display:flex;align-items:center;gap:.7rem;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.7rem .8rem;text-align:left}
        .jdrn-item:hover{border-color:var(--teal)}
        .jdrn-item.urgent{border-left:3px solid var(--heart)}
        .jdrn-item__body{flex:1;min-width:0}
        .jdrn-item__body strong{display:block;font-size:12.5px;color:var(--teal-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .jdrn-item__body .mono{font-size:10.5px;color:var(--muted)}
        .jdrn-item__days{display:flex;flex-direction:column;align-items:center;gap:.3rem}
        .jdrn-days{font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--teal-ink);background:var(--surface-2);padding:.2rem .5rem;border-radius:999px}
        .jdrn-days.urgent{color:#fff;background:var(--heart)}
        .jdrn-empty{color:var(--muted);font-size:11.5px;padding:.6rem}
        @media(max-width:900px){ .jdc-row{grid-template-columns:24px 2fr 1fr 1fr} .jdc-row span:nth-child(n+5){display:none} .jdc-row__actions{display:flex!important} .jdrn-summary,.jdrn-columns{grid-template-columns:1fr} }
      `}</style>
    </div>
  );
}

function ClientForm({ client, onChange, onSave, onCancel }){
  const { computeClientHealth, role } = useJDOS();
  const set = (k,v)=>onChange({...client,[k]:v});
  const suggested = computeClientHealth(client);
  return (
    <div className="jd-palette-backdrop" onClick={onCancel}>
      <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
        <div style={{padding:"1.5rem",maxHeight:"80vh",overflowY:"auto"}}>
          <span className="eyebrow">{client.id?"Edit client":"New client"}</span>
          <div className="jdc-form-grid">
            <label>Clinic / Company name<input value={client.name} onChange={e=>set("name",e.target.value)}/></label>
            <label>Contact person<input value={client.contact} onChange={e=>set("contact",e.target.value)}/></label>
            <label>{jdT("package","Package")}
              <select value={client.package} onChange={e=>set("package",e.target.value)}>
                {PACKAGE_OPTS.map(p=><option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            {role.canViewRevenue!==false && <label>Monthly value (KES)<input type="number" value={client.value} onChange={e=>set("value",Number(e.target.value))}/></label>}
            <label>Account manager
              <select value={client.am} onChange={e=>set("am",e.target.value)}>
                {["Derrick","Annabel","Mitch"].map(a=><option key={a} value={a}>{a}</option>)}
              </select>
            </label>
            <label>Payment reliability
              <select value={client.payment} onChange={e=>set("payment",e.target.value)}>
                <option>On time</option><option>Within 24h</option><option>15 days late (twice)</option><option>31+ days overdue</option>
              </select>
            </label>
            <label>Communication
              <select value={client.communication} onChange={e=>set("communication",e.target.value)}>
                <option>Excellent</option><option>Responsive</option><option>Mixed</option><option>Slow to approve</option><option>Poor — missed 2 calls</option><option>Unresponsive 2 weeks</option>
              </select>
            </label>
            <label>Campaign performance
              <select value={client.performance} onChange={e=>set("performance",e.target.value)}>
                <option>Strong</option><option>Steady</option><option>Moderate</option><option>Below target</option><option>Declining</option><option>Stalled</option>
              </select>
            </label>
            <label>Approval speed
              <select value={client.approvalSpeed} onChange={e=>set("approvalSpeed",e.target.value)}>
                <option>Fast</option><option>Moderate</option><option>Slow</option><option>None</option>
              </select>
            </label>
            <label>Health (manual override)
              <select value={client.health} onChange={e=>set("health",e.target.value)}>
                {HEALTH_OPTS.map(h=><option key={h} value={h}>{h==="green"?"Healthy":h==="amber"?"Watch":"At Risk"}</option>)}
              </select>
            </label>
            <label>Start date<input type="date" value={client.start} onChange={e=>set("start",e.target.value)}/></label>
            <label>Renewal date<input type="date" value={client.renewal} onChange={e=>set("renewal",e.target.value)}/></label>
          </div>
          <div className="jdc-auto-health">
            <span className={"dot dot--"+suggested}/>
            <span>Auto-calculated from signals above: <strong>{suggested==="green"?"Healthy":suggested==="amber"?"Watch":"At Risk"}</strong></span>
            {suggested!==client.health && <button className="btn btn--ghost btn--sm" onClick={()=>set("health",suggested)}>Use this</button>}
          </div>
          <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
            <button className="btn btn--primary" disabled={!client.name} onClick={onSave}>{client.id?"Save changes":"Create client"}</button>
            <button className="btn btn--ghost" onClick={onCancel}>Cancel</button>
          </div>
        </div>
        <style>{`
          .jdc-modal{width:min(560px,92vw)}
          .jdc-auto-health{display:flex;align-items:center;gap:.6rem;margin-top:1rem;padding:.7rem .9rem;background:var(--surface-2);border-radius:8px;font-size:12px;color:var(--teal-ink)}
        `}</style>
      </div>
    </div>
  );
}

function StarRating({ value, onRate, readOnly }){
  const [hover,setHover] = useState(0);
  return (
    <div className="jdc-stars">
      {[1,2,3,4,5].map(n=>(
        <button key={n} disabled={readOnly} className={"jdc-star"+(n<=(hover||value)?" on":"")}
          onMouseEnter={()=>!readOnly && setHover(n)} onMouseLeave={()=>setHover(0)}
          onClick={()=>onRate && onRate(n)}>★</button>
      ))}
      <style>{`
        .jdc-stars{display:inline-flex;gap:.15rem}
        .jdc-star{font-size:18px;color:var(--border-strong);line-height:1}
        .jdc-star.on{color:var(--orange)}
        .jdc-star:disabled{cursor:default}
      `}</style>
    </div>
  );
}

function ClientProfile({ client:c, onBack, onEdit, onDelete, go, canEdit }){
  const { retentionPlaybook, computeHealthScoreV2, computeJourneyAdherence, computeClientKPIForecast, state, actions, role } = useJDOS();
  const playbook = retentionPlaybook(c);
  const healthLabel = c.health==="green"?"Healthy":c.health==="amber"?"Watch":"At Risk";
  const scoreV2 = computeHealthScoreV2(c);
  const journey = computeJourneyAdherence(c, state.kpiEntries, state.packageJourneys);
  const journeyDef = state.packageJourneys?.[c.package];
  const [tagInput,setTagInput] = useState("");
  const [tab,setTab] = useState("overview");

  // Unified activity timeline: content + service requests + invoices + ratings + history
  const timeline = [];
  state.content.filter(x=>x.client===c.name).forEach(x=>timeline.push({date:x.deadline, type:"Content", label:x.title+" — "+x.stage}));
  state.serviceRequests.filter(x=>x.clientId===c.id).forEach(x=>timeline.push({date:x.createdAt, type:"Request", label:x.title+" ("+x.status+")"}));
  state.invoices.filter(x=>x.client===c.name).forEach(x=>timeline.push({date:x.date, type:"Invoice", label:`${x.invoiceNumber||""} — ${fmtKES(x.amount)} (${x.status})`}));
  (c.ratings||[]).forEach(r=>timeline.push({date:r.month+"-01", type:"Rating", label:`${r.stars}★${r.comment?" — "+r.comment:""}`}));
  const sortedTimeline = timeline.filter(t=>t.date).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);

  // LTV / tenure
  const monthsIn = c.start ? Math.max(1,Math.round((new Date()-new Date(c.start))/(1000*60*60*24*30.44))) : 0;
  const ltv = c.value * monthsIn;

  return (
    <div>
      <TopBar title={c.name} sub={jdT("client","Client")+" profile"} go={go}
        crumbs={[{label:jdT("clients","Clients"),onClick:onBack},{label:c.name}]}/>

      <div className="jdcp-head">
        <div>
          <span className={"pill pill--"+c.health}>{healthLabel}</span>
          <div className="mono" style={{fontSize:11,color:"var(--muted)",marginTop:".6rem",letterSpacing:".08em"}}>
            {c.package.toUpperCase()} · <RevenueValue role={role} value={c.value} suffix="/MO"/> · AM: {c.am.toUpperCase()} · {monthsIn} MO TENURE
          </div>
        </div>
        <div style={{display:"flex",gap:".5rem",flexWrap:"wrap"}}>
          {c.health!=="green" && <button className="btn btn--ghost btn--sm">📞 Schedule call</button>}
          {c.payment!=="On time" && <button className="btn btn--ghost btn--sm">✉ Send payment reminder</button>}
          {c.health==="red" && <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)",borderColor:"var(--heart)"}}>⚑ Escalate to HOO</button>}
          {canEdit && <button className="btn btn--ghost btn--sm" onClick={onEdit}>Edit</button>}
          {canEdit && <button className="btn btn--ghost btn--sm" onClick={onDelete}>Delete</button>}
        </div>
      </div>

      <div className="jdcp-tags">
        {(c.tags||[]).map(t=>(
          <span key={t} className="jdcp-tag">{t}{canEdit && <button onClick={()=>actions.removeClientTag(c.id,t)}>✕</button>}</span>
        ))}
        {canEdit && (
          <span className="jdcp-tag-add">
            <input placeholder="+ tag" value={tagInput} onChange={e=>setTagInput(e.target.value)}
              onKeyDown={e=>{ if(e.key==="Enter" && tagInput.trim()){ actions.addClientTag(c.id,tagInput.trim()); setTagInput(""); } }}/>
          </span>
        )}
      </div>

      {/* Snapshot strip — always visible, so package KPIs/journey status are never hidden behind a tab click */}
      <button className="jdcp-snapshot" onClick={()=>setTab("kpis")}>
        <div className="jdcp-snapshot__cell">
          <span className="mono">HEALTH SCORE</span>
          <strong>{scoreV2.composite}<span>/100</span></strong>
        </div>
        <div className="jdcp-snapshot__div"/>
        <div className="jdcp-snapshot__cell">
          <span className="mono">{c.package.toUpperCase()} JOURNEY</span>
          <strong style={{color:journey?.status==="On track"?"var(--green)":journey?.status==="Behind pace"?"var(--amber)":journey?.status==="Off track"?"var(--heart)":"var(--muted)",fontSize:16}}>
            {journey?.status || "No data yet"}
          </strong>
        </div>
        <div className="jdcp-snapshot__div"/>
        <div className="jdcp-snapshot__cell">
          <span className="mono">CLIENT RATING</span>
          <strong>{scoreV2.avgStars ? scoreV2.avgStars.toFixed(1)+"★" : "—"}</strong>
        </div>
        <span className="jdcp-snapshot__cta">View Client KPIs →</span>
      </button>

      <div className="jdr-tabs">
        <button className={tab==="overview"?"on":""} onClick={()=>setTab("overview")}>Overview</button>
        <button className={tab==="kpis"?"on":""} onClick={()=>setTab("kpis")}>Client KPIs</button>
      </div>

      {tab==="kpis" && <ClientKPIsPanel client={c} canEdit={canEdit}/>}

      {tab==="overview" && (
      <>
      {/* Health Score v2 composite */}
      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Client Health Score (Composite)</span>
        <div className="jdcp-score-row">
          <div className="jdcp-score-big">{scoreV2.composite}<span>/100</span></div>
          <div className="jdcp-score-breakdown">
            <div><span>Operational signals (50%)</span><div className="jdcp-score-bar"><div style={{width:scoreV2.opPct+"%"}}/></div><span className="mono">{scoreV2.opPct}%</span></div>
            <div><span>Client rating (25%)</span><div className="jdcp-score-bar"><div style={{width:scoreV2.starPct+"%",background:"var(--orange)"}}/></div><span className="mono">{scoreV2.avgStars?scoreV2.avgStars.toFixed(1)+"★":"No ratings yet"}</span></div>
            <div><span>Package journey adherence (25%)</span><div className="jdcp-score-bar"><div style={{width:scoreV2.journeyPct+"%",background:"var(--teal-mid)"}}/></div><span className="mono">{scoreV2.journeyPct}%</span></div>
          </div>
        </div>
      </div>

      {/* Package growth journey */}
      {journeyDef && (
        <div className="card" style={{marginBottom:"1rem"}}>
          <span className="eyebrow">{c.package} Growth Journey</span>
          <p style={{fontSize:12.5,color:"var(--muted)",marginTop:".4rem"}}>{journeyDef.focus}</p>
          {journey && <div className="mono" style={{fontSize:11,marginTop:".6rem",color:journey.status==="On track"?"var(--green)":journey.status==="Behind pace"?"var(--amber)":"var(--heart)"}}>
            {journey.status} · {journey.monthsIn} month{journey.monthsIn!==1?"s":""} into engagement
          </div>}
          <div className="jdcp-milestones">
            {journeyDef.milestones.map((m,i)=>(
              <div key={i} className={"jdcp-milestone"+(monthsIn>=m.month?" passed":"")}>
                <span className="mono">MONTH {m.month}</span>
                <span>{m.expect}</span>
              </div>
            ))}
          </div>
          <button className="btn btn--ghost btn--sm" style={{marginTop:"1rem"}} onClick={()=>setTab("kpis")}>See KPI-by-KPI detail →</button>
        </div>
      )}

      <div className="jdcp-grid jdcp-grid--2">
        <div className="card">
          <span className="eyebrow">Health Signals</span>
          <div className="jdcp-signals">
            <div><span>Payment reliability</span><strong>{c.payment}</strong></div>
            <div><span>Communication</span><strong>{c.communication}</strong></div>
            <div><span>Campaign performance</span><strong>{c.performance}</strong></div>
            <div><span>Approval speed</span><strong>{c.approvalSpeed}</strong></div>
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Account Details &amp; LTV</span>
          <div className="jdcp-signals">
            <div><span>Contact</span><strong>{c.contact}</strong></div>
            <div><span>Start date</span><strong className="mono">{c.start}</strong></div>
            <div><span>Renewal</span><strong className="mono">{c.renewal}</strong></div>
            <div><span>Lifetime value (est.)</span><strong className="mono" style={{color:"var(--teal)"}}>{fmtKES(ltv)}</strong></div>
          </div>
        </div>
      </div>

      <div className="card" style={{marginTop:"1rem"}}>
        <span className="eyebrow">Deliverables</span>
        <ul className="jdcp-deliv jdcp-deliv--row">{(c.deliverables||[]).map((d,i)=><li key={i}>{d}</li>)}</ul>
      </div>

      <ClientBrandAssets client={c}/>

      {playbook.length>0 && (
        <div className="card card--accent-amber" style={{marginTop:"1rem"}}>
          <span className="eyebrow eyebrow--accent">Retention Playbook — Suggested Next Actions</span>
          <div className="jdcp-playbook">
            {playbook.map((p,i)=>(
              <div key={i} className="jdcp-playbook__item">
                <span className={"pill "+(p.priority==="high"?"pill--red":"pill--amber")}>{p.priority}</span>
                <div><strong>{p.action}</strong><span>{p.note}</span></div>
              </div>
            ))}
          </div>
        </div>
      )}

      <StrategicRecommendations client={c}/>

      <div className="card" style={{marginTop:"1rem"}}>
        <span className="eyebrow">Unified Activity Timeline</span>
        <div className="jdcp-timeline">
          {sortedTimeline.map((t,i)=>(
            <div key={i} className="jdcp-timeline__row">
              <span className="mono">{t.date}</span>
              <span className="pill pill--gray">{t.type}</span>
              <span>{t.label}</span>
            </div>
          ))}
          {sortedTimeline.length===0 && <div className="jd-empty-state">No activity recorded yet.</div>}
        </div>
        <div className="jdcp-report">
          <div><span className="eyebrow">Business Impact</span><p>{c.performance==="Strong"?"Digital channel is measurably contributing to patient acquisition this quarter.":"Performance is below expectations — recommend a strategy review next cycle."}</p></div>
          <div><span className="eyebrow">Next-Month Recommendation</span><p>{c.health==="green"?"Maintain cadence; explore expansion into a second service line.":"Prioritize a check-in call and revisit deliverable scope before renewal."}</p></div>
        </div>
      </div>
      </>
      )}

      <style>{`
        .jdcp-head{display:flex;justify-content:space-between;align-items:flex-start;margin:0 0 .8rem;flex-wrap:wrap;gap:1rem}
        .jdcp-tags{display:flex;flex-wrap:wrap;gap:.4rem;margin-bottom:1.2rem}
        .jdcp-tag{display:flex;align-items:center;gap:.4rem;padding:.3rem .6rem;background:var(--surface-2);border-radius:999px;font-size:11.5px;color:var(--teal-ink)}
        .jdcp-tag button{color:var(--muted);font-size:11px}
        .jdcp-tag-add input{border:1px dashed var(--border-strong);background:none;border-radius:999px;padding:.3rem .6rem;font-size:11.5px;width:80px}
        .jdcp-snapshot{display:flex;align-items:center;gap:1.4rem;width:100%;text-align:left;padding:1rem 1.3rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);margin-bottom:1.2rem;transition:border-color .15s}
        .jdcp-snapshot:hover{border-color:var(--teal)}
        .jdcp-snapshot__cell{display:flex;flex-direction:column;gap:.25rem}
        .jdcp-snapshot__cell .mono{font-size:9px;color:var(--muted);letter-spacing:.08em}
        .jdcp-snapshot__cell strong{font-family:var(--font-display);font-size:20px;color:var(--teal-ink)}
        .jdcp-snapshot__cell strong span{font-size:12px;color:var(--muted)}
        .jdcp-snapshot__div{width:1px;height:32px;background:var(--border)}
        .jdcp-snapshot__cta{margin-left:auto;font-size:12px;color:var(--orange);font-weight:600;white-space:nowrap}
        .jdcp-score-row{display:flex;gap:2rem;align-items:center;margin-top:.9rem;flex-wrap:wrap}
        .jdcp-score-big{font-family:var(--font-display);font-size:44px;font-weight:700;color:var(--teal-ink)}
        .jdcp-score-big span{font-size:18px;color:var(--muted)}
        .jdcp-score-breakdown{flex:1;min-width:240px;display:flex;flex-direction:column;gap:.5rem}
        .jdcp-score-breakdown>div{display:grid;grid-template-columns:180px 1fr 60px;gap:.6rem;align-items:center;font-size:11.5px;color:var(--muted)}
        .jdcp-score-bar{height:6px;background:var(--surface-3);border-radius:3px;overflow:hidden}
        .jdcp-score-bar div{height:100%;background:var(--teal);border-radius:3px}
        .jdcp-milestones{margin-top:.9rem;display:flex;flex-direction:column;gap:.5rem}
        .jdcp-milestone{display:flex;gap:1rem;font-size:12.5px;color:var(--muted);padding:.4rem 0;border-bottom:1px solid var(--border)}
        .jdcp-milestone.passed{color:var(--teal-ink)}
        .jdcp-milestone .mono{min-width:80px;color:var(--orange);font-size:10.5px}
        .jdcp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdcp-grid--2{grid-template-columns:1fr 1fr}
        .jdcp-deliv--row{flex-direction:row;flex-wrap:wrap;gap:.5rem}
        .jdcp-deliv--row li{background:var(--surface-2);padding:.4rem .8rem;border-radius:999px;padding-left:1.6rem}
        .jdcp-signals{display:flex;flex-direction:column;gap:.7rem;margin-top:.9rem}
        .jdcp-signals div{display:flex;justify-content:space-between;gap:1rem;font-size:12.5px}
        .jdcp-signals span{color:var(--muted)}
        .jdcp-signals strong{color:var(--teal-ink);font-weight:600;text-align:right}
        .jdcp-deliv{list-style:none;margin-top:.9rem;display:flex;flex-direction:column;gap:.5rem}
        .jdcp-playbook{display:flex;flex-direction:column;gap:.7rem;margin-top:.9rem}
        .jdcp-playbook__item{display:flex;gap:.8rem;align-items:flex-start}
        .jdcp-playbook__item div{display:flex;flex-direction:column;gap:.2rem}
        .jdcp-playbook__item strong{font-size:13px;color:var(--teal-ink)}
        .jdcp-playbook__item span{font-size:12px;color:var(--muted)}
        .jdcp-deliv li{font-size:13px;padding-left:1rem;position:relative;color:var(--teal-ink)}
        .jdcp-deliv li::before{content:"→";position:absolute;left:0;color:var(--orange)}
        .jdcp-timeline{margin-top:.9rem;display:flex;flex-direction:column;gap:.4rem;max-height:280px;overflow-y:auto}
        .jdcp-timeline__row{display:grid;grid-template-columns:90px 80px 1fr;gap:.8rem;align-items:center;font-size:12.5px;padding:.4rem 0;border-bottom:1px solid var(--border)}
        .jdcp-timeline__row .mono{color:var(--muted);font-size:10.5px}
        .jdcp-report{display:grid;grid-template-columns:1fr 1fr;gap:1.4rem;margin-top:1.2rem;padding-top:1.2rem;border-top:1px dashed var(--border)}
        .jdcp-report p{font-size:13px;color:var(--teal-ink);margin-top:.4rem}
        @media(max-width:900px){.jdcp-grid,.jdcp-grid--2,.jdcp-report{grid-template-columns:1fr}.jdcp-score-breakdown>div{grid-template-columns:1fr}.jdcp-snapshot{flex-wrap:wrap;gap:1rem}.jdcp-snapshot__cta{margin-left:0}}
      `}</style>
    </div>
  );
}

window.Clients = Clients;
window.StarRating = StarRating;

/* ── Packages management — define KPIs, milestones, and thresholds per package tier ── */
function PackagesPanel(){
  const { state, actions, role, computeHealthScoreV2, computeJourneyAdherence } = useJDOS();
  const catalog = state.kpiCatalog;
  const [newMilestone,setNewMilestone] = useState({});

  const packages = Object.entries(state.packageJourneys||{});

  function toggleKPI(pkg,kpiId){
    const cur = state.packageJourneys[pkg]?.primaryKPIs||[];
    actions.setPackagePrimaryKPIs(pkg, cur.includes(kpiId)?cur.filter(x=>x!==kpiId):[...cur,kpiId]);
  }
  function addMilestone(pkg){
    const draft = newMilestone[pkg]||{month:1,expect:""};
    if(!draft.expect) return;
    const cur = state.packageJourneys[pkg]?.milestones||[];
    actions.setPackageMilestones(pkg, [...cur, draft].sort((a,b)=>a.month-b.month));
    setNewMilestone(m=>({...m,[pkg]:{month:1,expect:""}}));
  }
  function removeMilestone(pkg,idx){
    const cur = state.packageJourneys[pkg]?.milestones||[];
    actions.setPackageMilestones(pkg, cur.filter((_,i)=>i!==idx));
  }

  const clientsByPackage = {};
  state.clients.forEach(c=>{ (clientsByPackage[c.package]=clientsByPackage[c.package]||[]).push(c); });

  return (
    <div>
      <p style={{color:"var(--muted)",fontSize:12.5,marginBottom:"1.2rem"}}>Define the primary KPIs, growth focus, and expected milestones for each package tier — these drive client health scoring, reporting on-track flags, and forecasting everywhere else in the system.</p>
      <div className="jdpk-grid">
        {packages.map(([pkg,def])=>{
          const pkgClients = clientsByPackage[pkg]||[];
          const clientCount = pkgClients.length;
          const revenue = pkgClients.reduce((a,c)=>a+c.value,0);
          const draft = newMilestone[pkg]||{month:1,expect:""};
          const avgHealth = clientCount>0 ? Math.round(pkgClients.reduce((a,c)=>a+computeHealthScoreV2(c).composite,0)/clientCount) : null;
          const journeys = pkgClients.map(c=>computeJourneyAdherence(c,state.kpiEntries,state.packageJourneys)).filter(Boolean);
          const onTrackShare = journeys.length>0 ? Math.round((journeys.filter(j=>j.status==="On track").length/journeys.length)*100) : null;
          return (
            <div key={pkg} className={"jdpk-card jdpk-card--"+pkg.toLowerCase()}>
              <div className="jdpk-card__head">
                <strong>{pkg}</strong>
                <div className="jdpk-card__stats">
                  <span>{clientCount} client{clientCount!==1?"s":""}</span>
                  <span>{role.canViewRevenue===false?"🔒 Hidden":`${fmtKES(revenue)}/mo`}</span>
                </div>
              </div>
              {clientCount>0 && (
                <div className="jdpk-perf">
                  <div><span className="mono">AVG HEALTH SCORE</span><strong style={{color:avgHealth>=70?"var(--green)":avgHealth>=40?"var(--amber)":"var(--heart)"}}>{avgHealth}</strong></div>
                  <div><span className="mono">CLIENTS ON-TRACK</span><strong style={{color:onTrackShare===null?"var(--muted)":onTrackShare>=60?"var(--green)":"var(--amber)"}}>{onTrackShare===null?"—":onTrackShare+"%"}</strong></div>
                  <div><span className="mono">AVG ACCOUNT VALUE</span><strong>{role.canViewRevenue===false?"🔒":fmtKES(Math.round(revenue/clientCount))}</strong></div>
                </div>
              )}
              <p className="jdpk-focus">{def.focus}</p>

              <Disclosure summary={<span className="jdpk-disc-label">Primary KPIs <span className="mono">({(def.primaryKPIs||[]).length})</span></span>}>
                <div className="jdpk-kpi-list">
                  {catalog.map(k=>{
                    const active = (def.primaryKPIs||[]).includes(k.id);
                    return (
                      <label key={k.id} className="jdpk-kpi-row">
                        <input type="checkbox" checked={active} onChange={()=>toggleKPI(pkg,k.id)}/>
                        <span>{k.label}</span>
                        <span className="mono">{k.unit}</span>
                      </label>
                    );
                  })}
                </div>
              </Disclosure>

              <Disclosure summary={<span className="jdpk-disc-label">Growth Milestones <span className="mono">({(def.milestones||[]).length})</span></span>}>
                <div className="jdpk-milestones">
                  {(def.milestones||[]).map((m,i)=>(
                    <div key={i} className="jdpk-milestone">
                      <span className="mono">MO {m.month}</span>
                      <span>{m.expect}</span>
                      <button className="jdc-iconbtn" onClick={()=>removeMilestone(pkg,i)}>✕</button>
                    </div>
                  ))}
                  {(def.milestones||[]).length===0 && <div className="jd-empty-state">No milestones set.</div>}
                </div>
                <div style={{display:"flex",gap:".4rem",marginTop:".7rem"}}>
                  <input type="number" min="1" value={draft.month} onChange={e=>setNewMilestone(m=>({...m,[pkg]:{...draft,month:Number(e.target.value)}}))}
                    style={{width:56,padding:".4rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                  <input placeholder="Expected outcome…" value={draft.expect} onChange={e=>setNewMilestone(m=>({...m,[pkg]:{...draft,expect:e.target.value}}))}
                    style={{flex:1,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                  <button className="btn btn--ghost btn--sm" onClick={()=>addMilestone(pkg)}>+ Add</button>
                </div>
              </Disclosure>

              <div className="jdpk-threshold">
                <span className="mono">ON-TRACK THRESHOLD</span>
                <input type="number" value={def.onTrackPct} onChange={e=>actions.updatePackageJourney(pkg,{onTrackPct:Number(e.target.value)})}/>
                <span className="mono">%</span>
              </div>

              {pkgClients.filter(c=>{
                const score = computeHealthScoreV2(c).composite;
                return score>=85;
              }).length>0 && (
                <div className="jdpk-upsell">
                  <span className="mono">⇪ EXPANSION CANDIDATES</span>
                  {pkgClients.filter(c=>computeHealthScoreV2(c).composite>=85).map(c=>(
                    <span key={c.id} className="jdpk-upsell__chip">{c.name}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <style>{`
        .jdpk-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem}
        .jdpk-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-lg);padding:1.4rem;border-top:3px solid var(--teal)}
        .jdpk-card--mwanga{border-top-color:var(--teal)}
        .jdpk-card--momentum{border-top-color:var(--orange)}
        .jdpk-card--scale{border-top-color:#C9992F}
        .jdpk-card--signature{border-top-color:#7E4E8F}
        .jdpk-card--nexus{border-top-color:var(--teal-ink)}
        .jdpk-card__head{display:flex;justify-content:space-between;align-items:baseline}
        .jdpk-card__head strong{font-family:var(--font-display);font-size:19px;color:var(--teal-ink)}
        .jdpk-card__stats{display:flex;gap:.7rem;font-family:var(--font-mono);font-size:10.5px;color:var(--muted)}
        .jdpk-focus{font-size:12.5px;color:var(--muted);margin:.5rem 0 1rem}
        .jdpk-perf{display:grid;grid-template-columns:repeat(3,1fr);gap:.6rem;margin-top:.8rem;padding:.8rem;background:var(--surface-2);border-radius:8px}
        .jdpk-perf .mono{font-size:8.5px;color:var(--muted);letter-spacing:.05em;display:block}
        .jdpk-perf strong{display:block;font-family:var(--font-display);font-size:16px;margin-top:.2rem;color:var(--teal-ink)}
        .jdpk-disc-label{font-size:12.5px;font-weight:600;color:var(--teal-ink)}
        .jdpk-disc-label .mono{color:var(--muted);font-weight:400}
        .jdpk-kpi-list{display:grid;grid-template-columns:1fr 1fr;gap:.3rem .8rem}
        .jdpk-kpi-row{display:flex;align-items:center;gap:.5rem;font-size:12px;color:var(--teal-ink);padding:.3rem .2rem;border-radius:6px}
        .jdpk-kpi-row:hover{background:var(--surface-2)}
        .jdpk-kpi-row span:nth-child(2){flex:1}
        .jdpk-kpi-row .mono{font-size:9.5px;color:var(--muted);text-transform:uppercase}
        .jdpk-milestones{display:flex;flex-direction:column;gap:.4rem}
        .jdpk-milestone{display:flex;align-items:center;gap:.7rem;font-size:12px;color:var(--teal-ink);padding:.35rem 0;border-bottom:1px solid var(--border)}
        .jdpk-milestone .mono{color:var(--orange);font-size:10px;min-width:40px}
        .jdpk-milestone button{margin-left:auto}
        .jdpk-threshold{display:flex;align-items:center;gap:.5rem;margin-top:1rem;padding-top:1rem;border-top:1px dashed var(--border)}
        .jdpk-threshold .mono{font-size:9.5px;color:var(--muted);letter-spacing:.06em}
        .jdpk-threshold input{width:56px;padding:.35rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px}
        .jdpk-upsell{margin-top:.8rem;padding-top:.8rem;border-top:1px dashed var(--border);display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
        .jdpk-upsell .mono{font-size:9px;color:var(--orange);letter-spacing:.06em;width:100%}
        .jdpk-upsell__chip{font-size:11px;background:color-mix(in oklab,var(--orange) 12%,var(--surface-2));color:var(--orange-deep);padding:.25rem .6rem;border-radius:999px}
        @media(max-width:900px){.jdpk-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
window.PackagesPanel = PackagesPanel;

/* ── Client KPIs panel — shared by staff Client Profile and the client Portal ── */
function ClientKPIsPanel({ client:c, canEdit }){
  const { state, actions, computeClientKPIForecast, computeKPIOnTrackForEntry } = useJDOS();
  const catalog = state.kpiCatalog;
  const journeyDef = state.packageJourneys?.[c.package];
  const activeIds = state.clientKPITemplates[c.id] || [];
  const custom = state.clientCustomKPIs[c.id] || [];
  const entries = state.kpiEntries.filter(e=>e.clientId===c.id).sort((a,b)=>a.month.localeCompare(b.month));
  const latest = entries[entries.length-1];
  const [addingKpi,setAddingKpi] = useState("");

  const onTrackCount = activeIds.filter(id=>computeKPIOnTrackForEntry(c,id,latest?.values,entries,state.packageJourneys)==="on-track").length;
  const trackableCount = activeIds.filter(id=>journeyDef?.primaryKPIs.includes(id)).length;
  const successRate = trackableCount>0 ? Math.round((onTrackCount/trackableCount)*100) : null;

  function addKpi(){
    if(!addingKpi) return;
    actions.setClientKPITemplate(c.id, [...new Set([...activeIds, addingKpi])]);
    setAddingKpi("");
  }
  function removeKpi(id){ actions.setClientKPITemplate(c.id, activeIds.filter(x=>x!==id)); }

  return (
    <div>
      {successRate!==null && (
        <div className="card" style={{marginBottom:"1rem"}}>
          <span className="eyebrow">Success Rate vs. {c.package} Growth Journey</span>
          <div style={{display:"flex",alignItems:"center",gap:"1.2rem",marginTop:".8rem"}}>
            <div className="jdcp-score-big" style={{fontSize:34}}>{successRate}<span>%</span></div>
            <p style={{fontSize:12.5,color:"var(--muted)",margin:0}}>{onTrackCount} of {trackableCount} tracked package KPIs are on pace for this client's tenure.</p>
          </div>
        </div>
      )}
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span className="eyebrow">Active KPIs</span>
          {canEdit && (
            <div style={{display:"flex",gap:".4rem"}}>
              <select value={addingKpi} onChange={e=>setAddingKpi(e.target.value)} style={{padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}>
                <option value="">+ Add KPI…</option>
                {catalog.filter(k=>!activeIds.includes(k.id)).map(k=><option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
              <button className="btn btn--ghost btn--sm" disabled={!addingKpi} onClick={addKpi}>Add</button>
            </div>
          )}
        </div>
        <div className="jdkpi-grid" style={{marginTop:"1rem"}}>
          {activeIds.map(id=>{
            const k = catalog.find(x=>x.id===id);
            const isPrimary = journeyDef?.primaryKPIs.includes(id);
            const track = computeKPIOnTrackForEntry(c,id,latest?.values,entries,state.packageJourneys);
            const forecast = computeClientKPIForecast(c.id,id,state.kpiEntries);
            const history = entries.map(e=>e.values?.[id]).filter(v=>v!==undefined);
            return (
              <div key={id} className="jdkpi-card">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div>
                    <strong>{k?.label||id}</strong>
                    {isPrimary && <span className="mono" style={{fontSize:9,color:"var(--orange)",display:"block"}}>{jdT("package","Package").toUpperCase()} KPI</span>}
                  </div>
                  {canEdit && <button className="jdc-iconbtn" onClick={()=>removeKpi(id)}>✕</button>}
                </div>
                {track && <span className={"pill "+(track==="on-track"?"pill--green":"pill--amber")} style={{marginTop:".5rem"}}>{track==="on-track"?"On track":"Behind pace"}</span>}
                {history.length>1 && (
                  <svg viewBox="0 0 100 30" style={{width:"100%",height:30,marginTop:".6rem"}}>
                    <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={history.map((v,i)=>{const min=Math.min(...history),max=Math.max(...history);return `${(i/(history.length-1))*96+2},${28-((v-min)/((max-min)||1))*24}`;}).join(" ")}/>
                  </svg>
                )}
                <div style={{marginTop:".5rem",fontSize:12}}><span className="mono" style={{color:"var(--muted)"}}>LATEST: </span><strong>{latest?.values?.[id]??"—"}</strong></div>
                {forecast && <div className="mono" style={{fontSize:10,color:"var(--teal)",marginTop:".3rem"}}>Forecast next 3mo: {forecast.join(" → ")}</div>}
              </div>
            );
          })}
          {custom.map(k=>(
            <div key={k.id} className="jdkpi-card">
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <strong>{k.label}</strong>
                {canEdit && <button className="jdc-iconbtn" onClick={()=>actions.removeCustomKPI(c.id,k.id)}>✕</button>}
              </div>
              <span className="mono" style={{fontSize:9,color:"var(--muted)"}}>CLIENT-REQUESTED</span>
              <div style={{marginTop:".5rem",fontSize:12}}><span className="mono" style={{color:"var(--muted)"}}>LATEST: </span><strong>{latest?.values?.[k.id]??"—"}</strong></div>
            </div>
          ))}
          {activeIds.length===0 && custom.length===0 && <div className="jd-empty-state">No KPIs configured yet.</div>}
        </div>
      </div>
      <style>{`
        .jdkpi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdkpi-card{background:var(--surface-2);border-radius:10px;padding:1rem}
        .jdkpi-card strong{font-size:13px;color:var(--teal-ink)}
        @media(max-width:900px){.jdkpi-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
window.ClientKPIsPanel = ClientKPIsPanel;

function StrategicRecommendations({ client }){
  const { state, actions, role } = useJDOS();
  const [text,setText] = useState("");
  const canWrite = role.person==="Wanjiru Kamau" || role.roleKey==="strategy" || role.roleKey==="md";
  const recs = (state.clientRecommendations[client.id]||[]).sort((a,b)=>new Date(b.at)-new Date(a.at));
  function submit(){
    if(!text.trim()) return;
    actions.addRecommendation(client.id,{text:text.trim(),author:role.person||role.label});
    setText("");
  }
  return (
    <div className="card card--accent-teal" style={{marginTop:"1rem"}}>
      <span className="eyebrow eyebrow--accent">Strategic Recommendations</span>
      <p style={{fontSize:11.5,color:"var(--muted)",marginTop:".3rem"}}>Deep-dive analysis and next-move recommendations from the Strategy Lead, visible to the account team and leadership.</p>
      <div className="jdsr-list">
        {recs.map(r=>(
          <div key={r.id} className={"jdsr-item jdsr-item--"+r.status}>
            <div className="jdsr-item__head">
              <strong>{r.author}</strong>
              <span className="mono">{new Date(r.at).toLocaleDateString()}</span>
              <span className={"pill "+(r.status==="done"?"pill--green":r.status==="dismissed"?"pill--gray":"pill--amber")}>{r.status==="done"?"Actioned":r.status==="dismissed"?"Dismissed":"Open"}</span>
            </div>
            <p>{r.text}</p>
            {canWrite && (
              <div className="jdsr-item__actions">
                {r.status!=="done" && <button onClick={()=>actions.updateRecommendation(client.id,r.id,{status:"done"})}>Mark actioned</button>}
                {r.status!=="dismissed" && <button onClick={()=>actions.updateRecommendation(client.id,r.id,{status:"dismissed"})}>Dismiss</button>}
                {r.status!=="open" && <button onClick={()=>actions.updateRecommendation(client.id,r.id,{status:"open"})}>Reopen</button>}
                <button style={{color:"var(--heart)"}} onClick={()=>{ if(confirm("Delete this recommendation?")) actions.deleteRecommendation(client.id,r.id); }}>Delete</button>
              </div>
            )}
          </div>
        ))}
        {recs.length===0 && <div className="jd-empty-state">No strategic recommendations logged yet.</div>}
      </div>
      {canWrite && (
        <div className="jdsr-form">
          <textarea rows="2" placeholder="Add a strategic recommendation…" value={text} onChange={e=>setText(e.target.value)}/>
          <button className="btn btn--primary btn--sm" disabled={!text.trim()} onClick={submit}>Add recommendation</button>
        </div>
      )}
      <style>{`
        .jdsr-list{display:flex;flex-direction:column;gap:.6rem;margin-top:.8rem}
        .jdsr-item{background:var(--surface-2);border-radius:8px;padding:.7rem .9rem}
        .jdsr-item--dismissed{opacity:.6}
        .jdsr-item__head{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
        .jdsr-item__head strong{font-size:12.5px;color:var(--teal-ink)}
        .jdsr-item__head .mono{font-size:10px;color:var(--muted)}
        .jdsr-item p{font-size:12.5px;color:var(--teal-ink);margin:.4rem 0 0}
        .jdsr-item__actions{display:flex;gap:.6rem;margin-top:.5rem}
        .jdsr-item__actions button{font-size:11px;color:var(--teal)}
        .jdsr-form{display:flex;flex-direction:column;gap:.5rem;margin-top:.9rem;border-top:1px solid var(--border);padding-top:.8rem}
        .jdsr-form textarea{padding:.6rem .8rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px;resize:vertical}
        .jdsr-form button{align-self:flex-start}
      `}</style>
    </div>
  );
}

function ClientBrandAssets({ client }){
  const { state, actions } = useJDOS();
  const fileRef = useRef();
  const assets = state.clientAssets[client.id]||[];
  function handleUpload(e){
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=()=>actions.addClientAsset(client.id,{id:Math.random().toString(36).slice(2),name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")});
    reader.readAsDataURL(file);
    e.target.value="";
  }
  return (
    <div className="card" style={{marginTop:"1rem"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Brand Assets &amp; Guidelines</span>
        <div><input ref={fileRef} type="file" style={{display:"none"}} onChange={handleUpload}/><button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>+ Upload asset</button></div>
      </div>
      <p style={{fontSize:11.5,color:"var(--muted)",marginTop:".3rem"}}>Logos, colour/type guides, and reference files — visible to production when building this client's content.</p>
      <div className="jdba-grid">
        {assets.map(a=>(
          <div key={a.id} className="jdba-item">
            {a.isImage ? <img src={a.dataUrl} alt={a.name}/> : <div className="jdba-item__file">📄</div>}
            <span>{a.name}</span>
            <button onClick={()=>actions.removeClientAsset(client.id,a.id)}>✕</button>
          </div>
        ))}
        {assets.length===0 && <div className="jd-empty-state">No brand assets uploaded yet.</div>}
      </div>
      <style>{`
        .jdba-grid{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.7rem}
        .jdba-item{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-size:10px;background:var(--surface-2);padding:.5rem;border-radius:6px;width:84px;text-align:center}
        .jdba-item img{width:100%;height:52px;object-fit:cover;border-radius:4px}
        .jdba-item__file{width:100%;height:52px;display:grid;place-items:center;font-size:20px}
        .jdba-item button{color:var(--heart);font-size:11px}
      `}</style>
    </div>
  );
}
window.ClientBrandAssets = ClientBrandAssets;
