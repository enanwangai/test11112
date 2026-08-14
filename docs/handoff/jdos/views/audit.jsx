/* ═══════════════════════════════════════════════════════════════
   AUDIT LOG — timeline feed grouped by day, icon per action type
═══════════════════════════════════════════════════════════════ */
const AUDIT_ICONS = {
  "Client created":"✚","Client updated":"✎","Client deleted":"✕",
  "Invoice updated":"$","Payment recorded":"✓",
  "KPI entry saved":"▤","Content stage moved":"→",
  "Client approved content":"✓","Client rejected content":"↺",
  "Revenue logged":"↑","Expense logged":"↓","Decision logged":"◆",
  "Task created":"☑","Lead verified":"✓","Bulk leads imported":"⇪",
};
function auditIcon(action){ return AUDIT_ICONS[action] || "•"; }
function auditColor(action){
  if(action.includes("delet")||action.includes("Overdue")) return "var(--heart)";
  if(action.includes("approv")||action.includes("verified")||action.includes("Payment")||action.includes("created")) return "var(--green)";
  if(action.includes("reject")) return "var(--heart)";
  return "var(--teal)";
}

function AuditLog({ go }){
  const { state } = useJDOS();
  const [filter,setFilter] = useState("");
  const [actorFilter,setActorFilter] = useState("all");
  const items = state.auditLog.filter(a=>
    (!filter || a.action.toLowerCase().includes(filter.toLowerCase()) || a.detail.toLowerCase().includes(filter.toLowerCase())) &&
    (actorFilter==="all" || a.actor===actorFilter)
  );
  const actors = [...new Set(state.auditLog.map(a=>a.actor))];

  // group by day
  const groups = {};
  items.forEach(a=>{
    const day = new Date(a.at).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});
    (groups[day]=groups[day]||[]).push(a);
  });

  return (
    <div>
      <TopBar title="Audit Log" sub={`${state.auditLog.length} recorded changes across the workspace`} go={go}/>

      <div className="jdau-toolbar">
        <input className="jdc-search" placeholder="Search actor, action, detail…" value={filter} onChange={e=>setFilter(e.target.value)}/>
        <select value={actorFilter} onChange={e=>setActorFilter(e.target.value)} className="jdau-select">
          <option value="all">All actors</option>
          {actors.map(a=><option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {Object.keys(groups).length===0 && (
        <div style={{padding:"3rem",textAlign:"center",color:"var(--muted)",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:"var(--radius)"}}>
          No changes recorded yet — actions across Clients, Invoices, KPIs, Content and Tasks will appear here as a live timeline.
        </div>
      )}

      {Object.entries(groups).map(([day,entries])=>(
        <div key={day} className="jdau-day">
          <div className="jdau-day__label">{day}</div>
          <div className="jdau-timeline">
            {entries.map(a=>(
              <div key={a.id} className="jdau-entry">
                <span className="jdau-entry__icon" style={{background:auditColor(a.action)}}>{auditIcon(a.action)}</span>
                <div className="jdau-entry__body">
                  <div className="jdau-entry__line">
                    <Avatar name={a.actor} size="sm"/>
                    <strong>{a.actor}</strong>
                    <span className="jdau-entry__action">{a.action.toLowerCase()}</span>
                  </div>
                  <span className="jdau-entry__detail">{a.detail}</span>
                </div>
                <span className="mono jdau-entry__time">{new Date(a.at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      <style>{`
        .jdau-toolbar{display:flex;gap:.7rem;margin-bottom:1.2rem;flex-wrap:wrap}
        .jdau-select{padding:.6rem .9rem;border:1px solid var(--border);border-radius:8px;font-size:13px;background:var(--surface);color:var(--teal-ink)}
        .jdau-day{margin-bottom:1.6rem}
        .jdau-day__label{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:.7rem;padding-bottom:.5rem;border-bottom:1px solid var(--border)}
        .jdau-timeline{display:flex;flex-direction:column;gap:.1rem;position:relative}
        .jdau-timeline::before{content:"";position:absolute;left:15px;top:8px;bottom:8px;width:1px;background:var(--border)}
        .jdau-entry{display:flex;gap:.9rem;align-items:flex-start;padding:.6rem 0;position:relative}
        .jdau-entry__icon{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:13px;flex-shrink:0;z-index:1}
        .jdau-entry__body{flex:1;min-width:0}
        .jdau-entry__line{display:flex;align-items:center;gap:.5rem;font-size:12.5px}
        .jdau-entry__line strong{color:var(--teal-ink)}
        .jdau-entry__action{color:var(--muted)}
        .jdau-entry__detail{display:block;font-size:12px;color:var(--teal-ink);margin-top:.2rem;background:var(--surface-2);padding:.4rem .6rem;border-radius:6px;display:inline-block}
        .jdau-entry__time{font-size:10.5px;color:var(--muted);flex-shrink:0;padding-top:.3rem}
      `}</style>
    </div>
  );
}
window.AuditLog = AuditLog;
