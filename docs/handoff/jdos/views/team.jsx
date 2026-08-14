function Team({ go }){
  const { state, actions, role, computeLeaveBalance, hasFeature } = useJDOS();
  const [tab,setTab] = useState("overview");
  const [editingAM,setEditingAM] = useState(null);
  const [editingProd,setEditingProd] = useState(null);
  const canEdit = role.canEditTeam;
  const canManage = role.canManageHR;
  const me = role.employeeName || role.person || role.label;

  function saveAM(){ if(editingAM.id) actions.updateTeamMember("accountManagers",editingAM.id,editingAM); else actions.addTeamMember("accountManagers",editingAM); setEditingAM(null); }
  function saveProd(){ if(editingProd.id) actions.updateTeamMember("production",editingProd.id,editingProd); else actions.addTeamMember("production",editingProd); setEditingProd(null); }

  const allAMs = state.team.accountManagers;
  const allProd = state.team.production;
  const headcount = allAMs.length + allProd.length;
  const totalCapacity = allAMs.reduce((a,am)=>a+am.capacity,0);
  const totalClients = allAMs.reduce((a,am)=>a+am.clients,0);
  const utilization = totalCapacity>0 ? Math.round((totalClients/totalCapacity)*100) : 0;
  const openTasks = state.tasks.filter(t=>t.status!=="Done").length;
  const today = new Date().toISOString().slice(0,10);
  const onLeaveNow = state.leaveRequests.filter(l=>l.status==="Approved" && l.startDate<=today && l.endDate>=today);
  const upcomingLeave = state.leaveRequests.filter(l=>l.status==="Approved" && l.startDate>today).sort((a,b)=>a.startDate.localeCompare(b.startDate)).slice(0,5);
  const complianceGaps = allProd.filter(p=>p.jibble!=="compliant").length;
  const remoteCount = state.employees.filter(e=>e.workMode==="Remote").length;
  const hybridCount = state.employees.filter(e=>e.workMode==="Hybrid").length;

  return (
    <div>
      <TopBar title="Team & Capacity" sub="Operations · HR · Remote/Hybrid Workforce" go={go}/>

      <div className="jdteam-kpis">
        <div className="card jdteam-kpi"><span className="eyebrow">Headcount</span><div className="jdteam-kpi__val">{headcount}</div></div>
        <div className="card jdteam-kpi"><span className="eyebrow">AM Utilization</span><div className="jdteam-kpi__val" style={{color:utilization>=90?"var(--heart)":"var(--teal-ink)"}}>{utilization}%</div></div>
        <div className="card jdteam-kpi"><span className="eyebrow">Remote / Hybrid</span><div className="jdteam-kpi__val">{remoteCount}/{hybridCount}</div></div>
        <div className="card jdteam-kpi"><span className="eyebrow">On Leave Today</span><div className="jdteam-kpi__val">{onLeaveNow.length}</div></div>
        <div className="card jdteam-kpi"><span className="eyebrow">Compliance Gaps</span><div className="jdteam-kpi__val" style={{color:complianceGaps>0?"var(--heart)":"var(--teal-ink)"}}>{complianceGaps}</div></div>
      </div>

      <div className="jdr-tabs">
        <button className={tab==="overview"?"on":""} onClick={()=>setTab("overview")}>Overview</button>
        {hasFeature(role,"team","am") && <button className={tab==="am"?"on":""} onClick={()=>setTab("am")}>{jdT("accountManager","Account Manager")}s</button>}
        {hasFeature(role,"team","prod") && <button className={tab==="prod"?"on":""} onClick={()=>setTab("prod")}>Production</button>}
        {hasFeature(role,"team","schedule") && <button className={tab==="schedule"?"on":""} onClick={()=>setTab("schedule")}>Remote/Hybrid Schedule</button>}
        {hasFeature(role,"team","leave") && <button className={tab==="leave"?"on":""} onClick={()=>setTab("leave")}>Leave</button>}
        {hasFeature(role,"team","goals") && <button className={tab==="goals"?"on":""} onClick={()=>setTab("goals")}>Goals & PIP</button>}
        {hasFeature(role,"team","appraisals") && <button className={tab==="appraisals"?"on":""} onClick={()=>setTab("appraisals")}>Appraisals</button>}
        {hasFeature(role,"team","recognition") && <button className={tab==="recognition"?"on":""} onClick={()=>setTab("recognition")}>Recognition</button>}
        {canManage && hasFeature(role,"team","employees") && <button className={tab==="employees"?"on":""} onClick={()=>setTab("employees")}>Employee Records</button>}
        {canManage && hasFeature(role,"team","assets") && <button className={tab==="assets"?"on":""} onClick={()=>setTab("assets")}>Assets</button>}
        {canManage && hasFeature(role,"team","talent") && <button className={tab==="talent"?"on":""} onClick={()=>setTab("talent")}>Talent Pool</button>}
        {canManage && hasFeature(role,"team","onboarding") && <button className={tab==="onboarding"?"on":""} onClick={()=>setTab("onboarding")}>Onboarding</button>}
        {canManage && hasFeature(role,"team","payslips") && <button className={tab==="payslips"?"on":""} onClick={()=>setTab("payslips")}>Payslips</button>}
        {hasFeature(role,"team","checklist") && <button className={tab==="checklist"?"on":""} onClick={()=>setTab("checklist")}>HOO Checklist</button>}
      </div>

      {tab==="overview" && (
        <div className="jdf-grid" style={{gridTemplateColumns:"1.3fr 1fr"}}>
          <div className="card">
            <span className="eyebrow">Workload Distribution — Whole Team</span>
            <div style={{marginTop:"1rem",display:"flex",flexDirection:"column",gap:".7rem"}}>
              {allAMs.map(am=>{
                const pct = Math.round((am.clients/am.capacity)*100);
                return (
                  <div key={am.name} className="jdteam-bar-row">
                    <Avatar name={am.name} size="sm"/><span style={{width:90}}>{am.name}</span>
                    <div className="jdt-am__bar" style={{flex:1}}><div style={{width:Math.min(100,pct)+"%",background:pct>=90?"var(--heart)":"var(--teal)"}}/></div>
                    <span className="mono" style={{color:"var(--muted)",width:60,textAlign:"right"}}>{am.clients}/{am.capacity}</span>
                  </div>
                );
              })}
              {allProd.map(p=>{
                const pct = Math.min(100,Math.round((p.currentLoad/10)*100));
                return (
                  <div key={p.name} className="jdteam-bar-row">
                    <Avatar name={p.name} size="sm"/><span style={{width:90}}>{p.name}</span>
                    <div className="jdt-am__bar" style={{flex:1}}><div style={{width:pct+"%",background:p.risk==="high"?"var(--heart)":p.risk==="watch"?"var(--amber)":"var(--teal)"}}/></div>
                    <span className="mono" style={{color:"var(--muted)",width:60,textAlign:"right"}}>{p.currentLoad} active</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="card">
            <span className="eyebrow">Upcoming Leave</span>
            <div style={{marginTop:".8rem",display:"flex",flexDirection:"column",gap:".5rem"}}>
              {upcomingLeave.map(l=>(
                <div key={l.id} style={{display:"flex",justifyContent:"space-between",fontSize:12.5,padding:".4rem 0",borderBottom:"1px solid var(--border)"}}>
                  <span><Avatar name={l.employee} size="sm"/>&nbsp;{l.employee}</span>
                  <span className="mono" style={{color:"var(--muted)"}}>{l.startDate} → {l.endDate}</span>
                </div>
              ))}
              {upcomingLeave.length===0 && <div className="jd-empty-state">No upcoming approved leave.</div>}
            </div>
          </div>
          <PulseCard me={me}/>
        </div>
      )}

      {tab==="am" && (
        <div className="jdt-section">
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:".9rem"}}>
            {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditingAM({name:"",clients:0,capacity:5,load:[]})}>+ Add AM</button>}
          </div>
          <div className="jdt-am-grid">
            {allAMs.map(am=>{
              const pct = Math.round((am.clients/am.capacity)*100);
              const tight = pct>=90;
              const bal = computeLeaveBalance(am.name, state.employees.find(e=>e.name===am.name)?.startDate);
              return (
                <div key={am.id||am.name} className="card jdt-am">
                  <div className="jdt-am__head">
                    <Avatar name={am.name}/>
                    <div><strong>{am.name}</strong><div className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>{am.clients} / {am.capacity} CLIENTS</div></div>
                    <span className={"pill "+(tight?"pill--amber":"pill--green")} style={{marginLeft:"auto"}}>{tight?"Near capacity":`${am.capacity-am.clients} open`}</span>
                  </div>
                  <div className="jdt-am__bar"><div style={{width:pct+"%",background:tight?"var(--amber)":"var(--teal)"}}/></div>
                  <div className="jdt-am__clients">
                    {(am.load||[]).map(cid=>{
                      const c = state.clients.find(x=>x.id===cid || x.name===cid);
                      return c ? <button key={cid} className="jdt-am__chip" onClick={()=>go("clients",{clientId:c.id})}><span className={"dot dot--"+c.health}/>{c.name}</button> : null;
                    })}
                  </div>
                  {bal && <div className="mono" style={{fontSize:10.5,color:"var(--muted)",marginTop:".7rem"}}>Leave balance: <strong style={{color:"var(--teal-ink)"}}>{bal.balance}d</strong></div>}
                  {canEdit && <button className="btn btn--ghost btn--sm" style={{marginTop:".7rem"}} onClick={()=>setEditingAM({...am})}>Edit</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab==="prod" && (
        <div className="jdt-section">
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:".9rem"}}>
            {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditingProd({name:"",role:"",payType:"fixed-salary",risk:"low",currentLoad:0,jibble:"compliant",clickup:"90%"})}>+ Add member</button>}
          </div>
          <div className="jdt-table">
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr 1.1fr .8fr .8fr 1fr .7fr .7fr"}}>
              <span>Name</span><span>Role</span><span>Pay Type</span><span>Load</span><span>Pay Risk</span><span>Jibble</span><span>ClickUp</span>{canEdit && <span>Actions</span>}
            </div>
            {allProd.map(p=>(
              <div key={p.id||p.name} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr 1.1fr .8fr .8fr 1fr .7fr .7fr"}}>
                <span className="jdt-name"><Avatar name={p.name} size="sm"/>&nbsp;{p.name}</span>
                <span>{p.role}</span>
                <span><span className={"pill "+(p.payType==="fixed-salary"?"pill--green":"pill--amber")}>{p.payType==="fixed-salary"?"Fixed salary":"Per-deliverable"}</span></span>
                <span className="mono">{p.currentLoad} active</span>
                <span><span className={"pill "+(p.risk==="low"?"pill--green":p.risk==="watch"?"pill--amber":"pill--red")}>{p.risk}</span></span>
                <span><span className={"dot dot--"+(p.jibble==="compliant"?"green":p.jibble==="gaps"?"amber":"red")}/> {p.jibble}</span>
                <span className="mono">{p.clickup}</span>
                {canEdit && <span style={{gap:".3rem"}}>
                  <button className="jdc-iconbtn" onClick={()=>setEditingProd({...p})}>✎</button>
                  <button className="jdc-iconbtn" onClick={()=>{ if(confirm(`Remove ${p.name}?`)) actions.deleteTeamMember("production",p.id); }}>✕</button>
                </span>}
              </div>
            ))}
          </div>
          <p style={{color:"var(--muted)",fontSize:12,marginTop:".7rem"}}>Per-deliverable staff carrying high load with compliance gaps represent pay-structure risk — flagged in amber/red above.</p>
        </div>
      )}

      {tab==="schedule" && <ScheduleTab/>}
      {tab==="leave" && <LeaveTab me={me} canManage={canManage}/>}
      {tab==="goals" && <GoalsTab/>}
      {tab==="appraisals" && <AppraisalsTab me={me} canManage={canManage}/>}
      {tab==="recognition" && <RecognitionTab/>}
      {tab==="employees" && canManage && <EmployeesTab/>}
      {tab==="assets" && canManage && <AssetsTab/>}
      {tab==="talent" && canManage && <TalentPoolTab/>}
      {tab==="onboarding" && canManage && <OnboardingTab/>}
      {tab==="payslips" && canManage && <PayslipsTab/>}

      {tab==="checklist" && <HOOChecklistTab/>}

      {editingAM && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingAM(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{(editingAM.id?"Edit ":"New ")+jdT("accountManager","Account Manager").toLowerCase()}</span>
              <div className="jdc-form-grid">
                <label>Name<input value={editingAM.name} onChange={e=>setEditingAM({...editingAM,name:e.target.value})}/></label>
                <label>Current clients<input type="number" value={editingAM.clients} onChange={e=>setEditingAM({...editingAM,clients:Number(e.target.value)})}/></label>
                <label>Capacity<input type="number" value={editingAM.capacity} onChange={e=>setEditingAM({...editingAM,capacity:Number(e.target.value)})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editingAM.name} onClick={saveAM}>{editingAM.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditingAM(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingProd && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingProd(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editingProd.id?"Edit team member":"New team member"}</span>
              <div className="jdc-form-grid">
                <label>Name<input value={editingProd.name} onChange={e=>setEditingProd({...editingProd,name:e.target.value})}/></label>
                <label>Role<input value={editingProd.role} onChange={e=>setEditingProd({...editingProd,role:e.target.value})}/></label>
                <label>Pay type
                  <select value={editingProd.payType} onChange={e=>setEditingProd({...editingProd,payType:e.target.value})}>
                    <option value="fixed-salary">Fixed salary</option>
                    <option value="per-deliverable">Per-deliverable</option>
                  </select>
                </label>
                <label>Risk
                  <select value={editingProd.risk} onChange={e=>setEditingProd({...editingProd,risk:e.target.value})}>
                    <option value="low">Low</option><option value="watch">Watch</option><option value="high">High</option>
                  </select>
                </label>
                <label>Current load<input type="number" value={editingProd.currentLoad} onChange={e=>setEditingProd({...editingProd,currentLoad:Number(e.target.value)})}/></label>
                <label>Jibble status
                  <select value={editingProd.jibble} onChange={e=>setEditingProd({...editingProd,jibble:e.target.value})}>
                    <option value="compliant">Compliant</option><option value="gaps">Gaps</option><option value="non-compliant">Non-compliant</option>
                  </select>
                </label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editingProd.name} onClick={saveProd}>{editingProd.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditingProd(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdteam-kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:1rem;margin-bottom:1.4rem}
        .jdteam-kpi__val{font-family:var(--font-display);font-size:26px;font-weight:700;color:var(--teal-ink);margin-top:.4rem}
        .jdteam-bar-row{display:flex;align-items:center;gap:.6rem;font-size:12px}
        .jdt-section{margin-bottom:2rem}
        .jdt-am-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdt-am__head{display:flex;align-items:center;gap:.7rem}
        .jdt-am__bar{height:6px;background:var(--surface-3);border-radius:3px;overflow:hidden;margin-top:.9rem}
        .jdt-am__bar div{height:100%;border-radius:3px}
        .jdt-am__clients{display:flex;flex-direction:column;gap:.35rem;margin-top:.9rem}
        .jdt-am__chip{display:flex;align-items:center;gap:.5rem;padding:.4rem .6rem;border:1px solid var(--border);border-radius:6px;font-size:12px;text-align:left}
        .jdt-am__chip:hover{border-color:var(--teal);background:var(--surface-2)}
        .jdt-checklist{display:flex;flex-direction:column;gap:.5rem}
        .jdt-checklist__item{display:flex;align-items:center;gap:.8rem;padding:.6rem .3rem;text-align:left;font-size:13.5px;border-radius:6px}
        .jdt-checklist__item:hover{background:var(--surface-2)}
        .jdt-checklist__box{width:20px;height:20px;border-radius:5px;border:1.5px solid var(--border-strong);display:grid;place-items:center;flex-shrink:0;font-size:12px;color:var(--snow)}
        .jdt-checklist__box.checked{background:var(--green);border-color:var(--green)}
        .jdt-checklist__foot{margin-top:.6rem;padding-top:.8rem;border-top:1px dashed var(--border);font-size:10.5px;letter-spacing:.14em;color:var(--muted)}
        @media(max-width:1100px){.jdteam-kpis{grid-template-columns:repeat(3,1fr)}}
        @media(max-width:1000px){.jdt-am-grid{grid-template-columns:1fr}}
        @media(max-width:700px){.jdteam-kpis{grid-template-columns:1fr 1fr}}
      `}</style>
    </div>
  );
}
window.Team = Team;

/* ── Remote/Hybrid Schedule — weekly in-office/remote pattern + timezone/location for async ops ── */
const WEEK_DAYS = ["Mon","Tue","Wed","Thu","Fri"];
function ScheduleTab(){
  const { state, actions } = useJDOS();
  const [schedules,setSchedules] = useState(()=>{
    try{ return JSON.parse(localStorage.getItem("jdos_schedules")||"null") || {}; }catch{ return {}; }
  });
  function defaultPattern(mode){
    if(mode==="Office") return WEEK_DAYS.map(()=>"office");
    if(mode==="Remote") return WEEK_DAYS.map(()=>"remote");
    return ["office","remote","office","remote","office"]; // hybrid default
  }
  function setDay(empId,dayIdx,mode,val){
    setSchedules(s=>{
      const cur = s[empId] || defaultPattern(mode);
      const next = [...cur]; next[dayIdx]=val;
      const merged = {...s,[empId]:next};
      try{ localStorage.setItem("jdos_schedules",JSON.stringify(merged)); }catch{}
      return merged;
    });
  }
  const timezoneGroups = {};
  state.employees.forEach(e=>{ (timezoneGroups[e.timezone||"Unspecified"]=timezoneGroups[e.timezone||"Unspecified"]||[]).push(e); });

  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Distributed Team — Timezone Coverage</span>
        <div className="jdsch-tz-grid">
          {Object.entries(timezoneGroups).map(([tz,emps])=>(
            <div key={tz} className="jdsch-tz">
              <span className="mono">{tz}</span>
              <div className="jdsch-tz__people">{emps.map(e=><Avatar key={e.id} name={e.name} size="sm"/>)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <span className="eyebrow">This Week's Work Location Pattern</span>
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Click a cell to toggle Office / Remote for that day — helps Ops plan in-person syncs and equipment needs.</p>
        <div className="jdsch-table" style={{marginTop:"1rem"}}>
          <div className="jdsch-row jdsch-row--head">
            <span>Employee</span>
            {WEEK_DAYS.map(d=><span key={d} className="mono">{d}</span>)}
            <span>Mode</span><span>Location</span>
          </div>
          {state.employees.map(e=>{
            const pattern = schedules[e.id] || defaultPattern(e.workMode);
            return (
              <div key={e.id} className="jdsch-row">
                <span><Avatar name={e.name} size="sm"/>&nbsp;{e.name}</span>
                {pattern.map((v,i)=>(
                  <button key={i} className={"jdsch-cell jdsch-cell--"+v} onClick={()=>setDay(e.id,i,e.workMode,v==="office"?"remote":"office")}>{v==="office"?"IN":"WFH"}</button>
                ))}
                <span><span className="pill pill--gray">{e.workMode||"—"}</span></span>
                <span className="mono" style={{color:"var(--muted)"}}>{e.location||"—"}</span>
              </div>
            );
          })}
        </div>
      </div>
      <style>{`
        .jdsch-tz-grid{display:flex;gap:1rem;flex-wrap:wrap;margin-top:.8rem}
        .jdsch-tz{background:var(--surface-2);border-radius:8px;padding:.7rem 1rem;display:flex;flex-direction:column;gap:.5rem}
        .jdsch-tz .mono{font-size:10.5px;color:var(--teal-ink);font-weight:600}
        .jdsch-tz__people{display:flex;gap:.3rem}
        .jdsch-table{overflow-x:auto}
        .jdsch-row{display:grid;grid-template-columns:1.4fr repeat(5,44px) .8fr 1fr;gap:.5rem;align-items:center;padding:.5rem .3rem;border-bottom:1px solid var(--border);font-size:12.5px}
        .jdsch-row--head{font-family:var(--font-mono);font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
        .jdsch-cell{padding:.3rem;border-radius:6px;font-family:var(--font-mono);font-size:9.5px;font-weight:700;text-align:center}
        .jdsch-cell--office{background:color-mix(in oklab,var(--teal) 15%,var(--surface-2));color:var(--teal)}
        .jdsch-cell--remote{background:color-mix(in oklab,var(--orange) 12%,var(--surface-2));color:var(--orange-deep)}
        @media(max-width:900px){.jdsch-row{grid-template-columns:1.2fr repeat(5,32px) .6fr}.jdsch-row span:last-child{display:none}}
      `}</style>
    </div>
  );
}
window.ScheduleTab = ScheduleTab;

/* ── HOO Checklist — categorized, weekly recurring, with completion history ── */
function HOOChecklistTab(){
  const { state, actions } = useJDOS();
  const [newItem,setNewItem] = useState({category:"Compliance",item:""});
  const categories = ["Compliance","Team","Client","Finance"];
  const grouped = {};
  state.team.hooChecklist.forEach((it,i)=>{ (grouped[it.category||"Other"]=grouped[it.category||"Other"]||[]).push({...it,idx:i}); });
  const total = state.team.hooChecklist.length;
  const done = state.team.hooChecklist.filter(i=>i.done).length;
  const pct = total>0 ? Math.round((done/total)*100) : 0;
  const history = state.checklistHistory||[];

  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
          <div>
            <span className="eyebrow">This Week's Operations Checklist</span>
            <div style={{fontFamily:"var(--font-display)",fontSize:24,color:"var(--teal-ink)",marginTop:".3rem"}}>{pct}% complete <span style={{fontSize:13,color:"var(--muted)",fontFamily:"var(--font-body)"}}>({done}/{total})</span></div>
          </div>
          <button className="btn btn--primary btn--sm" onClick={()=>{ if(confirm("Reset checklist for a new week? This logs current completion to history.")) actions.resetWeeklyChecklist(); }}>↻ Start New Week</button>
        </div>
      </div>

      {categories.map(cat=>{
        const items = grouped[cat]||[];
        if(items.length===0) return null;
        const catDone = items.filter(i=>i.done).length;
        return (
          <Disclosure key={cat} defaultOpen summary={<span className="jdhoo-cat-label">{cat} <span className="mono">({catDone}/{items.length})</span></span>}>
            <div style={{display:"flex",flexDirection:"column",gap:".2rem"}}>
              {items.map(it=>(
                <div key={it.idx} className="jdt-checklist__item" style={{display:"flex",alignItems:"center",gap:".7rem"}}>
                  <button className={"jdt-checklist__box"+(it.done?" checked":"")} onClick={()=>actions.toggleChecklist(it.idx)}>{it.done?"✓":""}</button>
                  <span style={{fontSize:13,textDecoration:it.done?"line-through":"none",opacity:it.done?.55:1,flex:1}}>{it.item}</span>
                  <button className="jdc-iconbtn" onClick={()=>actions.removeChecklistItem(it.idx)}>✕</button>
                </div>
              ))}
            </div>
          </Disclosure>
        );
      })}

      <div className="card" style={{marginTop:"1rem"}}>
        <span className="eyebrow">Add Checklist Item</span>
        <div style={{display:"flex",gap:".5rem",marginTop:".7rem"}}>
          <select value={newItem.category} onChange={e=>setNewItem({...newItem,category:e.target.value})} style={{padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}>
            {categories.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="New checklist item…" value={newItem.item} onChange={e=>setNewItem({...newItem,item:e.target.value})}
            style={{flex:1,padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
          <button className="btn btn--ghost btn--sm" disabled={!newItem.item} onClick={()=>{actions.addChecklistItem(newItem.category,newItem.item);setNewItem({...newItem,item:""});}}>+ Add</button>
        </div>
      </div>

      {history.length>0 && (
        <div className="card" style={{marginTop:"1rem"}}>
          <span className="eyebrow">Weekly Completion History</span>
          <div className="jdhoo-history">
            {history.slice().reverse().map((h,i)=>(
              <div key={i} className="jdhoo-history__row">
                <span className="mono">{h.weekOf}</span>
                <div className="jdhoo-history__bar"><div style={{width:h.pct+"%",background:h.pct>=80?"var(--green)":h.pct>=50?"var(--amber)":"var(--heart)"}}/></div>
                <span className="mono">{h.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <style>{`
        .jdhoo-cat-label{font-size:13px;font-weight:600;color:var(--teal-ink)}
        .jdhoo-cat-label .mono{color:var(--muted);font-weight:400;font-size:11px}
        .jdhoo-history{display:flex;flex-direction:column;gap:.4rem;margin-top:.8rem}
        .jdhoo-history__row{display:grid;grid-template-columns:90px 1fr 40px;gap:.7rem;align-items:center;font-size:11.5px}
        .jdhoo-history__row .mono{color:var(--muted)}
        .jdhoo-history__bar{height:6px;background:var(--surface-3);border-radius:3px;overflow:hidden}
        .jdhoo-history__bar div{height:100%;border-radius:3px}
      `}</style>
    </div>
  );
}
window.HOOChecklistTab = HOOChecklistTab;

/* ── Employee Pulse — internal monthly satisfaction rating, mirrors client 5-star pattern ── */
function PulseCard({ me }){
  const { state, actions } = useJDOS();
  const [stars,setStars] = useState(0);
  const [comment,setComment] = useState("");
  const thisMonth = new Date().toISOString().slice(0,7);
  const mine = state.employeePulse.find(p=>p.employee===me && p.month===thisMonth);
  const teamAvg = state.employeePulse.length>0 ? (state.employeePulse.reduce((a,p)=>a+p.stars,0)/state.employeePulse.length).toFixed(1) : null;

  return (
    <div className="card">
      <span className="eyebrow">Team Pulse — How's work going?</span>
      {teamAvg && <div className="mono" style={{fontSize:10.5,color:"var(--muted)",marginTop:".3rem"}}>Team average this period: {teamAvg}★</div>}
      {mine ? (
        <div style={{marginTop:".8rem"}}>
          <StarRating value={mine.stars} readOnly/>
          <span className="mono" style={{color:"var(--green)",fontSize:11,display:"block",marginTop:".4rem"}}>✓ Submitted for {thisMonth}</span>
        </div>
      ) : (
        <div style={{marginTop:".8rem"}}>
          <StarRating value={stars} onRate={setStars}/>
          <textarea placeholder="Anything on your mind? (optional, private)" value={comment} onChange={e=>setComment(e.target.value)}
            style={{width:"100%",marginTop:".6rem",padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12,resize:"vertical",minHeight:40}}/>
          <button className="btn btn--primary btn--sm" style={{marginTop:".6rem"}} disabled={!stars} onClick={()=>actions.addEmployeePulse(me,stars,comment)}>Submit</button>
        </div>
      )}
    </div>
  );
}
window.PulseCard = PulseCard;
