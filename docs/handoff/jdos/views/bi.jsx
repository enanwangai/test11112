/* ═══════════════════════════════════════════════════════════════
   BI ANALYTICS — cross-module pivot builder, saved dashboards,
   period comparisons, cohorts, drill-downs, CSV/PDF export
═══════════════════════════════════════════════════════════════ */
const BI_PACKAGES = ["Mwanga","Momentum","Scale","Signature","Nexus"];
const BI_PERIODS = [["this_month","This Month"],["last_month","Last Month"],["this_quarter","This Quarter"],["last_quarter","Last Quarter"],["this_year","This Year"],["last_year","Last Year"],["all_time","All Time"],["custom","Custom Range"]];

function biPeriodRange(period, from, to){
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth(), q = Math.floor(m/3);
  switch(period){
    case "this_month": return { from:new Date(y,m,1), to:new Date(y,m+1,0,23,59,59) };
    case "last_month": return { from:new Date(y,m-1,1), to:new Date(y,m,0,23,59,59) };
    case "this_quarter": return { from:new Date(y,q*3,1), to:new Date(y,q*3+3,0,23,59,59) };
    case "last_quarter": return { from:new Date(y,(q-1)*3,1), to:new Date(y,(q)*3,0,23,59,59) };
    case "this_year": return { from:new Date(y,0,1), to:new Date(y,11,31,23,59,59) };
    case "last_year": return { from:new Date(y-1,0,1), to:new Date(y-1,11,31,23,59,59) };
    case "custom": return { from: from?new Date(from):new Date(2000,0,1), to: to?new Date(to+"T23:59:59"):now };
    default: return { from:new Date(2000,0,1), to:new Date(2100,0,1) };
  }
}
function biPrevPeriodRange(period){
  const now = new Date(); const y=now.getFullYear(), m=now.getMonth(), q=Math.floor(m/3);
  if(period==="this_month") return biPeriodRange("last_month");
  if(period==="this_quarter") return biPeriodRange("last_quarter");
  if(period==="this_year") return biPeriodRange("last_year");
  return null;
}
function inRange(dateStr, range){ if(!dateStr) return false; const d=new Date(dateStr); return d>=range.from && d<=range.to; }
function pctDelta(cur,prev){ if(!prev) return null; return ((cur-prev)/Math.abs(prev)*100); }
function DeltaBadge({ value }){
  if(value===null||value===undefined||!isFinite(value)) return null;
  const up = value>=0;
  return <span className={"jdbi-delta "+(up?"jdbi-delta--up":"jdbi-delta--down")}>{up?"▲":"▼"} {Math.abs(value).toFixed(1)}%</span>;
}
function BIStat({ icon, label, value, tone, delta, onClick }){
  return (
    <div className={"jdbi-stat jdbi-stat--"+(tone||"neutral")+(onClick?" jdbi-stat--clickable":"")} onClick={onClick}>
      <span className="jdbi-stat__icon">{icon}</span>
      <div className="jdbi-stat__body">
        <strong>{value}{delta!==undefined && <DeltaBadge value={delta}/>}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}
function parseBudgetKES(b){ const n=(b||"").replace(/[^0-9.]/g,""); return Number(n)||0; }
function fmtKESshort(n){ if(n>=1_000_000) return "KES "+(n/1_000_000).toFixed(2).replace(/\.00$/,"")+"M"; if(n>=1_000) return "KES "+(n/1_000).toFixed(0)+"K"; return "KES "+Math.round(n); }
function csvDownload(filename, rows){
  const csv = rows.map(r=>r.map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob([csv],{type:"text/csv"}); const url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
}

/* ── Field registry for the pivot builder ── */
function biFieldRegistry(state){
  return {
    clients: { label:"Clients", rows: state.clients, dateField:"start",
      dims:{ package:c=>c.package, health:c=>c.health, am:c=>c.am, name:c=>c.name },
      measures:{ count:{label:"Count",fn:rows=>rows.length}, revenue_sum:{label:"Revenue (sum)",fn:rows=>rows.reduce((a,c)=>a+(c.value||0),0),fmt:fmtKESshort}, revenue_avg:{label:"Revenue (avg)",fn:rows=>rows.length?rows.reduce((a,c)=>a+(c.value||0),0)/rows.length:0,fmt:fmtKESshort} },
    },
    content: { label:"Content", rows: state.content, dateField:"deadline",
      dims:{ type:c=>c.type, stage:c=>c.stage, owner:c=>c.owner, client:c=>c.client },
      measures:{ count:{label:"Count",fn:rows=>rows.length}, revisions_avg:{label:"Revisions (avg)",fn:rows=>rows.length?(rows.reduce((a,c)=>a+(c.revisions||0),0)/rows.length):0} },
    },
    tasks: { label:"Tasks", rows: state.tasks, dateField:"dueDate",
      dims:{ status:t=>t.status, assignee:t=>t.assignee, priority:t=>t.priority, category:t=>t.category||"General" },
      measures:{ count:{label:"Count",fn:rows=>rows.length}, done_rate:{label:"Done rate %",fn:rows=>rows.length?(rows.filter(t=>t.status==="Done").length/rows.length*100):0} },
    },
    leads: { label:"Pipeline (Leads)", rows: state.leads, dateField:"stageEnteredAt",
      dims:{ stage:l=>l.stage, source:l=>l.source, assigned:l=>l.assigned },
      measures:{ count:{label:"Count",fn:rows=>rows.length}, budget_sum:{label:"Budget (sum)",fn:rows=>rows.reduce((a,l)=>a+parseBudgetKES(l.budget),0),fmt:fmtKESshort} },
    },
    requests: { label:"Service Requests", rows: state.serviceRequests, dateField:"createdAtISO",
      dims:{ type:r=>r.type, status:r=>r.status, priority:r=>r.priority, assignee:r=>r.assignee||"Unassigned" },
      measures:{ count:{label:"Count",fn:rows=>rows.length}, csat_avg:{label:"CSAT (avg)",fn:rows=>{const rated=rows.filter(r=>r.csat); return rated.length?(rated.reduce((a,r)=>a+r.csat.stars,0)/rated.length):0;}} },
    },
  };
}
function runPivot(state, config){
  const reg = biFieldRegistry(state);
  const src = reg[config.module]; if(!src) return { rows:[], measureLabel:"", fmt:null };
  const range = biPeriodRange(config.period, config.customFrom, config.customTo);
  let rows = config.period==="all_time" ? src.rows : src.rows.filter(r=>inRange(r[src.dateField], range));
  if(config.filterField && config.filterValue){ rows = rows.filter(r=>String(src.dims[config.filterField]?.(r))===config.filterValue); }
  const dimFn = src.dims[config.groupBy];
  const groups = {};
  rows.forEach(r=>{ const key = dimFn?dimFn(r)||"—":"All"; (groups[key]=groups[key]||[]).push(r); });
  const measure = src.measures[config.measure]||src.measures.count;
  const out = Object.entries(groups).map(([label,grows])=>({label, value:measure.fn(grows), raw:grows}));
  out.sort((a,b)=>b.value-a.value);
  return { rows: out, measureLabel: measure.label, fmt: measure.fmt, dims: src.dims, module: config.module };
}
function emptyWidgetConfig(){ return { module:"clients", groupBy:"package", measure:"count", chartType:"bar", period:"all_time", customFrom:"", customTo:"", filterField:"", filterValue:"", title:"" }; }

/* ── Generic chart renderer for pivot results ── */
function BIPivotChart({ result, chartType, onDrill }){
  if(!result.rows.length) return <div className="jd-empty-state">No data for this filter.</div>;
  const max = Math.max(...result.rows.map(r=>r.value),1);
  if(chartType==="table"){
    return (
      <div className="jdt-table">
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr"}}><span>Group</span><span>{result.measureLabel}</span></div>
        {result.rows.map(r=>(
          <div key={r.label} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr",cursor:onDrill?"pointer":"default"}} onClick={()=>onDrill&&onDrill(r)}>
            <span>{String(r.label)}</span><span className="mono">{result.fmt?result.fmt(r.value):Math.round(r.value*100)/100}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="jdbi-bars">
      {result.rows.map(r=>(
        <div key={r.label} className="jdbi-bar-row" onClick={()=>onDrill&&onDrill(r)} style={{cursor:onDrill?"pointer":"default"}}>
          <span className="jdbi-bar-label">{String(r.label)}</span>
          <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(r.value/max*100)+"%"}}/></div>
          <span className="jdbi-bar-value mono">{result.fmt?result.fmt(r.value):Math.round(r.value*100)/100}</span>
        </div>
      ))}
    </div>
  );
}

function BI({ go }){
  const { state } = useJDOS();
  const [tab,setTab] = useState("overview");
  const [period,setPeriod] = useState("all_time");
  const [customFrom,setCustomFrom] = useState("");
  const [customTo,setCustomTo] = useState("");
  const [amFilter,setAmFilter] = useState("all");
  const [pkgFilter,setPkgFilter] = useState("all");
  const [drill,setDrill] = useState(null);

  const filtered = state.clients.filter(c=>(amFilter==="all"||c.am===amFilter)&&(pkgFilter==="all"||c.package===pkgFilter));

  return (
    <div>
      <TopBar title="Analytics" sub="Cross-module BI, drill-downs, pivot builder & saved dashboards" go={go}/>
      <div className="jdr-tabs">
        <button className={tab==="overview"?"on":""} onClick={()=>setTab("overview")}>Overview</button>
        <button className={tab==="revenue"?"on":""} onClick={()=>setTab("revenue")}>Revenue & Finance</button>
        <button className={tab==="clients"?"on":""} onClick={()=>setTab("clients")}>Clients & Retention</button>
        <button className={tab==="production"?"on":""} onClick={()=>setTab("production")}>Production</button>
        <button className={tab==="team"?"on":""} onClick={()=>setTab("team")}>Team</button>
        <button className={tab==="pipeline"?"on":""} onClick={()=>setTab("pipeline")}>Pipeline</button>
        <button className={tab==="requests"?"on":""} onClick={()=>setTab("requests")}>Requests & CSAT</button>
        <button className={tab==="builder"?"on":""} onClick={()=>setTab("builder")}>Report Builder</button>
        <button className={tab==="dashboards"?"on":""} onClick={()=>setTab("dashboards")}>Dashboards</button>
      </div>

      {tab!=="builder" && tab!=="dashboards" && (
        <div className="jdr-controls" style={{marginBottom:"1rem"}}>
          <label>Period
            <select value={period} onChange={e=>setPeriod(e.target.value)}>
              {BI_PERIODS.map(([k,l])=><option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          {period==="custom" && (<>
            <label>From<input type="date" value={customFrom} onChange={e=>setCustomFrom(e.target.value)}/></label>
            <label>To<input type="date" value={customTo} onChange={e=>setCustomTo(e.target.value)}/></label>
          </>)}
          <label>Account Manager
            <select value={amFilter} onChange={e=>setAmFilter(e.target.value)}>
              <option value="all">All</option>
              {state.team.accountManagers.map(am=><option key={am.name} value={am.name}>{am.name}</option>)}
            </select>
          </label>
          <label>Package
            <select value={pkgFilter} onChange={e=>setPkgFilter(e.target.value)}>
              <option value="all">All</option>
              {BI_PACKAGES.map(p=><option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        </div>
      )}

      {tab==="overview" && <BIOverview go={go} filtered={filtered} period={period} onDrill={setDrill}/>}
      {tab==="revenue" && <BIRevenue period={period} onDrill={setDrill}/>}
      {tab==="clients" && <BIClients go={go} filtered={filtered} period={period} onDrill={setDrill}/>}
      {tab==="production" && <BIProduction period={period} customFrom={customFrom} customTo={customTo} pkgFilter={pkgFilter} onDrill={setDrill} go={go}/>}
      {tab==="team" && <BITeam period={period} customFrom={customFrom} customTo={customTo} go={go}/>}
      {tab==="pipeline" && <BIPipeline period={period} customFrom={customFrom} customTo={customTo}/>}
      {tab==="requests" && <BIRequests period={period} customFrom={customFrom} customTo={customTo} go={go}/>}
      {tab==="builder" && <BIBuilder/>}
      {tab==="dashboards" && <BIDashboards go={go}/>}

      {drill && (
        <div className="jd-palette-backdrop" onClick={()=>setDrill(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"78vh",overflowY:"auto"}}>
              <span className="eyebrow">{drill.title}</span>
              <div className="jdt-table" style={{marginTop:"1rem"}}>
                {drill.rows.map((r,i)=>(
                  <div key={i} className="jdt-row" style={{gridTemplateColumns:"1fr",cursor:drill.onClick?"pointer":"default"}} onClick={()=>drill.onClick&&drill.onClick(r)}>
                    <span>{drill.render?drill.render(r):JSON.stringify(r)}</span>
                  </div>
                ))}
                {drill.rows.length===0 && <div className="jd-empty-state">No records.</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{biStyles()}</style>
    </div>
  );
}

/* ── OVERVIEW ── */
function BIOverview({ go, filtered, period, onDrill }){
  const { state } = useJDOS();
  const range = biPeriodRange(period);
  const prevRange = biPrevPeriodRange(period);
  const totalRevenue = filtered.reduce((a,c)=>a+(c.value||0),0);
  const atRisk = filtered.filter(c=>c.health!=="green").length;
  const openTasks = state.tasks.filter(t=>t.status!=="Done").length;
  const overdueTasks = state.tasks.filter(t=>t.status!=="Done"&&t.dueDate&&t.dueDate<new Date().toISOString().slice(0,10)).length;
  const openRequests = state.serviceRequests.filter(r=>r.status!=="Resolved").length;
  const ratedReqs = state.serviceRequests.filter(r=>r.csat);
  const avgCsat = ratedReqs.length ? (ratedReqs.reduce((a,r)=>a+r.csat.stars,0)/ratedReqs.length) : null;

  const trend = window.JDOS_DATA.finance.monthlyTrend;
  const curMRR = trend[trend.length-1], prevMRR = trend[trend.length-2];

  return (
    <>
      <div className="jdbi-stat-grid">
        <BIStat icon="◆" tone="teal" label="Portfolio revenue (filtered)" value={fmtKESshort(totalRevenue)}/>
        <BIStat icon="○" tone="teal" label="Current MRR" value={fmtKESshort(curMRR*1_000_000)} delta={pctDelta(curMRR,prevMRR)}/>
        <BIStat icon="▲" tone={atRisk>0?"heart":"teal"} label="Clients at risk" value={atRisk} onClick={()=>onDrill&&onDrill({title:"At-risk clients", rows:filtered.filter(c=>c.health!=="green"), render:c=>c.name+" — "+c.health, onClick:c=>go("clients",{clientId:c.id})})}/>
        <BIStat icon="▢" tone="orange" label={`Open tasks (${overdueTasks} overdue)`} value={openTasks}/>
        <BIStat icon="◷" tone="orange" label="Open service requests" value={openRequests}/>
        <BIStat icon="✦" tone="gold" label="Avg CSAT" value={avgCsat?avgCsat.toFixed(1)+"★":"—"}/>
      </div>

      <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr",marginTop:"1rem"}}>
        <div className="card">
          <span className="eyebrow">Revenue vs. Health Correlation</span>
          <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Each dot is a client — size by revenue, color by health. Click to open.</p>
          <svg viewBox="0 0 300 160" style={{width:"100%",height:160,marginTop:".6rem"}}>
            {[0,40,80,120,160].map(y=><line key={y} x1="0" y1={y} x2="300" y2={y} stroke="var(--border)" strokeWidth=".5"/>)}
            {filtered.map((c,i)=>{
              const x = 20 + (i%6)*46; const y = 20 + Math.floor(i/6)*46;
              const r = 6 + (c.value/500000)*14;
              const color = c.health==="green"?"var(--green)":c.health==="amber"?"var(--amber)":"var(--heart)";
              return <circle key={c.id} cx={x} cy={y} r={r} fill={color} opacity=".8" style={{cursor:"pointer"}} onClick={()=>go("clients",{clientId:c.id})}><title>{c.name} — {fmtKESshort(c.value)}</title></circle>;
            })}
          </svg>
        </div>
        <div className="card">
          <span className="eyebrow">Team Capacity vs. Client Load</span>
          <div style={{marginTop:".8rem",display:"flex",flexDirection:"column",gap:".6rem"}}>
            {state.team.accountManagers.map(am=>{
              const theirClients = filtered.filter(c=>c.am===am.name);
              const atRiskAm = theirClients.filter(c=>c.health!=="green").length;
              return (
                <div key={am.name} style={{display:"grid",gridTemplateColumns:"70px 1fr 60px",gap:".6rem",alignItems:"center",fontSize:12}}>
                  <span>{am.name}</span>
                  <div style={{height:8,background:"var(--surface-2)",borderRadius:4,overflow:"hidden"}}>
                    <div style={{width:Math.min(100,(am.clients/am.capacity*100))+"%",height:"100%",background:atRiskAm>0?"var(--heart)":"var(--teal)"}}/>
                  </div>
                  <span className="mono" style={{color:"var(--muted)"}}>{atRiskAm} at risk</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Content Velocity vs. Client Package</span>
          <div style={{marginTop:".8rem",display:"flex",flexDirection:"column",gap:".5rem"}}>
            {BI_PACKAGES.map(pkg=>{
              const clientsInPkg = state.clients.filter(c=>c.package===pkg);
              const items = state.content.filter(c=>clientsInPkg.some(cl=>cl.name===c.client));
              const published = items.filter(c=>c.stage==="Published").length;
              if(clientsInPkg.length===0) return null;
              return (
                <div key={pkg} style={{display:"flex",justifyContent:"space-between",fontSize:12.5}}>
                  <span>{pkg}</span><span className="mono">{published}/{items.length} published</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Cohort Trend — MRR Growth (12mo)</span>
          <svg viewBox="0 0 300 100" style={{width:"100%",height:100,marginTop:".6rem"}}>
            <polyline fill="none" stroke="var(--teal)" strokeWidth="2"
              points={trend.map((v,i,arr)=>`${(i/(arr.length-1))*290+5},${100-((v-Math.min(...arr))/(Math.max(...arr)-Math.min(...arr)||1))*90}`).join(" ")}/>
          </svg>
          <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".4rem"}}>Steady month-over-month growth across the trailing 12 months.</p>
        </div>
      </div>
    </>
  );
}

/* ── REVENUE & FINANCE ── */
function BIRevenue({ period, onDrill }){
  const { state } = useJDOS();
  const trend = window.JDOS_DATA.finance.monthlyTrend;
  const cur = trend[trend.length-1], prev = trend[trend.length-2], yearAgo = trend[0];
  const byPackage = {};
  state.clients.forEach(c=>{ byPackage[c.package]=(byPackage[c.package]||0)+(c.value||0); });
  const maxPkg = Math.max(...Object.values(byPackage),1);
  const forecast = window.JDOS_DATA.finance.monthlyTrend.slice(-3);
  const avgGrowth = (trend[trend.length-1]-trend[0])/trend.length;
  const projectedNext3 = [1,2,3].map(i=>cur+avgGrowth*i);
  const topClients = [...state.clients].sort((a,b)=>b.value-a.value).slice(0,8);

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">MRR Trend & Period Comparison</span>
        <div style={{display:"flex",gap:"1.2rem",marginTop:".6rem",flexWrap:"wrap"}}>
          <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>MoM</span><div><DeltaBadge value={pctDelta(cur,prev)}/></div></div>
          <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>YoY</span><div><DeltaBadge value={pctDelta(cur,yearAgo)}/></div></div>
        </div>
        <svg viewBox="0 0 300 100" style={{width:"100%",height:100,marginTop:".8rem"}}>
          <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={trend.map((v,i,arr)=>`${(i/(arr.length-1))*290+5},${100-((v-Math.min(...arr))/(Math.max(...arr)-Math.min(...arr)||1))*90}`).join(" ")}/>
        </svg>
      </div>
      <div className="card">
        <span className="eyebrow">Package Revenue Mix</span>
        <div className="jdbi-bars" style={{marginTop:".8rem"}}>
          {Object.entries(byPackage).map(([pkg,v])=>(
            <div key={pkg} className="jdbi-bar-row">
              <span className="jdbi-bar-label">{pkg}</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(v/maxPkg*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{fmtKESshort(v)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Forecast — Next 3 Months (run-rate projection)</span>
        <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".3rem"}}>Linear projection from trailing 12mo average growth. For scenario modeling, use Finance → Forecast.</p>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 1fr"}}><span>Month</span><span>Projected MRR</span></div>
          {projectedNext3.map((v,i)=>(
            <div key={i} className="jdt-row" style={{gridTemplateColumns:"1fr 1fr"}}><span>+{i+1} mo</span><span className="mono">{fmtKESshort(v*1_000_000)}</span></div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Top Clients by Revenue</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Client</span><span>Package</span><span>Revenue</span></div>
          {topClients.map(c=>(
            <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>{c.name}</span><span>{c.package}</span><span className="mono">{fmtKESshort(c.value)}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── CLIENTS & RETENTION ── */
function BIClients({ go, filtered, period, onDrill }){
  const { state, computeHealthScoreV2, computeJourneyAdherence } = useJDOS();
  const atRisk = filtered.filter(c=>c.health!=="green").sort((a,b)=>new Date(a.renewal)-new Date(b.renewal));
  const next12mo = {};
  filtered.forEach(c=>{ if(!c.renewal) return; const m=c.renewal.slice(0,7); (next12mo[m]=next12mo[m]||[]).push(c); });
  const renewalMonths = Object.keys(next12mo).sort();
  const maxRenewal = Math.max(...renewalMonths.map(m=>next12mo[m].length),1);

  const journeyStats = {};
  BI_PACKAGES.forEach(pkg=>{
    const clientsInPkg = filtered.filter(c=>c.package===pkg);
    let onTrack=0, behind=0;
    clientsInPkg.forEach(c=>{ const adh=computeJourneyAdherence(c, state.kpiEntries, state.packageJourneys); if(adh){ if(adh.onTrack) onTrack++; else behind++; } });
    if(clientsInPkg.length) journeyStats[pkg] = {onTrack, behind, total:clientsInPkg.length};
  });

  const cohorts = {};
  filtered.forEach(c=>{ if(!c.start) return; const m=c.start.slice(0,7); (cohorts[m]=cohorts[m]||[]).push(c); });
  const cohortMonths = Object.keys(cohorts).sort();

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">Churn Risk — Amber/Red Clients by Renewal Date</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Client</span><span>Health</span><span>Renewal</span></div>
          {atRisk.map(c=>(
            <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("clients",{clientId:c.id})}>
              <span>{c.name}</span><span><span className={"dot dot--"+c.health}/> {c.health}</span><span className="mono">{c.renewal}</span>
            </div>
          ))}
          {atRisk.length===0 && <div className="jd-empty-state">No at-risk clients — nice.</div>}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Renewal Pipeline (by month)</span>
        <div className="jdbi-bars" style={{marginTop:".7rem"}}>
          {renewalMonths.map(m=>(
            <div key={m} className="jdbi-bar-row" style={{cursor:"pointer"}} onClick={()=>onDrill({title:`Renewals in ${m}`, rows:next12mo[m], render:c=>c.name+" — "+c.package, onClick:c=>go("clients",{clientId:c.id})})}>
              <span className="jdbi-bar-label">{m}</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(next12mo[m].length/maxRenewal*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{next12mo[m].length}</span>
            </div>
          ))}
          {renewalMonths.length===0 && <div className="jd-empty-state">No renewal dates in range.</div>}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Package Journey Adherence</span>
        <div style={{marginTop:".7rem",display:"flex",flexDirection:"column",gap:".6rem"}}>
          {Object.entries(journeyStats).map(([pkg,s])=>(
            <div key={pkg}>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12.5}}><span>{pkg}</span><span className="mono">{s.onTrack}/{s.total} on track</span></div>
              <div style={{height:8,background:"var(--surface-2)",borderRadius:4,overflow:"hidden",marginTop:".3rem"}}>
                <div style={{width:(s.onTrack/s.total*100)+"%",height:"100%",background:"var(--green)"}}/>
              </div>
            </div>
          ))}
          {Object.keys(journeyStats).length===0 && <div className="jd-empty-state">No journey data yet.</div>}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Cohort Analysis — by Start Month</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 1fr 1fr"}}><span>Cohort</span><span>Clients</span><span>Avg Health Score</span></div>
          {cohortMonths.map(m=>{
            const c=cohorts[m];
            const avgScore = c.reduce((a,cl)=>a+computeHealthScoreV2(cl).score,0)/c.length;
            return (
              <div key={m} className="jdt-row" style={{gridTemplateColumns:"1fr 1fr 1fr"}}>
                <span>{m}</span><span className="mono">{c.length}</span><span className="mono">{avgScore.toFixed(0)}</span>
              </div>
            );
          })}
          {cohortMonths.length===0 && <div className="jd-empty-state">No cohort data.</div>}
        </div>
      </div>
    </div>
  );
}

/* ── PRODUCTION (Content) ── */
function BIProduction({ period, customFrom, customTo, pkgFilter, onDrill, go }){
  const { state } = useJDOS();
  const range = biPeriodRange(period, customFrom, customTo);
  const items = period==="all_time" ? state.content : state.content.filter(c=>inRange(c.stageEnteredAt, range));
  const byType = {}; items.forEach(c=>byType[c.type]=(byType[c.type]||0)+1);
  const byStage = {}; state.content.forEach(c=>byStage[c.stage]=(byStage[c.stage]||0)+1);
  const revisionBuckets = {"0":0,"1":0,"2":0,"3+":0};
  state.content.forEach(c=>{ const r=c.revisions||0; revisionBuckets[r>=3?"3+":String(r)]++; });
  const today = new Date();
  const stalest = [...state.content].filter(c=>c.stage!=="Published").map(c=>({...c,daysInStage:Math.round((today-new Date(c.stageEnteredAt))/86400000)})).sort((a,b)=>b.daysInStage-a.daysInStage).slice(0,8);
  const publishedCount = items.filter(c=>c.stage==="Published").length;
  const maxType = Math.max(...Object.values(byType),1);

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">Throughput — Content Entering Pipeline (this period)</span>
        <div className="jdbi-stat-grid" style={{marginTop:".7rem"}}>
          <BIStat icon="▢" tone="teal" label="Items in period" value={items.length}/>
          <BIStat icon="✓" tone="teal" label="Published" value={publishedCount}/>
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Volume by Content Type</span>
        <div className="jdbi-bars" style={{marginTop:".7rem"}}>
          {Object.entries(byType).map(([t,n])=>(
            <div key={t} className="jdbi-bar-row">
              <span className="jdbi-bar-label">{t}</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(n/maxType*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{n}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Revision Rounds Distribution</span>
        <div className="jdbi-bars" style={{marginTop:".7rem"}}>
          {Object.entries(revisionBuckets).map(([b,n])=>(
            <div key={b} className="jdbi-bar-row">
              <span className="jdbi-bar-label">{b} revision(s)</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(n/Math.max(...Object.values(revisionBuckets),1)*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{n}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Bottlenecks — Longest Time in Current Stage</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.6fr 1fr 1fr"}}><span>Title</span><span>Stage</span><span>Days</span></div>
          {stalest.map(c=>(
            <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("content")}>
              <span>{c.title}</span><span>{c.stage}</span><span className="mono" style={{color:c.daysInStage>7?"var(--heart)":"var(--teal-ink)"}}>{c.daysInStage}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── TEAM PRODUCTIVITY ── */
function BITeam({ period, customFrom, customTo, go }){
  const { state, roster } = useJDOS();
  const range = biPeriodRange(period, customFrom, customTo);
  const tasksInPeriod = period==="all_time" ? state.tasks : state.tasks.filter(t=>inRange(t.dueDate, range));
  const byAssignee = {};
  roster.forEach(p=>byAssignee[p]={total:0,done:0,open:0});
  tasksInPeriod.forEach(t=>{ if(!byAssignee[t.assignee]) byAssignee[t.assignee]={total:0,done:0,open:0}; byAssignee[t.assignee].total++; if(t.status==="Done") byAssignee[t.assignee].done++; else byAssignee[t.assignee].open++; });
  const rows = Object.entries(byAssignee).filter(([,s])=>s.total>0).sort((a,b)=>b[1].total-a[1].total);
  const maxOpen = Math.max(...rows.map(([,s])=>s.open),1);
  const overallDone = tasksInPeriod.filter(t=>t.status==="Done").length;
  const overallRate = tasksInPeriod.length ? (overallDone/tasksInPeriod.length*100) : 0;

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">Task Completion Rate (period)</span>
        <div className="jdbi-stat-grid" style={{marginTop:".7rem"}}>
          <BIStat icon="✓" tone="teal" label="Completed on time" value={overallRate.toFixed(0)+"%"}/>
          <BIStat icon="▢" tone="orange" label="Total tasks in period" value={tasksInPeriod.length}/>
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Workload Balance — Open Tasks by Person</span>
        <div className="jdbi-bars" style={{marginTop:".7rem"}}>
          {rows.map(([name,s])=>(
            <div key={name} className="jdbi-bar-row" style={{cursor:"pointer"}} onClick={()=>go("tasks")}>
              <span className="jdbi-bar-label">{name}</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(s.open/maxOpen*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{s.open} open</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Completion Rate by Person</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.5fr 1fr 1fr"}}><span>Person</span><span>Done/Total</span><span>Rate</span></div>
          {rows.map(([name,s])=>(
            <div key={name} className="jdt-row" style={{gridTemplateColumns:"1.5fr 1fr 1fr"}}>
              <span>{name}</span><span className="mono">{s.done}/{s.total}</span><span className="mono">{s.total?((s.done/s.total)*100).toFixed(0):0}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Capacity Utilization — Account Managers</span>
        <div style={{marginTop:".7rem",display:"flex",flexDirection:"column",gap:".6rem"}}>
          {state.team.accountManagers.map(am=>(
            <div key={am.name} style={{display:"grid",gridTemplateColumns:"70px 1fr 60px",gap:".6rem",alignItems:"center",fontSize:12}}>
              <span>{am.name}</span>
              <div style={{height:8,background:"var(--surface-2)",borderRadius:4,overflow:"hidden"}}>
                <div style={{width:Math.min(100,(am.clients/am.capacity*100))+"%",height:"100%",background:am.clients>am.capacity?"var(--heart)":"var(--teal)"}}/>
              </div>
              <span className="mono" style={{color:"var(--muted)"}}>{am.clients}/{am.capacity}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── PIPELINE / FUNNEL ── */
function BIPipeline({ period, customFrom, customTo }){
  const { state } = useJDOS();
  const range = biPeriodRange(period, customFrom, customTo);
  const leads = period==="all_time" ? state.leads : state.leads.filter(l=>inRange(l.stageEnteredAt, range));
  const stages = ["New Lead","Qualified","Proposal Sent","Negotiation","Contract Signed","Onboarding"];
  const byStage = stages.map(s=>({stage:s, count:leads.filter(l=>l.stage===s).length}));
  const maxStage = Math.max(...byStage.map(s=>s.count),1);
  const won = leads.filter(l=>["Contract Signed","Onboarding"].includes(l.stage)).length;
  const winRate = leads.length ? (won/leads.length*100) : 0;

  const bySource = {};
  leads.forEach(l=>{ bySource[l.source]=bySource[l.source]||{total:0,won:0}; bySource[l.source].total++; if(["Contract Signed","Onboarding"].includes(l.stage)) bySource[l.source].won++; });

  const byAM = {};
  leads.forEach(l=>{ byAM[l.assigned]=byAM[l.assigned]||{count:0,value:0}; byAM[l.assigned].count++; byAM[l.assigned].value+=parseBudgetKES(l.budget); });

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">Sales Funnel (current snapshot)</span>
        <div className="jdbi-bars" style={{marginTop:".7rem"}}>
          {byStage.map(s=>(
            <div key={s.stage} className="jdbi-bar-row">
              <span className="jdbi-bar-label">{s.stage}</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(s.count/maxStage*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{s.count}</span>
            </div>
          ))}
        </div>
        <p style={{color:"var(--muted)",fontSize:11,marginTop:".6rem"}}>Win rate (Contract Signed+): <strong style={{color:"var(--teal-ink)"}}>{winRate.toFixed(0)}%</strong></p>
      </div>
      <div className="card">
        <span className="eyebrow">Conversion by Lead Source</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.5fr 1fr 1fr"}}><span>Source</span><span>Total</span><span>Won %</span></div>
          {Object.entries(bySource).map(([src,s])=>(
            <div key={src} className="jdt-row" style={{gridTemplateColumns:"1.5fr 1fr 1fr"}}>
              <span>{src}</span><span className="mono">{s.total}</span><span className="mono">{s.total?((s.won/s.total)*100).toFixed(0):0}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Pipeline by Account Manager</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.5fr 1fr 1fr"}}><span>AM</span><span>Leads</span><span>Value</span></div>
          {Object.entries(byAM).map(([am,s])=>(
            <div key={am} className="jdt-row" style={{gridTemplateColumns:"1.5fr 1fr 1fr"}}>
              <span>{am}</span><span className="mono">{s.count}</span><span className="mono">{fmtKESshort(s.value)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── REQUESTS & CSAT ── */
function BIRequests({ period, customFrom, customTo, go }){
  const { state } = useJDOS();
  const range = biPeriodRange(period, customFrom, customTo);
  const items = period==="all_time" ? state.serviceRequests : state.serviceRequests.filter(r=>inRange(r.createdAtISO, range));
  const byType = {}; items.forEach(r=>byType[r.type]=(byType[r.type]||0)+1);
  const maxType = Math.max(...Object.values(byType),1);
  const resolved = items.filter(r=>r.status==="Resolved");
  const withinSLA = items.filter(r=>{ if(!r.firstResponseAt) return false; const hrs=(new Date(r.firstResponseAt)-new Date(r.createdAtISO))/3600000; const sla={high:4,medium:24,low:72}[r.priority]||24; return hrs<=sla; }).length;
  const slaRate = items.length ? (withinSLA/items.length*100) : 0;
  const avgResHrs = resolved.length ? resolved.reduce((s,r)=>s+((new Date(r.resolvedAt||r.createdAtISO)-new Date(r.createdAtISO))/3600000),0)/resolved.length : 0;
  const csatByMonth = {};
  items.filter(r=>r.csat).forEach(r=>{ const m=(r.csat.at||"").slice(0,7); (csatByMonth[m]=csatByMonth[m]||[]).push(r.csat.stars); });
  const csatTrend = Object.entries(csatByMonth).sort((a,b)=>a[0].localeCompare(b[0])).map(([m,arr])=>({m,avg:arr.reduce((a,v)=>a+v,0)/arr.length}));

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">SLA Performance</span>
        <div className="jdbi-stat-grid" style={{marginTop:".7rem"}}>
          <BIStat icon="◷" tone={slaRate>=80?"teal":"heart"} label="Within SLA" value={slaRate.toFixed(0)+"%"}/>
          <BIStat icon="○" tone="teal" label="Avg resolution time" value={avgResHrs?avgResHrs.toFixed(1)+"h":"—"}/>
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Volume by Type</span>
        <div className="jdbi-bars" style={{marginTop:".7rem"}}>
          {Object.entries(byType).map(([t,n])=>(
            <div key={t} className="jdbi-bar-row" style={{cursor:"pointer"}} onClick={()=>go("requests")}>
              <span className="jdbi-bar-label">{t}</span>
              <div className="jdbi-bar-track"><div className="jdbi-bar-fill" style={{width:(n/maxType*100)+"%"}}/></div>
              <span className="jdbi-bar-value mono">{n}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{gridColumn:"1/-1"}}>
        <span className="eyebrow">CSAT Trend</span>
        {csatTrend.length>0 ? (
          <svg viewBox="0 0 300 70" style={{width:"100%",height:70,marginTop:".6rem"}}>
            <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={csatTrend.map((d,i)=>`${(i/(csatTrend.length-1||1))*290+5},${65-(d.avg/5)*55}`).join(" ")}/>
            {csatTrend.map((d,i)=><circle key={d.m} cx={(i/(csatTrend.length-1||1))*290+5} cy={65-(d.avg/5)*55} r="2.5" fill="var(--orange)"/>)}
          </svg>
        ) : <div className="jd-empty-state">No CSAT ratings in period.</div>}
      </div>
    </div>
  );
}

/* ── REPORT BUILDER (pivot) ── */
function BIBuilder(){
  const { state } = useJDOS();
  const [config,setConfig] = useState(emptyWidgetConfig());
  const [addTo,setAddTo] = useState("");
  const [newDashName,setNewDashName] = useState("");
  const reg = biFieldRegistry(state);
  const src = reg[config.module];
  const result = runPivot(state, config);

  function set(patch){ setConfig(c=>({...c,...patch})); }
  function exportCSV(){
    csvDownload(`jdos-report-${config.module}-${config.groupBy}.csv`, [["Group",result.measureLabel],...result.rows.map(r=>[r.label, result.fmt?result.fmt(r.value):r.value])]);
  }

  return (
    <div>
      <div className="card">
        <span className="eyebrow">Build a Custom Pivot View</span>
        <div className="jdbi-builder-grid">
          <label>Module<select value={config.module} onChange={e=>set({module:e.target.value, groupBy:Object.keys(reg[e.target.value].dims)[0], filterField:"", filterValue:""})}>
            {Object.entries(reg).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select></label>
          <label>Group by<select value={config.groupBy} onChange={e=>set({groupBy:e.target.value})}>
            {Object.keys(src.dims).map(d=><option key={d} value={d}>{d}</option>)}
          </select></label>
          <label>Measure<select value={config.measure} onChange={e=>set({measure:e.target.value})}>
            {Object.entries(src.measures).map(([k,m])=><option key={k} value={k}>{m.label}</option>)}
          </select></label>
          <label>Chart<select value={config.chartType} onChange={e=>set({chartType:e.target.value})}>
            <option value="bar">Bar</option><option value="table">Table</option>
          </select></label>
          <label>Period<select value={config.period} onChange={e=>set({period:e.target.value})}>
            {BI_PERIODS.filter(([k])=>k!=="custom").map(([k,l])=><option key={k} value={k}>{l}</option>)}
          </select></label>
          <label>Filter field<select value={config.filterField} onChange={e=>set({filterField:e.target.value,filterValue:""})}>
            <option value="">None</option>
            {Object.keys(src.dims).map(d=><option key={d} value={d}>{d}</option>)}
          </select></label>
          {config.filterField && (
            <label>Filter value<select value={config.filterValue} onChange={e=>set({filterValue:e.target.value})}>
              <option value="">Any</option>
              {[...new Set(src.rows.map(r=>String(src.dims[config.filterField](r))))].map(v=><option key={v} value={v}>{v}</option>)}
            </select></label>
          )}
          <label>Widget title<input value={config.title} onChange={e=>set({title:e.target.value})} placeholder="e.g. Content by owner"/></label>
        </div>
      </div>

      <div className="card" style={{marginTop:"1rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".5rem"}}>
          <span className="eyebrow">Preview — {result.rows.length} groups</span>
          <div style={{display:"flex",gap:".5rem"}}>
            <button className="btn btn--ghost btn--sm" onClick={exportCSV}>⬇ Export CSV</button>
          </div>
        </div>
        <div style={{marginTop:"1rem"}}><BIPivotChart result={result} chartType={config.chartType}/></div>
      </div>

      <BIAddToDashboard config={config}/>
    </div>
  );
}
function BIAddToDashboard({ config }){
  const { state, actions } = useJDOS();
  const [dashId,setDashId] = useState("");
  const [newName,setNewName] = useState("");
  function add(){
    let id = dashId;
    if(!id && newName.trim()) id = actions.addBIDashboard(newName.trim());
    if(!id) return;
    actions.addBIWidget(id, {...config, title: config.title||`${config.module} by ${config.groupBy}`});
    setNewName("");
  }
  return (
    <div className="card" style={{marginTop:"1rem"}}>
      <span className="eyebrow">Add to a Dashboard</span>
      <div style={{display:"flex",gap:".5rem",marginTop:".7rem",flexWrap:"wrap",alignItems:"center"}}>
        <select value={dashId} onChange={e=>setDashId(e.target.value)}>
          <option value="">Select existing…</option>
          {state.biDashboards.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <span style={{color:"var(--muted)",fontSize:12}}>or</span>
        <input placeholder="New dashboard name…" value={newName} onChange={e=>{setNewName(e.target.value);setDashId("");}} style={{padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
        <button className="btn btn--primary btn--sm" disabled={!dashId&&!newName.trim()} onClick={add}>+ Add widget</button>
      </div>
    </div>
  );
}

/* ── SAVED DASHBOARDS ── */
function BIDashboards({ go }){
  const { state, actions } = useJDOS();
  const [openId,setOpenId] = useState(state.biDashboards[0]?.id||null);
  const [newName,setNewName] = useState("");
  const [renaming,setRenaming] = useState(false);
  const [renameText,setRenameText] = useState("");
  const [editingWidget,setEditingWidget] = useState(null);
  const dash = state.biDashboards.find(d=>d.id===openId);
  const reg = biFieldRegistry(state);

  function exportPDF(){ window.print(); }
  function saveWidgetEdit(){
    const { id, ...patch } = editingWidget;
    actions.updateBIWidget(dash.id, id, patch);
    setEditingWidget(null);
  }

  return (
    <div>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
          <span className="eyebrow">My Dashboards</span>
          <div style={{display:"flex",gap:".5rem"}}>
            <input placeholder="New dashboard name…" value={newName} onChange={e=>setNewName(e.target.value)} style={{padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
            <button className="btn btn--primary btn--sm" disabled={!newName.trim()} onClick={()=>{const id=actions.addBIDashboard(newName.trim());setNewName("");setOpenId(id);}}>+ New dashboard</button>
          </div>
        </div>
        <div style={{display:"flex",gap:".5rem",flexWrap:"wrap",marginTop:"1rem"}}>
          {state.biDashboards.map(d=>(
            <button key={d.id} className={"jdr-chip"+(openId===d.id?" on":"")} onClick={()=>setOpenId(d.id)}>{d.name} ({d.widgets.length})</button>
          ))}
          {state.biDashboards.length===0 && <div className="jd-empty-state">No dashboards yet — build widgets in Report Builder and add them here.</div>}
        </div>
      </div>

      {dash && (
        <div className="jdbi-dashboard">
          <div className="jdbi-dashboard__head">
            {renaming ? (
              <div style={{display:"flex",gap:".5rem",alignItems:"center"}}>
                <input autoFocus value={renameText} onChange={e=>setRenameText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){actions.renameBIDashboard(dash.id,renameText);setRenaming(false);}}} style={{padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:15,fontFamily:"var(--font-display)"}}/>
                <button className="btn btn--ghost btn--sm" onClick={()=>{actions.renameBIDashboard(dash.id,renameText);setRenaming(false);}}>Save</button>
              </div>
            ) : (
              <h3 onClick={()=>{setRenaming(true);setRenameText(dash.name);}} title="Click to rename">{dash.name} <span className="jdbi-dashboard__edit">✎</span></h3>
            )}
            <div style={{display:"flex",gap:".5rem"}}>
              <button className="btn btn--ghost btn--sm" onClick={exportPDF}>⬇ Export PDF (print)</button>
              <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>{ if(confirm(`Delete dashboard "${dash.name}"?`)){ actions.deleteBIDashboard(dash.id); setOpenId(state.biDashboards.find(d=>d.id!==dash.id)?.id||null); } }}>Delete dashboard</button>
            </div>
          </div>
          <div className="jdbi-widget-grid">
            {dash.widgets.map(w=>{
              const result = runPivot(state, w);
              return (
                <div key={w.id} className="card jdbi-widget-card">
                  <div className="jdbi-widget-card__head">
                    <span className="eyebrow">{w.title}</span>
                    <div style={{display:"flex",gap:".3rem"}}>
                      <button className="jdc-iconbtn" title="Edit widget" onClick={()=>setEditingWidget({...w})}>✎</button>
                      <button className="jdc-iconbtn" title="Remove widget" onClick={()=>{ if(confirm("Remove this widget?")) actions.removeBIWidget(dash.id,w.id); }}>✕</button>
                    </div>
                  </div>
                  <div style={{marginTop:".8rem"}}><BIPivotChart result={result} chartType={w.chartType}/></div>
                </div>
              );
            })}
            {dash.widgets.length===0 && <div className="jd-empty-state">No widgets yet — add some from Report Builder.</div>}
          </div>
        </div>
      )}

      {editingWidget && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingWidget(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Edit widget</span>
              <div className="jdbi-builder-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
                <label>Title<input value={editingWidget.title} onChange={e=>setEditingWidget({...editingWidget,title:e.target.value})}/></label>
                <label>Module<select value={editingWidget.module} onChange={e=>setEditingWidget({...editingWidget,module:e.target.value,groupBy:Object.keys(reg[e.target.value].dims)[0]})}>
                  {Object.entries(reg).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
                </select></label>
                <label>Group by<select value={editingWidget.groupBy} onChange={e=>setEditingWidget({...editingWidget,groupBy:e.target.value})}>
                  {Object.keys(reg[editingWidget.module].dims).map(d=><option key={d} value={d}>{d}</option>)}
                </select></label>
                <label>Measure<select value={editingWidget.measure} onChange={e=>setEditingWidget({...editingWidget,measure:e.target.value})}>
                  {Object.entries(reg[editingWidget.module].measures).map(([k,m])=><option key={k} value={k}>{m.label}</option>)}
                </select></label>
                <label>Chart<select value={editingWidget.chartType} onChange={e=>setEditingWidget({...editingWidget,chartType:e.target.value})}>
                  <option value="bar">Bar</option><option value="table">Table</option>
                </select></label>
                <label>Period<select value={editingWidget.period} onChange={e=>setEditingWidget({...editingWidget,period:e.target.value})}>
                  {BI_PERIODS.filter(([k])=>k!=="custom").map(([k,l])=><option key={k} value={k}>{l}</option>)}
                </select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={saveWidgetEdit}>Save</button>
                <button className="btn btn--ghost" onClick={()=>setEditingWidget(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function biStyles(){ return `
  .jdbi-delta{font-size:10.5px;font-weight:700;margin-left:.4rem}
  .jdbi-delta--up{color:var(--green)}
  .jdbi-delta--down{color:var(--heart)}

  .jdbi-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:.8rem}
  .jdbi-stat{display:flex;align-items:center;gap:.8rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:.9rem 1rem}
  .jdbi-stat--clickable{cursor:pointer}
  .jdbi-stat--clickable:hover{border-color:var(--teal)}
  .jdbi-stat__icon{width:36px;height:36px;flex-shrink:0;display:grid;place-items:center;border-radius:9px;font-size:16px}
  .jdbi-stat--teal .jdbi-stat__icon{background:color-mix(in oklab,var(--teal) 14%,var(--surface));color:var(--teal-ink)}
  .jdbi-stat--orange .jdbi-stat__icon{background:color-mix(in oklab,var(--orange) 16%,var(--surface));color:var(--orange-deep)}
  .jdbi-stat--heart .jdbi-stat__icon{background:color-mix(in oklab,var(--heart) 14%,var(--surface));color:var(--heart)}
  .jdbi-stat--gold .jdbi-stat__icon{background:color-mix(in oklab,#C9992F 18%,var(--surface));color:#8a6a1f}
  .jdbi-stat--neutral .jdbi-stat__icon{background:var(--surface-2);color:var(--muted)}
  .jdbi-stat__body{display:flex;flex-direction:column;min-width:0}
  .jdbi-stat__body strong{font-family:var(--font-display);font-size:20px;color:var(--teal-ink);line-height:1.1}
  .jdbi-stat__body span{font-size:11px;color:var(--muted);margin-top:.2rem}

  .jdbi-bars{display:flex;flex-direction:column;gap:.55rem}
  .jdbi-bar-row{display:grid;grid-template-columns:120px 1fr 74px;align-items:center;gap:.7rem;font-size:12px;color:var(--teal-ink)}
  .jdbi-bar-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .jdbi-bar-track{background:var(--surface-2);border-radius:5px;height:10px;overflow:hidden}
  .jdbi-bar-fill{background:linear-gradient(90deg,var(--teal),var(--teal-ink));height:100%;border-radius:5px;transition:width .3s ease}
  .jdbi-bar-value{text-align:right;font-weight:600}

  .jdbi-builder-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.8rem;margin-top:.8rem}
  .jdbi-builder-grid label{display:flex;flex-direction:column;gap:.3rem;font-size:11px;color:var(--muted);font-family:var(--font-mono)}
  .jdbi-builder-grid select,.jdbi-builder-grid input{padding:.5rem .6rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px;font-family:var(--font-body);color:var(--teal-ink)}

  .jdbi-dashboard__head{display:flex;justify-content:space-between;align-items:center;margin:1.2rem 0 1rem;flex-wrap:wrap;gap:.6rem}
  .jdbi-dashboard__head h3{font-family:var(--font-display);font-size:19px;color:var(--teal-ink);cursor:pointer;display:flex;align-items:center;gap:.4rem}
  .jdbi-dashboard__edit{font-size:12px;color:var(--muted);opacity:0;transition:opacity .1s}
  .jdbi-dashboard__head h3:hover .jdbi-dashboard__edit{opacity:1}
  .jdbi-widget-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:1.1rem}
  .jdbi-widget-card{border-top:2px solid var(--teal)}
  .jdbi-widget-card__head{display:flex;justify-content:space-between;align-items:center}

  .card .eyebrow{display:block}
  @media(max-width:1000px){.jdbi-builder-grid{grid-template-columns:repeat(2,1fr)}.jdbi-widget-grid{grid-template-columns:1fr}.jdbi-stat-grid{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}}
`; }

window.BI = BI;
