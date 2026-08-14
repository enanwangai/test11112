/* ═══════════════════════════════════════════════════════════════
   HR MODULE — Leave, Appraisals, Employees, Onboarding, Org Chart, Payslips
═══════════════════════════════════════════════════════════════ */
const LEAVE_TYPES = ["Annual","Sick","Compassionate"];

function HR({ go }){
  const { state, actions, role, computeLeaveBalance, roster } = useJDOS();
  const [tab,setTab] = useState("leave");
  const me = role.employeeName || role.person || role.label;
  const canManage = role.canManageHR;

  return (
    <div>
      <TopBar title="HR" sub={canManage?"Leave, appraisals, employee records & onboarding":"Your leave, appraisals, and profile"} go={go}/>
      <div className="jdr-tabs">
        <button className={tab==="leave"?"on":""} onClick={()=>setTab("leave")}>Leave</button>
        <button className={tab==="appraisals"?"on":""} onClick={()=>setTab("appraisals")}>Appraisals</button>
        {canManage && <button className={tab==="employees"?"on":""} onClick={()=>setTab("employees")}>Employee Records</button>}
        {canManage && <button className={tab==="onboarding"?"on":""} onClick={()=>setTab("onboarding")}>Onboarding</button>}
        <button className={tab==="org"?"on":""} onClick={()=>setTab("org")}>Org Chart</button>
        {canManage && <button className={tab==="payslips"?"on":""} onClick={()=>setTab("payslips")}>Payslip Log</button>}
      </div>

      {tab==="leave" && <LeaveTab me={me} canManage={canManage}/>}
      {tab==="appraisals" && <AppraisalsTab me={me} canManage={canManage}/>}
      {tab==="employees" && canManage && <EmployeesTab/>}
      {tab==="onboarding" && canManage && <OnboardingTab/>}
      {tab==="org" && <OrgChartTab/>}
      {tab==="payslips" && canManage && <PayslipsTab/>}
    </div>
  );
}

/* ── Leave ── */
function LeaveTab({ me, canManage }){
  const { state, actions, computeLeaveBalance, role } = useJDOS();
  const [form,setForm] = useState({employee:me,type:"Annual",startDate:"",endDate:"",reason:""});
  const [pendingDoc,setPendingDoc] = useState(null);
  const fileRef = useRef();
  const policy = window.JDOS_DATA.leavePolicy;
  const employees = state.employees;
  const visible = canManage ? state.leaveRequests : state.leaveRequests.filter(l=>l.employee===me);

  function daysBetween(a,b){ if(!a||!b) return 0; return Math.round((new Date(b)-new Date(a))/(1000*60*60*24))+1; }

  function handleDoc(e){
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>setPendingDoc({name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")});
    reader.readAsDataURL(file);
  }

  function submit(){
    const days = daysBetween(form.startDate,form.endDate);
    if(!form.employee||!days||days<1) return;
    if(form.type==="Sick" && !pendingDoc){ alert("A doctor's note is required to submit sick leave."); return; }
    actions.addLeaveRequest({...form,days,document:pendingDoc});
    setForm({employee:me,type:"Annual",startDate:"",endDate:"",reason:""});
    setPendingDoc(null);
  }

  const myEmp = employees.find(e=>e.name===me);
  const myBalance = myEmp ? computeLeaveBalance(me, myEmp.startDate) : null;
  const isHOO = role.roleKey==="ops" || role.label==="Head of Operations";
  const today = new Date().toISOString().slice(0,10);

  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Kenya Leave Policy</span>
        <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>
          {policy.annualDays} annual days/year, accruing {policy.accrualPerMonth} days/month. {policy.rollover?`Rollover allowed up to ${policy.rolloverCap} days.`:"Use-it-or-lose-it — no rollover."} Plus {policy.sickDays} sick days and {policy.compassionateDays} compassionate days/year.
        </p>
      </div>

      {myBalance && (
        <div className="jdhr-balance-row">
          <div className="card jdhr-balance"><span className="mono">ACCRUED TO DATE</span><strong>{myBalance.accrued}d</strong></div>
          <div className="card jdhr-balance"><span className="mono">TAKEN</span><strong>{myBalance.taken}d</strong></div>
          <div className="card jdhr-balance"><span className="mono">AVAILABLE BALANCE</span><strong style={{color:"var(--green)"}}>{myBalance.balance}d</strong></div>
        </div>
      )}

      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Upcoming Kenya Public Holidays</span>
        <div className="jdlv-holidays">
          {window.JDOS_DATA.publicHolidaysKE.filter(h=>h.date>=today).slice(0,4).map(h=>(
            <div key={h.date} className="jdlv-holiday"><span className="mono">{h.date}</span><span>{h.name}</span></div>
          ))}
        </div>
      </div>

      {canManage && (
        <div className="card" style={{marginBottom:"1rem"}}>
          <span className="eyebrow">Team Leave Balances</span>
          <div className="jdt-table" style={{marginTop:".8rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.3fr 1fr 1fr 1fr"}}><span>Employee</span><span>Accrued</span><span>Taken</span><span>Balance</span></div>
            {employees.map(e=>{ const b = computeLeaveBalance(e.name,e.startDate); return (
              <div key={e.id} className="jdt-row" style={{gridTemplateColumns:"1.3fr 1fr 1fr 1fr"}}>
                <span><Avatar name={e.name} size="sm"/>&nbsp;{e.name}</span>
                <span className="mono">{b.accrued}d</span>
                <span className="mono">{b.taken}d</span>
                <span className="mono" style={{color:b.balance<3?"var(--heart)":"var(--teal-ink)"}}>{b.balance}d</span>
              </div>
            );})}
          </div>
        </div>
      )}

      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Request Leave</span>
        <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
          {canManage && <label>Employee
            <select value={form.employee} onChange={e=>setForm({...form,employee:e.target.value})}>
              {employees.map(e=><option key={e.id} value={e.name}>{e.name}</option>)}
            </select>
          </label>}
          <label>Type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>{LEAVE_TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
          <label>Start date<input type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></label>
          <label>End date<input type="date" value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})}/></label>
          <label style={{gridColumn:"1/-1"}}>Reason<input value={form.reason} onChange={e=>setForm({...form,reason:e.target.value})}/></label>
        </div>
        {form.type==="Sick" && (
          <div className="jdlv-doc-upload">
            <span className="mono">DOCTOR'S NOTE REQUIRED FOR SICK LEAVE</span>
            <div style={{display:"flex",gap:".6rem",alignItems:"center",marginTop:".5rem"}}>
              <input ref={fileRef} type="file" accept="image/*,.pdf" style={{display:"none"}} onChange={handleDoc}/>
              <button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>{pendingDoc?"Replace file":"Upload doctor's note"}</button>
              {pendingDoc && <span className="mono" style={{color:"var(--green)",fontSize:11}}>✓ {pendingDoc.name}</span>}
            </div>
            <p style={{fontSize:11,color:"var(--muted)",marginTop:".4rem"}}>Sick leave can only be approved by the Head of Operations, and requires this proof to be submitted.</p>
          </div>
        )}
        <button className="btn btn--primary btn--sm" style={{marginTop:"1rem"}} onClick={submit} disabled={!form.startDate||!form.endDate}>Submit request</button>
      </div>

      <div className="card">
        <span className="eyebrow">{canManage?"All Leave Requests":"My Leave Requests"}</span>
        <div className="jdt-table" style={{marginTop:".8rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr 1.2fr .6fr 1fr .8fr .8fr"}}><span>Employee</span><span>Type</span><span>Dates</span><span>Days</span><span>Status</span><span>Proof</span>{canManage && <span>Actions</span>}</div>
          {visible.map(l=>{
            const canApproveThis = l.type==="Sick" ? isHOO : canManage;
            return (
            <div key={l.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr 1.2fr .6fr 1fr .8fr .8fr"}}>
              <span>{l.employee}</span><span>{l.type}</span>
              <span className="mono">{l.startDate} → {l.endDate}</span>
              <span className="mono">{l.days}d</span>
              <span><span className={"pill "+(l.status==="Approved"?"pill--green":l.status==="Rejected"?"pill--red":"pill--amber")}>{l.status}</span></span>
              <span>{l.document ? (l.document.isImage ? <a href={l.document.dataUrl} target="_blank" rel="noopener" className="mono" style={{color:"var(--teal)"}}>View</a> : <span className="mono" style={{color:"var(--muted)"}}>📄 {l.document.name}</span>) : l.type==="Sick" ? <span className="mono" style={{color:"var(--heart)"}}>Missing</span> : "—"}</span>
              {canManage && <span style={{gap:".3rem"}}>
                {l.status==="Pending" && canApproveThis && <>
                  <button className="jdc-iconbtn" onClick={()=>actions.approveLeave(l.id,role.label)}>✓</button>
                  <button className="jdc-iconbtn" onClick={()=>actions.rejectLeave(l.id,role.label)}>✕</button>
                </>}
                {l.status==="Pending" && !canApproveThis && <span className="mono" style={{fontSize:9.5,color:"var(--muted)"}}>HOO only</span>}
              </span>}
            </div>
            );
          })}
          {visible.length===0 && <div className="jd-empty-state">No leave requests yet.</div>}
        </div>
      </div>
      <style>{`
        .jdhr-balance-row{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-bottom:1rem}
        .jdhr-balance .mono{font-size:10px;color:var(--muted);letter-spacing:.1em}
        .jdhr-balance strong{display:block;font-family:var(--font-display);font-size:24px;color:var(--teal-ink);margin-top:.4rem}
        .jdlv-doc-upload{margin-top:1rem;padding:.8rem 1rem;background:color-mix(in oklab,var(--heart) 6%,var(--surface-2));border:1px solid color-mix(in oklab,var(--heart) 25%,var(--border));border-radius:8px}
        .jdlv-doc-upload .mono{font-size:9.5px;color:var(--heart);letter-spacing:.06em}
        .jdlv-holidays{display:flex;flex-direction:column;gap:.4rem;margin-top:.8rem}
        .jdlv-holiday{display:flex;gap:1rem;font-size:12.5px;color:var(--teal-ink);padding:.3rem 0;border-bottom:1px solid var(--border)}
        .jdlv-holiday .mono{color:var(--orange);min-width:90px;font-size:10.5px}
        @media(max-width:900px){.jdhr-balance-row{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}

/* ── Appraisals ── */
function AppraisalsTab({ me, canManage }){
  const { state, actions, role } = useJDOS();
  const [editing,setEditing] = useState(null);
  const visible = canManage ? state.appraisals : state.appraisals.filter(a=>a.employee===me);

  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Performance Appraisals</span>
        {canManage && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({employee:state.employees[0]?.name||"",period:"2026 H2",selfRating:null,managerRating:null,managerComments:"",status:"Self-Review",reviewer:role.label})}>+ New review cycle</button>}
      </div>
      <div className="jdt-table" style={{marginTop:".8rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr .8fr .8fr 1fr"}}><span>Employee</span><span>Period</span><span>Self</span><span>Manager</span><span>Status</span></div>
        {visible.map(a=>(
          <div key={a.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr .8fr .8fr 1fr",cursor:"pointer"}} onClick={()=>setEditing({...a})}>
            <span>{a.employee}</span><span>{a.period}</span>
            <span className="mono">{a.selfRating??"—"}/5</span>
            <span className="mono">{a.managerRating??"—"}/5</span>
            <span><span className="pill pill--gray">{a.status}</span></span>
          </div>
        ))}
        {visible.length===0 && <div className="jd-empty-state">No appraisals yet.</div>}
      </div>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.employee} · {editing.period}</span>
              <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
                {canManage && <label>Employee
                  <select value={editing.employee} onChange={e=>setEditing({...editing,employee:e.target.value})}>{state.employees.map(e=><option key={e.id} value={e.name}>{e.name}</option>)}</select>
                </label>}
                <label>Period<input value={editing.period} onChange={e=>setEditing({...editing,period:e.target.value})}/></label>
                <label>Self rating (1-5)<input type="number" min="1" max="5" value={editing.selfRating||""} onChange={e=>setEditing({...editing,selfRating:Number(e.target.value)})}/></label>
                {canManage && <label>Manager rating (1-5)<input type="number" min="1" max="5" value={editing.managerRating||""} onChange={e=>setEditing({...editing,managerRating:Number(e.target.value)})}/></label>}
                <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}>
                  <option>Self-Review</option><option>Manager-Review</option><option>Completed</option></select>
                </label>
                {canManage && <label style={{gridColumn:"1/-1"}}>Manager comments<input value={editing.managerComments} onChange={e=>setEditing({...editing,managerComments:e.target.value})}/></label>}
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={()=>{ editing.id?actions.updateAppraisal(editing.id,editing):actions.addAppraisal(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                {canManage && editing.id && <button className="btn btn--ghost" style={{color:"var(--heart)"}} onClick={()=>{actions.deleteAppraisal(editing.id);setEditing(null);}}>Delete</button>}
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Employee Records ── */
function EmployeesTab(){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Employee Records</span>
        <button className="btn btn--primary btn--sm" onClick={()=>setEditing({name:"",role:"",department:"",startDate:"",contractType:"Full-time",idNumber:"",kraPin:"",emergencyContact:"",manager:""})}>+ Add employee</button>
      </div>
      <div className="jdt-table" style={{marginTop:".8rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr 1fr 1fr .9fr .8fr"}}><span>Name</span><span>Role</span><span>Department</span><span>Contract</span><span>Start Date</span><span>Actions</span></div>
        {state.employees.map(e=>{
          const contractSoon = e.contractEnd && (new Date(e.contractEnd)-new Date())/(1000*60*60*24) <= 60;
          const ndaAttention = e.ndaStatus && e.ndaStatus!=="Signed";
          return (
          <div key={e.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr 1fr 1fr .9fr .8fr"}}>
            <span><Avatar name={e.name} size="sm"/>&nbsp;{e.name}</span>
            <span>{e.role}</span><span>{e.department}</span>
            <span><span className="pill pill--gray">{e.contractType}</span>{contractSoon && <span className="pill pill--red" style={{marginLeft:".3rem"}}>Expiring</span>}{ndaAttention && <span className="pill pill--amber" style={{marginLeft:".3rem"}}>NDA</span>}</span>
            <span className="mono">{e.startDate}</span>
            <span style={{gap:".3rem"}}>
              <button className="jdc-iconbtn" onClick={()=>setEditing({...e})}>✎</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Remove employee record?")) actions.deleteEmployee(e.id); }}>✕</button>
            </span>
          </div>
          );
        })}
      </div>
      <div style={{marginTop:"1rem",display:"flex",flexDirection:"column",gap:".6rem"}}>
        {state.employees.map(e=>{
          const anniversaryMonth = e.startDate?.slice(5,7)===new Date().toISOString().slice(5,7);
          const tenureYears = e.startDate ? Math.floor((new Date()-new Date(e.startDate))/(1000*60*60*24*365.25)) : 0;
          return (
          <Disclosure key={e.id} summary={<span style={{fontSize:12.5}}><Avatar name={e.name} size="sm"/>&nbsp;{e.name} — full record{anniversaryMonth && <span className="pill pill--green" style={{marginLeft:".5rem"}}>🎉 Anniversary month</span>}</span>}>
            <div className="jdc-form-grid" style={{marginTop:0}}>
              <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>ID NUMBER</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{e.idNumber}</div></div>
              <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>KRA PIN</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{e.kraPin}</div></div>
              <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>MANAGER / SUCCESSOR</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{e.manager||"—"} / {e.successor||"Not assigned"}</div></div>
              <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>TENURE</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{tenureYears} yr{tenureYears!==1?"s":""}</div></div>
              <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>CONTRACT END / NDA</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{e.contractEnd||"Ongoing"} · {e.ndaStatus}</div></div>
              <div><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>PROBATION END</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{e.probationEnd||"—"}</div></div>
              <div style={{gridColumn:"1/-1"}}><span className="mono" style={{fontSize:10,color:"var(--muted)"}}>EMERGENCY CONTACT</span><div style={{fontSize:13,color:"var(--teal-ink)"}}>{e.emergencyContact}</div></div>
              <div style={{gridColumn:"1/-1"}}>
                <span className="mono" style={{fontSize:10,color:"var(--muted)"}}>POLICY ACKNOWLEDGMENTS</span>
                <div style={{display:"flex",gap:".4rem",flexWrap:"wrap",marginTop:".3rem"}}>
                  {Object.keys(state.policyAcknowledgments).map(doc=>{
                    const acked = (state.policyAcknowledgments[doc]||[]).includes(e.name);
                    return <button key={doc} className={"pill "+(acked?"pill--green":"pill--gray")} onClick={()=>actions.acknowledgePolicy(doc,e.name)}>{doc.replace(".pdf","")} {acked?"✓":"— click to ack"}</button>;
                  })}
                </div>
              </div>
            </div>
          </Disclosure>
          );
        })}
      </div>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <span className="eyebrow">{editing.id?"Edit employee":"New employee"}</span>
              <div className="jdc-form-grid">
                <label>Name<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                <label>Role<input value={editing.role} onChange={e=>setEditing({...editing,role:e.target.value})}/></label>
                <label>Department<input value={editing.department} onChange={e=>setEditing({...editing,department:e.target.value})}/></label>
                <label>Contract type<select value={editing.contractType} onChange={e=>setEditing({...editing,contractType:e.target.value})}><option>Full-time</option><option>Contractor</option><option>Part-time</option></select></label>
                <label>Start date<input type="date" value={editing.startDate} onChange={e=>setEditing({...editing,startDate:e.target.value})}/></label>
                <label>Manager<input value={editing.manager} onChange={e=>setEditing({...editing,manager:e.target.value})}/></label>
                <label>ID number<input value={editing.idNumber} onChange={e=>setEditing({...editing,idNumber:e.target.value})}/></label>
                <label>KRA PIN<input value={editing.kraPin} onChange={e=>setEditing({...editing,kraPin:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Emergency contact<input value={editing.emergencyContact} onChange={e=>setEditing({...editing,emergencyContact:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.name} onClick={()=>{ editing.id?actions.updateEmployee(editing.id,editing):actions.addEmployee(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Onboarding / Offboarding — customizable templates, assignees, due dates, SLA tracking ── */
const ONBOARDING_TYPE_LABELS = {"staff-onboarding":"Staff Onboarding","staff-offboarding":"Staff Offboarding","client-onboarding":"Client Onboarding"};
function OnboardingTab(){
  const { state, actions, roster } = useJDOS();
  const [newFlow,setNewFlow] = useState({employee:"",type:"staff-onboarding"});
  const [tab,setTab] = useState("active");
  const [editingType,setEditingType] = useState(null);
  const [newStep,setNewStep] = useState({item:"",role:"",offsetDays:1});

  const groups = {};
  state.onboardingItems.forEach(o=>{ (groups[o.employee]=groups[o.employee]||{type:o.type,items:[]}); groups[o.employee].items.push(o); });

  function startFlow(){
    if(!newFlow.employee) return;
    const template = state.onboardingTemplates[newFlow.type]||[];
    const startDate = new Date();
    template.forEach(step=>{
      const due = new Date(startDate); due.setDate(due.getDate()+(step.offsetDays||0));
      actions.addOnboardingItem({employee:newFlow.employee,type:newFlow.type,item:step.item,assignee:step.role,dueDate:due.toISOString().slice(0,10),done:false});
    });
    setNewFlow({employee:"",type:newFlow.type});
  }

  function addStep(type){
    if(!newStep.item) return;
    actions.updateOnboardingTemplate(type, [...(state.onboardingTemplates[type]||[]), {...newStep}]);
    setNewStep({item:"",role:"",offsetDays:1});
  }
  function removeStep(type,i){
    actions.updateOnboardingTemplate(type, (state.onboardingTemplates[type]||[]).filter((_,idx)=>idx!==i));
  }

  const today = new Date().toISOString().slice(0,10);

  return (
    <div>
      <div className="jdr-tabs">
        <button className={tab==="active"?"on":""} onClick={()=>setTab("active")}>Active Flows</button>
        <button className={tab==="templates"?"on":""} onClick={()=>setTab("templates")}>Manage Templates</button>
      </div>

      {tab==="active" && (
        <>
        <div className="card" style={{marginBottom:"1rem"}}>
          <span className="eyebrow">Start a New Flow</span>
          <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Each template step gets a due date (based on days-from-start) and a suggested assignee.</p>
          <div style={{display:"flex",gap:".6rem",marginTop:".8rem",flexWrap:"wrap"}}>
            <select value={newFlow.type} onChange={e=>setNewFlow({...newFlow,type:e.target.value})} style={{padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}>
              {Object.keys(state.onboardingTemplates).map(t=><option key={t} value={t}>{ONBOARDING_TYPE_LABELS[t]||t}</option>)}
            </select>
            <input placeholder="Name of employee or client…" value={newFlow.employee} onChange={e=>setNewFlow({...newFlow,employee:e.target.value})}
              style={{flex:1,minWidth:180,padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
            <button className="btn btn--primary btn--sm" disabled={!newFlow.employee} onClick={startFlow}>+ Start flow ({(state.onboardingTemplates[newFlow.type]||[]).length} steps)</button>
          </div>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:"1rem"}}>
          {Object.entries(groups).map(([name,g])=>{
            const done = g.items.filter(i=>i.done).length;
            const pct = Math.round((done/g.items.length)*100);
            const overdue = g.items.filter(i=>!i.done && i.dueDate && i.dueDate<today).length;
            return (
              <div key={name} className="card jdob-card">
                <div className="jdob-card__head">
                  <div>
                    <strong>{name}</strong>
                    <span className="pill pill--gray" style={{marginLeft:".6rem"}}>{ONBOARDING_TYPE_LABELS[g.type]||g.type}</span>
                    {overdue>0 && <span className="pill pill--red" style={{marginLeft:".4rem"}}>{overdue} overdue</span>}
                  </div>
                  <span className={"pill "+(pct===100?"pill--green":pct===0?"pill--gray":"pill--amber")}>{pct}% complete</span>
                </div>
                <div className="jdob-bar"><div style={{width:pct+"%"}}/></div>
                <div className="jdob-items">
                  {g.items.map(o=>{
                    const isOverdue = !o.done && o.dueDate && o.dueDate<today;
                    return (
                      <div key={o.id} className="jdob-item">
                        <button className={"jdt-checklist__box"+(o.done?" checked":"")} onClick={()=>actions.toggleOnboardingItem(o.id)}>{o.done?"✓":""}</button>
                        <span style={{fontSize:13,textDecoration:o.done?"line-through":"none",opacity:o.done?.55:1,flex:1}}>{o.item}</span>
                        {o.assignee && <span className="mono jdob-item__meta">{o.assignee}</span>}
                        {o.dueDate && <span className={"mono jdob-item__meta"+(isOverdue?" overdue":"")}>{isOverdue?"Overdue ":"Due "}{o.dueDate}</span>}
                        <button className="jdc-iconbtn" onClick={()=>actions.deleteOnboardingItem(o.id)}>✕</button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {Object.keys(groups).length===0 && <div className="jd-empty-state">No active onboarding/offboarding flows. Start one above.</div>}
        </div>
        </>
      )}

      {tab==="templates" && (
        <div style={{display:"flex",flexDirection:"column",gap:"1rem"}}>
          {Object.entries(state.onboardingTemplates).map(([type,steps])=>(
            <div key={type} className="card">
              <span className="eyebrow">{ONBOARDING_TYPE_LABELS[type]||type} — {steps.length} steps</span>
              <div className="jdob-tmpl-list">
                {steps.map((s,i)=>(
                  <div key={i} className="jdob-tmpl-row">
                    <span className="mono">DAY {s.offsetDays}</span>
                    <span style={{flex:1}}>{s.item}</span>
                    <span className="mono" style={{color:"var(--muted)"}}>{s.role}</span>
                    <button className="jdc-iconbtn" onClick={()=>removeStep(type,i)}>✕</button>
                  </div>
                ))}
              </div>
              <div style={{display:"flex",gap:".4rem",marginTop:".8rem"}}>
                <input type="number" placeholder="Day" value={newStep.offsetDays} onChange={e=>setNewStep({...newStep,offsetDays:Number(e.target.value)})}
                  style={{width:56,padding:".4rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                <input placeholder="Step description…" value={newStep.item} onChange={e=>setNewStep({...newStep,item:e.target.value})}
                  style={{flex:1,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                <select value={newStep.role} onChange={e=>setNewStep({...newStep,role:e.target.value})} style={{padding:".4rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}>
                  <option value="">Assignee role…</option>
                  <option>IT/Ops</option><option>Head of Operations</option><option>Director</option><option>Direct Manager</option><option>Account Manager</option>
                </select>
                <button className="btn btn--ghost btn--sm" onClick={()=>addStep(type)}>+ Add step</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <style>{`
        .jdob-card__head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.4rem}
        .jdob-card__head strong{font-family:var(--font-display);font-size:15px;color:var(--teal-ink)}
        .jdob-bar{height:5px;background:var(--surface-3);border-radius:3px;overflow:hidden;margin:.7rem 0 .9rem}
        .jdob-bar div{height:100%;background:var(--teal);border-radius:3px}
        .jdob-items{display:flex;flex-direction:column;gap:.2rem}
        .jdob-item{display:flex;align-items:center;gap:.7rem;padding:.4rem 0}
        .jdob-item__meta{font-size:10px;color:var(--muted);white-space:nowrap}
        .jdob-item__meta.overdue{color:var(--heart);font-weight:700}
        .jdob-tmpl-list{margin-top:.8rem;display:flex;flex-direction:column;gap:.3rem}
        .jdob-tmpl-row{display:flex;align-items:center;gap:.7rem;font-size:12.5px;color:var(--teal-ink);padding:.35rem 0;border-bottom:1px solid var(--border)}
        .jdob-tmpl-row .mono{font-size:10px;color:var(--orange);min-width:50px}
      `}</style>
    </div>
  );
}

/* ── Org Chart — radial/circular ── */
function OrgChartTab(){
  const { state } = useJDOS();
  const employees = state.employees;
  const center = employees.find(e=>!e.manager);
  const ring1 = employees.filter(e=>e.manager===center?.name);
  const ring2 = employees.filter(e=>e.manager && e.manager!==center?.name);

  const R1 = 130, R2 = 230;
  function place(list,R){
    return list.map((e,i)=>{
      const a = (i/list.length)*2*Math.PI - Math.PI/2;
      return { e, x: Math.cos(a)*R, y: Math.sin(a)*R };
    });
  }
  const p1 = place(ring1,R1);
  const p2 = place(ring2,R2);

  return (
    <div className="card" style={{overflow:"auto"}}>
      <span className="eyebrow">Organization Chart</span>
      <div className="jdorg-wrap">
        <svg viewBox="-260 -260 520 520" style={{width:"100%",maxWidth:560,height:"auto",margin:"1.2rem auto",display:"block"}}>
          <circle r={R1} fill="none" stroke="var(--border)" strokeDasharray="2 5"/>
          <circle r={R2} fill="none" stroke="var(--border)" strokeDasharray="2 5"/>
          {p1.map(({e,x,y},i)=>(<line key={"l1"+i} x1="0" y1="0" x2={x} y2={y} stroke="var(--border-strong)" strokeWidth="1"/>))}
          {p2.map(({e,x,y})=>{
            const mgr = p1.find(p=>p.e.name===e.manager);
            return mgr ? <line key={"l2"+e.id} x1={mgr.x} y1={mgr.y} x2={x} y2={y} stroke="var(--border)" strokeWidth="1"/> : null;
          })}
          {center && (
            <g>
              <circle r="34" fill="var(--teal)"/>
              <text textAnchor="middle" y="-4" fontFamily="var(--font-display)" fontWeight="700" fontSize="10" fill="#fff">{center.name.split(" ")[0]}</text>
              <text textAnchor="middle" y="10" fontFamily="var(--font-mono)" fontSize="7" fill="rgba(255,255,255,.7)">{center.role}</text>
            </g>
          )}
          {p1.map(({e,x,y},i)=>(
            <g key={e.id} transform={`translate(${x} ${y})`}>
              <circle r="26" fill="var(--orange)"/>
              <text textAnchor="middle" y="-3" fontFamily="var(--font-display)" fontWeight="700" fontSize="9" fill="#fff">{e.name.split(" ")[0]}</text>
              <text textAnchor="middle" y="9" fontFamily="var(--font-mono)" fontSize="6.5" fill="rgba(255,255,255,.75)">{e.role.length>14?e.role.slice(0,13)+"…":e.role}</text>
            </g>
          ))}
          {p2.map(({e,x,y})=>(
            <g key={e.id} transform={`translate(${x} ${y})`}>
              <circle r="20" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.5"/>
              <text textAnchor="middle" y="-2" fontFamily="var(--font-display)" fontWeight="600" fontSize="8" fill="var(--teal-ink)">{e.name.split(" ")[0]}</text>
              <text textAnchor="middle" y="8" fontFamily="var(--font-mono)" fontSize="6" fill="var(--muted)">{e.role.length>13?e.role.slice(0,12)+"…":e.role}</text>
            </g>
          ))}
        </svg>
      </div>
      <p style={{color:"var(--muted)",fontSize:11.5,textAlign:"center"}}>Center → Director. Inner ring → direct reports. Outer ring → production &amp; wider team.</p>
    </div>
  );
}

/* ── Payslip Log ── */
function PayslipsTab(){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const [editingPayable,setEditingPayable] = useState(null);
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Payslip Log (manual entries)</span>
        <button className="btn btn--primary btn--sm" onClick={()=>setEditing({employee:state.employees[0]?.name||"",month:new Date().toISOString().slice(0,7),gross:0,deductions:0,net:0,status:"Pending"})}>+ Add payslip</button>
      </div>
      <div className="jdt-table" style={{marginTop:".8rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr 1fr 1fr 1fr .8fr"}}><span>Employee</span><span>Month</span><span>Gross</span><span>Deductions</span><span>Net</span><span>Actions</span></div>
        {state.payslipLog.map(p=>(
          <div key={p.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr 1fr 1fr 1fr .8fr"}}>
            <span>{p.employee}</span><span className="mono">{p.month}</span>
            <span className="mono">{fmtKES(p.gross)}</span><span className="mono">{fmtKES(p.deductions)}</span>
            <span className="mono" style={{fontWeight:700}}>{fmtKES(p.net)}</span>
            <span style={{gap:".3rem"}}>
              <button className={"pill "+(p.status==="Paid"?"pill--green":"pill--gray")} onClick={()=>actions.updatePayslip? actions.updatePayslip(p.id,{status:p.status==="Paid"?"Pending":"Paid"}):null}>{p.status}</button>
              <button className="jdc-iconbtn" onClick={()=>setEditing({...p})}>✎</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this payslip entry?")) actions.deletePayslip(p.id); }}>✕</button>
            </span>
          </div>
        ))}
      </div>

      <div className="card" style={{marginTop:"1.5rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span className="eyebrow">Contractor Payables (Per-Deliverable Staff)</span>
          <button className="btn btn--primary btn--sm" onClick={()=>setEditingPayable({contractor:state.employees.find(e=>e.contractType==="Contractor")?.name||"",period:new Date().toISOString().slice(0,7),deliverables:0,rate:0,status:"Pending"})}>+ Add payable</button>
        </div>
        <div className="jdt-table" style={{marginTop:".8rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr .8fr 1fr 1fr .8fr .6fr"}}><span>Contractor</span><span>Period</span><span>Deliverables</span><span>Rate</span><span>Total</span><span>Status</span><span>Actions</span></div>
          {state.contractorPayables.map(p=>(
            <div key={p.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr .8fr 1fr 1fr .8fr .6fr"}}>
              <span><Avatar name={p.contractor} size="sm"/>&nbsp;{p.contractor}</span>
              <span className="mono">{p.period}</span>
              <span className="mono">{p.deliverables}</span>
              <span className="mono">{fmtKES(p.rate)}/ea</span>
              <span className="mono" style={{fontWeight:700}}>{fmtKES(p.total)}</span>
              <span><button className={"pill "+(p.status==="Paid"?"pill--green":"pill--amber")} onClick={()=>actions.updateContractorPayable(p.id,{status:p.status==="Paid"?"Pending":"Paid"})}>{p.status}</button></span>
              <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" onClick={()=>setEditingPayable({...p})}>✎</button>
                <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this payable?")) actions.deleteContractorPayable(p.id); }}>✕</button>
              </span>
            </div>
          ))}
          {state.contractorPayables.length===0 && <div className="jd-empty-state">No contractor payables logged.</div>}
        </div>
      </div>
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit payslip entry":"New payslip entry"}</span>
              <div className="jdc-form-grid">
                <label>Employee<select value={editing.employee} onChange={e=>setEditing({...editing,employee:e.target.value})}>{state.employees.map(e=><option key={e.id} value={e.name}>{e.name}</option>)}</select></label>
                <label>Month<input type="month" value={editing.month} onChange={e=>setEditing({...editing,month:e.target.value})}/></label>
                <label>Gross<input type="number" value={editing.gross} onChange={e=>setEditing({...editing,gross:Number(e.target.value)})}/></label>
                <label>Deductions<input type="number" value={editing.deductions} onChange={e=>setEditing({...editing,deductions:Number(e.target.value)})}/></label>
                <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}><option>Pending</option><option>Paid</option></select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={()=>{
                  const payload = {...editing,net:editing.gross-editing.deductions};
                  editing.id ? actions.updatePayslip(editing.id,payload) : actions.addPayslip(payload);
                  setEditing(null);
                }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingPayable && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingPayable(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editingPayable.id?"Edit contractor payable":"New contractor payable"}</span>
              <div className="jdc-form-grid">
                <label>Contractor<select value={editingPayable.contractor} onChange={e=>setEditingPayable({...editingPayable,contractor:e.target.value})}>{state.employees.filter(e=>e.contractType==="Contractor").map(e=><option key={e.id} value={e.name}>{e.name}</option>)}</select></label>
                <label>Period<input type="month" value={editingPayable.period} onChange={e=>setEditingPayable({...editingPayable,period:e.target.value})}/></label>
                <label>Deliverables<input type="number" value={editingPayable.deliverables} onChange={e=>setEditingPayable({...editingPayable,deliverables:Number(e.target.value)})}/></label>
                <label>Rate/deliverable<input type="number" value={editingPayable.rate} onChange={e=>setEditingPayable({...editingPayable,rate:Number(e.target.value)})}/></label>
                <label>Status<select value={editingPayable.status} onChange={e=>setEditingPayable({...editingPayable,status:e.target.value})}><option>Pending</option><option>Paid</option></select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={()=>{
                  const payload = {...editingPayable,total:editingPayable.deliverables*editingPayable.rate};
                  editingPayable.id ? actions.updateContractorPayable(editingPayable.id,payload) : actions.addContractorPayable(payload);
                  setEditingPayable(null);
                }}>{editingPayable.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditingPayable(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

window.HR = HR;
Object.assign(window,{ LeaveTab, AppraisalsTab, EmployeesTab, OnboardingTab, OrgChartTab, PayslipsTab });

/* ── Assets & Equipment Register ── */
function AssetsTab(){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Equipment & Asset Register</span>
        <button className="btn btn--primary btn--sm" onClick={()=>setEditing({employee:"",item:"",assignedDate:new Date().toISOString().slice(0,10),status:"Issued"})}>+ Issue asset</button>
      </div>
      <div className="jdt-table" style={{marginTop:".8rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1.8fr 1fr .8fr .8fr"}}><span>Employee</span><span>Item</span><span>Assigned</span><span>Status</span><span>Actions</span></div>
        {state.assets.map(a=>(
          <div key={a.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1.8fr 1fr .8fr .8fr"}}>
            <span><Avatar name={a.employee} size="sm"/>&nbsp;{a.employee}</span>
            <span>{a.item}</span>
            <span className="mono">{a.assignedDate}</span>
            <span><span className={"pill "+(a.status==="Issued"?"pill--green":"pill--gray")}>{a.status}</span></span>
            <span style={{gap:".3rem"}}>
              {a.status==="Issued" && <button className="jdc-iconbtn" onClick={()=>actions.returnAsset(a.id)}>↩</button>}
              <button className="jdc-iconbtn" onClick={()=>setEditing({...a})}>✎</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Remove asset record?")) actions.deleteAsset(a.id); }}>✕</button>
            </span>
          </div>
        ))}
        {state.assets.length===0 && <div className="jd-empty-state">No assets logged yet.</div>}
      </div>
      <p style={{color:"var(--muted)",fontSize:12,marginTop:".7rem"}}>Linked to offboarding — "Collect company equipment" should reference this register before marking that step complete.</p>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit asset":"Issue new asset"}</span>
              <div className="jdc-form-grid">
                <label>Employee<select value={editing.employee} onChange={e=>setEditing({...editing,employee:e.target.value})}><option value="">Select…</option>{state.employees.map(e=><option key={e.id} value={e.name}>{e.name}</option>)}</select></label>
                <label>Item (incl. serial no.)<input value={editing.item} onChange={e=>setEditing({...editing,item:e.target.value})}/></label>
                <label>Assigned date<input type="date" value={editing.assignedDate} onChange={e=>setEditing({...editing,assignedDate:e.target.value})}/></label>
                <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}><option>Issued</option><option>Returned</option></select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.employee||!editing.item} onClick={()=>{ editing.id?actions.updateAsset(editing.id,editing):actions.addAsset(editing); setEditing(null); }}>{editing.id?"Save":"Issue"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Goals / OKRs (with PIP escalation from low appraisal ratings) ── */
function GoalsTab(){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const pipCandidates = state.appraisals.filter(a=>a.managerRating!==null && a.managerRating<=2);

  return (
    <div>
      {pipCandidates.length>0 && (
        <div className="card card--accent-red" style={{marginBottom:"1rem"}}>
          <span className="eyebrow eyebrow--accent">Performance Improvement Plan — Suggested</span>
          <div style={{marginTop:".7rem",display:"flex",flexDirection:"column",gap:".5rem"}}>
            {pipCandidates.map(a=>(
              <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:12.5}}>
                <span><Avatar name={a.employee} size="sm"/>&nbsp;{a.employee} — rated {a.managerRating}/5 in {a.period}</span>
                <button className="btn btn--ghost btn--sm" onClick={()=>setEditing({employee:a.employee,period:"PIP — "+a.period,goal:"Define specific improvement checkpoints with manager",progress:0,status:"At Risk"})}>Start PIP goal</button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span className="eyebrow">Goals & OKRs</span>
          <button className="btn btn--primary btn--sm" onClick={()=>setEditing({employee:"",period:"2026 Q3",goal:"",progress:0,status:"On Track"})}>+ New goal</button>
        </div>
        <div style={{marginTop:"1rem",display:"flex",flexDirection:"column",gap:".8rem"}}>
          {state.goals.map(g=>(
            <div key={g.id} className="jdgoal-row">
              <div className="jdgoal-row__head">
                <span><Avatar name={g.employee} size="sm"/>&nbsp;<strong>{g.employee}</strong> <span className="mono">· {g.period}</span></span>
                <span className={"pill "+(g.status==="On Track"?"pill--green":g.status==="At Risk"?"pill--amber":"pill--red")}>{g.status}</span>
              </div>
              <p style={{fontSize:13,color:"var(--teal-ink)",marginTop:".4rem"}}>{g.goal}</p>
              <div className="jdgoal-bar"><div style={{width:g.progress+"%"}}/></div>
              <div style={{display:"flex",justifyContent:"space-between",marginTop:".3rem"}}>
                <span className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>{g.progress}% complete</span>
                <button className="jdc-linklike" style={{fontSize:11}} onClick={()=>{ if(confirm("Delete this goal?")) actions.deleteGoal(g.id); }}>Remove</button>
              </div>
            </div>
          ))}
          {state.goals.length===0 && <div className="jd-empty-state">No goals set yet.</div>}
        </div>
      </div>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">New goal</span>
              <div className="jdc-form-grid">
                <label>Employee<input value={editing.employee} onChange={e=>setEditing({...editing,employee:e.target.value})}/></label>
                <label>Period<input value={editing.period} onChange={e=>setEditing({...editing,period:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Goal<input value={editing.goal} onChange={e=>setEditing({...editing,goal:e.target.value})}/></label>
                <label>Progress %<input type="number" value={editing.progress} onChange={e=>setEditing({...editing,progress:Number(e.target.value)})}/></label>
                <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}><option>On Track</option><option>At Risk</option><option>Off Track</option></select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.employee||!editing.goal} onClick={()=>{actions.addGoal(editing);setEditing(null);}}>Create</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`
        .jdgoal-row{background:var(--surface-2);border-radius:10px;padding:.9rem 1rem}
        .jdgoal-row__head{display:flex;justify-content:space-between;align-items:center;font-size:12.5px}
        .jdgoal-row__head .mono{font-size:10px;color:var(--muted)}
        .jdgoal-bar{height:5px;background:var(--surface-3);border-radius:3px;overflow:hidden;margin-top:.6rem}
        .jdgoal-bar div{height:100%;background:var(--teal);border-radius:3px}
      `}</style>
    </div>
  );
}

/* ── Talent Pool — pre-vetted freelance bench ── */
function TalentPoolTab(){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Talent Pool — Pre-Vetted Freelance Bench</span>
        <button className="btn btn--primary btn--sm" onClick={()=>setEditing({name:"",specialty:"",rate:"",contact:"",status:"Available"})}>+ Add talent</button>
      </div>
      <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Ready contacts for sudden capacity crunches — no onboarding delay when demand spikes.</p>
      <div className="jdt-table" style={{marginTop:"1rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1.2fr 1fr 1.2fr .7fr .6fr"}}><span>Name</span><span>Specialty</span><span>Rate</span><span>Contact</span><span>Status</span><span>Actions</span></div>
        {state.talentPool.map(t=>(
          <div key={t.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1.2fr 1fr 1.2fr .7fr .6fr"}}>
            <span><Avatar name={t.name} size="sm"/>&nbsp;{t.name}</span>
            <span>{t.specialty}</span>
            <span className="mono">{t.rate}</span>
            <span style={{color:"var(--muted)"}}>{t.contact}</span>
            <span><span className={"pill "+(t.status==="Available"?"pill--green":"pill--gray")}>{t.status}</span></span>
            <span style={{gap:".3rem"}}>
              <button className="jdc-iconbtn" onClick={()=>setEditing({...t})}>✎</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Remove this contact?")) actions.deleteTalent(t.id); }}>✕</button>
            </span>
          </div>
        ))}
        {state.talentPool.length===0 && <div className="jd-empty-state">No talent pool contacts yet.</div>}
      </div>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">New talent contact</span>
              <div className="jdc-form-grid">
                <label>Name<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                <label>Specialty<input value={editing.specialty} onChange={e=>setEditing({...editing,specialty:e.target.value})}/></label>
                <label>Rate<input value={editing.rate} onChange={e=>setEditing({...editing,rate:e.target.value})}/></label>
                <label>Contact<input value={editing.contact} onChange={e=>setEditing({...editing,contact:e.target.value})}/></label>
                <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}><option>Available</option><option>On hold</option><option>Unavailable</option></select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.name} onClick={()=>{ editing.id?actions.updateTalent(editing.id,editing):actions.addTalent(editing); setEditing(null); }}>{editing.id?"Save":"Add"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Recognition Log ── */
function RecognitionTab(){
  const { state, actions } = useJDOS();
  const [form,setForm] = useState({employee:"",note:"",by:""});
  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Log Recognition</span>
        <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
          <label>Employee<input value={form.employee} onChange={e=>setForm({...form,employee:e.target.value})}/></label>
          <label>From<input value={form.by} onChange={e=>setForm({...form,by:e.target.value})}/></label>
          <label style={{gridColumn:"1/-1"}}>What did they do well?<input value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></label>
        </div>
        <button className="btn btn--primary btn--sm" style={{marginTop:".8rem"}} disabled={!form.employee||!form.note} onClick={()=>{actions.addRecognition(form);setForm({employee:"",note:"",by:""});}}>+ Log recognition</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:".6rem"}}>
        {state.recognitionLog.slice().reverse().map(r=>(
          <div key={r.id} className="card jdrec-row">
            <Avatar name={r.employee}/>
            <div style={{flex:1}}>
              <strong>{r.employee}</strong>
              <p style={{fontSize:13,color:"var(--teal-ink)",marginTop:".2rem"}}>{r.note}</p>
              <span className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>— {r.by}, {r.date}</span>
            </div>
            <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this recognition entry?")) actions.deleteRecognition(r.id); }}>✕</button>
          </div>
        ))}
        {state.recognitionLog.length===0 && <div className="jd-empty-state">No recognition logged yet.</div>}
      </div>
      <style>{`.jdrec-row{display:flex;gap:.9rem;align-items:flex-start}`}</style>
    </div>
  );
}

Object.assign(window,{ AssetsTab, GoalsTab, TalentPoolTab, RecognitionTab });
