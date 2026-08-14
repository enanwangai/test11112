/* ═══════════════════════════════════════════════════════════════
   OPS CONTROLS — agency operations command centre: contracts,
   subscriptions/vendors, QA & SOP checklists, compliance & policy
   acknowledgment, incident/escalation log — linked to Tasks,
   Calendar, Content, and Service Requests
═══════════════════════════════════════════════════════════════ */
function opsExpiry(dateStr){
  if(!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "unknown";
  const days = Math.round((new Date(dateStr)-new Date())/86400000);
  if(days<0) return "expired"; if(days<=14) return "soon"; return "ok";
}
const OPS_EXPIRY_LABEL = { expired:"Expired", soon:"Renews soon", ok:"On track", unknown:"—" };

function Ops({ go }){
  const { state, actions, role, hasFeature } = useJDOS();
  const [tab,setTab] = useState("command");
  const canEdit = role.canEditTeam;

  return (
    <div>
      <TopBar title="Ops Controls" sub="Contracts · Vendors · QA & SOP · Compliance · Incidents" go={go}/>
      <div className="jdr-tabs">
        {hasFeature(role,"ops","command") && <button className={tab==="command"?"on":""} onClick={()=>setTab("command")}>Command Centre</button>}
        {hasFeature(role,"ops","contracts") && <button className={tab==="contracts"?"on":""} onClick={()=>setTab("contracts")}>Contracts & NDAs</button>}
        {hasFeature(role,"ops","subs") && <button className={tab==="subs"?"on":""} onClick={()=>setTab("subs")}>Subscriptions & Vendors</button>}
        {hasFeature(role,"ops","qa") && <button className={tab==="qa"?"on":""} onClick={()=>setTab("qa")}>QA & SOP Checklists</button>}
        {hasFeature(role,"ops","compliance") && <button className={tab==="compliance"?"on":""} onClick={()=>setTab("compliance")}>Compliance & Policy</button>}
        {hasFeature(role,"ops","incidents") && <button className={tab==="incidents"?"on":""} onClick={()=>setTab("incidents")}>Incidents & Escalations</button>}
      </div>
      {tab==="command" && <OpsCommandCentre go={go}/>}
      {tab==="contracts" && <OpsContracts canEdit={canEdit}/>}
      {tab==="subs" && <OpsSubscriptions canEdit={canEdit}/>}
      {tab==="qa" && <OpsQA canEdit={canEdit} go={go}/>}
      {tab==="compliance" && <OpsCompliance canEdit={canEdit}/>}
      {tab==="incidents" && <OpsIncidents canEdit={canEdit} go={go}/>}
      <style>{opsStyles()}</style>
    </div>
  );
}

/* ── COMMAND CENTRE — consolidated ops health, links out everywhere ── */
function OpsCommandCentre({ go }){
  const { state, role } = useJDOS();
  const me = role.person||role.label;
  const expContracts = state.contracts.filter(c=>opsExpiry(c.renewal)!=="ok");
  const expSubs = state.subscriptions.filter(s=>opsExpiry(s.renewal)!=="ok");
  const openIncidents = state.incidents.filter(i=>i.status==="Open");
  const failedQA = (state.qaChecklistRuns||[]).filter(r=>!r.passed).slice(-5).reverse();
  const unackedNotes = state.complianceNotes.filter(n=>!(state.complianceAcks[n.id]||[]).includes(me));
  const overdueTasks = state.tasks.filter(t=>t.status!=="Done" && t.dueDate && t.dueDate<new Date().toISOString().slice(0,10));
  const overdueRequests = state.serviceRequests.filter(r=>r.status!=="Resolved");
  const staleContent = state.content.filter(c=>c.stage!=="Published" && Math.round((new Date()-new Date(c.stageEnteredAt))/86400000)>7);
  const slaBreaches = state.serviceRequests.filter(r=>{ if(r.status==="Resolved"||r.firstResponseAt) return false; const hrs=(new Date()-new Date(r.createdAtISO))/3600000; const sla={high:4,medium:24,low:72}[r.priority]||24; return hrs>sla; });

  return (
    <>
      <div className="jdo-stat-grid" style={{marginBottom:"1rem"}}>
        <div className="jdo-stat jdo-stat--heart"><span className="jdo-stat__icon">▥</span><div className="jdo-stat__body"><strong>{expContracts.length+expSubs.length}</strong><span>Contracts/subs needing attention</span></div></div>
        <div className="jdo-stat jdo-stat--heart"><span className="jdo-stat__icon">⚑</span><div className="jdo-stat__body"><strong>{openIncidents.length}</strong><span>Open incidents</span></div></div>
        <div className="jdo-stat jdo-stat--orange"><span className="jdo-stat__icon">▢</span><div className="jdo-stat__body"><strong>{overdueTasks.length}</strong><span>Overdue tasks</span></div></div>
        <div className="jdo-stat jdo-stat--orange"><span className="jdo-stat__icon">◷</span><div className="jdo-stat__body"><strong>{overdueRequests.length}</strong><span>Open service requests</span></div></div>
        <div className="jdo-stat jdo-stat--gold"><span className="jdo-stat__icon">✎</span><div className="jdo-stat__body"><strong>{unackedNotes.length}</strong><span>Policies awaiting your ack</span></div></div>
        <div className="jdo-stat jdo-stat--teal"><span className="jdo-stat__icon">▢</span><div className="jdo-stat__body"><strong>{staleContent.length}</strong><span>Content stalled 7+ days</span></div></div>
        <div className="jdo-stat jdo-stat--heart"><span className="jdo-stat__icon">◷</span><div className="jdo-stat__body"><strong>{slaBreaches.length}</strong><span>Service requests over SLA</span></div></div>
      </div>

      <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
        <div className="card">
          <span className="eyebrow">Contracts & Subscriptions Needing Attention</span>
          <div className="jdt-table" style={{marginTop:".7rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Name</span><span>Renewal</span><span>Status</span></div>
            {[...expContracts.map(c=>({...c,kind:"Contract"})),...expSubs.map(s=>({...s,kind:"Subscription"}))].map(x=>(
              <div key={x.kind+x.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr"}}>
                <span>{x.name} <span className="mono" style={{color:"var(--muted)",fontSize:9.5}}>{x.kind}</span></span>
                <span className="mono">{x.renewal}</span>
                <span className={"pill "+(opsExpiry(x.renewal)==="expired"?"pill--red":"pill--amber")}>{OPS_EXPIRY_LABEL[opsExpiry(x.renewal)]}</span>
              </div>
            ))}
            {expContracts.length+expSubs.length===0 && <div className="jd-empty-state">Nothing expiring soon.</div>}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Open Incidents & Escalations</span>
          <div className="jdt-table" style={{marginTop:".7rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Title</span><span>Severity</span><span>Owner</span></div>
            {openIncidents.map(i=>(
              <div key={i.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr"}}>
                <span>{i.title}</span><span><span className={"pill "+(i.severity==="high"?"pill--red":"pill--amber")}>{i.severity}</span></span><span>{i.owner}</span>
              </div>
            ))}
            {openIncidents.length===0 && <div className="jd-empty-state">No open incidents.</div>}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Recent QA Failures — Content</span>
          <div className="jdt-table" style={{marginTop:".7rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Content</span><span>By</span><span>When</span></div>
            {failedQA.map(r=>{
              const c = state.content.find(x=>x.id===r.contentId);
              return (
                <div key={r.id||r.at} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("content")}>
                  <span>{c?.title||"(deleted item)"}</span><span>{r.by}</span><span className="mono">{new Date(r.at).toLocaleDateString()}</span>
                </div>
              );
            })}
            {failedQA.length===0 && <div className="jd-empty-state">No recent QA failures.</div>}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Content Stalled 7+ Days in Stage</span>
          <div className="jdt-table" style={{marginTop:".7rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Title</span><span>Stage</span><span>Days</span></div>
            {staleContent.map(c=>(
              <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("content")}>
                <span>{c.title}</span><span>{c.stage}</span><span className="mono" style={{color:"var(--heart)"}}>{Math.round((new Date()-new Date(c.stageEnteredAt))/86400000)}</span>
              </div>
            ))}
            {staleContent.length===0 && <div className="jd-empty-state">Nothing stalled.</div>}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Service Requests Over SLA</span>
          <div className="jdt-table" style={{marginTop:".7rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr"}}><span>Request</span><span>Priority</span><span>Assignee</span></div>
            {slaBreaches.map(r=>(
              <div key={r.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr",cursor:"pointer"}} onClick={()=>go("requests")}>
                <span>{r.title}</span><span><span className={"pill "+(r.priority==="high"?"pill--red":"pill--amber")}>{r.priority}</span></span><span>{r.assignee||"Unassigned"}</span>
              </div>
            ))}
            {slaBreaches.length===0 && <div className="jd-empty-state">No SLA breaches.</div>}
          </div>
        </div>
      </div>
    </>
  );
}

/* ── CONTRACTS ── */
function OpsContracts({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const [subTab,setSubTab] = useState("onfile");
  return (
    <div>
      <div className="jdo-subnav">
        <button className={subTab==="onfile"?"on":""} onClick={()=>setSubTab("onfile")}>On File</button>
        <button className={subTab==="templates"?"on":""} onClick={()=>setSubTab("templates")}>Template Builder</button>
        <button className={subTab==="clauses"?"on":""} onClick={()=>setSubTab("clauses")}>Clause Library</button>
        <button className={subTab==="generated"?"on":""} onClick={()=>setSubTab("generated")}>Generated Documents</button>
      </div>
      {subTab==="onfile" && (
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span className="eyebrow">Contracts & NDAs — Legacy Register</span>
          {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({name:"",renewal:"",status:"Active"})}>+ Add</button>}
        </div>
        <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".4rem"}}>Renewal dates automatically appear on the shared Calendar and in notifications 14 days out. For new documents, use the Template Builder → Generated Documents flow.</p>
        <div className="jdo-list" style={{marginTop:".6rem"}}>
          {state.contracts.map((c)=>(
            <div key={c.id} className="jdo-list__row">
              <span>{c.name}</span>
              <span className="mono">{c.renewal}</span>
              <span className={"pill "+(c.status==="Active"?"pill--green":c.status.toLowerCase().includes("due")?"pill--amber":"pill--red")}>{c.status}</span>
              {canEdit && <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" onClick={()=>setEditing({...c})}>✎</button>
                <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete contract?")) actions.deleteContract(c.id); }}>✕</button>
              </span>}
            </div>
          ))}
          {state.contracts.length===0 && <div className="jd-empty-state">No contracts on file.</div>}
        </div>
        {editing && (
          <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
            <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
              <div style={{padding:"1.5rem"}}>
                <span className="eyebrow">{editing.id?"Edit contract":"New contract"}</span>
                <div className="jdc-form-grid">
                  <label style={{gridColumn:"1/-1"}}>Name<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                  <label>Renewal date<input type="date" value={editing.renewal} onChange={e=>setEditing({...editing,renewal:e.target.value})}/></label>
                  <label>Status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}>
                    <option>Active</option><option>Renewal due</option><option>Expired — escalate</option>
                  </select></label>
                </div>
                <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                  <button className="btn btn--primary" disabled={!editing.name} onClick={()=>{ if(editing.id) actions.updateContract(editing.id,editing); else actions.addContract(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                  <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      )}
      {subTab==="templates" && <ContractTemplatesTab canEdit={canEdit}/>}
      {subTab==="clauses" && <ClauseLibraryTab canEdit={canEdit}/>}
      {subTab==="generated" && <GeneratedDocumentsTab canEdit={canEdit}/>}
    </div>
  );
}

const DOC_TYPES = ["Client Service Agreement","Client NDA","Employee Contract","Contractor Agreement","SLA","Vendor Agreement","Consent Form","Other"];

/* ── TEMPLATE BUILDER ── */
function ContractTemplatesTab({ canEdit }){
  const { state, actions } = useJDOS();
  const [editingTpl,setEditingTpl] = useState(null);
  const [newSecTitle,setNewSecTitle] = useState("");
  const [newSubTitle,setNewSubTitle] = useState({});
  const [showClausePicker,setShowClausePicker] = useState(null);
  const [showHistory,setShowHistory] = useState(null);
  const [newVar,setNewVar] = useState({label:"",defaultValue:""});
  const [newTplMeta,setNewTplMeta] = useState(null);

  function openTemplate(t){ setEditingTpl(JSON.parse(JSON.stringify(t))); }
  function createTemplate(){
    const id = actions.addContractTemplate({name:newTplMeta.name, docType:newTplMeta.docType, sections:[], variables:[]});
    setNewTplMeta(null);
  }
  function insertClause(secId,clause){
    actions.updateTemplateSection(editingTpl.id,secId,{body:(editingTpl.sections.find(s=>s.id===secId)?.body||"")+(editingTpl.sections.find(s=>s.id===secId)?.body?"\n\n":"")+clause.body});
    setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===secId?{...s,body:(s.body||"")+(s.body?"\n\n":"")+clause.body}:s)}));
    setShowClausePicker(null);
  }

  return (
    <div>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <span className="eyebrow">Document Templates</span>
            <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".3rem"}}>Client agreements, NDAs, employee contracts, SLAs, vendor agreements, consent forms — build once, generate many.</p>
          </div>
          {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setNewTplMeta({name:"",docType:"Client Service Agreement"})}>+ New template</button>}
        </div>
        <div className="jdct-grid" style={{marginTop:"1rem"}}>
          {state.contractTemplates.map(t=>(
            <div key={t.id} className="jdct-card">
              <div className="jdct-card__head">
                <span className="pill pill--gray">{t.docType}</span>
                <span className={"pill "+(t.status==="published"?"pill--green":"pill--amber")}>{t.status}</span>
              </div>
              <strong>{t.name}</strong>
              <span className="mono jdct-card__meta">v{t.version} · {t.sections?.length||0} section(s) · updated {new Date(t.updatedAt).toLocaleDateString()}</span>
              <div className="jdct-card__actions">
                {canEdit && <button className="btn btn--ghost btn--sm" onClick={()=>openTemplate(t)}>Edit</button>}
                <button className="btn btn--ghost btn--sm" onClick={()=>setShowHistory(t)}>History</button>
                {canEdit && <button className="btn btn--ghost btn--sm" onClick={()=>actions.duplicateContractTemplate(t.id)}>Duplicate</button>}
                {canEdit && <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>{ if(confirm(`Delete template "${t.name}"?`)) actions.deleteContractTemplate(t.id); }}>Delete</button>}
              </div>
            </div>
          ))}
          {state.contractTemplates.length===0 && <div className="jd-empty-state">No templates yet.</div>}
        </div>
      </div>

      {newTplMeta && (
        <div className="jd-palette-backdrop" onClick={()=>setNewTplMeta(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">New template</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Name<input value={newTplMeta.name} onChange={e=>setNewTplMeta({...newTplMeta,name:e.target.value})} placeholder="e.g. Vendor Master Agreement"/></label>
                <label style={{gridColumn:"1/-1"}}>Document type<select value={newTplMeta.docType} onChange={e=>setNewTplMeta({...newTplMeta,docType:e.target.value})}>{DOC_TYPES.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!newTplMeta.name.trim()} onClick={createTemplate}>Create & edit</button>
                <button className="btn btn--ghost" onClick={()=>setNewTplMeta(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingTpl && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingTpl(null)}>
          <div className="jd-palette jdc-modal jdct-editor" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"85vh",overflowY:"auto"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span className="eyebrow">Editing — {editingTpl.name}</span>
                <span className="pill pill--gray">v{editingTpl.version}</span>
              </div>

              <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
                <label style={{gridColumn:"1/-1"}}>Template name<input value={editingTpl.name} onChange={e=>setEditingTpl({...editingTpl,name:e.target.value})}/></label>
                <label>Document type<select value={editingTpl.docType} onChange={e=>setEditingTpl({...editingTpl,docType:e.target.value})}>{DOC_TYPES.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
                <label>Status<select value={editingTpl.status} onChange={e=>setEditingTpl({...editingTpl,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option></select></label>
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Merge Variables (this template)</span>
                <p style={{fontSize:11,color:"var(--muted)",margin:".3rem 0 .5rem"}}>Reference in section text as {"{{Label}}"} — filled in automatically when generating a document.</p>
                <div style={{display:"flex",flexWrap:"wrap",gap:".4rem"}}>
                  {(editingTpl.variables||[]).map(v=>(
                    <span key={v.key} className="pill pill--gray">{v.label}{canEdit && <button className="jdct-x" onClick={()=>{actions.removeTemplateVariable(editingTpl.id,v.key);setEditingTpl(t=>({...t,variables:t.variables.filter(x=>x.key!==v.key)}));}}>✕</button>}</span>
                  ))}
                  {(editingTpl.variables||[]).length===0 && <span style={{fontSize:11.5,color:"var(--muted)"}}>None yet — add from the library below.</span>}
                </div>
                {canEdit && (
                  <div style={{display:"flex",gap:".4rem",marginTop:".6rem",flexWrap:"wrap"}}>
                    <select value="" onChange={e=>{
                      if(!e.target.value) return;
                      const gv = state.variableLibrary.find(x=>x.id===e.target.value);
                      actions.addTemplateVariable(editingTpl.id,{label:gv.label,defaultValue:""});
                      setEditingTpl(t=>({...t,variables:[...(t.variables||[]),{label:gv.label,defaultValue:"",key:"tmp"+Date.now()}]}));
                    }} style={{padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}>
                      <option value="">+ Add from variable library…</option>
                      {Object.entries(state.variableLibrary.reduce((g,v)=>{(g[v.category]=g[v.category]||[]).push(v);return g;},{})).map(([cat,vars])=>(
                        <optgroup key={cat} label={cat}>{vars.filter(v=>!(editingTpl.variables||[]).some(ev=>ev.label===v.label)).map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</optgroup>
                      ))}
                    </select>
                    <input placeholder="Or create a new one…" value={newVar.label} onChange={e=>setNewVar({...newVar,label:e.target.value})} style={{flex:1,minWidth:160,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                    <select value={newVar.category||"General"} onChange={e=>setNewVar({...newVar,category:e.target.value})} style={{padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}>
                      {["General","Client","Employee","Contractor","SLA","Consent"].map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                    <button className="btn btn--ghost btn--sm" disabled={!newVar.label.trim()} onClick={()=>{
                      actions.addLibraryVariable({label:newVar.label,category:newVar.category||"General",source:null});
                      actions.addTemplateVariable(editingTpl.id,{label:newVar.label,defaultValue:""});
                      setEditingTpl(t=>({...t,variables:[...(t.variables||[]),{label:newVar.label,defaultValue:"",key:"tmp"+Date.now()}]}));
                      setNewVar({label:"",defaultValue:""});
                    }}>+ Create & add</button>
                  </div>
                )}
                <div style={{marginTop:".8rem"}}>
                  <span className="mono" style={{fontSize:10,color:"var(--muted)",letterSpacing:".05em"}}>FULL VARIABLE LIBRARY (click to copy merge tag)</span>
                  <div style={{display:"flex",flexWrap:"wrap",gap:".3rem",marginTop:".4rem"}}>
                    {state.variableLibrary.map(v=>(
                      <button key={v.id} className="jdct-vartag" title={`Click to copy {{${v.label}}}`} onClick={()=>{navigator.clipboard?.writeText(`{{${v.label}}}`);}}>{v.label}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Signatories</span>
                <p style={{fontSize:11,color:"var(--muted)",margin:".3rem 0 .5rem"}}>Who needs to sign this document — appears as a signature block at the end of the generated document.</p>
                <div style={{display:"flex",flexDirection:"column",gap:".5rem"}}>
                  {(editingTpl.signatories||[]).map(sg=>(
                    <div key={sg.id} className="jdct-sigrow">
                      <select value={sg.party} disabled={!canEdit} onChange={e=>{actions.updateTemplateSignatory(editingTpl.id,sg.id,{party:e.target.value});setEditingTpl(t=>({...t,signatories:t.signatories.map(x=>x.id===sg.id?{...x,party:e.target.value}:x)}));}}>
                        <option value="client">Client (linked client's contact)</option>
                        <option value="individual">Individual (named person)</option>
                        <option value="staff">Staff member</option>
                        <option value="director">Company — Director</option>
                        <option value="hoo">Company — Head of Operations</option>
                      </select>
                      {sg.party==="individual" && (
                        <>
                          <input placeholder="Name" disabled={!canEdit} value={sg.individualName||""} onChange={e=>{actions.updateTemplateSignatory(editingTpl.id,sg.id,{individualName:e.target.value});setEditingTpl(t=>({...t,signatories:t.signatories.map(x=>x.id===sg.id?{...x,individualName:e.target.value}:x)}));}}/>
                          <input placeholder="Title/role" disabled={!canEdit} value={sg.individualTitle||""} onChange={e=>{actions.updateTemplateSignatory(editingTpl.id,sg.id,{individualTitle:e.target.value});setEditingTpl(t=>({...t,signatories:t.signatories.map(x=>x.id===sg.id?{...x,individualTitle:e.target.value}:x)}));}}/>
                        </>
                      )}
                      {sg.party==="staff" && (
                        <select disabled={!canEdit} value={sg.staffName||""} onChange={e=>{actions.updateTemplateSignatory(editingTpl.id,sg.id,{staffName:e.target.value});setEditingTpl(t=>({...t,signatories:t.signatories.map(x=>x.id===sg.id?{...x,staffName:e.target.value}:x)}));}}>
                          <option value="">Select staff member…</option>
                          {state.staffDirectory.filter(u=>u.active).map(u=><option key={u.id} value={u.name}>{u.name}</option>)}
                        </select>
                      )}
                      {canEdit && <button className="jdc-iconbtn" onClick={()=>{actions.removeTemplateSignatory(editingTpl.id,sg.id);setEditingTpl(t=>({...t,signatories:t.signatories.filter(x=>x.id!==sg.id)}));}}>✕</button>}
                    </div>
                  ))}
                  {(editingTpl.signatories||[]).length===0 && <span style={{fontSize:11.5,color:"var(--muted)"}}>No signatories configured yet.</span>}
                </div>
                {canEdit && (
                  <button className="btn btn--ghost btn--sm" style={{marginTop:".6rem"}} onClick={()=>{actions.addTemplateSignatory(editingTpl.id,{party:"client"});setEditingTpl(t=>({...t,signatories:[...(t.signatories||[]),{id:"tmp"+Date.now(),party:"client"}]}));}}>+ Add signatory</button>
                )}
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Sections & Subsections</span>
                <div style={{display:"flex",flexDirection:"column",gap:".8rem",marginTop:".6rem"}}>
                  {(editingTpl.sections||[]).map(sec=>(
                    <div key={sec.id} className="jdct-section">
                      <div className="jdct-section__head">
                        <input value={sec.title} onChange={e=>{actions.updateTemplateSection(editingTpl.id,sec.id,{title:e.target.value});setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===sec.id?{...s,title:e.target.value}:s)}));}} style={{flex:1,fontWeight:600}}/>
                        {canEdit && <button className="btn btn--ghost btn--sm" onClick={()=>setShowClausePicker(sec.id)}>+ Clause</button>}
                        {canEdit && <button className="jdc-iconbtn" onClick={()=>{actions.deleteTemplateSection(editingTpl.id,sec.id);setEditingTpl(t=>({...t,sections:t.sections.filter(s=>s.id!==sec.id)}));}}>✕</button>}
                      </div>
                      <textarea rows="3" value={sec.body} onChange={e=>{actions.updateTemplateSection(editingTpl.id,sec.id,{body:e.target.value});setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===sec.id?{...s,body:e.target.value}:s)}));}} className="jdct-textarea"/>
                      {(sec.subsections||[]).map(sub=>(
                        <div key={sub.id} className="jdct-subsection">
                          <input value={sub.title} onChange={e=>{actions.updateTemplateSubsection(editingTpl.id,sec.id,sub.id,{title:e.target.value});setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===sec.id?{...s,subsections:s.subsections.map(su=>su.id===sub.id?{...su,title:e.target.value}:su)}:s)}));}} style={{fontWeight:600,fontSize:12.5}}/>
                          <textarea rows="2" value={sub.body} onChange={e=>{actions.updateTemplateSubsection(editingTpl.id,sec.id,sub.id,{body:e.target.value});setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===sec.id?{...s,subsections:s.subsections.map(su=>su.id===sub.id?{...su,body:e.target.value}:su)}:s)}));}} className="jdct-textarea"/>
                          {canEdit && <button className="jdc-iconbtn" onClick={()=>{actions.deleteTemplateSubsection(editingTpl.id,sec.id,sub.id);setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===sec.id?{...s,subsections:s.subsections.filter(su=>su.id!==sub.id)}:s)}));}}>✕</button>}
                        </div>
                      ))}
                      {canEdit && (
                        <div style={{display:"flex",gap:".4rem",marginTop:".3rem"}}>
                          <input placeholder="+ Add subsection…" value={newSubTitle[sec.id]||""} onChange={e=>setNewSubTitle({...newSubTitle,[sec.id]:e.target.value})} style={{flex:1,padding:".3rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:11.5}}/>
                          <button className="btn btn--ghost btn--sm" disabled={!newSubTitle[sec.id]?.trim()} onClick={()=>{actions.addTemplateSubsection(editingTpl.id,sec.id,newSubTitle[sec.id]);setEditingTpl(t=>({...t,sections:t.sections.map(s=>s.id===sec.id?{...s,subsections:[...(s.subsections||[]),{id:"tmp"+Date.now(),title:newSubTitle[sec.id],body:""}]}:s)}));setNewSubTitle({...newSubTitle,[sec.id]:""});}}>Add</button>
                        </div>
                      )}
                      {showClausePicker===sec.id && (
                        <div className="jdct-clausepicker">
                          <span className="mono" style={{fontSize:10,color:"var(--muted)"}}>INSERT FROM CLAUSE LIBRARY</span>
                          {state.clauseLibrary.map(cl=>(
                            <button key={cl.id} onClick={()=>insertClause(sec.id,cl)}>{cl.title} <span className="mono">({cl.category})</span></button>
                          ))}
                          <button className="btn btn--ghost btn--sm" onClick={()=>setShowClausePicker(null)}>Close</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {canEdit && (
                  <div style={{display:"flex",gap:".5rem",marginTop:".8rem"}}>
                    <input placeholder="+ Add section title…" value={newSecTitle} onChange={e=>setNewSecTitle(e.target.value)} style={{flex:1,padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
                    <button className="btn btn--primary btn--sm" disabled={!newSecTitle.trim()} onClick={()=>{actions.addTemplateSection(editingTpl.id,newSecTitle);setEditingTpl(t=>({...t,sections:[...(t.sections||[]),{id:"tmp"+Date.now(),title:newSecTitle,body:"",subsections:[]}]}));setNewSecTitle("");}}>Add section</button>
                  </div>
                )}
              </div>

              <div style={{display:"flex",gap:".5rem",marginTop:"1.4rem"}}>
                <button className="btn btn--primary" onClick={()=>{actions.updateContractTemplate(editingTpl.id,{name:editingTpl.name,docType:editingTpl.docType,status:editingTpl.status});setEditingTpl(null);}}>Save & close</button>
                <button className="btn btn--ghost" onClick={()=>setEditingTpl(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="jd-palette-backdrop" onClick={()=>setShowHistory(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Version history — {showHistory.name}</span>
              <div className="jdt-table" style={{marginTop:"1rem"}}>
                <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 1fr 1fr"}}><span>Version</span><span>By</span><span>Date</span></div>
                {[...(showHistory.versionHistory||[]),{version:showHistory.version,at:showHistory.updatedAt,by:"(current)"}].reverse().map((v,i)=>(
                  <div key={i} className="jdt-row" style={{gridTemplateColumns:"1fr 1fr 1fr"}}><span>v{v.version}</span><span>{v.by}</span><span className="mono">{new Date(v.at).toLocaleString()}</span></div>
                ))}
              </div>
              <button className="btn btn--ghost btn--sm" style={{marginTop:"1rem"}} onClick={()=>setShowHistory(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── CLAUSE LIBRARY ── */
function ClauseLibraryTab({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  function emptyClause(){ return { title:"", category:"General", tag:"standard", body:"" }; }
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <span className="eyebrow">Clause Library</span>
          <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".3rem"}}>Reusable, pre-approved clauses to drop into any template.</p>
        </div>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing(emptyClause())}>+ New clause</button>}
      </div>
      <div className="jdo-list" style={{marginTop:"1rem"}}>
        {state.clauseLibrary.map(cl=>(
          <div key={cl.id} className="jdo-list__row jdo-list__row--sub">
            <span>{cl.title}</span>
            <span className="pill pill--gray" style={{fontSize:10}}>{cl.category}</span>
            <span className={"pill "+(cl.tag==="needs_review"?"pill--amber":"pill--green")}>{cl.tag==="needs_review"?"Needs review":"Standard"}</span>
            {canEdit && <span style={{gap:".3rem"}}>
              <button className="jdc-iconbtn" onClick={()=>setEditing({...cl})}>✎</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this clause?")) actions.deleteClause(cl.id); }}>✕</button>
            </span>}
          </div>
        ))}
        {state.clauseLibrary.length===0 && <div className="jd-empty-state">No clauses yet.</div>}
      </div>
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit clause":"New clause"}</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Title<input value={editing.title} onChange={e=>setEditing({...editing,title:e.target.value})}/></label>
                <label>Category<input value={editing.category} onChange={e=>setEditing({...editing,category:e.target.value})}/></label>
                <label>Tag<select value={editing.tag} onChange={e=>setEditing({...editing,tag:e.target.value})}><option value="standard">Standard</option><option value="needs_review">Needs legal review</option></select></label>
                <label style={{gridColumn:"1/-1"}}>Clause text<textarea rows="4" value={editing.body} onChange={e=>setEditing({...editing,body:e.target.value})} className="jdct-textarea"/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.title.trim()} onClick={()=>{ if(editing.id) actions.updateClause(editing.id,editing); else actions.addClause(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── GENERATED DOCUMENTS ── */
function GeneratedDocumentsTab({ canEdit }){
  const { state, actions, role } = useJDOS();
  const [generating,setGenerating] = useState(null);
  const [viewing,setViewing] = useState(null);
  const [rejecting,setRejecting] = useState(null);
  const [rejectNote,setRejectNote] = useState("");

  function startGenerate(){ setGenerating({templateId:"", title:"", variableValues:{}, linkedClientId:"", linkedEmployeeId:"", expiresAt:""}); }
  function handleFile(id,e){
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>actions.attachSignedFile(id,{name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")});
    reader.readAsDataURL(file);
  }
  const STATUS_FLOW = ["Draft","Sent","Signed","Active","Expired"];

  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <span className="eyebrow">Generated Documents</span>
          <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".3rem"}}>Real contracts/NDAs/forms generated from a template, tracked through their lifecycle.</p>
        </div>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={startGenerate}>+ Generate from template</button>}
      </div>
      <div className="jdt-table" style={{marginTop:"1rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.6fr 1fr 1fr 1fr 1fr"}}><span>Title</span><span>Type</span><span>Linked</span><span>Status</span><span>Approval</span></div>
        {state.generatedContracts.map(c=>{
          const client = c.linkedClientId ? state.clients.find(x=>x.id===c.linkedClientId) : null;
          const emp = c.linkedEmployeeId ? state.employees.find(x=>x.id===c.linkedEmployeeId) : null;
          return (
            <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr 1fr 1fr",cursor:"pointer"}} onClick={()=>setViewing(c)}>
              <span>{c.title}</span>
              <span>{c.docType}</span>
              <span>{client?.name||emp?.name||"—"}</span>
              <span><span className={"pill "+(c.status==="Active"?"pill--green":c.status==="Expired"?"pill--red":"pill--amber")}>{c.status}</span></span>
              <span><span className={"pill "+(c.approvalStatus==="approved"?"pill--green":c.approvalStatus==="rejected"?"pill--red":c.approvalStatus==="pending"?"pill--amber":"pill--gray")}>{c.approvalStatus}</span></span>
            </div>
          );
        })}
        {state.generatedContracts.length===0 && <div className="jd-empty-state">No documents generated yet.</div>}
      </div>

      {generating && (
        <div className="jd-palette-backdrop" onClick={()=>setGenerating(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <span className="eyebrow">Generate a document</span>
              <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
                <label style={{gridColumn:"1/-1"}}>Template<select value={generating.templateId} onChange={e=>setGenerating({...generating,templateId:e.target.value})}>
                  <option value="">Select…</option>
                  {state.contractTemplates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                </select></label>
                {generating.templateId && (()=>{ const tpl=state.contractTemplates.find(t=>t.id===generating.templateId); return (
                  <>
                    <label style={{gridColumn:"1/-1"}}>Document title<input value={generating.title||tpl.name} onChange={e=>setGenerating({...generating,title:e.target.value})}/></label>
                    <label>Related client (optional)<select value={generating.linkedClientId} onChange={e=>{
                      const clientId=e.target.value; const client=state.clients.find(c=>c.id===clientId);
                      const autoVals={...generating.variableValues};
                      if(client) (tpl.variables||[]).forEach(v=>{ const gv=state.variableLibrary.find(x=>x.label===v.label && x.source?.startsWith("client.")); if(gv){ const field=gv.source.split(".")[1]; if(client[field]!==undefined) autoVals[v.label]=String(client[field]); } });
                      setGenerating({...generating,linkedClientId:clientId,variableValues:autoVals});
                    }}><option value="">None</option>{state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                    <label>Related employee (optional)<select value={generating.linkedEmployeeId} onChange={e=>{
                      const empId=e.target.value; const emp=state.employees.find(x=>x.id===empId);
                      const autoVals={...generating.variableValues};
                      if(emp) (tpl.variables||[]).forEach(v=>{ const gv=state.variableLibrary.find(x=>x.label===v.label && x.source?.startsWith("employee.")); if(gv){ const field=gv.source.split(".")[1]; if(emp[field]!==undefined) autoVals[v.label]=String(emp[field]); } });
                      setGenerating({...generating,linkedEmployeeId:empId,variableValues:autoVals});
                    }}><option value="">None</option>{state.employees.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
                    <label>Expiry date (optional)<input type="date" value={generating.expiresAt} onChange={e=>setGenerating({...generating,expiresAt:e.target.value})}/></label>
                    {(tpl.variables||[]).map(v=>(
                      <label key={v.key} style={{gridColumn:"1/-1"}}>{v.label}<input value={generating.variableValues[v.label]||""} onChange={e=>setGenerating({...generating,variableValues:{...generating.variableValues,[v.label]:e.target.value}})}/></label>
                    ))}
                  </>
                );})()}
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!generating.templateId} onClick={()=>{actions.generateContract(generating.templateId,generating);setGenerating(null);}}>Generate</button>
                <button className="btn btn--ghost" onClick={()=>setGenerating(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewing && (
        <div className="jd-palette-backdrop" onClick={()=>setViewing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"85vh",overflowY:"auto"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span className="eyebrow">{viewing.title}</span>
                <button className="jdc-iconbtn" title="Delete" onClick={()=>{ if(confirm("Delete this document?")){actions.deleteGeneratedContract(viewing.id);setViewing(null);} }}>✕</button>
              </div>

              <div className="jdct-doc-preview">
                {(viewing.sections||[]).map(sec=>(
                  <div key={sec.id}>
                    <strong>{sec.title}</strong>
                    <p>{Object.entries(viewing.variableValues||{}).reduce((txt,[k,v])=>txt.replaceAll(`{{${k}}}`,v||`{{${k}}}`),sec.body)}</p>
                    {(sec.subsections||[]).map(sub=>(
                      <div key={sub.id} style={{marginLeft:"1rem"}}><strong style={{fontSize:12}}>{sub.title}</strong><p>{sub.body}</p></div>
                    ))}
                  </div>
                ))}
                {(!viewing.sections||viewing.sections.length===0) && <div className="jd-empty-state">No content preview available.</div>}
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Lifecycle</span>
                <div style={{display:"flex",gap:".4rem",flexWrap:"wrap",marginTop:".5rem"}}>
                  {STATUS_FLOW.map(s=>(
                    <button key={s} className={"jdct-status-btn"+(viewing.status===s?" on":"")} onClick={()=>{actions.setGeneratedContractStatus(viewing.id,s);setViewing(v=>({...v,status:s}));}}>{s}</button>
                  ))}
                </div>
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Approval</span>
                {viewing.approvalStatus==="none" && canEdit && <button className="btn btn--ghost btn--sm" style={{marginTop:".4rem"}} onClick={()=>{actions.submitContractForApproval(viewing.id);setViewing(v=>({...v,approvalStatus:"pending"}));}}>Submit for Director approval</button>}
                {viewing.approvalStatus==="pending" && (
                  <div style={{display:"flex",gap:".5rem",marginTop:".4rem"}}>
                    <button className="btn btn--primary btn--sm" onClick={()=>{actions.approveGeneratedContract(viewing.id,role.label);setViewing(v=>({...v,approvalStatus:"approved",approvedBy:role.label}));}}>Approve</button>
                    <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>setRejecting(viewing)}>Reject</button>
                  </div>
                )}
                {viewing.approvalStatus==="approved" && <p style={{fontSize:12,color:"var(--green)",marginTop:".4rem"}}>✓ Approved by {viewing.approvedBy}</p>}
                {viewing.approvalStatus==="rejected" && <p style={{fontSize:12,color:"var(--heart)",marginTop:".4rem"}}>Rejected: {viewing.rejectionNote}</p>}
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Signed Document</span>
                {viewing.signedFile ? (
                  <div style={{marginTop:".5rem"}}>{viewing.signedFile.isImage ? <img src={viewing.signedFile.dataUrl} alt="" style={{maxWidth:120,borderRadius:6}}/> : <span>📄 {viewing.signedFile.name}</span>}</div>
                ) : (
                  <label className="btn btn--ghost btn--sm" style={{marginTop:".5rem",display:"inline-block",cursor:"pointer"}}>
                    Upload signed file<input type="file" style={{display:"none"}} onChange={e=>{handleFile(viewing.id,e);}}/>
                  </label>
                )}
              </div>

              {viewing.approvalStatus==="approved" ? (
                <div style={{marginTop:"1.2rem"}}>
                  <span className="eyebrow" style={{fontSize:11}}>Download (letterheaded)</span>
                  <div style={{display:"flex",gap:".5rem",marginTop:".5rem"}}>
                    <button className="btn btn--primary btn--sm" onClick={()=>downloadContractPDF(viewing,state.companySettings)}>⬇ Download PDF</button>
                    <button className="btn btn--ghost btn--sm" onClick={()=>downloadContractWord(viewing,state.companySettings)}>⬇ Download Word</button>
                  </div>
                </div>
              ) : (
                <p style={{marginTop:"1.2rem",fontSize:11.5,color:"var(--muted)"}}>🔒 Downloadable as PDF/Word once approved by the Director.</p>
              )}

              <button className="btn btn--ghost btn--sm" style={{marginTop:"1.4rem"}} onClick={()=>setViewing(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className="jd-palette-backdrop" onClick={()=>setRejecting(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Reject document</span>
              <textarea rows="3" placeholder="Reason…" value={rejectNote} onChange={e=>setRejectNote(e.target.value)} className="jdct-textarea" style={{marginTop:"1rem"}}/>
              <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                <button className="btn btn--primary btn--sm" onClick={()=>{actions.rejectGeneratedContract(rejecting.id,rejectNote);setRejecting(null);setRejectNote("");setViewing(v=>v&&({...v,approvalStatus:"rejected",rejectionNote:rejectNote}));}}>Confirm reject</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setRejecting(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── SUBSCRIPTIONS & VENDORS ── */
function OpsSubscriptions({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const totalMonthly = state.subscriptions.reduce((a,s)=>{ const n=Number((s.cost||"").replace(/[^0-9.]/g,""))||0; return a+n; },0);
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Subscriptions & Vendors</span>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({name:"",renewal:"",cost:"",type:"Software"})}>+ Add</button>}
      </div>
      <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".4rem"}}>Total recurring: <strong style={{color:"var(--teal-ink)"}}>KES {totalMonthly.toLocaleString()}/mo</strong> across {state.subscriptions.length} line items.</p>
      <div className="jdo-list" style={{marginTop:".6rem"}}>
        {state.subscriptions.map((s)=>(
          <div key={s.id} className="jdo-list__row jdo-list__row--sub">
            <span>{s.name} <span className="pill pill--gray" style={{fontSize:9.5}}>{s.type||"Software"}</span></span>
            <span className="mono">{s.renewal}</span>
            <span className="mono" style={{color:"var(--muted)"}}>{s.cost}</span>
            <span className={"pill "+(opsExpiry(s.renewal)==="expired"?"pill--red":opsExpiry(s.renewal)==="soon"?"pill--amber":"pill--green")}>{OPS_EXPIRY_LABEL[opsExpiry(s.renewal)]}</span>
            {canEdit && <span style={{gap:".3rem"}}>
              <button className="jdc-iconbtn" onClick={()=>setEditing({...s})}>✎</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Remove?")) actions.deleteSubscription(s.id); }}>✕</button>
            </span>}
          </div>
        ))}
        {state.subscriptions.length===0 && <div className="jd-empty-state">Nothing on file.</div>}
      </div>
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit subscription/vendor":"New subscription/vendor"}</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Name<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                <label>Type<select value={editing.type||"Software"} onChange={e=>setEditing({...editing,type:e.target.value})}>
                  <option>Software</option><option>Vendor</option><option>Contractor</option><option>Other</option>
                </select></label>
                <label>Renewal date<input type="date" value={editing.renewal} onChange={e=>setEditing({...editing,renewal:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Cost<input value={editing.cost} onChange={e=>setEditing({...editing,cost:e.target.value})} placeholder="e.g. KES 18,400/mo"/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.name} onClick={()=>{ if(editing.id) actions.updateSubscription(editing.id,editing); else actions.addSubscription(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── QA & SOP CHECKLISTS ── */
function OpsQA({ canEdit, go }){
  const { state, actions, role } = useJDOS();
  const [newItem,setNewItem] = useState("");
  const [editingIdx,setEditingIdx] = useState(null);
  const [runFor,setRunFor] = useState(null);
  const [runState,setRunState] = useState([]);
  const recentRuns = [...(state.qaChecklistRuns||[])].reverse().slice(0,10);
  const eligibleContent = state.content.filter(c=>["Client Approval","Scheduled"].includes(c.stage));

  function startRun(content){ setRunFor(content); setRunState(state.qaChecklist.map(it=>({item:it.item,status:"pending"}))); }
  function cycleRunItem(i){ setRunState(s=>s.map((it,idx)=>idx===i?{...it,status:it.status==="pass"?"fail":it.status==="fail"?"pending":"pass"}:it)); }
  function submitRun(){ actions.runQAChecklist(runFor.id, runState, role.person||role.label); setRunFor(null); }

  return (
    <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span className="eyebrow">Master QA / Pre-Delivery Checklist</span>
        </div>
        <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".4rem"}}>This is the standard checklist run against any content item before it goes to the client or gets scheduled.</p>
        <div className="jdo-qa" style={{marginTop:".6rem"}}>
          {state.qaChecklist.map((item,i)=>(
            <div key={i} className="jdo-qa__editrow">
              {editingIdx===i ? (
                <input autoFocus defaultValue={item.item} onKeyDown={e=>{if(e.key==="Enter"){actions.updateQAChecklistItem(i,{item:e.target.value});setEditingIdx(null);}}} onBlur={e=>{actions.updateQAChecklistItem(i,{item:e.target.value});setEditingIdx(null);}} style={{flex:1,padding:".3rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
              ) : <span>{item.item}</span>}
              {canEdit && <span style={{display:"flex",gap:".3rem"}}>
                <button className="jdc-iconbtn" onClick={()=>setEditingIdx(i)}>✎</button>
                <button className="jdc-iconbtn" onClick={()=>actions.removeQAChecklistItem(i)}>✕</button>
              </span>}
            </div>
          ))}
        </div>
        {canEdit && (
          <div style={{display:"flex",gap:".5rem",marginTop:".8rem"}}>
            <input placeholder="Add a checklist item…" value={newItem} onChange={e=>setNewItem(e.target.value)} style={{flex:1,padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
            <button className="btn btn--primary btn--sm" disabled={!newItem.trim()} onClick={()=>{actions.addQAChecklistItem(newItem.trim());setNewItem("");}}>Add</button>
          </div>
        )}
      </div>

      <div className="card">
        <span className="eyebrow">Run QA Against a Content Item</span>
        <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".4rem"}}>Items awaiting client approval or scheduling — run the checklist before it goes out.</p>
        <div className="jdt-table" style={{marginTop:".6rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr .8fr"}}><span>Title</span><span>Stage</span><span></span></div>
          {eligibleContent.map(c=>(
            <div key={c.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr .8fr"}}>
              <span>{c.title}</span><span>{c.stage}</span>
              <span><button className="btn btn--ghost btn--sm" onClick={()=>startRun(c)}>Run QA</button></span>
            </div>
          ))}
          {eligibleContent.length===0 && <div className="jd-empty-state">Nothing awaiting QA right now.</div>}
        </div>
      </div>

      <div className="card" style={{gridColumn:"1/-1"}}>
        <span className="eyebrow">Recent QA Runs</span>
        <div className="jdt-table" style={{marginTop:".6rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr 1fr .6fr"}}><span>Content</span><span>By</span><span>When</span><span>Result</span><span></span></div>
          {recentRuns.map(r=>{
            const c = state.content.find(x=>x.id===r.contentId);
            return (
              <div key={r.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr 1fr .6fr"}}>
                <span style={{cursor:"pointer"}} onClick={()=>go("content")}>{c?.title||"(deleted item)"}</span>
                <span>{r.by}</span><span className="mono">{new Date(r.at).toLocaleString()}</span>
                <span><span className={"pill "+(r.passed?"pill--green":"pill--red")}>{r.passed?"Passed":"Issues found"}</span></span>
                {canEdit && <span><button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this QA run record?")) actions.deleteQAChecklistRun(r.id); }}>✕</button></span>}
              </div>
            );
          })}
          {recentRuns.length===0 && <div className="jd-empty-state">No QA runs logged yet.</div>}
        </div>
      </div>

      {runFor && (
        <div className="jd-palette-backdrop" onClick={()=>setRunFor(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">QA Run — {runFor.title}</span>
              <div className="jdo-qa" style={{marginTop:"1rem"}}>
                {runState.map((it,i)=>(
                  <button key={i} className="jdo-qa__row" onClick={()=>cycleRunItem(i)}>
                    <span className={"pill "+(it.status==="pass"?"pill--green":it.status==="fail"?"pill--red":"pill--gray")}>{it.status}</span>
                    <span>{it.item}</span>
                  </button>
                ))}
              </div>
              <p style={{fontSize:11,color:"var(--muted)",marginTop:".6rem"}}>Click a row to cycle status.</p>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={submitRun}>Submit QA run</button>
                <button className="btn btn--ghost" onClick={()=>setRunFor(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── COMPLIANCE & POLICY ── */
function OpsCompliance({ canEdit }){
  const { state, actions, role, roster } = useJDOS();
  const me = role.person||role.label;
  const [newNote,setNewNote] = useState("");
  const [editingNote,setEditingNote] = useState(null);

  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Healthcare Compliance & Policy Notes</span>
      </div>
      <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".4rem"}}>Every staff member should acknowledge each note. Track who hasn't below.</p>
      <div className="jdo-compliance" style={{marginTop:".6rem"}}>
        {state.complianceNotes.map(n=>{
          const acked = state.complianceAcks[n.id]||[];
          const iAcked = acked.includes(me);
          return (
            <li key={n.id} className="jdo-compliance__item">
              {editingNote===n.id ? (
                <div style={{display:"flex",gap:".5rem",flex:1}}>
                  <input autoFocus defaultValue={n.text} onKeyDown={e=>{if(e.key==="Enter"){actions.updateComplianceNote(n.id,e.target.value);setEditingNote(null);}}} id={"edit-"+n.id} style={{flex:1,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
                  <button className="btn btn--ghost btn--sm" onClick={()=>{const v=document.getElementById("edit-"+n.id).value;actions.updateComplianceNote(n.id,v);setEditingNote(null);}}>Save</button>
                </div>
              ) : (
                <>
                  <span style={{flex:1}}>{n.text}</span>
                  <span className="jdo-compliance__ack mono">{acked.length} acknowledged</span>
                  <button className={"btn btn--sm "+(iAcked?"btn--ghost":"btn--primary")} disabled={iAcked} onClick={()=>actions.acknowledgeComplianceNote(n.id,me)}>{iAcked?"✓ Acknowledged":"Acknowledge"}</button>
                  {canEdit && <button className="jdc-iconbtn" onClick={()=>setEditingNote(n.id)}>✎</button>}
                  {canEdit && <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete this note?")) actions.deleteComplianceNote(n.id); }}>✕</button>}
                </>
              )}
            </li>
          );
        })}
        {state.complianceNotes.length===0 && <div className="jd-empty-state">No compliance notes yet.</div>}
      </div>
      {canEdit && (
        <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
          <input placeholder="Add a new compliance/policy note…" value={newNote} onChange={e=>setNewNote(e.target.value)} style={{flex:1,padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
          <button className="btn btn--primary btn--sm" disabled={!newNote.trim()} onClick={()=>{actions.addComplianceNote(newNote.trim());setNewNote("");}}>Add</button>
        </div>
      )}
      {canEdit && (
        <div style={{marginTop:"1.2rem"}}>
          <span className="mono" style={{fontSize:10.5,color:"var(--muted)",letterSpacing:".06em"}}>ACKNOWLEDGMENT GAPS</span>
          <div style={{display:"flex",flexDirection:"column",gap:".4rem",marginTop:".5rem"}}>
            {state.complianceNotes.map(n=>{
              const acked = state.complianceAcks[n.id]||[];
              const missing = roster.filter(p=>!acked.includes(p));
              if(missing.length===0) return null;
              return <div key={n.id} style={{fontSize:11.5,color:"var(--muted)"}}><strong style={{color:"var(--teal-ink)"}}>{n.text.slice(0,40)}…</strong> — pending: {missing.join(", ")}</div>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── INCIDENTS & ESCALATIONS ── */
function OpsIncidents({ canEdit, go }){
  const { state, actions, role, roster } = useJDOS();
  const [editing,setEditing] = useState(null);
  const [resolving,setResolving] = useState(null);
  const [resolutionText,setResolutionText] = useState("");
  const open = state.incidents.filter(i=>i.status==="Open");
  const resolved = state.incidents.filter(i=>i.status==="Resolved");

  function emptyIncident(){ return { title:"", description:"", severity:"medium", owner:role.person||role.label, clientId:"" }; }

  return (
    <div>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span className="eyebrow">Open Incidents</span>
          <button className="btn btn--primary btn--sm" onClick={()=>setEditing(emptyIncident())}>+ Log incident</button>
        </div>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.8fr 1fr 1fr 1fr 1fr"}}><span>Title</span><span>Severity</span><span>Owner</span><span>Client</span><span>Actions</span></div>
          {open.map(i=>{
            const client = state.clients.find(c=>c.id===i.clientId);
            return (
              <div key={i.id} className="jdt-row" style={{gridTemplateColumns:"1.8fr 1fr 1fr 1fr 1fr"}}>
                <span>{i.title}</span>
                <span><span className={"pill "+(i.severity==="high"?"pill--red":i.severity==="low"?"pill--gray":"pill--amber")}>{i.severity}</span></span>
                <span>{i.owner}</span>
                <span>{client?.name||"—"}</span>
                <span style={{gap:".3rem"}}>
                  {!i.linkedTaskId ? <button className="jdc-iconbtn" title="Convert to task" onClick={()=>actions.convertIncidentToTask(i.id)}>→T</button> : <button className="jdc-iconbtn" title="Open linked task" onClick={()=>go("tasks")}>☑</button>}
                  {i.linkedRequestId && <button className="jdc-iconbtn" title="Open linked request" onClick={()=>go("requests")}>◷</button>}
                  <button className="jdc-iconbtn" title="Edit" onClick={()=>setEditing({...i})}>✎</button>
                  <button className="jdc-iconbtn" title="Resolve" onClick={()=>{setResolving(i);setResolutionText("");}}>✓</button>
                  <button className="jdc-iconbtn" title="Delete" onClick={()=>{ if(confirm("Delete this incident?")) actions.deleteIncident(i.id); }}>✕</button>
                </span>
              </div>
            );
          })}
          {open.length===0 && <div className="jd-empty-state">No open incidents — clean slate.</div>}
        </div>
      </div>

      <div className="card" style={{marginTop:"1rem"}}>
        <span className="eyebrow">Resolved / Escalation History</span>
        <div className="jdt-table" style={{marginTop:".7rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.8fr 1fr 1fr 1fr"}}><span>Title</span><span>Owner</span><span>Resolved</span><span>Resolution</span></div>
          {resolved.map(i=>(
            <div key={i.id} className="jdt-row" style={{gridTemplateColumns:"1.8fr 1fr 1fr 1fr"}}>
              <span>{i.title}</span><span>{i.owner}</span><span className="mono">{i.resolvedAt?new Date(i.resolvedAt).toLocaleDateString():""}</span>
              <span style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:".4rem"}}><span style={{color:"var(--muted)",fontSize:11.5}}>{i.resolution}</span><button className="jdc-iconbtn" title="Reopen" onClick={()=>actions.reopenIncident(i.id)}>↩</button></span>
            </div>
          ))}
          {resolved.length===0 && <div className="jd-empty-state">Nothing resolved yet.</div>}
        </div>
      </div>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit incident":"Log an incident"}</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Title<input value={editing.title} onChange={e=>setEditing({...editing,title:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Description<input value={editing.description} onChange={e=>setEditing({...editing,description:e.target.value})}/></label>
                <label>Severity<select value={editing.severity} onChange={e=>setEditing({...editing,severity:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
                <label>Owner<select value={editing.owner} onChange={e=>setEditing({...editing,owner:e.target.value})}>{roster.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
                <label style={{gridColumn:"1/-1"}}>Related client (optional)<select value={editing.clientId||""} onChange={e=>setEditing({...editing,clientId:e.target.value||null})}><option value="">None</option>{state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                <label style={{gridColumn:"1/-1"}}>Related service request (optional)<select value={editing.linkedRequestId||""} onChange={e=>setEditing({...editing,linkedRequestId:e.target.value||null})}><option value="">None</option>{state.serviceRequests.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.title} onClick={()=>{ if(editing.id) actions.updateIncident(editing.id,editing); else actions.addIncident(editing); setEditing(null); }}>{editing.id?"Save":"Log incident"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {resolving && (
        <div className="jd-palette-backdrop" onClick={()=>setResolving(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Resolve — {resolving.title}</span>
              <textarea rows="3" placeholder="What was done to resolve this?" value={resolutionText} onChange={e=>setResolutionText(e.target.value)} style={{width:"100%",marginTop:"1rem",padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13,fontFamily:"var(--font-body)"}}/>
              <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                <button className="btn btn--primary btn--sm" onClick={()=>{actions.resolveIncident(resolving.id,resolutionText);setResolving(null);}}>Confirm resolved</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setResolving(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function opsStyles(){ return `
  .jdo-subnav{display:flex;gap:.4rem;margin-bottom:1rem;border-bottom:1px solid var(--border);padding-bottom:.6rem;flex-wrap:wrap}
  .jdo-subnav button{padding:.45rem .9rem;font-size:12px;color:var(--muted);border-radius:6px}
  .jdo-subnav button.on{background:var(--teal-ink);color:var(--snow)}
  .jdct-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:.8rem}
  .jdct-card{background:var(--surface-2);border-radius:10px;padding:1rem;display:flex;flex-direction:column;gap:.4rem}
  .jdct-card__head{display:flex;justify-content:space-between;gap:.4rem}
  .jdct-card strong{font-size:13.5px;color:var(--teal-ink)}
  .jdct-card__meta{font-size:10px;color:var(--muted)}
  .jdct-card__actions{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem}
  .jdct-editor{width:min(760px,94vw)}
  .jdct-section{background:var(--surface-2);border-radius:8px;padding:.8rem}
  .jdct-section__head{display:flex;gap:.4rem;align-items:center;margin-bottom:.4rem}
  .jdct-section__head input{padding:.4rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:13px}
  .jdct-textarea{width:100%;padding:.5rem .6rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px;font-family:var(--font-body);resize:vertical;color:var(--teal-ink)}
  .jdct-subsection{margin:.5rem 0 .5rem 1rem;padding:.6rem;background:var(--surface);border-radius:6px;display:flex;flex-direction:column;gap:.3rem}
  .jdct-subsection input{padding:.3rem .5rem;border:1px solid var(--border);border-radius:6px}
  .jdct-clausepicker{margin-top:.5rem;background:var(--surface);border:1px dashed var(--border);border-radius:8px;padding:.6rem;display:flex;flex-direction:column;gap:.3rem}
  .jdct-clausepicker button{text-align:left;font-size:12px;padding:.4rem .6rem;border-radius:6px;color:var(--teal-ink)}
  .jdct-clausepicker button:hover{background:var(--surface-2)}
  .jdct-x{margin-left:.3rem;color:var(--heart);font-size:10px}
  .jdct-vartag{font-size:10.5px;padding:.25rem .55rem;border-radius:999px;background:var(--surface-2);color:var(--teal-ink);border:1px solid var(--border)}
  .jdct-vartag:hover{border-color:var(--teal);background:color-mix(in oklab,var(--teal) 10%,var(--surface-2))}
  .jdct-sigrow{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;background:var(--surface-2);padding:.5rem .7rem;border-radius:8px}
  .jdct-sigrow select,.jdct-sigrow input{padding:.35rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:12px}
  .jdct-sigrow input{flex:1;min-width:100px}
  .jdct-sig-preview{margin-top:1.4rem;padding-top:1rem;border-top:1px dashed var(--border)}
  .jdct-sig-grid{display:grid;grid-template-columns:1fr;gap:1.8rem;margin-top:.9rem;max-width:340px}
  .jdct-sig-block{display:flex;flex-direction:column;gap:.5rem}
  .jdct-sig-line{border-bottom:1px solid var(--teal-ink);width:220px;height:36px}
  .jdct-sig-img{height:36px;width:auto;max-width:140px;object-fit:contain;display:block}
  .jdct-sig-block strong{font-size:12.5px;color:var(--teal-ink);margin-top:.4rem}
  .jdct-sig-block .mono{font-size:10px;color:var(--muted)}
  .jdct-status-btn{padding:.4rem .8rem;border-radius:999px;border:1px solid var(--border);font-size:11.5px;color:var(--muted)}
  .jdct-status-btn.on{background:var(--teal-ink);color:var(--snow);border-color:var(--teal-ink)}
  .jdct-doc-preview{margin-top:.7rem;background:var(--surface-2);border-radius:8px;padding:1rem;max-height:260px;overflow-y:auto;display:flex;flex-direction:column;gap:.8rem}
  .jdct-doc-preview strong{font-size:12.5px;color:var(--teal-ink)}
  .jdct-doc-preview p{font-size:12px;color:var(--teal-ink);margin:.2rem 0 0;line-height:1.5}
  .jdo-stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:.8rem}
  .jdo-stat{display:flex;align-items:center;gap:.8rem;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:.9rem 1rem}
  .jdo-stat__icon{width:36px;height:36px;flex-shrink:0;display:grid;place-items:center;border-radius:9px;font-size:16px}
  .jdo-stat--teal .jdo-stat__icon{background:color-mix(in oklab,var(--teal) 14%,var(--surface));color:var(--teal-ink)}
  .jdo-stat--orange .jdo-stat__icon{background:color-mix(in oklab,var(--orange) 16%,var(--surface));color:var(--orange-deep)}
  .jdo-stat--heart .jdo-stat__icon{background:color-mix(in oklab,var(--heart) 14%,var(--surface));color:var(--heart)}
  .jdo-stat--gold .jdo-stat__icon{background:color-mix(in oklab,#C9992F 18%,var(--surface));color:#8a6a1f}
  .jdo-stat__body{display:flex;flex-direction:column;min-width:0}
  .jdo-stat__body strong{font-family:var(--font-display);font-size:20px;color:var(--teal-ink);line-height:1.1}
  .jdo-stat__body span{font-size:11px;color:var(--muted);margin-top:.2rem}

  .jdo-list{display:flex;flex-direction:column;gap:.5rem}
  .jdo-list__row{display:grid;grid-template-columns:2fr 1fr auto auto;gap:.8rem;align-items:center;font-size:12.5px;padding:.5rem 0;border-bottom:1px solid var(--border)}
  .jdo-list__row--sub{grid-template-columns:2fr 1fr 1fr auto auto}
  .jdo-list__row:last-child{border-bottom:none}
  .jdo-qa{display:flex;flex-direction:column;gap:.4rem}
  .jdo-qa__row{display:flex;align-items:center;gap:.8rem;text-align:left;font-size:13px;padding:.4rem;border-radius:6px}
  .jdo-qa__row:hover{background:var(--surface-2)}
  .jdo-qa__editrow{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding:.4rem .2rem;border-bottom:1px solid var(--border)}
  .jdo-qa__editrow:last-child{border-bottom:none}
  .jdo-compliance{list-style:none;display:flex;flex-direction:column;gap:.7rem}
  .jdo-compliance__item{display:flex;align-items:center;gap:.7rem;font-size:12.5px;padding:.7rem .9rem;background:var(--surface-2);border-radius:8px;color:var(--teal-ink);flex-wrap:wrap}
  .jdo-compliance__ack{font-size:10px;color:var(--muted)}
`; }
function docHTMLFromContract(viewing, cs){
  const filledSections = (viewing.sections||[]).map(sec=>{
    const body = Object.entries(viewing.variableValues||{}).reduce((txt,[k,v])=>txt.replaceAll(`{{${k}}}`,v||`{{${k}}}`),sec.body||"");
    const subs = (sec.subsections||[]).map(sub=>`<div style="margin-left:1rem;margin-top:.5rem"><strong style="font-size:12px">${sub.title}</strong><p style="font-size:12px;margin-top:.2rem">${sub.body||""}</p></div>`).join("");
    return `<div style="margin-bottom:1.1rem"><strong style="font-size:13.5px;color:#164E45">${sec.title}</strong><p style="font-size:12.5px;margin-top:.3rem;line-height:1.6">${body}</p>${subs}</div>`;
  }).join("");
  const sigBlocks = (viewing.signatories||[]).map(sg=>`<div class="ltr-sig">${sg.resolvedSignatureUrl?`<img src="${sg.resolvedSignatureUrl}" alt="Signature"/><span style="color:#2F8F6A">✓ Pre-signed on file</span>`:`<div class="ltr-sig__line"></div><span>Signature</span>`}<strong>${sg.resolvedName||"—"}</strong><span>${sg.resolvedTitle||(sg.party==="client"?"Client":sg.party==="director"?"Director":sg.party==="hoo"?"Head of Operations":"")}</span><span>Date: ${sg.resolvedSignatureUrl?new Date().toLocaleDateString():"__________"}</span></div>`).join("");
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${viewing.title}</title>
  <style>
    body{font-family:Georgia,serif;padding:2rem 2rem 3.5rem;max-width:800px;margin:0 auto;color:#1a1a1a;position:relative}
    .ltr-header{display:flex;align-items:center;justify-content:space-between;gap:1.5rem;border-bottom:2px solid #164E45;padding-bottom:1.1rem;margin-bottom:1.6rem}
    .ltr-brand img{height:64px;object-fit:contain;display:block}
    .ltr-contact{display:flex;flex-direction:column;align-items:flex-end;gap:.35rem;text-align:right}
    .ltr-contact div{display:flex;gap:.5rem;align-items:baseline}
    .ltr-contact .lbl{font-size:9px;color:#FF7A00;letter-spacing:.12em;font-weight:700;font-family:Arial,sans-serif}
    .ltr-contact .val{font-size:11px;color:#333}
    .ltr-footer{padding-top:.6rem;border-top:1px solid #ddd;font-size:9.5px;color:#999;text-align:center;margin-top:2rem}
    @media print{ .ltr-footer{position:fixed;left:0;right:0;bottom:0;background:#fff;margin-top:0} }
    .ltr-sigs{margin-top:2.5rem;padding-top:1.2rem;border-top:1px dashed #ccc;display:flex;flex-direction:column;gap:1.8rem;max-width:340px}
    .ltr-sig{display:flex;flex-direction:column;gap:.4rem}
    .ltr-sig__line{border-bottom:1px solid #164E45;width:220px;height:36px}
    .ltr-sig img{height:36px;width:auto;max-width:140px;object-fit:contain;display:block}
    .ltr-sig strong{display:block;font-size:12.5px;color:#164E45;margin-top:.4rem}
    .ltr-sig span{display:block;font-size:10px;color:#888}
  </style>
  </head><body>
    <div class="ltr-header">
      <div class="ltr-brand"><img src="${cs.logoDataUrl||"assets/logo.png"}"/></div>
      <div class="ltr-contact">
        ${cs.address?`<div><span class="lbl">ADDRESS</span><span class="val">${cs.address}</span></div>`:""}
        ${cs.phone?`<div><span class="lbl">TEL</span><span class="val">${cs.phone}</span></div>`:""}
        ${cs.supportEmail?`<div><span class="lbl">EMAIL</span><span class="val">${cs.supportEmail}</span></div>`:""}
        ${cs.website?`<div><span class="lbl">WEB</span><span class="val">${cs.website}</span></div>`:""}
      </div>
    </div>
    <h2 style="font-size:18px;color:#164E45">${viewing.title}</h2>
    ${filledSections}
    ${sigBlocks?`<div class="ltr-sigs">${sigBlocks}</div>`:""}
    <div class="ltr-footer">${(window.JDOS_BRAND.showPlatformCredit!==false)?window.JDOS_BRAND.platformCredit:""}</div>
  </body></html>`;
}
function docHTMLFromContractWord(viewing, cs, logoSrc){
  const filledSections = (viewing.sections||[]).map(sec=>{
    const body = Object.entries(viewing.variableValues||{}).reduce((txt,[k,v])=>txt.replaceAll(`{{${k}}}`,v||`{{${k}}}`),sec.body||"");
    const subs = (sec.subsections||[]).map(sub=>`<div style="margin-left:24pt;margin-top:8pt"><strong style="font-size:12pt">${sub.title}</strong><p style="font-size:11pt;margin-top:3pt">${sub.body||""}</p></div>`).join("");
    return `<div style="margin-bottom:16pt"><strong style="font-size:13pt;color:#164E45">${sec.title}</strong><p style="font-size:11.5pt;margin-top:5pt;line-height:1.6">${body}</p>${subs}</div>`;
  }).join("");
  const contactRows = [
    cs.address?`<tr><td style="font-size:8pt;color:#FF7A00;letter-spacing:1pt;font-weight:bold;padding:2pt 0">ADDRESS</td><td style="font-size:10pt;color:#333;padding:2pt 0 2pt 8pt">${cs.address}</td></tr>`:"",
    cs.phone?`<tr><td style="font-size:8pt;color:#FF7A00;letter-spacing:1pt;font-weight:bold;padding:2pt 0">TEL</td><td style="font-size:10pt;color:#333;padding:2pt 0 2pt 8pt">${cs.phone}</td></tr>`:"",
    cs.supportEmail?`<tr><td style="font-size:8pt;color:#FF7A00;letter-spacing:1pt;font-weight:bold;padding:2pt 0">EMAIL</td><td style="font-size:10pt;color:#333;padding:2pt 0 2pt 8pt">${cs.supportEmail}</td></tr>`:"",
    cs.website?`<tr><td style="font-size:8pt;color:#FF7A00;letter-spacing:1pt;font-weight:bold;padding:2pt 0">WEB</td><td style="font-size:10pt;color:#333;padding:2pt 0 2pt 8pt">${cs.website}</td></tr>`:"",
  ].join("");
  const sigCellArr = (viewing.signatories||[]).map(sg=>`
    <tr><td style="padding:0 0 22pt 0">
      <table cellpadding="0" cellspacing="0"><tr><td>
        ${sg.resolvedSignatureUrl
          ? `<img src="${sg.resolvedSignatureUrl}" style="height:30pt;width:auto;max-width:130pt;object-fit:contain;display:block"/>`
          : `<div style="border-bottom:1pt solid #164E45;width:220pt;height:30pt"></div>`}
      </td></tr>
      ${sg.resolvedSignatureUrl?`<tr><td style="font-size:9pt;color:#2F8F6A;padding:3pt 0 0">&#10003; Pre-signed on file</td></tr>`:`<tr><td style="font-size:9pt;color:#888;padding:3pt 0 0">Signature</td></tr>`}
      <tr><td style="font-size:12pt;color:#164E45;font-weight:bold;padding:8pt 0 0">${sg.resolvedName||"—"}</td></tr>
      <tr><td style="font-size:9pt;color:#888;padding:2pt 0 0">${sg.resolvedTitle||(sg.party==="client"?"Client":sg.party==="director"?"Director":sg.party==="hoo"?"Head of Operations":"")}</td></tr>
      <tr><td style="font-size:9pt;color:#888;padding:8pt 0 0">Date: ${sg.resolvedSignatureUrl?new Date().toLocaleDateString():"____________________"}</td></tr>
      </table>
    </td></tr>`);
  const sigArr = viewing.signatories||[];
  const sigRows = sigCellArr;
  return `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
  <head><meta charset="UTF-8"><title>${viewing.title}</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
  <style>body{font-family:Georgia,'Times New Roman',serif;color:#1a1a1a;margin:36pt}</style>
  </head><body>
    <table width="100%" style="border-bottom:2pt solid #164E45;padding-bottom:12pt;margin-bottom:20pt"><tr>
      <td valign="middle">${logoSrc?`<img src="${logoSrc}" style="height:56pt;object-fit:contain"/>`:""}</td>
      <td valign="middle" align="right"><table align="right">${contactRows}</table></td>
    </tr></table>
    <h2 style="font-size:16pt;color:#164E45">${viewing.title}</h2>
    ${filledSections}
    ${sigArr.length>0?`<table width="100%" style="margin-top:32pt;border-top:1pt dashed #ccc;padding-top:16pt">${sigRows.join("")}</table>`:""}
    <table width="100%" style="margin-top:28pt;border-top:1pt solid #ddd"><tr><td align="center" style="font-size:8.5pt;color:#999;padding-top:8pt">${(window.JDOS_BRAND.showPlatformCredit!==false)?window.JDOS_BRAND.platformCredit:""}</td></tr></table>
  </body></html>`;
}
function downloadContractPDF(viewing, cs){
  const html = docHTMLFromContract(viewing, cs);
  const w = window.open("","_blank");
  w.document.write(html);
  w.document.close();
  w.onload = ()=>w.print();
}
async function downloadContractWord(viewing, cs){
  let logoSrc = cs.logoDataUrl;
  if(!logoSrc){
    try{ const resp = await fetch("assets/logo.png"); const blob = await resp.blob(); logoSrc = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(blob); }); }catch{ logoSrc=""; }
  }
  const html = docHTMLFromContractWord(viewing, cs, logoSrc);
  const blob = new Blob(['\ufeff'+html],{type:"application/msword"});
  const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`${viewing.title.replace(/\s+/g,"_")}.doc`; a.click();
}
window.Ops = Ops;
