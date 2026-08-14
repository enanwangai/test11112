function monthLabel(m){ if(!m) return ""; const [y,mo]=m.split("-"); return new Date(y,mo-1,1).toLocaleDateString("en-GB",{month:"long",year:"numeric"}); }

function ReportView({ clientId, month, readOnly }){
  const { state, actions, role, percentileFor, computeKPIOnTrackForEntry, computeClientKPIForecast } = window.useJDOS();
  const client = state.clients.find(c=>c.id===clientId);
  const entry = state.kpiEntries.find(e=>e.clientId===clientId && e.month===month);
  const kpiIds = state.clientKPITemplates[clientId] || [];
  const catalog = state.kpiCatalog;
  const sections = { ...state.reportConfig.sections, ...(state.clientReportSections[clientId]||{}) };
  if(!client) return null;
  const delivered = state.content.filter(c=>c.client===client.name && ["Scheduled","Published"].includes(c.stage));
  const inFlight = state.content.filter(c=>c.client===client.name && !["Scheduled","Published"].includes(c.stage));
  const allClientEntries = state.kpiEntries.filter(e=>e.clientId===clientId);

  // AI-style generated commentary — computed from actual numbers, additive to human notes
  const aiLines = [];
  kpiIds.forEach(id=>{
    const track = computeKPIOnTrackForEntry(client, id, entry?.values, allClientEntries, state.packageJourneys);
    const k = catalog.find(x=>x.id===id);
    if(track==="on-track") aiLines.push(`${k?.label} is tracking ahead of pace for a ${client.package} engagement.`);
    if(track==="behind") aiLines.push(`${k?.label} is behind the expected ${client.package} trajectory — worth flagging in the next check-in.`);
  });
  if(aiLines.length===0) aiLines.push("Not enough historical data yet to generate a trend-based observation — check back after 2+ months of entries.");

  return (
    <div className="jdr-report" id={"report-"+clientId+"-"+month}>
      <div className="jdr-report__head">
        <div>
          <span className="mono">MONTHLY REPORT · {monthLabel(month)}</span>
          <h3 style={{marginTop:".3rem"}}>{client.name}</h3>
        </div>
        <div style={{display:"flex",gap:".5rem",alignItems:"center"}}>
          <span className="pill pill--gray">{client.package}</span>
          {entry?.reportStatus && <span className={"pill "+(entry.reportStatus==="Approved"?"pill--green":entry.reportStatus==="Sent"?"pill--green":entry.reportStatus==="Pending Approval"?"pill--amber":"pill--gray")}>{entry.reportStatus}</span>}
          {!readOnly && <button className="btn btn--ghost btn--sm jdr-no-print" disabled={entry && !(entry.signOff?.signedBy && entry.signOff?.cosignedBy) && role.roleKey!=="md"} title={entry && !(entry.signOff?.signedBy && entry.signOff?.cosignedBy)?"Report needs sign-off + Strategy cosign before export (Director can override)":""} onClick={()=>window.print()}>⬇ Export PDF</button>}
          {!readOnly && <button className="btn btn--ghost btn--sm jdr-no-print" onClick={()=>downloadShareableReport(client,month,entry,kpiIds,catalog,sections,state)}>⬇ Shareable HTML</button>}
        </div>
      </div>

      {!readOnly && entry && (
        <div className="jdr-signoff jdr-no-print">
          <span className="eyebrow" style={{fontSize:11}}>{jdT("report","Report")} Sign-off</span>
          <div className="jdr-signoff__row">
            <div className="jdr-signoff__slot">
              <span className="mono">SIGNED BY (DIRECTOR / HOO)</span>
              {entry.signOff?.signedBy ? (
                <div className="jdr-signoff__done"><strong>{entry.signOff.signedBy}</strong><span>{entry.signOff.signedRole} · {new Date(entry.signOff.signedAt).toLocaleDateString()}</span></div>
              ) : (role.roleKey==="md"||role.roleKey==="ops") ? (
                <button className="btn btn--primary btn--sm" onClick={()=>actions.signReport(entry.id, role.person||role.label, role.label)}>Sign as {role.label}</button>
              ) : <span className="jdr-signoff__pending">Awaiting Director/HOO sign-off</span>}
            </div>
            <div className="jdr-signoff__slot">
              <span className="mono">COSIGNED BY (STRATEGY LEAD)</span>
              {entry.signOff?.cosignedBy ? (
                <div className="jdr-signoff__done"><strong>{entry.signOff.cosignedBy}</strong><span>Strategy Lead · {new Date(entry.signOff.cosignedAt).toLocaleDateString()}</span></div>
              ) : role.roleKey==="strategy" ? (
                <button className="btn btn--primary btn--sm" onClick={()=>actions.cosignReport(entry.id, role.person||role.label)}>Cosign as Strategy Lead</button>
              ) : <span className="jdr-signoff__pending">Awaiting Strategy Lead cosign</span>}
            </div>
            {(entry.signOff?.signedBy || entry.signOff?.cosignedBy) && (role.roleKey==="md") && (
              <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>{ if(confirm("Reset this report's sign-off?")) actions.resetReportSignOff(entry.id); }}>Reset</button>
            )}
          </div>
        </div>
      )}

      {entry?.commentary && (
        <div className="jdr-section">
          <span className="eyebrow">Commentary — What Happened & Why</span>
          <p>{entry.commentary}</p>
        </div>
      )}

      {sections["Executive Summary"] && (
        <div className="jdr-section">
          <span className="eyebrow">Executive Summary</span>
          <p>{entry?.notes || "No summary notes recorded for this period."}</p>
        </div>
      )}

      <div className="jdr-section jdr-ai-box">
        <span className="eyebrow eyebrow--accent">✦ AI-Generated Observations</span>
        <ul className="jdr-ai-list">{aiLines.map((l,i)=><li key={i}>{l}</li>)}</ul>
      </div>

      {sections["KPI Performance"] && (
        <div className="jdr-section">
          <span className="eyebrow">KPI Performance</span>
          <div className="jdr-kpis">
            {kpiIds.map(id=>{
              const k = catalog.find(x=>x.id===id);
              const v = entry?.values?.[id];
              const pct = percentileFor(id, clientId);
              const track = computeKPIOnTrackForEntry(client, id, entry?.values, allClientEntries, state.packageJourneys);
              const forecast = computeClientKPIForecast(clientId, id, state.kpiEntries);
              const history = allClientEntries.slice().sort((a,b)=>a.month.localeCompare(b.month)).map(e=>e.values?.[id]).filter(x=>x!==undefined).slice(-6);
              return (
                <div key={id} className="jdr-kpi">
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span className="mono">{k?.label||id}</span>
                    {track && <span className={"pill "+(track==="on-track"?"pill--green":"pill--amber")} style={{fontSize:8.5}}>{track==="on-track"?"On track":"Behind pace"}</span>}
                  </div>
                  <strong>{v!==undefined?v:"—"}{k?.unit==="%"&&v!==undefined?"%":""}</strong>
                  {history.length>1 && (
                    <svg viewBox="0 0 100 24" style={{width:"100%",height:20}}>
                      <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={history.map((hv,i)=>`${(i/(history.length-1))*96+2},${22-((hv-Math.min(...history))/((Math.max(...history)-Math.min(...history))||1))*18}`).join(" ")}/>
                    </svg>
                  )}
                  {k?.benchmark!==undefined && v!==undefined && (
                    <span className="mono" style={{fontSize:9,color:v>=k.benchmark?"var(--green)":"var(--heart)"}}>{v>=k.benchmark?"▲":"▼"} vs industry avg {k.benchmark}{k.unit==="%"?"%":""}</span>
                  )}
                  {pct!==null && (
                    <>
                      <div className="jdr-kpi__bench"><div style={{width:pct+"%"}}/></div>
                      <span className="jdr-kpi__pctl">Top {100-pct}% of clients</span>
                    </>
                  )}
                  {forecast && <span className="mono" style={{fontSize:9,color:"var(--teal)"}}>Next 3mo: {forecast.join(" → ")}</span>}
                </div>
              );
            })}
            {(state.clientCustomKPIs[clientId]||[]).map(k=>{
              const v = entry?.values?.[k.id];
              return (
                <div key={k.id} className="jdr-kpi">
                  <span className="mono">{k.label}</span>
                  <strong>{v!==undefined?v:"—"}</strong>
                </div>
              );
            })}
            {kpiIds.length===0 && (state.clientCustomKPIs[clientId]||[]).length===0 && <div className="jd-empty-state">No KPIs configured for this client yet.</div>}
          </div>
        </div>
      )}

      {sections["Content Delivered"] && (
        <div className="jdr-section">
          <span className="eyebrow">Content Delivered</span>
          {delivered.length===0 && <p style={{color:"var(--muted)"}}>Nothing delivered this period.</p>}
          <ul className="jdr-list">{delivered.map(c=><li key={c.id}>{c.title}</li>)}</ul>
        </div>
      )}

      {sections["Next Month Plan"] && (
        <div className="jdr-section">
          <span className="eyebrow">Next Month Plan</span>
          <ul className="jdr-list">{inFlight.map(c=><li key={c.id}>{c.title} <span className="mono">({c.stage})</span></li>)}</ul>
          {inFlight.length===0 && <p style={{color:"var(--muted)"}}>Nothing queued yet.</p>}
        </div>
      )}

      {sections["Notes"] && entry?.notes && !sections["Executive Summary"] && (
        <div className="jdr-section"><span className="eyebrow">Notes</span><p>{entry.notes}</p></div>
      )}

      <div className="jdr-report-print-wrap">
        <window.DocLetterhead>
          <div style={{marginBottom:"1rem"}}>
            <span style={{fontSize:10,letterSpacing:".1em",color:"#999",textTransform:"uppercase"}}>Monthly Report · {monthLabel(month)}</span>
            <h2 style={{margin:".2rem 0 0",fontSize:20,color:"#164E45"}}>{client.name}</h2>
            <span style={{fontSize:11,color:"#666"}}>{client.package} package</span>
          </div>
          {entry?.commentary && (<div style={{marginBottom:"1rem"}}><strong style={{fontSize:12,color:"#164E45"}}>Commentary — What Happened &amp; Why</strong><p style={{fontSize:12,color:"#333",marginTop:".3rem"}}>{entry.commentary}</p></div>)}
          {sections["Executive Summary"] && (<div style={{marginBottom:"1rem"}}><strong style={{fontSize:12,color:"#164E45"}}>Executive Summary</strong><p style={{fontSize:12,color:"#333",marginTop:".3rem"}}>{entry?.notes||"No summary notes recorded for this period."}</p></div>)}
          <div style={{marginBottom:"1rem"}}>
            <strong style={{fontSize:12,color:"#164E45"}}>AI-Generated Observations</strong>
            <ul style={{margin:".3rem 0 0",paddingLeft:"1.1rem"}}>{aiLines.map((l,i)=><li key={i} style={{fontSize:12,color:"#333",marginBottom:".2rem"}}>{l}</li>)}</ul>
          </div>
          {sections["KPI Performance"] && (
            <div style={{marginBottom:"1rem"}}>
              <strong style={{fontSize:12,color:"#164E45"}}>KPI Performance</strong>
              <table style={{width:"100%",marginTop:".4rem",borderCollapse:"collapse",fontSize:11.5}}>
                <tbody>
                  {kpiIds.map(id=>{ const k=catalog.find(x=>x.id===id); const v=entry?.values?.[id]; const track=computeKPIOnTrackForEntry(client,id,entry?.values,allClientEntries,state.packageJourneys);
                    return (<tr key={id} style={{borderBottom:"1px solid #eee"}}><td style={{padding:".35rem 0",color:"#444"}}>{k?.label||id}</td><td style={{padding:".35rem 0",textAlign:"right",fontWeight:700,color:"#164E45"}}>{v!==undefined?v:"—"}{k?.unit==="%"&&v!==undefined?"%":""}</td><td style={{padding:".35rem 0 .35rem .8rem",textAlign:"right",fontSize:10,color:track==="on-track"?"#2F8F6A":track==="behind"?"#E0362C":"#999"}}>{track==="on-track"?"On track":track==="behind"?"Behind pace":""}</td></tr>);
                  })}
                  {(state.clientCustomKPIs[clientId]||[]).map(k=>{ const v=entry?.values?.[k.id]; return (<tr key={k.id} style={{borderBottom:"1px solid #eee"}}><td style={{padding:".35rem 0",color:"#444"}}>{k.label}</td><td style={{padding:".35rem 0",textAlign:"right",fontWeight:700,color:"#164E45"}}>{v!==undefined?v:"—"}</td><td/></tr>); })}
                </tbody>
              </table>
              {kpiIds.length===0 && (state.clientCustomKPIs[clientId]||[]).length===0 && <p style={{fontSize:11.5,color:"#999"}}>No KPIs configured for this client yet.</p>}
            </div>
          )}
          {sections["Content Delivered"] && (
            <div style={{marginBottom:"1rem"}}>
              <strong style={{fontSize:12,color:"#164E45"}}>Content Delivered</strong>
              {delivered.length===0 ? <p style={{fontSize:11.5,color:"#999"}}>Nothing delivered this period.</p> : <ul style={{margin:".3rem 0 0",paddingLeft:"1.1rem"}}>{delivered.map(c=><li key={c.id} style={{fontSize:12,color:"#333"}}>{c.title}</li>)}</ul>}
            </div>
          )}
          {sections["Next Month Plan"] && (
            <div style={{marginBottom:"1rem"}}>
              <strong style={{fontSize:12,color:"#164E45"}}>Next Month Plan</strong>
              {inFlight.length===0 ? <p style={{fontSize:11.5,color:"#999"}}>Nothing queued yet.</p> : <ul style={{margin:".3rem 0 0",paddingLeft:"1.1rem"}}>{inFlight.map(c=><li key={c.id} style={{fontSize:12,color:"#333"}}>{c.title} <span style={{color:"#999"}}>({c.stage})</span></li>)}</ul>}
            </div>
          )}
          {sections["Notes"] && entry?.notes && !sections["Executive Summary"] && (<div style={{marginBottom:"1rem"}}><strong style={{fontSize:12,color:"#164E45"}}>Notes</strong><p style={{fontSize:12,color:"#333",marginTop:".3rem"}}>{entry.notes}</p></div>)}
        </window.DocLetterhead>
      </div>

      <style>{`
        .jdr-report{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:1.5rem;margin-top:.8rem}
        .jdr-report__head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px dashed var(--border)}
        .jdr-report__head .mono{font-size:10.5px;color:var(--orange);letter-spacing:.14em}
        .jdr-section{margin-bottom:1.2rem}
        .jdr-section p{font-size:13px;margin-top:.4rem;color:var(--teal-ink)}
        .jdr-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:.8rem;margin-top:.6rem}
        .jdr-kpi{background:var(--surface-2);border-radius:8px;padding:.7rem;display:flex;flex-direction:column;gap:.3rem}
        .jdr-kpi .mono{font-size:9.5px;color:var(--muted);letter-spacing:.08em}
        .jdr-kpi strong{font-family:var(--font-display);font-size:18px;color:var(--teal-ink)}
        .jdr-kpi__pctl{font-size:9px;color:var(--green);letter-spacing:.04em}
        .jdr-kpi__bench{height:4px;background:var(--surface-3);border-radius:2px;overflow:hidden;margin-top:.2rem}
        .jdr-kpi__bench div{height:100%;background:var(--green);border-radius:2px}
        .jdr-ai-box{background:color-mix(in oklab,var(--orange) 6%,var(--surface));border:1px solid color-mix(in oklab,var(--orange) 30%,var(--border));border-radius:8px;padding:.9rem}
        .jdr-ai-list{list-style:none;margin-top:.5rem;display:flex;flex-direction:column;gap:.4rem}
        .jdr-ai-list li{font-size:12.5px;color:var(--teal-ink);padding-left:1.1rem;position:relative}
        .jdr-ai-list li::before{content:"✦";position:absolute;left:0;color:var(--orange);font-size:10px;top:2px}
        .jdr-no-print{}
        .jdr-signoff{background:var(--surface-2);border-radius:8px;padding:.9rem 1.1rem;margin-bottom:1.2rem}
        .jdr-signoff__row{display:flex;gap:1.5rem;align-items:flex-start;flex-wrap:wrap;margin-top:.6rem}
        .jdr-signoff__slot{display:flex;flex-direction:column;gap:.4rem;min-width:200px}
        .jdr-signoff__slot .mono{font-size:9px;color:var(--muted);letter-spacing:.08em}
        .jdr-signoff__done strong{display:block;font-size:12.5px;color:var(--green)}
        .jdr-signoff__done span{font-size:10.5px;color:var(--muted)}
        .jdr-signoff__pending{font-size:11.5px;color:var(--orange);font-style:italic}
        @media print{ .jdr-no-print,.rail,.jd-topbar,main>*:not(.jdr-report-print-wrap){display:none!important} .jdr-report{display:none} }
        .jdr-report-print-wrap{display:none}
        @media print{ .jdr-report-print-wrap{display:block} }
        .jdr-list{list-style:none;margin-top:.5rem;display:flex;flex-direction:column;gap:.35rem}
        .jdr-list li{font-size:12.5px;color:var(--teal-ink);padding-left:1rem;position:relative}
        .jdr-list li::before{content:"→";position:absolute;left:0;color:var(--orange)}
        @media(max-width:700px){.jdr-kpis{grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  );
}

function downloadShareableReport(client, month, entry, kpiIds, catalog, sections, state){
  const kpiRows = kpiIds.map(id=>{ const k=catalog.find(x=>x.id===id); const v=entry?.values?.[id]; return `<div class="k"><span class="l">${k?.label||id}</span><strong>${v!==undefined?v:"—"}${k?.unit==="%"&&v!==undefined?"%":""}</strong></div>`; }).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${client.name} — ${monthLabel(month)} Report</title>
<style>body{font-family:-apple-system,Arial,sans-serif;background:#f4f1ea;margin:0;padding:2.5rem;color:#1c2b28}
.card{max-width:760px;margin:0 auto;background:#fff;border-radius:14px;padding:2.2rem;box-shadow:0 10px 40px rgba(0,0,0,.08)}
h1{font-size:22px;margin:0 0 .2rem}.sub{color:#7a8a86;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:1.4rem}
.sec{margin-bottom:1.4rem}.sec h3{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#7a8a86;margin-bottom:.5rem}
.sec p{font-size:14px;line-height:1.6;margin:0}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:.8rem}
.k{background:#f4f1ea;border-radius:8px;padding:.8rem}.k .l{display:block;font-size:10.5px;color:#7a8a86;margin-bottom:.3rem}
.k strong{font-size:20px}</style></head>
<body><div class="card">
<div class="sub">Monthly Report · ${monthLabel(month)}</div>
<h1>${client.name}</h1>
${entry?.commentary?`<div class="sec"><h3>Commentary</h3><p>${entry.commentary}</p></div>`:""}
${entry?.notes?`<div class="sec"><h3>Executive Summary</h3><p>${entry.notes}</p></div>`:""}
<div class="sec"><h3>KPI Performance</h3><div class="kpis">${kpiRows}</div></div>
<div class="sec" style="color:#aab;font-size:11px;margin-top:2rem">Generated by Jameela Digital · ${new Date().toLocaleDateString()}</div>
</div></body></html>`;
  const blob = new Blob([html],{type:"text/html"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${client.name.replace(/\s+/g,"_")}-Report-${month}.html`; a.click();
}

/* Section/tab labels are resolved lazily through jdT() so a terminology
   rename in Theme Studio reaches the nav, not just the page bodies. */
const REPORTING_SECTIONS = [
  {key:"entry", label:"Data Entry", tabs:[["entry","Monthly Data Entry"]]},
  {key:"config", label:"Templates & Requests", tabs:[["templates",()=>jdT("report","Report")+" Templates"],["clientRequests",()=>jdT("client","Client")+" Requests"]], gate:"templates"},
  {key:"reports", label:()=>jdT("reports","Reports"), tabs:[["reports",()=>"Generated "+jdT("reports","Reports")]]},
  {key:"analytics", label:"Analytics", tabs:[["compare",()=>"Compare "+jdT("clients","Clients")],["bi","BI Analytics"]], gate:"notAM"},
];
const navLabel = v => typeof v==="function" ? v() : v;
function ReportingNav({ tab, setTab, canTemplates, isAM, pendingCount, role, hasFeature }){
  const sections = REPORTING_SECTIONS.filter(s=>s.gate!=="templates"||canTemplates).filter(s=>s.gate!=="notAM"||!isAM).filter(s=>s.tabs.some(([k])=>!["templates","clientRequests","compare","bi"].includes(k)||hasFeature(role,"reporting",k)));
  const activeSection = sections.find(s=>s.tabs.some(([k])=>k===tab)) || sections[0];
  return (
    <div className="jdfn">
      <div className="jdfn__sections">
        {sections.map(s=>(
          <button key={s.key} className={activeSection.key===s.key?"on":""} onClick={()=>setTab(s.tabs[0][0])}>
            {navLabel(s.label)}{s.key==="config"&&pendingCount>0?` (${pendingCount})`:""}
          </button>
        ))}
      </div>
      {activeSection.tabs.length>1 && (
        <div className="jdfn__subtabs">
          {activeSection.tabs.map(([k,label])=>(
            <button key={k} className={tab===k?"on":""} onClick={()=>setTab(k)}>{navLabel(label)}{k==="clientRequests"&&pendingCount>0?` (${pendingCount})`:""}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function Reporting({ go }){
  const { state, actions, role, hasFeature } = useJDOS();
  const [tab,setTab] = useState("entry");
  const isAM = role.ownOnly;
  const myClients = isAM ? state.clients.filter(c=>c.am===role.person) : state.clients;

  const [entryClient,setEntryClient] = useState(myClients[0]?.id||"");
  const [entryMonth,setEntryMonth] = useState(new Date().toISOString().slice(0,7));
  const kpiIds = state.clientKPITemplates[entryClient] || [];
  const existing = state.kpiEntries.find(e=>e.clientId===entryClient && e.month===entryMonth);
  const [values,setValues] = useState(existing?.values || {});
  const [notes,setNotes] = useState(existing?.notes || "");
  const [commentary,setCommentary] = useState(existing?.commentary || "");

  useEffect(()=>{
    const ex = state.kpiEntries.find(e=>e.clientId===entryClient && e.month===entryMonth);
    setValues(ex?.values || {}); setNotes(ex?.notes || ""); setCommentary(ex?.commentary || "");
  },[entryClient,entryMonth]);

  const [reportClient,setReportClient] = useState(myClients[0]?.id||"");
  const clientReports = state.kpiEntries.filter(e=>e.clientId===reportClient).sort((a,b)=>b.month.localeCompare(a.month));
  const [reportMonth,setReportMonth] = useState("");
  const [addingRequest,setAddingRequest] = useState(null);
  const [compareMonth,setCompareMonth] = useState("");
  const [biClient,setBiClient] = useState("");

  const canTemplates = role.canManageReportTemplates;
  const catalog = state.kpiCatalog;

  function saveEntry(){
    actions.upsertKpiEntry(entryClient, entryMonth, values, notes, commentary);
  }

  return (
    <div>
      <TopBar title={jdT("reports","Reporting")} sub={`Monthly KPI data entry & ${jdT("client","client").toLowerCase()} ${jdT("reports","reports").toLowerCase()}`} go={go}/>
      <ReportingNav tab={tab} setTab={setTab} canTemplates={canTemplates} isAM={isAM} pendingCount={state.reportRequests.filter(r=>r.status==="Pending").length} role={role} hasFeature={hasFeature}/>

      {tab==="entry" && (
        <div className="card">
          <div className="jdr-controls">
            <label>Client
              <select value={entryClient} onChange={e=>setEntryClient(e.target.value)}>
                {myClients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Month<input type="month" value={entryMonth} onChange={e=>setEntryMonth(e.target.value)}/></label>
          </div>

          <div className="jdr-entry-grid">
            {kpiIds.map(id=>{
              const k = catalog.find(x=>x.id===id);
              const prevMonth = new Date(entryMonth+"-01"); prevMonth.setMonth(prevMonth.getMonth()-1);
              const prevEntry = state.kpiEntries.find(e=>e.clientId===entryClient && e.month===prevMonth.toISOString().slice(0,7));
              const prevVal = prevEntry?.values?.[id];
              const curVal = values[id];
              const jump = (prevVal!==undefined && curVal!==undefined && prevVal!==0) ? Math.round(((curVal-prevVal)/Math.abs(prevVal))*100) : null;
              const anomaly = jump!==null && Math.abs(jump)>=50;
              return (
                <label key={id} className="jdr-entry-field">
                  {k?.label} {k?.unit==="%"?"(%)":k?.unit==="KES"?"(KES)":""}
                  <input type="number" value={values[id]??""} onChange={e=>setValues(v=>({...v,[id]:Number(e.target.value)}))}/>
                  {anomaly && <span className="mono" style={{color:"var(--heart)",fontSize:9.5}}>⚑ {jump>0?"+":""}{jump}% vs last month — verify this entry</span>}
                </label>
              );
            })}
            {(state.clientCustomKPIs[entryClient]||[]).map(k=>(
              <label key={k.id} className="jdr-entry-field">
                {k.label} (custom)
                <input type="number" value={values[k.id]??""} onChange={e=>setValues(v=>({...v,[k.id]:Number(e.target.value)}))}/>
              </label>
            ))}
            {kpiIds.length===0 && (state.clientCustomKPIs[entryClient]||[]).length===0 && <div className="jd-empty-state">No KPIs assigned to this client. Ask Ops to configure a template.</div>}
          </div>

          <label className="jdr-entry-field" style={{marginTop:"1rem"}}>
            Executive summary / notes for this month
            <textarea rows="3" value={notes} onChange={e=>setNotes(e.target.value)} style={{padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontFamily:"var(--font-body)",fontSize:13}}/>
          </label>
          <label className="jdr-entry-field" style={{marginTop:"1rem"}}>
            Commentary — what happened this month & why (client-facing narrative)
            <textarea rows="3" value={commentary} onChange={e=>setCommentary(e.target.value)} style={{padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontFamily:"var(--font-body)",fontSize:13}}/>
          </label>

          <div style={{display:"flex",gap:".6rem",marginTop:"1rem",alignItems:"center"}}>
            <button className="btn btn--primary btn--sm" onClick={saveEntry} disabled={!entryClient}>
              {existing?"Update entry":"Save entry"}
            </button>
            {existing && <span className={"pill "+(existing.reportStatus==="Approved"||existing.reportStatus==="Sent"?"pill--green":existing.reportStatus==="Pending Approval"?"pill--amber":"pill--gray")}>{existing.reportStatus||"Draft"}</span>}
            {existing && (!existing.reportStatus||existing.reportStatus==="Draft") && <button className="btn btn--ghost btn--sm" onClick={()=>actions.submitReportForApproval(existing.id)}>Submit for approval</button>}
            {existing && existing.reportStatus==="Pending Approval" && role.canManageReportTemplates && <button className="btn btn--ghost btn--sm" onClick={()=>actions.approveReport(existing.id,role.label)}>Approve report</button>}
          </div>
        </div>
      )}

      {tab==="templates" && canTemplates && (
        <div className="card">
          <span className="eyebrow">Which KPIs apply to each client?</span>
          <p style={{color:"var(--muted)",fontSize:12,marginTop:".3rem"}}>Open a client to configure their tracked KPIs, custom metrics, and which report sections appear for them.</p>
          <div className="jdr-client-accordion">
            {state.clients.map(c=>{
              const custom = state.clientCustomKPIs[c.id]||[];
              const activeCount = (state.clientKPITemplates[c.id]||[]).length + custom.length;
              return (
                <Disclosure key={c.id} summary={
                  <span className="jdr-acc-summary"><strong>{c.name}</strong><span className="pill pill--gray">{activeCount} KPIs tracked</span><span className="mono" style={{color:"var(--muted)"}}>{c.package}</span></span>
                }>
                  <div className="jdr-acc-body">
                    <div>
                      <span className="mono jdr-acc-label">TRACKED KPIs</span>
                      <div className="jdr-template-chips">
                        {catalog.map(k=>{
                          const active = (state.clientKPITemplates[c.id]||[]).includes(k.id);
                          return (
                            <button key={k.id} className={"jdr-chip"+(active?" on":"")}
                              onClick={()=>{
                                const cur = state.clientKPITemplates[c.id]||[];
                                actions.setClientKPITemplate(c.id, active?cur.filter(x=>x!==k.id):[...cur,k.id]);
                              }}>{k.label}</button>
                          );
                        })}
                        {custom.map(k=>(
                          <button key={k.id} className="jdr-chip on jdr-chip--custom" onClick={()=>actions.removeCustomKPI(c.id,k.id)} title="Custom KPI — click to remove">
                            {k.label} ✕
                          </button>
                        ))}
                        <AddCustomKPI onAdd={(label)=>actions.addCustomKPI(c.id,{label,unit:"count"})}/>
                      </div>
                    </div>
                    <div>
                      <span className="mono jdr-acc-label">{jdT("report","Report").toUpperCase()} SECTIONS FOR THIS {jdT("client","Client").toUpperCase()} (blank = use default)</span>
                      <div className="jdr-template-chips">
                        {Object.keys(state.reportConfig.sections).map(s=>{
                          const override = state.clientReportSections[c.id]?.[s];
                          const effective = override!==undefined ? override : state.reportConfig.sections[s];
                          return (
                            <button key={s} className={"jdr-chip"+(effective?" on":"")}
                              onClick={()=>actions.setClientReportSection(c.id,s,!effective)}>{s}</button>
                          );
                        })}
                      </div>
                    </div>
                    {(state.clientKPITemplateHistory||[]).filter(h=>h.clientId===c.id).length>0 && (
                      <details>
                        <summary className="mono" style={{fontSize:9.5,color:"var(--muted)",cursor:"pointer"}}>Template change history ({(state.clientKPITemplateHistory||[]).filter(h=>h.clientId===c.id).length})</summary>
                        <div style={{marginTop:".4rem",display:"flex",flexDirection:"column",gap:".2rem"}}>
                          {(state.clientKPITemplateHistory||[]).filter(h=>h.clientId===c.id).slice().reverse().slice(0,5).map(h=>(
                            <div key={h.id} className="mono" style={{fontSize:10,color:"var(--muted)"}}>{new Date(h.at).toLocaleDateString()} — {h.kpiIds.length} KPIs set</div>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                </Disclosure>
              );
            })}
          </div>

          <div style={{marginTop:"1.5rem",paddingTop:"1.2rem",borderTop:"1px dashed var(--border)"}}>
            <span className="eyebrow">Default sections (applies unless a client overrides above)</span>
            <div className="jdr-template-chips" style={{marginTop:".7rem"}}>
              {Object.keys(state.reportConfig.sections).map(s=>(
                <button key={s} className={"jdr-chip"+(state.reportConfig.sections[s]?" on":"")}
                  onClick={()=>actions.setReportSection(s,!state.reportConfig.sections[s])}>{s}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab==="clientRequests" && canTemplates && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Client-Requested Metrics</span>
            <button className="btn btn--ghost btn--sm" onClick={()=>setAddingRequest({clientId:myClients[0]?.id||"",label:""})}>+ Add manually</button>
          </div>
          <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Clients can ask for a metric to be tracked from their portal. Approve to add it to their report template.</p>
          <div className="jdt-table" style={{marginTop:"1rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.4fr 1fr 1fr 1fr"}}><span>{jdT("client","Client")}</span><span>Requested KPI</span><span>Status</span><span>Actions</span></div>
            {state.reportRequests.map(r=>{
              const c = state.clients.find(x=>x.id===r.clientId);
              const similarClients = state.clients.filter(x=>x.id!==r.clientId && x.package===c?.package);
              const suggestions = catalog.filter(k=>similarClients.some(sc=>(state.clientKPITemplates[sc.id]||[]).includes(k.id)) && !(state.clientKPITemplates[r.clientId]||[]).includes(k.id)).slice(0,3);
              return (
                <div key={r.id} className="jdt-row" style={{gridTemplateColumns:"1.4fr 1fr 1fr 1fr",alignItems:"start"}}>
                  <span>{c?.name||r.clientId}</span>
                  <span style={{display:"flex",flexDirection:"column",gap:".25rem"}}>
                    <span>{r.label}</span>
                    {suggestions.length>0 && <span className="mono" style={{display:"block",whiteSpace:"normal",fontSize:9.5,color:"var(--muted)"}}>Similar {c?.package} clients also track: {suggestions.map(s=>s.label).join(", ")}</span>}
                  </span>
                  <span><span className={"pill "+(r.status==="Approved"?"pill--green":r.status==="Rejected"?"pill--red":"pill--amber")}>{r.status}</span></span>
                  <span style={{gap:".4rem"}}>
                    {r.status==="Pending" && <>
                      <button className="btn btn--ghost btn--sm" onClick={()=>actions.approveReportRequest(r.id)}>Approve</button>
                      <button className="btn btn--ghost btn--sm" onClick={()=>actions.rejectReportRequest(r.id)}>Reject</button>
                    </>}
                    <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this request?")) actions.deleteReportRequest(r.id); }}>✕</button>
                  </span>
                </div>
              );
            })}
            {state.reportRequests.length===0 && <div className="jd-empty-state">No client requests yet.</div>}
          </div>
          {addingRequest && (
            <div className="jd-palette-backdrop" onClick={()=>setAddingRequest(null)}>
              <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
                <div style={{padding:"1.5rem"}}>
                  <span className="eyebrow">Add KPI request manually</span>
                  <div className="jdc-form-grid">
                    <label>Client<select value={addingRequest.clientId} onChange={e=>setAddingRequest({...addingRequest,clientId:e.target.value})}>{state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                    <label>Requested KPI label<input value={addingRequest.label} onChange={e=>setAddingRequest({...addingRequest,label:e.target.value})}/></label>
                  </div>
                  <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                    <button className="btn btn--primary" disabled={!addingRequest.label.trim()} onClick={()=>{actions.requestReportKPI(addingRequest.clientId,addingRequest.label.trim());setAddingRequest(null);}}>Add</button>
                    <button className="btn btn--ghost" onClick={()=>setAddingRequest(null)}>Cancel</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab==="reports" && (
        <div className="card">
          <div className="jdr-controls">
            <label>Client
              <select value={reportClient} onChange={e=>{setReportClient(e.target.value);setReportMonth("");}}>
                {myClients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Month
              <select value={reportMonth} onChange={e=>setReportMonth(e.target.value)}>
                <option value="">Select a month…</option>
                {clientReports.map(r=><option key={r.month} value={r.month}>{monthLabel(r.month)}</option>)}
              </select>
            </label>
          </div>
          {clientReports.length===0 && <p style={{color:"var(--muted)",fontSize:13,marginTop:".8rem"}}>No monthly data entered for this client yet.</p>}
          {reportMonth && <ReportView clientId={reportClient} month={reportMonth}/>}

          <div style={{marginTop:"2rem",paddingTop:"1.2rem",borderTop:"1px dashed var(--border)"}}>
            <span className="eyebrow">{jdT("report","Report")} Archive — All {jdT("clients","Clients")} &amp; Months</span>
            <div className="jdt-table" style={{marginTop:".7rem"}}>
              <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.3fr 1fr 1fr .9fr"}}><span>{jdT("client","Client")}</span><span>Month</span><span>Status</span><span>Actions</span></div>
              {state.kpiEntries.slice().sort((a,b)=>b.month.localeCompare(a.month)).map(e=>{
                const c = state.clients.find(x=>x.id===e.clientId);
                if(!c || (isAM && c.am!==role.person)) return null;
                return (
                  <div key={e.id} className="jdt-row" style={{gridTemplateColumns:"1.3fr 1fr 1fr .9fr"}}>
                    <span>{c.name}</span><span className="mono">{monthLabel(e.month)}</span>
                    <span><span className={"pill "+(e.reportStatus==="Approved"||e.reportStatus==="Sent"?"pill--green":e.reportStatus==="Pending Approval"?"pill--amber":"pill--gray")}>{e.reportStatus||"Draft"}</span></span>
                    <span style={{gap:".3rem"}}>
                      <button className="btn btn--ghost btn--sm" onClick={()=>{setReportClient(c.id);setReportMonth(e.month);}}>Open</button>
                      <button className="jdc-iconbtn" onClick={()=>{ if(confirm(`Delete ${c.name}'s ${monthLabel(e.month)} report?`)) actions.deleteKpiEntry(e.id); }}>✕</button>
                    </span>
                  </div>
                );
              })}
              {state.kpiEntries.length===0 && <div className="jd-empty-state">No reports generated yet.</div>}
            </div>
          </div>
        </div>
      )}

      {tab==="compare" && !isAM && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
            <span className="eyebrow">Cross-Client KPI Comparison</span>
            <select value={compareMonth} onChange={e=>setCompareMonth(e.target.value)} style={{padding:".45rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}>
              <option value="">Latest month per client</option>
              {[...new Set(state.kpiEntries.map(e=>e.month))].sort().reverse().map(m=><option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
          </div>
          <div className="jdt-table" style={{marginTop:".8rem",overflowX:"auto"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:`160px repeat(${catalog.length},minmax(95px,1fr))`,minWidth:160+catalog.length*95}}>
              <span>{jdT("client","Client")}</span>{catalog.map(k=><span key={k.id} className="mono" style={{fontSize:9.5}}>{k.label}</span>)}
            </div>
            {state.clients.map(c=>{
              const entry = compareMonth
                ? state.kpiEntries.find(e=>e.clientId===c.id && e.month===compareMonth)
                : state.kpiEntries.filter(e=>e.clientId===c.id).sort((a,b)=>b.month.localeCompare(a.month))[0];
              return (
                <div key={c.id} className="jdt-row" style={{gridTemplateColumns:`160px repeat(${catalog.length},minmax(95px,1fr))`,minWidth:160+catalog.length*95}}>
                  <span>{c.name}</span>
                  {catalog.map(k=>{
                    const v = entry?.values?.[k.id];
                    const good = v!==undefined && k.benchmark!==undefined && v>=k.benchmark;
                    return <span key={k.id} className="mono" style={{color:v===undefined?"var(--muted)":good?"var(--green)":"var(--heart)"}}>{v!==undefined?v:"—"}</span>;
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab==="bi" && !isAM && <ReportingBI state={state} catalog={catalog} biClient={biClient} setBiClient={setBiClient}/>}

      <style>{`
        .jdr-controls{display:flex;gap:1rem;flex-wrap:wrap}
        .jdr-controls label{display:flex;flex-direction:column;gap:.35rem;font-size:11px;font-family:var(--font-mono);letter-spacing:.06em;color:var(--muted);text-transform:uppercase}
        .jdr-controls select,.jdr-controls input{padding:.55rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:13px;font-family:var(--font-body);color:var(--teal-ink);min-width:180px}
        .jdr-entry-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.9rem;margin-top:1.2rem}
        .jdr-entry-field{display:flex;flex-direction:column;gap:.35rem;font-size:11.5px;color:var(--muted);font-family:var(--font-mono)}
        .jdr-entry-field input,.jdr-entry-field textarea{padding:.55rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:13px;font-family:var(--font-body);color:var(--teal-ink)}
        .jdr-client-accordion{display:flex;flex-direction:column;gap:.6rem;margin-top:1rem}
        .jdr-acc-summary{display:flex;align-items:center;gap:.7rem}
        .jdr-acc-summary strong{font-size:13px;color:var(--teal-ink)}
        .jdr-acc-body{display:flex;flex-direction:column;gap:1rem;padding-top:.4rem}
        .jdr-acc-label{display:block;font-size:9.5px;color:var(--muted);letter-spacing:.08em;margin-bottom:.5rem}
        .jdr-template-chips{display:flex;flex-wrap:wrap;gap:.4rem}
        .jdr-chip{padding:.4rem .75rem;border:1px solid var(--border);border-radius:999px;font-size:11.5px;background:var(--surface-2);color:var(--muted)}
        .jdr-chip.on{background:var(--teal);color:var(--snow);border-color:var(--teal)}
        .jdr-chip--custom{background:var(--orange);border-color:var(--orange)}
        @media(max-width:900px){.jdr-entry-grid{grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  );
}
function AddCustomKPI({ onAdd }){
  const [open,setOpen] = useState(false);
  const [label,setLabel] = useState("");
  if(!open) return <button className="jdr-chip" style={{borderStyle:"dashed"}} onClick={()=>setOpen(true)}>+ Custom KPI</button>;
  return (
    <span style={{display:"inline-flex",gap:".3rem"}}>
      <input autoFocus value={label} onChange={e=>setLabel(e.target.value)} placeholder="KPI name" style={{padding:".35rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:11.5,width:120}}
        onKeyDown={e=>{ if(e.key==="Enter" && label.trim()){ onAdd(label.trim()); setLabel(""); setOpen(false);} }}/>
      <button className="btn btn--ghost btn--sm" onClick={()=>{ if(label.trim()){onAdd(label.trim());} setLabel(""); setOpen(false); }}>Add</button>
    </span>
  );
}
function ReportingBI({ state, catalog, biClient, setBiClient }){
  const months = [...new Set(state.kpiEntries.map(e=>e.month))].sort();
  const aggByMonth = months.map(m=>{
    const entries = state.kpiEntries.filter(e=>e.month===m);
    const avgEngagement = entries.map(e=>e.values?.engagement).filter(v=>v!==undefined);
    const totalLeads = entries.reduce((a,e)=>a+(e.values?.leadsGenerated||0),0);
    return { month:m, avgEngagement: avgEngagement.length?Math.round((avgEngagement.reduce((a,b)=>a+b,0)/avgEngagement.length)*10)/10:0, totalLeads };
  }).slice(-6);

  const packages = [...new Set(state.clients.map(c=>c.package))];
  const pkgAverages = packages.map(pkg=>{
    const clientsInPkg = state.clients.filter(c=>c.package===pkg);
    const latestVals = clientsInPkg.map(c=>state.kpiEntries.filter(e=>e.clientId===c.id).sort((a,b)=>b.month.localeCompare(a.month))[0]).filter(Boolean);
    const avg = (id)=>{ const vals=latestVals.map(e=>e.values?.[id]).filter(v=>v!==undefined); return vals.length?Math.round((vals.reduce((a,b)=>a+b,0)/vals.length)*10)/10:null; };
    return { pkg, engagement:avg("engagement"), leads:avg("leadsGenerated"), n:clientsInPkg.length };
  });

  const movers = state.clients.map(c=>{
    const sorted = state.kpiEntries.filter(e=>e.clientId===c.id).sort((a,b)=>b.month.localeCompare(a.month));
    const cur = sorted[0], prev = sorted[1];
    if(!cur||!prev) return null;
    const id = "leadsGenerated";
    const cv = cur.values?.[id], pv = prev.values?.[id];
    if(cv===undefined||pv===undefined||pv===0) return null;
    return { client:c.name, change: Math.round(((cv-pv)/Math.abs(pv))*100) };
  }).filter(Boolean).sort((a,b)=>b.change-a.change);

  const selectedClient = state.clients.find(c=>c.id===biClient);
  const clientEntries = selectedClient ? state.kpiEntries.filter(e=>e.clientId===biClient).sort((a,b)=>a.month.localeCompare(b.month)) : [];
  const clientKpiIds = selectedClient ? (state.clientKPITemplates[biClient]||[]) : [];

  return (
    <>
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <span className="eyebrow">Portfolio Trend — Avg Engagement &amp; Total Leads (6mo)</span>
        <svg viewBox="0 0 300 100" style={{width:"100%",height:100,marginTop:".6rem"}}>
          <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={aggByMonth.map((v,i)=>`${(i/(Math.max(1,aggByMonth.length-1)))*290+5},${100-(v.avgEngagement/10)*90}`).join(" ")}/>
        </svg>
        <div className="mono" style={{fontSize:10,color:"var(--muted)",marginTop:".4rem"}}>{aggByMonth.map(v=>`${monthLabel(v.month).split(" ")[0]}: ${v.avgEngagement}%`).join(" · ")}</div>
      </div>
      <div className="card">
        <span className="eyebrow">Averages by Package Tier</span>
        <div className="jdt-table" style={{marginTop:".6rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 1fr 1fr .6fr"}}><span>Package</span><span>Avg Engagement</span><span>Avg Leads</span><span>n</span></div>
          {pkgAverages.map(p=>(
            <div key={p.pkg} className="jdt-row" style={{gridTemplateColumns:"1fr 1fr 1fr .6fr"}}>
              <span>{p.pkg}</span><span className="mono">{p.engagement!==null?p.engagement+"%":"—"}</span><span className="mono">{p.leads!==null?p.leads:"—"}</span><span className="mono">{p.n}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{gridColumn:"1/-1"}}>
        <span className="eyebrow">Biggest Movers — Leads Generated, Month-over-Month</span>
        <div className="jdf-list" style={{marginTop:".6rem"}}>
          {movers.slice(0,5).map(m=>(
            <div key={m.client} className="jdf-list__row"><span>{m.client}</span><div className="jdf-list__bar"><div style={{width:Math.min(100,Math.abs(m.change))+"%",background:m.change>=0?"var(--green)":"var(--heart)"}}/></div><span className="mono" style={{color:m.change>=0?"var(--green)":"var(--heart)"}}>{m.change>0?"+":""}{m.change}%</span></div>
          ))}
          {movers.length===0 && <div className="jd-empty-state">Not enough month-over-month data yet.</div>}
        </div>
      </div>
    </div>

    <div className="card" style={{marginTop:"1rem"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
        <span className="eyebrow">Individual Client Deep-Dive</span>
        <select value={biClient} onChange={e=>setBiClient(e.target.value)} style={{padding:".45rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5,minWidth:200}}>
          <option value="">Select a client…</option>
          {state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {!selectedClient && <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".6rem"}}>Pick a client to see their full KPI history trend and package benchmark comparison.</p>}
      {selectedClient && clientKpiIds.length===0 && <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".6rem"}}>No KPIs configured for {selectedClient.name} yet.</p>}
      {selectedClient && clientKpiIds.length>0 && (
        <div className="jdr-kpis" style={{marginTop:".8rem"}}>
          {clientKpiIds.map(id=>{
            const k = catalog.find(x=>x.id===id);
            const history = clientEntries.map(e=>e.values?.[id]).filter(v=>v!==undefined);
            const latest = history[history.length-1];
            return (
              <div key={id} className="jdr-kpi">
                <span className="mono">{k?.label||id}</span>
                <strong>{latest!==undefined?latest:"—"}{k?.unit==="%"&&latest!==undefined?"%":""}</strong>
                {history.length>1 && (
                  <svg viewBox="0 0 100 24" style={{width:"100%",height:20}}>
                    <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={history.map((hv,i)=>`${(i/(history.length-1))*96+2},${22-((hv-Math.min(...history))/((Math.max(...history)-Math.min(...history))||1))*18}`).join(" ")}/>
                  </svg>
                )}
                {k?.benchmark!==undefined && latest!==undefined && (
                  <span className="mono" style={{fontSize:9,color:latest>=k.benchmark?"var(--green)":"var(--heart)"}}>{latest>=k.benchmark?"▲":"▼"} vs avg {k.benchmark}{k.unit==="%"?"%":""}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
    </>
  );
}
Object.assign(window,{ Reporting, ReportView, monthLabel, ReportingBI });
