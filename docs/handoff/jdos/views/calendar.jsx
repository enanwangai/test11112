function Calendar({ go }){
  const { calendarEvents, role } = useJDOS();
  const [selectedDate,setSelectedDate] = useState(null);
  const today = new Date();
  const [viewMonth,setViewMonth] = useState(new Date(today.getFullYear(),today.getMonth(),1));

  const events = role.ownOnly ? calendarEvents.filter(e=>true) : calendarEvents; // AM sees all deadlines but mostly relevant to their own via content/clients already scoped elsewhere; keep visible for context

  const y = viewMonth.getFullYear(), m = viewMonth.getMonth();
  const firstDow = new Date(y,m,1).getDay();
  const daysInMonth = new Date(y,m+1,0).getDate();
  const cells = [];
  for(let i=0;i<firstDow;i++) cells.push(null);
  for(let d=1;d<=daysInMonth;d++) cells.push(d);

  const eventsByDate = {};
  events.forEach(e=>{ (eventsByDate[e.date]=eventsByDate[e.date]||[]).push(e); });

  function dateStr(d){ return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`; }
  const selectedEvents = selectedDate ? (eventsByDate[selectedDate]||[]) : [];

  const upcoming = events.filter(e=>e.date>=dateStr(today.getDate())||e.date>=new Date().toISOString().slice(0,10)).slice(0,8);

  return (
    <div>
      <TopBar title="Calendar" sub="Renewals · Content deadlines · Contract renewals" go={go}/>
      <div className="jdcal-grid">
        <div className="card">
          <div className="jdcal-nav">
            <button className="btn btn--ghost btn--sm" onClick={()=>setViewMonth(new Date(y,m-1,1))}>← Prev</button>
            <strong>{viewMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</strong>
            <button className="btn btn--ghost btn--sm" onClick={()=>setViewMonth(new Date(y,m+1,1))}>Next →</button>
          </div>
          <div className="jdcal-dow">{["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=><span key={d}>{d}</span>)}</div>
          <div className="jdcal-cells">
            {cells.map((d,i)=>{
              if(!d) return <div key={i} className="jdcal-cell jdcal-cell--empty"/>;
              const ds = dateStr(d);
              const evts = eventsByDate[ds]||[];
              return (
                <button key={i} className={"jdcal-cell"+(selectedDate===ds?" selected":"")} onClick={()=>setSelectedDate(ds===selectedDate?null:ds)}>
                  <span>{d}</span>
                  {evts.length>0 && <div className="jdcal-dots">{evts.slice(0,3).map((e,j)=><span key={j} className={"dot dot--"+e.severity}/>)}</div>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">{selectedDate ? selectedDate : "Upcoming Events"}</span>
          <div className="jdcal-events">
            {(selectedDate?selectedEvents:upcoming).map((e,i)=>(
              <button key={i} className="jdcal-event" onClick={()=>go(e.link,e.params)}>
                <span className={"dot dot--"+e.severity}/>
                <span>{e.label}</span>
                <span className="mono" style={{marginLeft:"auto",color:"var(--muted)",fontSize:10.5}}>{e.date}</span>
              </button>
            ))}
            {(selectedDate?selectedEvents:upcoming).length===0 && <div className="jd-empty-state">No events.</div>}
          </div>
        </div>
      </div>
      <style>{`
        .jdcal-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:1rem}
        .jdcal-nav{display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem}
        .jdcal-nav strong{font-family:var(--font-display);font-size:15px}
        .jdcal-dow{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:10.5px;color:var(--muted);font-family:var(--font-mono);margin-bottom:.4rem}
        .jdcal-cells{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
        .jdcal-cell{aspect-ratio:1;border:1px solid var(--border);border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;font-size:12px;color:var(--teal-ink);background:var(--surface)}
        .jdcal-cell--empty{border:none;background:transparent}
        .jdcal-cell:hover{border-color:var(--teal)}
        .jdcal-cell.selected{background:var(--teal);color:var(--snow);border-color:var(--teal)}
        .jdcal-dots{display:flex;gap:2px}
        .jdcal-events{margin-top:.8rem;display:flex;flex-direction:column;gap:.4rem;max-height:420px;overflow-y:auto}
        .jdcal-event{display:flex;align-items:center;gap:.6rem;text-align:left;font-size:12.5px;padding:.5rem;border-radius:6px}
        .jdcal-event:hover{background:var(--surface-2)}
        @media(max-width:900px){.jdcal-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
window.Calendar = Calendar;
