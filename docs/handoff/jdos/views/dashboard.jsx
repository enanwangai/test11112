function fmtKES(n){
  if(n>=1_000_000) return "KES "+(n/1_000_000).toFixed(2).replace(/\.00$/,"")+"M";
  if(n>=1_000) return "KES "+(n/1_000).toFixed(0)+"K";
  return "KES "+n;
}

function Dashboard({ go }){
  const { state, role, roleKey } = useJDOS();
  const isAM = role.ownOnly;

  if(role.isProduction) return <ProductionDashboard go={go}/>;
  if(isAM) return <AMDashboard go={go}/>;
  if(roleKey==="ops") return <OpsDashboard go={go}/>;
  return <DirectorDashboard go={go}/>;
}

/* ── Content Garage (production) landing — "My Work": assigned content, tasks, brand assets ── */
function ProductionDashboard({ go }){
  const { state, role } = useJDOS();
  const me = role.person;
  const myContent = state.content.filter(c=>c.owner===me);
  const active = myContent.filter(c=>!["Published"].includes(c.stage));
  const overdue = active.filter(c=>c.deadline && c.deadline<new Date().toISOString().slice(0,10));
  const myTasks = state.tasks.filter(t=>t.assignee===me && t.status!=="Done");
  const myOverdueTasks = myTasks.filter(t=>t.dueDate && t.dueDate<new Date().toISOString().slice(0,10));
  const myClientNames = [...new Set(myContent.map(c=>c.client))];
  const myClients = state.clients.filter(c=>myClientNames.includes(c.name));

  return (
    <div>
      <TopBar title="My Work" sub={`${role.label} — Content Garage`} go={go}/>
      <div className="jdtk-stats" style={{marginBottom:"1.2rem"}}>
        <div><strong>{active.length}</strong><span>Content items in flight</span></div>
        <div><strong style={{color:overdue.length>0?"var(--heart)":"var(--teal-ink)"}}>{overdue.length}</strong><span>Overdue content</span></div>
        <div><strong>{myTasks.length}</strong><span>Open tasks</span></div>
        <div><strong style={{color:myOverdueTasks.length>0?"var(--heart)":"var(--teal-ink)"}}>{myOverdueTasks.length}</strong><span>Overdue tasks</span></div>
      </div>

      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">My Content Pipeline</span>
        <div className="jdt-table" style={{marginTop:".8rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.6fr 1fr 1fr 1fr"}}><span>Title</span><span>Client</span><span>Stage</span><span>Due</span></div>
          {active.map(c=>(
            <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("content")}>
              <span style={{fontWeight:600,color:"var(--teal-ink)"}}>{c.title}</span>
              <span>{c.client}</span>
              <span><span className="pill pill--gray">{c.stage}</span></span>
              <span className="mono" style={{color:c.deadline&&c.deadline<new Date().toISOString().slice(0,10)?"var(--heart)":"var(--muted)"}}>{c.deadline||"—"}</span>
            </div>
          ))}
          {active.length===0 && <div className="jd-empty-state">Nothing assigned right now.</div>}
        </div>
      </div>

      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">My Tasks</span>
        <div className="jdt-table" style={{marginTop:".8rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.8fr 1fr 1fr"}}><span>Task</span><span>Status</span><span>Due</span></div>
          {myTasks.map(t=>(
            <div key={t.id} className="jdt-row" style={{gridTemplateColumns:"1.8fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("tasks")}>
              <span style={{fontWeight:600,color:"var(--teal-ink)"}}>{t.title}</span>
              <span><span className="pill pill--gray">{t.status}</span></span>
              <span className="mono" style={{color:t.dueDate&&t.dueDate<new Date().toISOString().slice(0,10)?"var(--heart)":"var(--muted)"}}>{t.dueDate||"—"}</span>
            </div>
          ))}
          {myTasks.length===0 && <div className="jd-empty-state">No open tasks.</div>}
        </div>
      </div>

      <div className="card">
        <span className="eyebrow">Client Brand Assets (read-only)</span>
        <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".3rem"}}>Reference material for the clients you're producing content for.</p>
        <div style={{marginTop:".8rem",display:"flex",flexDirection:"column",gap:"1rem"}}>
          {myClients.map(c=>{
            const assets = state.clientAssets[c.id]||[];
            if(assets.length===0) return null;
            return (
              <div key={c.id}>
                <span className="mono" style={{fontSize:10.5,color:"var(--orange)",letterSpacing:".08em"}}>{c.name.toUpperCase()}</span>
                <div className="jdba-grid" style={{marginTop:".5rem"}}>
                  {assets.map(a=>(
                    <div key={a.id} className="jdba-item">
                      {a.isImage ? <img src={a.dataUrl} alt={a.name}/> : <div className="jdba-item__file">📄</div>}
                      <span>{a.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {myClients.every(c=>(state.clientAssets[c.id]||[]).length===0) && <div className="jd-empty-state">No brand assets on file for your clients yet.</div>}
        </div>
      </div>
      <style>{`
        .jdba-grid{display:flex;flex-wrap:wrap;gap:.6rem}
        .jdba-item{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-size:10px;background:var(--surface-2);padding:.5rem;border-radius:6px;width:84px;text-align:center}
        .jdba-item img{width:100%;height:52px;object-fit:cover;border-radius:4px}
        .jdba-item__file{width:100%;height:52px;display:grid;place-items:center;font-size:20px}
      `}</style>
    </div>
  );
}

/* ── Account Manager landing — client-focused, with own tasks/requests surfaced ── */
function AMDashboard({ go }){
  const { state, role } = useJDOS();
  const myClients = state.clients.filter(c=>c.am===role.person);
  const atRiskClients = myClients.filter(c=>c.health!=="green");
  const myTasks = state.tasks.filter(t=>t.assignee===role.person && t.status!=="Done");
  const myRequests = state.serviceRequests.filter(r=>myClients.some(c=>c.id===r.clientId) && r.status!=="Resolved");
  const myOverdueTasks = myTasks.filter(t=>t.dueDate && t.dueDate<new Date().toISOString().slice(0,10));
  const myPayslips = state.payslipLog.filter(p=>p.employee===role.person);
  const myEmp = state.employees.find(e=>e.name===role.person);
  return (
    <div>
      <TopBar title="My Command Centre" sub={`Your book of ${myClients.length} clients`} go={go}/>

      {myPayslips.length>0 && (
        <div className="card" style={{marginBottom:"1rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">My Payslips</span>
            {myEmp && <button className="btn btn--ghost btn--sm" onClick={()=>window.exportP9(myEmp,state.payslipLog)}>Export my P9 (annual)</button>}
          </div>
          <div className="jdt-table" style={{marginTop:".7rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 1fr 1fr .8fr .7fr"}}><span>Month</span><span>Gross</span><span>Net</span><span>Status</span><span>Actions</span></div>
            {myPayslips.slice().reverse().map(p=>(
              <div key={p.id} className="jdt-row" style={{gridTemplateColumns:"1fr 1fr 1fr .8fr .7fr"}}>
                <span className="mono">{p.month}</span><span className="mono">{fmtKES(p.gross)}</span><span className="mono">{fmtKES(p.net)}</span>
                <span><span className={"pill "+(p.status==="Paid"?"pill--green":"pill--amber")}>{p.status}</span></span>
                <span><button className="jdc-iconbtn" title="Download payslip" onClick={()=>window.downloadPayslip(p,myEmp)}>⬇</button></span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="jdd-kpis">
        <div className="card jdd-kpi"><span className="eyebrow">My Clients</span><div className="jdd-kpi__val">{myClients.length}</div></div>
        <div className="card jdd-kpi"><span className="eyebrow">Need Attention</span><div className="jdd-kpi__val" style={{color:atRiskClients.length>0?"var(--heart)":"var(--teal-ink)"}}>{atRiskClients.length}</div></div>
        <div className="card jdd-kpi"><span className="eyebrow">My Open Tasks</span><div className="jdd-kpi__val" style={{color:myOverdueTasks.length>0?"var(--heart)":"var(--teal-ink)"}}>{myTasks.length}</div></div>
        <div className="card jdd-kpi"><span className="eyebrow">Open Client Requests</span><div className="jdd-kpi__val" style={{color:myRequests.length>0?"var(--orange)":"var(--teal-ink)"}}>{myRequests.length}</div></div>
      </div>

      <div className="jdd-grid" style={{gridTemplateColumns:"1fr 1fr 1fr"}}>
        <div className="card jdd-clients">
          <span className="eyebrow">My Clients Needing Attention</span>
          <div className="jdd-clients__list" style={{maxHeight:220}}>
            {atRiskClients.length===0 && <div className="jd-empty-state">All your clients are healthy.</div>}
            {atRiskClients.map(c=>(
              <button key={c.id} className="jdd-clients__item" onClick={()=>go("clients",{clientId:c.id})}>
                <span className={"dot dot--"+c.health}/><span>{c.name}</span>
                <span className="mono" style={{marginLeft:"auto",color:"var(--muted)",fontSize:11}}>{c.package}</span>
              </button>
            ))}
          </div>
          <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem",width:"100%",justifyContent:"center"}} onClick={()=>go("clients")}>View all my clients →</button>
        </div>
        <div className="card">
          <span className="eyebrow">My Open Tasks</span>
          <div className="jdd-clients__list" style={{marginTop:".8rem"}}>
            {myTasks.slice(0,6).map(t=>(
              <button key={t.id} className="jdd-clients__item" onClick={()=>go("tasks")}>
                <span>{t.title}</span>
                <span className="mono" style={{marginLeft:"auto",color:t.dueDate<new Date().toISOString().slice(0,10)?"var(--heart)":"var(--muted)",fontSize:11}}>{t.dueDate}</span>
              </button>
            ))}
            {myTasks.length===0 && <div className="jd-empty-state">No open tasks.</div>}
          </div>
          <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem",width:"100%",justifyContent:"center"}} onClick={()=>go("tasks")}>Open tasks →</button>
        </div>
        <div className="card">
          <span className="eyebrow">My Pipeline</span>
          <div className="jdd-clients__list" style={{marginTop:".8rem"}}>
            {state.leads.filter(l=>l.assigned===role.person).map(l=>(
              <button key={l.id} className="jdd-clients__item" onClick={()=>go("pipeline")}>
                <span>{l.company}</span>
                <span className="mono" style={{marginLeft:"auto",color:"var(--muted)",fontSize:11}}>{l.stage}</span>
              </button>
            ))}
          </div>
          <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem",width:"100%",justifyContent:"center"}} onClick={()=>go("pipeline")}>Open pipeline →</button>
        </div>
      </div>

      {myRequests.length>0 && (
        <div className="card jdd-approvals" style={{marginTop:"1rem"}}>
          <span className="eyebrow eyebrow--accent">Client requests needing your reply</span>
          <div className="jdd-approvals__list">
            {myRequests.map(r=>(
              <button key={r.id} className="jdd-approvals__item" onClick={()=>go("requests")}>
                <span className="pill pill--amber">{r.type}</span>
                <span>{r.title}</span>
                <span className="jdd-approvals__arrow">→</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {dashboardStyles()}
    </div>
  );
}

/* ── Shared sections: Output, Staffing/HR, Client Relations ── */
function OutputSection({ go }){
  const { state } = useJDOS();
  return (
    <div className="card">
      <span className="eyebrow">Output — Work Deliverables</span>
      <div className="jdd-deliv">
        {window.JDOS_DATA.contentStages.map(stage=>{
          const count = state.content.filter(c=>c.stage===stage).length;
          if(count===0) return null;
          return <div key={stage} className="jdd-deliv__row"><span>{stage}</span><span className="mono">{count}</span></div>;
        })}
      </div>
      <div className="jdd-output-meta">
        <div><strong>{state.tasks.filter(t=>t.status!=="Done").length}</strong><span>Open tasks</span></div>
        <div><strong style={{color:"var(--heart)"}}>{state.content.filter(c=>c.approval==="pending").length}</strong><span>Awaiting client approval</span></div>
      </div>
      <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem"}} onClick={()=>go("content")}>Open content pipeline →</button>
    </div>
  );
}

function StaffingSection({ go }){
  const { state } = useJDOS();
  return (
    <div className="card">
      <span className="eyebrow">Staffing &amp; HR</span>
      <div className="jdd-hr">
        <div><strong>{state.team.accountManagers.length + state.team.production.length}</strong><span>Total headcount</span></div>
        <div><strong>{state.team.production.filter(p=>p.payType==="fixed-salary").length}</strong><span>Fixed salary</span></div>
        <div><strong>{state.team.production.filter(p=>p.payType==="per-deliverable").length}</strong><span>Per-deliverable</span></div>
        <div><strong style={{color:"var(--heart)"}}>{state.team.production.filter(p=>p.jibble!=="compliant").length}</strong><span>Compliance gaps</span></div>
      </div>
      <div className="jdd-tasks__team" style={{marginTop:"1rem"}}>
        {state.team.accountManagers.map(am=>(
          <div key={am.name} className="jdd-tasks__am">
            <span>{am.name}</span>
            <div className="jdd-tasks__bar"><div style={{width:(am.clients/am.capacity*100)+"%"}}/></div>
            <span className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>{am.clients}/{am.capacity}</span>
          </div>
        ))}
      </div>
      <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem"}} onClick={()=>go("team")}>Full team view →</button>
    </div>
  );
}

function ClientRelationsSection({ go }){
  const { state } = useJDOS();
  const atRisk = state.clients.filter(c=>c.health!=="green");
  const openRequests = state.serviceRequests.filter(r=>r.status!=="Resolved");
  return (
    <div className="card">
      <span className="eyebrow">Client Relations</span>
      <div className="jdd-clients__row">
        <div><div className="jdd-clients__big">{state.clients.length}</div><div className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>ACTIVE CLIENTS</div></div>
        <div><div className="jdd-clients__big" style={{color:"var(--heart)"}}>{atRisk.length}</div><div className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>AT RISK</div></div>
        <div><div className="jdd-clients__big" style={{color:openRequests.length>0?"var(--orange)":"var(--teal-ink)"}}>{openRequests.length}</div><div className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>OPEN REQUESTS</div></div>
      </div>
      <div className="jdd-clients__list">
        {atRisk.map(c=>(
          <button key={c.id} className="jdd-clients__item" onClick={()=>go("clients",{clientId:c.id})}>
            <span className={"dot dot--"+c.health}/><span>{c.name}</span>
            <span className="mono" style={{marginLeft:"auto",color:"var(--muted)",fontSize:11}}>{c.package}</span>
          </button>
        ))}
      </div>
      <div style={{display:"flex",gap:".5rem",marginTop:".8rem"}}>
        <button className="btn btn--ghost btn--sm" onClick={()=>go("clients")}>All clients →</button>
        <button className="btn btn--ghost btn--sm" onClick={()=>go("requests")}>Service requests →</button>
      </div>
    </div>
  );
}

function BIShortcut({ go }){
  const { state } = useJDOS();
  const atRisk = state.clients.filter(c=>c.health!=="green").length;
  return (
    <button className="card jdd-bi-shortcut" onClick={()=>go("bi")}>
      <div>
        <span className="eyebrow eyebrow--accent">BI Reports</span>
        <div style={{fontFamily:"var(--font-display)",fontSize:16,fontWeight:700,color:"var(--teal-ink)",marginTop:".3rem"}}>Cross-module analytics & custom report builder</div>
        <span style={{fontSize:11.5,color:"var(--muted)"}}>Revenue vs. health correlation, capacity vs. load, content velocity, cohort trend — plus a build-your-own report view.</span>
      </div>
      <span className="jdd-bi-shortcut__arrow">→</span>
    </button>
  );
}

/* ── Operations dashboard: Output + Staffing + Client Relations ── */
function OpsDashboard({ go }){
  const { state } = useJDOS();
  const pendingLeave = state.leaveRequests.filter(l=>l.status==="Pending");
  const pendingReimbToRecommend = state.reimbursements.filter(r=>r.status==="Pending");
  const opsApprovals = pendingLeave.length + pendingReimbToRecommend.length;
  return (
    <div>
      <TopBar title="Operations Command Centre" sub="Output · Staffing & HR · Client Relations" go={go}/>
      <div className="jdd-digest">
        <span className="eyebrow eyebrow--accent">Operations digest · {new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long"})}</span>
        <p>
          {state.clients.filter(c=>c.health==="red").length} clients at risk,
          {" "}{state.tasks.filter(t=>t.status!=="Done").length} open tasks,
          {" "}{state.serviceRequests.filter(r=>r.status!=="Resolved").length} unresolved client requests,
          {" "}{state.team.production.filter(p=>p.jibble!=="compliant").length} staff with compliance gaps.
        </p>
      </div>

      {opsApprovals>0 && (
        <div className="card jdd-approvals">
          <span className="eyebrow eyebrow--accent">Awaiting your action ({opsApprovals})</span>
          <div className="jdd-approvals__list">
            {pendingLeave.map(l=>(
              <button key={l.id} className="jdd-approvals__item" onClick={()=>go("team")}>
                <span className="pill pill--amber">Leave</span>
                <span>{l.employee} — {l.type} ({l.days}d, {l.startDate})</span>
                <span className="jdd-approvals__arrow">→</span>
              </button>
            ))}
            {pendingReimbToRecommend.map(r=>(
              <button key={r.id} className="jdd-approvals__item" onClick={()=>go("finance",{tab:"reimbursements"})}>
                <span className="pill pill--amber">Reimbursement</span>
                <span>{r.submittedBy} — {fmtKES(r.amount)} ({r.category})</span>
                <span className="jdd-approvals__arrow">→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <BIShortcut go={go}/>
      <div className="jdd-grid" style={{gridTemplateColumns:"1fr 1fr 1fr",marginTop:"1rem"}}>
        <OutputSection go={go}/>
        <StaffingSection go={go}/>
        <ClientRelationsSection go={go}/>
      </div>
      {dashboardStyles()}
    </div>
  );
}

/* ── Director dashboard: everything Ops sees + finance + strategic view ── */
function DirectorDashboard({ go }){
  const { state, role } = useJDOS();
  const f = window.JDOS_DATA.finance;
  const wageInBand = f.wageBillRatio>=f.wageBillTarget[0] && f.wageBillRatio<=f.wageBillTarget[1];
  const [period,setPeriod] = useState("month");

  // Period multipliers against the base monthly figures we have (illustrative, derived from monthlyTrend)
  const periodMeta = {
    month:{label:"This Month", mult:1, cmpLabel:"vs last month"},
    quarter:{label:"This Quarter", mult:3, cmpLabel:"vs last quarter"},
    ytd:{label:"Year to Date", mult:new Date().getMonth()+1, cmpLabel:"vs same period last year"},
  };
  const pm = periodMeta[period];
  const periodMRR = f.mrr; // MRR itself is a rate, shown as-is regardless of period
  const periodRevenue = Math.round(f.mrr*pm.mult*0.98); // slight discount for ramp realism

  // A. Approvals Queue — Director-only items awaiting sign-off across modules
  const pendingReimbursements = state.reimbursements.filter(r=>r.status==="Pending"||r.status==="Ops-Recommended");
  const pendingLeave = state.leaveRequests.filter(l=>l.status==="Pending");
  const pendingKPIRequests = state.reportRequests.filter(r=>r.status==="Pending");
  const approvalsCount = pendingReimbursements.length + pendingLeave.length + pendingKPIRequests.length;

  // B. Revenue concentration + retention
  const sortedByValue = [...state.clients].sort((a,b)=>b.value-a.value);
  const totalRevenue = state.clients.reduce((a,c)=>a+c.value,0);
  const top3Revenue = sortedByValue.slice(0,3).reduce((a,c)=>a+c.value,0);
  const concentrationPct = totalRevenue>0 ? Math.round((top3Revenue/totalRevenue)*100) : 0;
  const healthyClients = state.clients.filter(c=>c.health==="green").length;
  const retentionRate = state.clients.length>0 ? Math.round((healthyClients/state.clients.length)*100) : 0;

  // E. Annual goal progress
  const annualTarget = f.annualRevenueTarget;
  const ytdRevenue = Math.round(f.mrr*(new Date().getMonth()+1)*0.97);
  const goalPct = Math.min(100, Math.round((ytdRevenue/annualTarget)*100));
  const paceExpected = Math.round(((new Date().getMonth()+1)/12)*100);

  // Strategic alerts — ranked by estimated impact rather than fixed order
  const alertCandidates = [];
  const biggestAtRisk = sortedByValue.filter(c=>c.health!=="green")[0];
  if(biggestAtRisk) alertCandidates.push({ text:`Highest-value account at risk: ${biggestAtRisk.name} (${fmtKES(biggestAtRisk.value)}/mo)`, impact:biggestAtRisk.value });
  const overdueTotal = state.invoices.filter(i=>i.status==="Overdue").reduce((a,i)=>a+i.amount,0);
  if(overdueTotal>0) alertCandidates.push({ text:`${fmtKES(overdueTotal)} in overdue receivables needs collection follow-up`, impact:overdueTotal });
  const tightAM = state.team.accountManagers.find(am=>am.clients/am.capacity>=0.9);
  if(tightAM) alertCandidates.push({ text:`${tightAM.name} is near capacity (${tightAM.clients}/${tightAM.capacity} clients) — consider rebalancing`, impact:200000 });
  if(state.serviceRequests.filter(r=>r.status==="New").length>0) alertCandidates.push({ text:`${state.serviceRequests.filter(r=>r.status==="New").length} client request(s) awaiting first response`, impact:150000 });
  if(approvalsCount>0) alertCandidates.push({ text:`${approvalsCount} item${approvalsCount!==1?"s":""} in your Approvals Queue waiting on you`, impact:180000 });
  if(concentrationPct>=40) alertCandidates.push({ text:`Top 3 clients represent ${concentrationPct}% of revenue — concentration risk worth diversifying`, impact:250000 });
  const alerts = alertCandidates.sort((a,b)=>b.impact-a.impact).slice(0,3);

  return (
    <div>
      <TopBar title="Executive Command Centre" sub="Live · full portfolio view" go={go}/>

      <div className="jdd-digest">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
          <span className="eyebrow eyebrow--accent">Director's digest · {new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long"})}</span>
          <div className="jdd-period-toggle">
            {Object.entries(periodMeta).map(([k,v])=>(
              <button key={k} className={period===k?"on":""} onClick={()=>setPeriod(k)}>{v.label}</button>
            ))}
          </div>
        </div>
        <p>
          {state.clients.length} active clients ({state.clients.filter(c=>c.health==="red").length} at risk),
          {" "}{state.tasks.filter(t=>t.status!=="Done").length} open tasks,
          {" "}{state.serviceRequests.filter(r=>r.status!=="Resolved").length} unresolved client requests,
          {" "}and {state.content.filter(c=>!["Scheduled","Published"].includes(c.stage)).length} deliverables still in flight.
        </p>
      </div>

      {alerts.length>0 && (
        <div className="card jdd-alerts">
          <span className="eyebrow eyebrow--accent">Top priorities today — ranked by impact</span>
          <ol>{alerts.map((a,i)=><li key={i}>{a.text}</li>)}</ol>
        </div>
      )}

      {/* A. Approvals Queue */}
      {approvalsCount>0 && (
        <div className="card jdd-approvals">
          <span className="eyebrow eyebrow--accent">Approvals Queue — only you can unblock these ({approvalsCount})</span>
          <div className="jdd-approvals__list">
            {pendingReimbursements.map(r=>(
              <button key={r.id} className="jdd-approvals__item" onClick={()=>go("finance",{tab:"reimbursements"})}>
                <span className="pill pill--amber">Reimbursement</span>
                <span>{r.submittedBy} — {fmtKES(r.amount)} ({r.category})</span>
                <span className="jdd-approvals__arrow">→</span>
              </button>
            ))}
            {pendingLeave.map(l=>(
              <button key={l.id} className="jdd-approvals__item" onClick={()=>go("team")}>
                <span className="pill pill--amber">Leave</span>
                <span>{l.employee} — {l.type} ({l.days}d, {l.startDate})</span>
                <span className="jdd-approvals__arrow">→</span>
              </button>
            ))}
            {pendingKPIRequests.map(r=>{
              const c = state.clients.find(x=>x.id===r.clientId);
              return (
                <button key={r.id} className="jdd-approvals__item" onClick={()=>go("reporting")}>
                  <span className="pill pill--amber">KPI Request</span>
                  <span>{c?.name||r.clientId} wants to track "{r.label}"</span>
                  <span className="jdd-approvals__arrow">→</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* E. Annual goal progress */}
      <div className="card jdd-goal">
        <div className="jdd-goal__head">
          <span className="eyebrow">FY Revenue Goal Progress</span>
          <span className={"pill "+(goalPct>=paceExpected?"pill--green":"pill--amber")}>{goalPct>=paceExpected?"On pace":"Behind pace"}</span>
        </div>
        <div className="jdd-goal__figures">
          <div><span className="mono">YTD REVENUE</span><strong>{fmtKES(ytdRevenue)}</strong></div>
          <div><span className="mono">FY TARGET</span><strong>{fmtKES(annualTarget)}</strong></div>
          <div><span className="mono">EXPECTED PACE</span><strong>{paceExpected}%</strong></div>
        </div>
        <div className="jdd-goal__bar">
          <div className="jdd-goal__marker" style={{left:paceExpected+"%"}} title="Expected pace"/>
          <div className="jdd-goal__fill" style={{width:goalPct+"%"}}/>
        </div>
        <div className="mono jdd-goal__pct">{goalPct}% of annual target achieved</div>
      </div>

      <div className="jdd-kpis">
        <KPI label="MRR" value={fmtKES(f.mrr)} delta={`+${f.mrrDelta}% ${pm.cmpLabel}`} deltaGood trend={f.monthlyTrend} onClick={()=>go("finance")}/>
        <KPI label="ARR" value={fmtKES(f.arr)} sub="Annualized run rate" onClick={()=>go("finance")}/>
        <KPI label="Profit Margin" value={f.profitMargin+"%"} delta={`+${f.profitMarginDelta}pts ${pm.cmpLabel}`} deltaGood trend={[22,23,24,24,25,25,26,26,27,27,27,28]} onClick={()=>go("finance")}/>
        <KPI label="Cash Position" value={fmtKES(f.cashPosition)} sub="Operating account" onClick={()=>go("finance")}/>
      </div>

      {/* B. Concentration + retention */}
      <div className="jdd-kpis">
        <div className="card jdd-kpi">
          <span className="eyebrow">Revenue Concentration</span>
          <div className="jdd-kpi__val" style={{color:concentrationPct>=40?"var(--heart)":"var(--teal-ink)"}}>{concentrationPct}%</div>
          <span className="jdd-kpi__sub">Top 3 clients of total revenue</span>
        </div>
        <div className="card jdd-kpi">
          <span className="eyebrow">Client Retention (Healthy)</span>
          <div className="jdd-kpi__val" style={{color:retentionRate>=80?"var(--green)":"var(--amber)"}}>{retentionRate}%</div>
          <span className="jdd-kpi__sub">{healthyClients}/{state.clients.length} clients in good health</span>
        </div>
        <div className="card jdd-kpi">
          <span className="eyebrow">Avg Revenue / Client</span>
          <div className="jdd-kpi__val">{fmtKES(Math.round(totalRevenue/(state.clients.length||1)))}</div>
          <span className="jdd-kpi__sub">Across {state.clients.length} active accounts</span>
        </div>
        <div className="card jdd-kpi">
          <span className="eyebrow">Pending Approvals</span>
          <div className="jdd-kpi__val" style={{color:approvalsCount>0?"var(--orange)":"var(--teal-ink)"}}>{approvalsCount}</div>
          <span className="jdd-kpi__sub">Awaiting your sign-off</span>
        </div>
      </div>

      {/* D. Zone: Growth & Pipeline */}
      <div className="jdd-zone-label"><span>Growth &amp; Pipeline</span><div/></div>
      <div className="jdd-row2">
        <div className="card">
          <span className="eyebrow">Top Clients by Revenue</span>
          <div className="jdd-top-clients">
            {sortedByValue.slice(0,6).map((c,i)=>{
              const max = Math.max(...state.clients.map(x=>x.value));
              return (
                <button key={c.id} className="jdd-top-client" onClick={()=>go("clients",{clientId:c.id})}>
                  <span className="mono jdd-top-client__rank">{i+1}</span>
                  <Avatar name={c.name} size="sm"/>
                  <span className="jdd-top-client__name">{c.name}</span>
                  <div className="jdd-top-client__bar"><div style={{width:(c.value/max*100)+"%"}}/></div>
                  <span className="mono jdd-top-client__val">{fmtKES(c.value)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Client Risk Heatmap</span>
          <div className="jdd-heatmap">
            {state.clients.map(c=>(
              <button key={c.id} className={"jdd-heat jdd-heat--"+c.health} onClick={()=>go("clients",{clientId:c.id})} title={c.name}>
                <span>{c.name.split(" ").map(w=>w[0]).slice(0,2).join("")}</span>
              </button>
            ))}
          </div>
          <div className="jdd-heat-legend">
            <span><span className="dot dot--green"/>Healthy</span>
            <span><span className="dot dot--amber"/>Watch</span>
            <span><span className="dot dot--red"/>At risk</span>
          </div>
        </div>
      </div>

      <BIShortcut go={go}/>

      {/* D. Zone: People & Operations */}
      <div className="jdd-zone-label" style={{marginTop:"1.4rem"}}><span>People &amp; Operations</span><div/></div>
      <div className="jdd-grid" style={{gridTemplateColumns:"1fr 1fr 1fr",marginTop:"1rem",marginBottom:"1rem"}}>
        <OutputSection go={go}/>
        <StaffingSection go={go}/>
        <ClientRelationsSection go={go}/>
      </div>

      {/* D. Zone: Financial Health */}
      <div className="jdd-zone-label"><span>Financial Health &amp; Risk</span><div/></div>
      <div className="jdd-grid">
        <div className="card jdd-wage">
          <div className="jdd-wage__head">
            <span className="eyebrow">Wage Bill Ratio</span>
            <span className={"pill "+(wageInBand?"pill--green":"pill--amber")}>{wageInBand?"Healthy":"Watch"}</span>
          </div>
          <div className="jdd-wage__num">{f.wageBillRatio}<span>%</span></div>
          <div className="jdd-wage__bar">
            <div className="jdd-wage__band" style={{left:f.wageBillTarget[0]+"%",width:(f.wageBillTarget[1]-f.wageBillTarget[0])+"%"}}/>
            <div className="jdd-wage__marker" style={{left:f.wageBillRatio+"%"}}/>
          </div>
          <div className="jdd-wage__scale"><span>0%</span><span>Target {f.wageBillTarget[0]}–{f.wageBillTarget[1]}%</span><span>100%</span></div>
        </div>

        <div className="card jdd-pipeline">
          <span className="eyebrow">Pipeline</span>
          <div className="jdd-pipeline__num">{fmtKES(window.JDOS_DATA.pipeline.value)}</div>
          <div className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>TOTAL PIPELINE VALUE</div>
          <div className="jdd-pipeline__stats">
            <div><strong>{state.leads.filter(l=>l.stage==="Proposal Sent").length}</strong><span>Proposals pending</span></div>
            <div><strong>{fmtKES(window.JDOS_DATA.pipeline.expectedRevenue)}</strong><span>Expected revenue</span></div>
          </div>
          <button className="btn btn--ghost btn--sm" style={{marginTop:"1rem"}} onClick={()=>go("pipeline")}>Open CRM →</button>
        </div>

        <div className="card jdd-outstanding">
          <span className="eyebrow">Outstanding Payments</span>
          <div className="jdd-pipeline__num" style={{color:"var(--heart)"}}>{fmtKES(state.invoices.filter(i=>i.status!=="Paid").reduce((a,i)=>a+i.amount,0))}</div>
          <div className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>TOTAL OUTSTANDING</div>
          <button className="btn btn--ghost btn--sm" style={{marginTop:"1rem"}} onClick={()=>go("finance")}>View finance →</button>
        </div>

        <div className="card">
          <span className="eyebrow">Client Segmentation</span>
          <div className="jdd-seg">
            {["Mwanga","Momentum","Scale","Signature","Nexus"].map(pkg=>{
              const count = state.clients.filter(c=>c.package===pkg).length;
              const val = state.clients.filter(c=>c.package===pkg).reduce((a,c)=>a+c.value,0);
              if(count===0) return null;
              return <div key={pkg} className="jdd-seg__row"><span>{pkg}</span><span className="mono">{count}</span><span className="mono" style={{color:"var(--muted)"}}>{fmtKES(val)}</span></div>;
            })}
          </div>
        </div>
      </div>

      {/* F. Export */}
      <div style={{display:"flex",justifyContent:"flex-end",marginTop:"1rem"}}>
        <button className="btn btn--ghost btn--sm" onClick={()=>window.print()}>⬇ Export dashboard (PDF)</button>
      </div>

      {dashboardStyles()}
    </div>
  );
}

function KPI({label,value,delta,sub,deltaGood,trend,onClick}){
  return (
    <div className={"card jdd-kpi"+(onClick?" jdd-kpi--clickable":"")} onClick={onClick} role={onClick?"button":undefined} tabIndex={onClick?0:undefined}>
      <div className="jdd-kpi__head">
        <div>
          <span className="eyebrow">{label}</span>
          <div className="jdd-kpi__val">{value}</div>
          {delta && <span className={"mono jdd-kpi__delta"+(deltaGood?" good":"")}>{deltaGood?"▲":"▼"} {delta}</span>}
          {sub && <span className="jdd-kpi__sub">{sub}</span>}
        </div>
        {trend && (
          <svg viewBox="0 0 80 32" className="jdd-kpi__spark">
            <polyline fill="none" stroke={deltaGood?"var(--green)":"var(--heart)"} strokeWidth="2"
              points={trend.map((v,i)=>{ const min=Math.min(...trend),max=Math.max(...trend); return `${(i/(trend.length-1))*76+2},${30-((v-min)/((max-min)||1))*26}`; }).join(" ")}/>
          </svg>
        )}
      </div>
    </div>
  );
}

function dashboardStyles(){ return (
  <style>{`
    .jdd-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1rem}
    .jdd-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
    .jdd-wage,.jdd-clients,.jdd-pipeline,.jdd-outstanding{min-height:200px}
    .jdd-wage__head{display:flex;justify-content:space-between;align-items:center}
    .jdd-wage__num{font-family:var(--font-display);font-size:38px;font-weight:700;color:var(--teal-ink);margin-top:.5rem}
    .jdd-wage__num span{font-size:18px;color:var(--muted)}
    .jdd-wage__bar{position:relative;height:8px;background:var(--surface-3);border-radius:4px;margin-top:1rem}
    .jdd-wage__band{position:absolute;top:0;bottom:0;background:color-mix(in oklab,var(--green) 25%,transparent);border-radius:4px}
    .jdd-wage__marker{position:absolute;top:-3px;width:3px;height:14px;background:var(--teal-ink);border-radius:2px;transform:translateX(-50%)}
    .jdd-wage__scale{display:flex;justify-content:space-between;margin-top:.4rem;font-size:9.5px;color:var(--muted);font-family:var(--font-mono)}
    .jdd-clients__row{display:flex;gap:1.6rem;margin-top:.8rem}
    .jdd-clients__big{font-family:var(--font-display);font-size:26px;font-weight:700;color:var(--teal-ink)}
    .jdd-clients__list{margin-top:1rem;display:flex;flex-direction:column;gap:.4rem;max-height:130px;overflow-y:auto}
    .jdd-clients__item{display:flex;align-items:center;gap:.6rem;padding:.4rem .5rem;border-radius:6px;font-size:12.5px;text-align:left}
    .jdd-clients__item:hover,.jdd-clients__item:focus-visible{background:var(--surface-2)}
    .jdd-pipeline__num{font-family:var(--font-display);font-size:28px;font-weight:700;color:var(--teal-ink);margin-top:.6rem}
    .jdd-pipeline__stats{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin-top:1rem}
    .jdd-pipeline__stats div{display:flex;flex-direction:column}
    .jdd-pipeline__stats strong{font-family:var(--font-display);font-size:16px;color:var(--teal-ink)}
    .jdd-pipeline__stats span{font-size:11px;color:var(--muted)}
    .jdd-tasks__team{display:flex;flex-direction:column;gap:.5rem}
    .jdd-tasks__am{display:grid;grid-template-columns:70px 1fr 34px;align-items:center;gap:.6rem;font-size:12px}
    .jdd-tasks__bar{height:5px;background:var(--surface-3);border-radius:3px;overflow:hidden}
    .jdd-tasks__bar div{height:100%;background:var(--teal)}
    .jdd-digest{background:var(--teal-ink);border-radius:var(--radius-lg);padding:1.2rem 1.5rem;margin-bottom:1rem}
    .jdd-digest p{color:rgba(255,250,250,.8);font-size:13.5px;margin-top:.5rem;line-height:1.6}
    .jdd-alerts{margin-bottom:1rem;border-color:var(--orange)}
    .jdd-alerts ol{margin:.8rem 0 0 1.1rem;display:flex;flex-direction:column;gap:.4rem}
    .jdd-alerts li{font-size:13px;color:var(--teal-ink)}
    .jdd-seg,.jdd-deliv{margin-top:.9rem;display:flex;flex-direction:column;gap:.5rem}
    .jdd-seg__row,.jdd-deliv__row{display:grid;grid-template-columns:1fr auto auto;gap:.6rem;font-size:12.5px;padding:.3rem 0;border-bottom:1px solid var(--border)}
    .jdd-deliv__row{grid-template-columns:1fr auto}
    .jdd-output-meta{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin-top:1rem;padding-top:.8rem;border-top:1px dashed var(--border)}
    .jdd-output-meta strong{display:block;font-family:var(--font-display);font-size:20px;color:var(--teal-ink)}
    .jdd-output-meta span{font-size:10.5px;color:var(--muted)}
    .jdd-hr{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;margin-top:.9rem}
    .jdd-hr strong{display:block;font-family:var(--font-display);font-size:22px;color:var(--teal-ink)}
    .jdd-hr span{font-size:11px;color:var(--muted)}
    .jdd-row2{display:grid;grid-template-columns:1.3fr 1fr;gap:1rem;margin-bottom:1rem}
    .jdd-top-clients{display:flex;flex-direction:column;gap:.5rem;margin-top:.9rem}
    .jdd-top-client{display:grid;grid-template-columns:16px 24px 1.4fr 1fr auto;align-items:center;gap:.6rem;padding:.4rem;border-radius:6px;text-align:left}
    .jdd-top-client:hover{background:var(--surface-2)}
    .jdd-top-client__rank{color:var(--muted);font-size:11px}
    .jdd-top-client__name{font-size:12.5px;color:var(--teal-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .jdd-top-client__bar{height:6px;background:var(--surface-3);border-radius:3px;overflow:hidden}
    .jdd-top-client__bar div{height:100%;background:var(--teal);border-radius:3px}
    .jdd-top-client__val{font-size:11px;color:var(--muted)}
    .jdd-heatmap{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:.5rem;margin-top:.9rem}
    .jdd-heat{aspect-ratio:1;border-radius:8px;display:grid;place-items:center;color:#fff;font-family:var(--font-mono);font-size:10px;font-weight:700}
    .jdd-heat--green{background:var(--green)}
    .jdd-heat--amber{background:var(--amber)}
    .jdd-heat--red{background:var(--heart)}
    .jdd-heat-legend{display:flex;gap:1rem;margin-top:.9rem;font-size:11px;color:var(--muted)}
    .jdd-heat-legend span{display:flex;align-items:center;gap:.4rem}
    .jdd-kpi__head{display:flex;justify-content:space-between;align-items:flex-end;gap:.5rem}
    .jdd-kpi__val{font-family:var(--font-display);font-size:26px;font-weight:700;color:var(--teal-ink);margin-top:.5rem}
    .jdd-kpi__delta{font-size:11px;color:var(--green);font-weight:600;display:block;margin-top:.2rem}
    .jdd-kpi__sub{font-size:11px;color:var(--muted);display:block;margin-top:.2rem}
    .jdd-kpi__spark{width:70px;height:32px;flex-shrink:0}
    .jdd-bi-shortcut{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;border-color:var(--orange)}
    .jdd-bi-shortcut:hover{background:var(--surface-2)}
    .jdd-bi-shortcut__arrow{font-size:22px;color:var(--orange);flex-shrink:0;margin-left:1rem}
    .jdd-period-toggle{display:flex;gap:.3rem}
    .jdd-period-toggle button{padding:.35rem .8rem;border-radius:999px;font-size:11.5px;color:rgba(255,250,250,.6);background:rgba(255,250,250,.08)}
    .jdd-period-toggle button.on{background:var(--orange);color:#fff}
    .jdd-approvals{margin-bottom:1rem;border-color:var(--orange);border-left:3px solid var(--orange)}
    .jdd-approvals__list{margin-top:.9rem;display:flex;flex-direction:column;gap:.4rem}
    .jdd-approvals__item{display:flex;align-items:center;gap:.8rem;padding:.6rem .7rem;border-radius:8px;text-align:left;font-size:12.5px;color:var(--teal-ink);background:var(--surface-2)}
    .jdd-approvals__item:hover{background:var(--surface-3)}
    .jdd-approvals__arrow{margin-left:auto;color:var(--orange)}
    .jdd-goal{margin-bottom:1rem}
    .jdd-goal__head{display:flex;justify-content:space-between;align-items:center}
    .jdd-goal__figures{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-top:.9rem}
    .jdd-goal__figures .mono{font-size:9.5px;color:var(--muted);letter-spacing:.08em}
    .jdd-goal__figures strong{display:block;font-family:var(--font-display);font-size:16px;color:var(--teal-ink);margin-top:.2rem}
    .jdd-goal__bar{position:relative;height:10px;background:var(--surface-3);border-radius:5px;margin-top:1rem}
    .jdd-goal__fill{height:100%;background:var(--teal);border-radius:5px}
    .jdd-goal__marker{position:absolute;top:-3px;width:2px;height:16px;background:var(--orange);z-index:1}
    .jdd-goal__pct{margin-top:.5rem;font-size:10.5px;color:var(--muted)}
    .jdd-zone-label{display:flex;align-items:center;gap:.8rem;margin:1.4rem 0 .8rem}
    .jdd-zone-label span{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--teal);font-weight:600;white-space:nowrap}
    .jdd-zone-label div{height:1px;background:var(--border);flex:1}
    .jdd-kpi--clickable{cursor:pointer}
    .jdd-kpi--clickable:hover{border-color:var(--teal)}
    @media(max-width:1100px){.jdd-kpis{grid-template-columns:1fr 1fr}.jdd-grid{grid-template-columns:1fr 1fr}.jdd-row2{grid-template-columns:1fr}.jdd-goal__figures{grid-template-columns:1fr}}
    @media(max-width:700px){.jdd-kpis,.jdd-grid{grid-template-columns:1fr}}
  `}</style>
);}

window.Dashboard = Dashboard;
window.fmtKES = fmtKES;
