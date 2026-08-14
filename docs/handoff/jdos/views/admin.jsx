/* ═══════════════════════════════════════════════════════════════
   ADMIN MODULE — Users & roles, company settings, document vault, export
═══════════════════════════════════════════════════════════════ */
const ADMIN_MODULE_LIST = [
  {id:"dashboard",label:"Executive/My Work"},{id:"clients",label:"Clients"},{id:"team",label:"Team & Capacity"},
  {id:"pipeline",label:"Pipeline"},{id:"finance",label:"Finance"},{id:"reporting",label:"Reporting"},
  {id:"content",label:"Content"},{id:"calendar",label:"Calendar"},{id:"tasks",label:"Tasks"},
  {id:"requests",label:"Service Requests"},{id:"chat",label:"Team Chat"},{id:"reimbursements",label:"Reimbursements (standalone)"},
  {id:"admin",label:"Admin"},{id:"audit",label:"Audit Log"},{id:"ops",label:"Ops Controls"},{id:"bi",label:"BI Analytics"},
];
function emptyTemplate(){ return { label:"", department:"", modules:["dashboard"], ownOnly:false, canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, canApproveReimbursements:false, canRecommendReimbursements:false, canSubmitReimbursements:false, canApproveLeave:false, canApproveSickLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false, isProduction:false, kind:"staff", landing:"dashboard" }; }

function Admin({ go }){
  const { state, actions, role, hasFeature } = useJDOS();
  const [tab,setTab] = useState("users");
  const canFull = role.canManageAdmin;

  return (
    <div>
      <TopBar title="Admin" sub={canFull?"Users, settings, documents & data":"Limited admin access"} go={go}/>
      <div className="jdr-tabs">
        {hasFeature(role,"admin","users") && <button className={tab==="users"?"on":""} onClick={()=>setTab("users")}>Users & Roles</button>}
        {hasFeature(role,"admin","templates") && <button className={tab==="templates"?"on":""} onClick={()=>setTab("templates")}>Role Templates</button>}
        {hasFeature(role,"admin","settings") && <button className={tab==="settings"?"on":""} onClick={()=>setTab("settings")}>Company Settings</button>}
        {role.canBrand && hasFeature(role,"admin","theme") && <button className={tab==="theme"?"on":""} onClick={()=>setTab("theme")}>Theme Studio</button>}
        {hasFeature(role,"admin","documents") && <button className={tab==="documents"?"on":""} onClick={()=>setTab("documents")}>Document Vault</button>}
        {hasFeature(role,"admin","integrations") && <button className={tab==="integrations"?"on":""} onClick={()=>setTab("integrations")}>Integrations</button>}
        {hasFeature(role,"admin","export") && <button className={tab==="export"?"on":""} onClick={()=>setTab("export")}>Data Export</button>}
      </div>
      {tab==="users" && <UsersTab canFull={canFull}/>}
      {tab==="templates" && <RoleTemplatesTab canFull={canFull}/>}
      {tab==="settings" && <SettingsTab canFull={canFull}/>}
      {tab==="theme" && <ThemeStudio canFull={!!role.canBrand}/>}
      {tab==="documents" && <DocumentsTab/>}
      {tab==="integrations" && <IntegrationsTab canFull={canFull}/>}
      {tab==="export" && <ExportTab/>}
    </div>
  );
}

function SavedSignatureRow({ user, canFull }){
  const { actions } = useJDOS();
  const fileRef = useRef();
  function handleUpload(e){
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=()=>actions.updateStaffUser(user.id,{signatureDataUrl:reader.result});
    reader.readAsDataURL(file);
    e.target.value="";
  }
  return (
    <div className="jdsig-card">
      <div className="jdsig-card__who">
        <Avatar name={user.name}/>
        <div><strong>{user.name}</strong><span className="mono">{user.roleKey==="md"?"Director":"Head of Operations"}</span></div>
      </div>
      <div className="jdsig-card__pad">
        {user.signatureDataUrl ? <img src={user.signatureDataUrl} alt="Signature"/> : <span className="jdsig-card__empty">No signature on file</span>}
      </div>
      {canFull && (
        <div className="jdsig-card__actions">
          <input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleUpload}/>
          <button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>{user.signatureDataUrl?"Replace":"Upload signature"}</button>
          {user.signatureDataUrl && <button className="btn btn--ghost btn--sm" onClick={()=>actions.updateStaffUser(user.id,{signatureDataUrl:""})}>Clear</button>}
        </div>
      )}
    </div>
  );
}

function UsersTab({ canFull }){
  const { state, actions, ROLE_DEFS } = useJDOS();
  const [editing,setEditing] = useState(null);
  const [editingRole,setEditingRole] = useState(null);
  const [q,setQ] = useState("");
  const BASE_KEYS = ["md","ops","am-derrick","am-annabel","am-mitch"];
  function toggleRoleModule(mid){
    setEditingRole(r=>({...r, modules: r.modules.includes(mid) ? r.modules.filter(m=>m!==mid) : [...r.modules, mid]}));
  }
  function toggleRoleFeature(module,key){
    setEditingRole(r=>{
      const cur = r.featureFlags?.[module]?.[key];
      const next = cur===false ? true : false;
      return {...r, featureFlags:{...r.featureFlags,[module]:{...(r.featureFlags?.[module]||{}),[key]:next}}};
    });
  }
  function saveRole(){
    const { key, ...patch } = editingRole;
    actions.updateAnyRole(key, patch);
    setEditingRole(null);
  }
  const filtered = state.staffDirectory.filter(u=>!q || u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
          <span className="eyebrow">Staff Directory</span>
          <div style={{display:"flex",gap:".5rem"}}>
            <input placeholder="Search name or email…" value={q} onChange={e=>setQ(e.target.value)} style={{padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
            {canFull && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({name:"",email:"",roleChoice:""})}>+ Add user</button>}
          </div>
        </div>
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Demo note: role switching for testing is on the left rail. This directory represents production user accounts and their assigned access level.</p>
        <div className="jdt-table" style={{marginTop:".8rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1.4fr 1fr .7fr .8fr"}}><span>Name</span><span>Email</span><span>Role</span><span>Status</span>{canFull && <span>Actions</span>}</div>
          {filtered.map(u=>(
            <div key={u.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1.4fr 1fr .7fr .8fr"}}>
              <span><Avatar name={u.name} size="sm"/>&nbsp;{u.name}</span>
              <span style={{color:"var(--muted)"}}>{u.email}</span>
              <span><span className="pill pill--gray">{ROLE_DEFS[u.roleKey]?.label||u.roleKey}</span></span>
              <span><span className={"pill "+(u.active?"pill--green":"pill--red")}>{u.active?"Active":"Disabled"}</span></span>
              {canFull && <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" title="Edit" onClick={()=>setEditing({...u})}>✎</button>
                <button className="jdc-iconbtn" title={u.active?"Disable":"Enable"} onClick={()=>actions.toggleStaffUserActive(u.id)}>{u.active?"⏸":"▶"}</button>
                <button className="jdc-iconbtn" title="Remove" onClick={()=>{ if(confirm("Remove this user?")) actions.deleteStaffUser(u.id); }}>✕</button>
              </span>}
            </div>
          ))}
          {filtered.length===0 && <div className="jd-empty-state">No users match.</div>}
        </div>
      </div>

      <div className="card" style={{marginTop:"1rem"}}>
        <span className="eyebrow">Saved Signatures — Director &amp; Head of Operations</span>
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Upload each leader's signature once — it's applied automatically wherever they're the company signatory on a generated contract, NDA, or sign-off, so those documents can go out pre-signed.</p>
        <div className="jdsig-cards">
          {state.staffDirectory.filter(u=>u.roleKey==="md"||u.roleKey==="ops").map(u=>(
            <SavedSignatureRow key={u.id} user={u} canFull={canFull}/>
          ))}
        </div>
      </div>

      <div className="card" style={{marginTop:"1rem"}}>
        <span className="eyebrow">Role Permissions Matrix</span>
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Every role in the system — built-in and custom. Edit permissions inline, or delete custom roles that are no longer needed.</p>
        <div className="jdt-table" style={{marginTop:".8rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr .8fr .7fr .7fr .7fr .9fr .7fr .7fr"}}><span>Role</span><span>Department</span><span>Finance</span><span>Team</span><span>Forecast</span><span>Reimbursements</span><span>Admin</span>{canFull && <span>Actions</span>}</div>
          {Object.entries(ROLE_DEFS).filter(([,r])=>r.kind==="staff").map(([k,r])=>(
            <div key={k} className="jdt-row" style={{gridTemplateColumns:"1.2fr .8fr .7fr .7fr .7fr .9fr .7fr .7fr"}}>
              <span>{r.label}</span>
              <span style={{color:"var(--muted)"}}>{r.department||"—"}</span>
              <span>{r.canEditFinance?"✓":"—"}</span>
              <span>{r.canEditTeam?"✓":"—"}</span>
              <span>{r.canForecast?"✓":"—"}</span>
              <span>{r.canApproveReimbursements?"Approve":r.canRecommendReimbursements?"Recommend":r.canSubmitReimbursements?"Submit":"—"}</span>
              <span>{r.canManageAdmin?"✓":"—"}</span>
              {canFull && <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" title="Edit permissions" onClick={()=>setEditingRole({key:k, label:r.label, modules:[...r.modules], ownOnly:!!r.ownOnly, canEditFinance:!!r.canEditFinance, canForecast:!!r.canForecast, canEditTeam:!!r.canEditTeam, canApproveLeave:!!r.canApproveLeave, canApproveSickLeave:!!r.canApproveSickLeave, canManageHR:!!r.canManageHR, canManageReportTemplates:!!r.canManageReportTemplates, canManageAdmin:!!r.canManageAdmin, canApproveReimbursements:!!r.canApproveReimbursements, canRecommendReimbursements:!!r.canRecommendReimbursements, canSubmitReimbursements:!!r.canSubmitReimbursements, canViewRevenue:r.canViewRevenue!==false, featureFlags: JSON.parse(JSON.stringify(r.featureFlags||{}))})}>✎</button>
                {!BASE_KEYS.includes(k) && <button className="jdc-iconbtn" title="Delete role" onClick={()=>{ if(state.staffDirectory.some(u=>u.roleKey===k)) { alert("Reassign or remove the user(s) with this role first."); return; } if(confirm(`Delete role "${r.label}"?`)) actions.deleteAnyRole(k); }}>✕</button>}
              </span>}
            </div>
          ))}
        </div>
      </div>

      {editingRole && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingRole(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <span className="eyebrow">Edit permissions — {editingRole.label}</span>
              <div style={{marginTop:"1rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Module access</span>
                <div className="jdadmin-module-grid">
                  {ADMIN_MODULE_LIST.map(m=>(
                    <label key={m.id} className="jdadmin-module-chip"><input type="checkbox" checked={editingRole.modules.includes(m.id)} onChange={()=>toggleRoleModule(m.id)}/>{m.label}</label>
                  ))}
                </div>
              </div>
              {editingRole.modules.some(m=>window.JDOS_DATA.featureRegistry[m]) && (
                <div style={{marginTop:"1rem"}}>
                  <span className="eyebrow" style={{fontSize:11}}>Granular sub-module features</span>
                  <p style={{fontSize:11,color:"var(--muted)",margin:".3rem 0 .6rem"}}>Uncheck a feature to hide that specific tab/section for this role, even though they can access the parent module.</p>
                  {editingRole.modules.filter(m=>window.JDOS_DATA.featureRegistry[m]).map(m=>(
                    <div key={m} style={{marginBottom:".8rem"}}>
                      <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".06em"}}>{m.toUpperCase()}</span>
                      <div className="jdadmin-module-grid" style={{marginTop:".4rem"}}>
                        {window.JDOS_DATA.featureRegistry[m].map(f=>(
                          <label key={f.key} className="jdadmin-module-chip"><input type="checkbox" checked={editingRole.featureFlags?.[m]?.[f.key]!==false} onChange={()=>toggleRoleFeature(m,f.key)}/>{f.label}</label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{marginTop:"1rem"}}>
                <label style={{display:"flex",alignItems:"center",gap:".5rem",fontSize:12.5}}><input type="checkbox" checked={editingRole.ownOnly} onChange={e=>setEditingRole({...editingRole,ownOnly:e.target.checked})}/>Own-items-only (only their own clients/content/tasks)</label>
              </div>
              <div style={{marginTop:"1rem"}}>
                <span className="eyebrow" style={{fontSize:11}}>Edit / Approve permissions</span>
                <div className="jdadmin-perm-grid">
                  <label><input type="checkbox" checked={editingRole.canEditFinance} onChange={e=>setEditingRole({...editingRole,canEditFinance:e.target.checked})}/>Edit Finance</label>
                  <label><input type="checkbox" checked={editingRole.canForecast} onChange={e=>setEditingRole({...editingRole,canForecast:e.target.checked})}/>Finance forecasting</label>
                  <label><input type="checkbox" checked={editingRole.canViewRevenue} onChange={e=>setEditingRole({...editingRole,canViewRevenue:e.target.checked})}/>View client revenue / pricing</label>
                  <label><input type="checkbox" checked={editingRole.canEditTeam} onChange={e=>setEditingRole({...editingRole,canEditTeam:e.target.checked})}/>Edit Team & HR records</label>
                  <label><input type="checkbox" checked={editingRole.canApproveLeave} onChange={e=>setEditingRole({...editingRole,canApproveLeave:e.target.checked})}/>Approve leave</label>
                  <label><input type="checkbox" checked={editingRole.canApproveSickLeave} onChange={e=>setEditingRole({...editingRole,canApproveSickLeave:e.target.checked})}/>Approve sick leave</label>
                  <label><input type="checkbox" checked={editingRole.canManageHR} onChange={e=>setEditingRole({...editingRole,canManageHR:e.target.checked})}/>Manage HR</label>
                  <label><input type="checkbox" checked={editingRole.canManageReportTemplates} onChange={e=>setEditingRole({...editingRole,canManageReportTemplates:e.target.checked})}/>Manage report templates</label>
                  <label><input type="checkbox" checked={editingRole.canManageAdmin} onChange={e=>setEditingRole({...editingRole,canManageAdmin:e.target.checked})}/>Full Admin access</label>
                </div>
                <div style={{marginTop:".8rem"}}>
                  <span className="mono" style={{fontSize:10.5,color:"var(--muted)",letterSpacing:".06em"}}>REIMBURSEMENTS</span>
                  <div style={{display:"flex",gap:"1rem",marginTop:".4rem",flexWrap:"wrap"}}>
                    {["none","submit","recommend","approve"].map(lvl=>(
                      <label key={lvl} style={{display:"flex",alignItems:"center",gap:".4rem",fontSize:12.5}}>
                        <input type="radio" name="reimblevel2" checked={
                          lvl==="approve"?editingRole.canApproveReimbursements:
                          lvl==="recommend"?(editingRole.canRecommendReimbursements&&!editingRole.canApproveReimbursements):
                          lvl==="submit"?(editingRole.canSubmitReimbursements&&!editingRole.canRecommendReimbursements&&!editingRole.canApproveReimbursements):
                          (!editingRole.canSubmitReimbursements&&!editingRole.canRecommendReimbursements&&!editingRole.canApproveReimbursements)
                        } onChange={()=>setEditingRole({...editingRole,
                          canApproveReimbursements: lvl==="approve",
                          canRecommendReimbursements: lvl==="recommend",
                          canSubmitReimbursements: lvl==="submit"||lvl==="recommend"||lvl==="approve",
                        })}/>{lvl==="none"?"None":lvl==="submit"?"Submit only":lvl==="recommend"?"Can recommend":"Can approve"}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.4rem"}}>
                <button className="btn btn--primary" onClick={saveRole}>Save</button>
                <button className="btn btn--ghost" onClick={()=>setEditingRole(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit staff user":"New staff user"}</span>
              <div className="jdc-form-grid">
                <label>Name<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                <label>Email<input value={editing.email} onChange={e=>setEditing({...editing,email:e.target.value})}/></label>
                {!editing.id && (
                  <label style={{gridColumn:"1/-1"}}>Role
                    <select value={editing.roleChoice||""} onChange={e=>setEditing({...editing,roleChoice:e.target.value})}>
                      <option value="">Select…</option>
                      <optgroup label="Existing assigned roles">
                        {state.staffDirectory.length>0 && Object.entries(ROLE_DEFS).filter(([k,r])=>r.kind==="staff" && state.staffDirectory.some(u=>u.roleKey===k)).map(([k,r])=><option key={k} value={"existing:"+k}>{r.label}</option>)}
                      </optgroup>
                      <optgroup label="Create new — one-click">
                        <option value="new:md">+ New Director</option>
                        <option value="new:ops">+ New Head of Operations</option>
                        <option value="new:am">+ New Account Manager</option>
                      </optgroup>
                      {Object.keys(state.roleTemplates).length>0 && (
                        <optgroup label="Create new — from department template">
                          {Object.entries(state.roleTemplates).map(([k,t])=><option key={k} value={"new:"+k}>+ New {t.deptLabel||t.label}</option>)}
                        </optgroup>
                      )}
                    </select>
                  </label>
                )}
                {!editing.id && editing.roleChoice?.startsWith("new:") && editing.roleChoice!=="new:md" && (
                  <label style={{gridColumn:"1/-1"}}><input type="checkbox" checked={!!editing.ownOnlyOverride} onChange={e=>setEditing({...editing,ownOnlyOverride:e.target.checked})} style={{width:"auto",marginRight:".5rem"}}/>Own-items-only (they only see their own clients/content/tasks)</label>
                )}
                {editing.id && <p style={{gridColumn:"1/-1",fontSize:11.5,color:"var(--muted)",margin:0}}>Role: {ROLE_DEFS[editing.roleKey]?.label||editing.roleKey} (change role via Remove + re-add)</p>}
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.name||(!editing.id&&!editing.roleChoice)} onClick={()=>{
                  if(editing.id){ actions.updateStaffUser(editing.id,editing); setEditing(null); return; }
                  let roleKey;
                  if(editing.roleChoice.startsWith("existing:")) roleKey = editing.roleChoice.slice(9);
                  else {
                    const baseKey = editing.roleChoice.slice(4);
                    if(baseKey==="md") roleKey = actions.createPersonalRole(editing.name,"md",false);
                    else roleKey = actions.createPersonalRole(editing.name, baseKey, editing.ownOnlyOverride!==undefined?editing.ownOnlyOverride:undefined);
                  }
                  actions.addStaffUser({name:editing.name,email:editing.email,roleKey});
                  setEditing(null);
                }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RoleTemplatesTab({ canFull }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);

  function toggleModule(mid){
    setEditing(e=>({...e, modules: e.modules.includes(mid) ? e.modules.filter(m=>m!==mid) : [...e.modules, mid]}));
  }
  function save(){
    const { key, ...tpl } = editing;
    if(key) actions.updateRoleTemplate(key, tpl);
    else actions.addRoleTemplate(tpl);
    setEditing(null);
  }

  return (
    <div>
      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <span className="eyebrow">Department / Role Templates</span>
            <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".2rem"}}>Build a reusable permission set for a whole department (e.g. Content Garage). Apply it to people from Users & Roles → Add user.</p>
          </div>
          {canFull && <button className="btn btn--primary btn--sm" onClick={()=>setEditing(emptyTemplate())}>+ New template</button>}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:".7rem",marginTop:"1rem"}}>
          {Object.entries(state.roleTemplates).map(([key,t])=>(
            <div key={key} className="jdadmin-tpl-row">
              <div>
                <strong>{t.deptLabel||t.label}</strong>
                <span className="mono">{t.modules.length} module(s) · {t.ownOnly?"own-items-only":"team-wide view"}{t.isProduction?" · production":""}</span>
                <div style={{display:"flex",flexWrap:"wrap",gap:".3rem",marginTop:".4rem"}}>
                  {t.modules.map(m=><span key={m} className="pill pill--gray" style={{fontSize:10}}>{ADMIN_MODULE_LIST.find(x=>x.id===m)?.label||m}</span>)}
                </div>
              </div>
              {canFull && <div style={{display:"flex",gap:".4rem"}}>
                <button className="btn btn--ghost btn--sm" onClick={()=>setEditing({key,...t})}>Edit</button>
                <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>{ if(confirm(`Delete template "${t.deptLabel||t.label}"? Existing users keep their current permissions.`)) actions.deleteRoleTemplate(key); }}>Delete</button>
              </div>}
            </div>
          ))}
          {Object.keys(state.roleTemplates).length===0 && <div className="jd-empty-state">No department templates yet.</div>}
        </div>
      </div>

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <span className="eyebrow">{editing.key?"Edit template":"New role template"}</span>
              <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
                <label>Department name<input value={editing.department} onChange={e=>setEditing({...editing,department:e.target.value,deptLabel:e.target.value,label:e.target.value})} placeholder="e.g. Content Garage"/></label>
                <label>Landing module<select value={editing.landing} onChange={e=>setEditing({...editing,landing:e.target.value})}>{ADMIN_MODULE_LIST.filter(m=>editing.modules.includes(m.id)).map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
                <label style={{gridColumn:"1/-1"}}><input type="checkbox" checked={editing.ownOnly} onChange={e=>setEditing({...editing,ownOnly:e.target.checked})} style={{width:"auto",marginRight:".5rem"}}/>Own-items-only by default (each person only sees their own clients/content/tasks)</label>
                <label style={{gridColumn:"1/-1"}}><input type="checkbox" checked={editing.isProduction} onChange={e=>setEditing({...editing,isProduction:e.target.checked})} style={{width:"auto",marginRight:".5rem"}}/>Production role (gets the "My Work" dashboard instead of Executive Command Centre)</label>
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Module access (View)</span>
                <div className="jdadmin-module-grid">
                  {ADMIN_MODULE_LIST.map(m=>(
                    <label key={m.id} className="jdadmin-module-chip"><input type="checkbox" checked={editing.modules.includes(m.id)} onChange={()=>toggleModule(m.id)}/>{m.label}</label>
                  ))}
                </div>
              </div>
              {editing.modules.some(m=>window.JDOS_DATA.featureRegistry[m]) && (
                <div style={{marginTop:"1.2rem"}}>
                  <span className="eyebrow">Granular sub-module features</span>
                  <p style={{fontSize:11,color:"var(--muted)",margin:".3rem 0 .6rem"}}>Uncheck to hide that specific tab/section for anyone assigned this template.</p>
                  {editing.modules.filter(m=>window.JDOS_DATA.featureRegistry[m]).map(m=>(
                    <div key={m} style={{marginBottom:".8rem"}}>
                      <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".06em"}}>{m.toUpperCase()}</span>
                      <div className="jdadmin-module-grid" style={{marginTop:".4rem"}}>
                        {window.JDOS_DATA.featureRegistry[m].map(f=>(
                          <label key={f.key} className="jdadmin-module-chip"><input type="checkbox" checked={editing.featureFlags?.[m]?.[f.key]!==false} onChange={()=>setEditing(e=>({...e,featureFlags:{...e.featureFlags,[m]:{...(e.featureFlags?.[m]||{}),[f.key]:(e.featureFlags?.[m]?.[f.key]===false?true:false)}}}))}/>{f.label}</label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Edit / Approve permissions</span>
                <div className="jdadmin-perm-grid">
                  <label><input type="checkbox" checked={editing.canEditFinance} onChange={e=>setEditing({...editing,canEditFinance:e.target.checked})}/>Edit Finance (ledger, invoices, budgets)</label>
                  <label><input type="checkbox" checked={editing.canForecast} onChange={e=>setEditing({...editing,canForecast:e.target.checked})}/>Finance forecasting & scenarios</label>
                  <label><input type="checkbox" checked={editing.canViewRevenue} onChange={e=>setEditing({...editing,canViewRevenue:e.target.checked})}/>View client revenue / pricing</label>
                  <label><input type="checkbox" checked={editing.canEditTeam} onChange={e=>setEditing({...editing,canEditTeam:e.target.checked})}/>Edit Team & HR records</label>
                  <label><input type="checkbox" checked={editing.canApproveLeave} onChange={e=>setEditing({...editing,canApproveLeave:e.target.checked})}/>Approve leave requests</label>
                  <label><input type="checkbox" checked={editing.canApproveSickLeave} onChange={e=>setEditing({...editing,canApproveSickLeave:e.target.checked})}/>Approve sick leave</label>
                  <label><input type="checkbox" checked={editing.canManageHR} onChange={e=>setEditing({...editing,canManageHR:e.target.checked})}/>Manage HR (onboarding, appraisals)</label>
                  <label><input type="checkbox" checked={editing.canManageReportTemplates} onChange={e=>setEditing({...editing,canManageReportTemplates:e.target.checked})}/>Manage report templates</label>
                  <label><input type="checkbox" checked={editing.canManageAdmin} onChange={e=>setEditing({...editing,canManageAdmin:e.target.checked})}/>Full Admin access</label>
                </div>
                <div style={{marginTop:".8rem"}}>
                  <span className="mono" style={{fontSize:10.5,color:"var(--muted)",letterSpacing:".06em"}}>REIMBURSEMENTS</span>
                  <div style={{display:"flex",gap:"1rem",marginTop:".4rem",flexWrap:"wrap"}}>
                    {["none","submit","recommend","approve"].map(lvl=>(
                      <label key={lvl} style={{display:"flex",alignItems:"center",gap:".4rem",fontSize:12.5}}>
                        <input type="radio" name="reimblevel" checked={
                          lvl==="approve"?editing.canApproveReimbursements:
                          lvl==="recommend"?(editing.canRecommendReimbursements&&!editing.canApproveReimbursements):
                          lvl==="submit"?(editing.canSubmitReimbursements&&!editing.canRecommendReimbursements&&!editing.canApproveReimbursements):
                          (!editing.canSubmitReimbursements&&!editing.canRecommendReimbursements&&!editing.canApproveReimbursements)
                        } onChange={()=>setEditing({...editing,
                          canApproveReimbursements: lvl==="approve",
                          canRecommendReimbursements: lvl==="recommend",
                          canSubmitReimbursements: lvl==="submit"||lvl==="recommend"||lvl==="approve",
                        })}/>{lvl==="none"?"None":lvl==="submit"?"Submit only":lvl==="recommend"?"Can recommend":"Can approve"}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{display:"flex",gap:".5rem",marginTop:"1.4rem"}}>
                <button className="btn btn--primary" disabled={!editing.department.trim()} onClick={save}>{editing.key?"Save":"Create template"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`
        .jdadmin-tpl-row{display:flex;justify-content:space-between;align-items:flex-start;background:var(--surface-2);padding:.8rem 1rem;border-radius:8px;gap:1rem}
        .jdadmin-tpl-row strong{display:block;font-size:13px;color:var(--teal-ink)}
        .jdadmin-tpl-row .mono{font-size:10px;color:var(--muted)}
        .jdadmin-module-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;margin-top:.6rem}
        .jdadmin-module-chip{display:flex;align-items:center;gap:.4rem;font-size:12px;color:var(--teal-ink);background:var(--surface-2);padding:.4rem .6rem;border-radius:6px}
        .jdadmin-perm-grid{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-top:.6rem}
        .jdsig-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;margin-top:.8rem}
        .jdsig-card{background:var(--surface-2);border-radius:10px;padding:1rem;display:flex;flex-direction:column;gap:.8rem}
        .jdsig-card__who{display:flex;align-items:center;gap:.6rem}
        .jdsig-card__who strong{display:block;font-size:13px;color:var(--teal-ink)}
        .jdsig-card__who .mono{font-size:10px;color:var(--muted)}
        .jdsig-card__pad{height:76px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px dashed var(--border);border-radius:8px;padding:.5rem}
        .jdsig-card__pad img{max-height:56px;max-width:100%;object-fit:contain}
        .jdsig-card__empty{font-size:11px;color:var(--muted);font-style:italic}
        .jdsig-card__actions{display:flex;gap:.5rem}
        .jdadmin-perm-grid label{display:flex;align-items:center;gap:.5rem;font-size:12.5px;color:var(--teal-ink)}
        @media(max-width:700px){.jdadmin-module-grid,.jdadmin-perm-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
function SettingsTab({ canFull }){
  const { state, actions } = useJDOS();
  const logoRef = useRef();
  const [settings,setSettings] = useState(state.companySettings);
  useEffect(()=>{ actions.updateCompanySettings(settings); },[settings]);
  const catalog = state.kpiCatalog;
  const [newKPI,setNewKPI] = useState(null);
  const [editKPI,setEditKPI] = useState(null);
  const [newSection,setNewSection] = useState("");
  const [renamingSection,setRenamingSection] = useState(null);
  const [renameText,setRenameText] = useState("");
  const sectionList = state.companySettings.reportSectionCatalog||Object.keys(state.reportConfig.sections);

  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Company Information</span>
        <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
          <label>Company name<input disabled={!canFull} value={settings.name} onChange={e=>setSettings({...settings,name:e.target.value})}/></label>
          <label>Currency<input disabled={!canFull} value={settings.currency} onChange={e=>setSettings({...settings,currency:e.target.value})}/></label>
          <label>Address<input disabled={!canFull} value={settings.address} onChange={e=>setSettings({...settings,address:e.target.value})}/></label>
          <label>Support email<input disabled={!canFull} value={settings.supportEmail} onChange={e=>setSettings({...settings,supportEmail:e.target.value})}/></label>
          <label>Phone<input disabled={!canFull} value={settings.phone||""} onChange={e=>setSettings({...settings,phone:e.target.value})}/></label>
          <label>Website<input disabled={!canFull} value={settings.website||""} onChange={e=>setSettings({...settings,website:e.target.value})}/></label>
        </div>
        {canFull && (
          <div style={{marginTop:"1rem"}}>
            <span className="mono" style={{fontSize:10.5,color:"var(--muted)",letterSpacing:".06em"}}>COMPANY LOGO</span>
            <p style={{fontSize:11.5,color:"var(--muted)",margin:".3rem 0 .5rem"}}>Appears on the app sidebar and on every system-generated PDF/Word document (client reports, contracts, etc.).</p>
            <div style={{display:"flex",alignItems:"center",gap:"1rem"}}>
              <img src={settings.logoDataUrl||"assets/logo.png"} alt="Logo" style={{width:56,height:56,objectFit:"contain",background:"#fff",borderRadius:8,border:"1px solid var(--border)"}}/>
              <input ref={logoRef} type="file" accept="image/*" style={{display:"none"}} onChange={e=>{
                const file=e.target.files[0]; if(!file) return;
                const reader=new FileReader();
                reader.onload=()=>setSettings(s=>({...s,logoDataUrl:reader.result}));
                reader.readAsDataURL(file);
              }}/>
              <button className="btn btn--ghost btn--sm" onClick={()=>logoRef.current.click()}>Upload logo</button>
              {settings.logoDataUrl && <button className="btn btn--ghost btn--sm" onClick={()=>setSettings(s=>({...s,logoDataUrl:""}))}>Reset to default</button>}
            </div>
          </div>
        )}
        {canFull && <button className="btn btn--primary btn--sm" style={{marginTop:"1.2rem"}} onClick={()=>actions.updateCompanySettings(settings)}>Save settings</button>}
      </div>

      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Letterhead Preview</span>
        <p style={{fontSize:11.5,color:"var(--muted)",marginTop:".3rem"}}>This exact header/footer is applied to every generated report, contract, and PDF.</p>
        <div style={{marginTop:"1rem",border:"1px solid var(--border)",borderRadius:8,padding:"1.5rem",background:"#fff"}}>
          <window.DocLetterhead>
            <p style={{fontSize:12,color:"#444"}}>Document content appears here…</p>
          </window.DocLetterhead>
        </div>
      </div>

      <div className="card" style={{marginBottom:"1rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <span className="eyebrow">KPI Catalog</span>
            <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".2rem"}}>Used across Reporting &amp; Client Packages. Per-client one-off KPIs are added from Reporting → Report Templates.</p>
          </div>
          {canFull && <button className="btn btn--primary btn--sm" onClick={()=>setNewKPI({label:"",unit:"count",benchmark:0})}>+ Add KPI</button>}
        </div>
        <div className="jdt-table" style={{marginTop:"1rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"2fr 1fr 1fr .7fr"}}><span>Label</span><span>Unit</span><span>Benchmark</span>{canFull && <span>Actions</span>}</div>
          {catalog.map(k=>(
            <div key={k.id} className="jdt-row" style={{gridTemplateColumns:"2fr 1fr 1fr .7fr"}}>
              <span style={{fontWeight:600,color:"var(--teal-ink)"}}>{k.label}</span>
              <span className="mono">{k.unit}</span>
              <span className="mono">{k.benchmark}</span>
              {canFull && <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" title="Edit" onClick={()=>setEditKPI({...k})}>✎</button>
                <button className="jdc-iconbtn" title="Delete" onClick={()=>{ if(confirm(`Remove "${k.label}" from the KPI catalog?`)) actions.removeKPICatalogItem(k.id); }}>✕</button>
              </span>}
            </div>
          ))}
          {catalog.length===0 && <div className="jd-empty-state">No KPIs in the catalog yet.</div>}
        </div>
      </div>

      <div className="card">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <span className="eyebrow">Report Section Catalog</span>
            <p style={{color:"var(--muted)",fontSize:11.5,marginTop:".2rem"}}>Sections available to toggle per client in Reporting → Report Templates.</p>
          </div>
          {canFull && <button className="btn btn--primary btn--sm" onClick={()=>setNewSection(" ")}>+ Add section</button>}
        </div>
        <div className="jdt-table" style={{marginTop:"1rem"}}>
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"3fr .7fr"}}><span>Section name</span>{canFull && <span>Actions</span>}</div>
          {sectionList.map(s=>(
            <div key={s} className="jdt-row" style={{gridTemplateColumns:"3fr .7fr"}}>
              <span style={{fontWeight:600,color:"var(--teal-ink)"}}>{s}</span>
              {canFull && <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" title="Rename" onClick={()=>{setRenamingSection(s);setRenameText(s);}}>✎</button>
                <button className="jdc-iconbtn" title="Delete" onClick={()=>{ if(confirm(`Remove section "${s}" from the catalog?`)) actions.removeReportSectionType(s); }}>✕</button>
              </span>}
            </div>
          ))}
          {sectionList.length===0 && <div className="jd-empty-state">No sections in the catalog yet.</div>}
        </div>
        {newSection!=="" && canFull && (
          <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
            <input autoFocus placeholder="New section name (e.g. Competitor Watch)" value={newSection.trim()} onChange={e=>setNewSection(e.target.value)} style={{flex:1,padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
            <button className="btn btn--primary btn--sm" disabled={!newSection.trim()} onClick={()=>{actions.addReportSectionType(newSection.trim());setNewSection("");}}>Add</button>
            <button className="btn btn--ghost btn--sm" onClick={()=>setNewSection("")}>Cancel</button>
          </div>
        )}
      </div>

      {editKPI && (
        <div className="jd-palette-backdrop" onClick={()=>setEditKPI(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Edit KPI</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Label<input value={editKPI.label} onChange={e=>setEditKPI({...editKPI,label:e.target.value})}/></label>
                <label>Unit<input value={editKPI.unit} onChange={e=>setEditKPI({...editKPI,unit:e.target.value})}/></label>
                <label>Benchmark<input type="number" value={editKPI.benchmark} onChange={e=>setEditKPI({...editKPI,benchmark:Number(e.target.value)})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={()=>{actions.updateKPICatalogItem(editKPI.id,editKPI);setEditKPI(null);}}>Save</button>
                <button className="btn btn--ghost" onClick={()=>setEditKPI(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {newKPI && (
        <div className="jd-palette-backdrop" onClick={()=>setNewKPI(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Add KPI to catalog</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Label<input value={newKPI.label} onChange={e=>setNewKPI({...newKPI,label:e.target.value})} placeholder="e.g. Referral Rate"/></label>
                <label>Unit<input value={newKPI.unit} onChange={e=>setNewKPI({...newKPI,unit:e.target.value})} placeholder="%, count, KES"/></label>
                <label>Benchmark<input type="number" value={newKPI.benchmark||""} onChange={e=>setNewKPI({...newKPI,benchmark:Number(e.target.value)})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!newKPI.label.trim()} onClick={()=>{actions.addKPICatalogItem({...newKPI,id:newKPI.label.toLowerCase().replace(/[^a-z0-9]+/g,"")});setNewKPI(null);}}>Add</button>
                <button className="btn btn--ghost" onClick={()=>setNewKPI(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {renamingSection && (
        <div className="jd-palette-backdrop" onClick={()=>setRenamingSection(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Rename section</span>
              <div className="jdc-form-grid" style={{gridTemplateColumns:"1fr"}}>
                <label>Section name<input autoFocus value={renameText} onChange={e=>setRenameText(e.target.value)}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!renameText.trim()} onClick={()=>{actions.renameReportSectionType(renamingSection,renameText);setRenamingSection(null);}}>Save</button>
                <button className="btn btn--ghost" onClick={()=>setRenamingSection(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DocumentsTab(){
  const { state, actions, role } = useJDOS();
  const fileRef = useRef();
  const [category,setCategory] = useState("Contract");
  const [linkedClient,setLinkedClient] = useState("");
  const [expiry,setExpiry] = useState("");
  const [q,setQ] = useState("");
  const [editingDoc,setEditingDoc] = useState(null);

  function upload(e){
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>actions.addDocument({ name:file.name, category, uploadedBy:role.person||role.label, dataUrl:reader.result, linkedClient:linkedClient||null, expiry:expiry||null });
    reader.readAsDataURL(file);
    e.target.value="";
  }
  const filtered = state.documents.filter(d=>!q || d.name.toLowerCase().includes(q.toLowerCase()));
  const groups = {};
  filtered.forEach(d=>{ (groups[d.category]=groups[d.category]||[]).push(d); });
  const today = new Date().toISOString().slice(0,10);

  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
        <span className="eyebrow">Document Vault</span>
        <input placeholder="Search documents…" value={q} onChange={e=>setQ(e.target.value)} style={{padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
      </div>
      <div className="jdadmin-upload-row">
        <select value={category} onChange={e=>setCategory(e.target.value)}>
          <option>Contract</option><option>NDA</option><option>Brand Asset</option><option>Policy</option><option>Other</option>
        </select>
        <select value={linkedClient} onChange={e=>setLinkedClient(e.target.value)}>
          <option value="">No linked client</option>
          {state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input type="date" title="Expiry date (optional)" value={expiry} onChange={e=>setExpiry(e.target.value)}/>
        <input ref={fileRef} type="file" style={{display:"none"}} onChange={upload}/>
        <button className="btn btn--primary btn--sm" onClick={()=>fileRef.current.click()}>+ Upload</button>
      </div>
      <div style={{marginTop:"1rem",display:"flex",flexDirection:"column",gap:"1.2rem"}}>
        {Object.entries(groups).map(([cat,docs])=>(
          <div key={cat}>
            <span className="mono" style={{fontSize:10.5,color:"var(--orange)",letterSpacing:".1em"}}>{cat.toUpperCase()}</span>
            <div className="jdt-table" style={{marginTop:".5rem"}}>
              {docs.map(d=>{
                const client = d.linkedClient ? state.clients.find(c=>c.id===d.linkedClient) : null;
                const expiringSoon = d.expiry && d.expiry>=today && (new Date(d.expiry)-new Date(today))/86400000<=30;
                const expired = d.expiry && d.expiry<today;
                return (
                  <div key={d.id} className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr 1fr .8fr"}}>
                    <span>📄 {d.name}{client?<span className="pill pill--gray" style={{marginLeft:".4rem",fontSize:10}}>{client.name}</span>:""}</span>
                    <span style={{color:"var(--muted)"}}>{d.uploadedBy}</span>
                    <span className="mono">{d.uploadedAt}</span>
                    <span>{d.expiry ? <span className={"pill "+(expired?"pill--red":expiringSoon?"pill--amber":"pill--gray")}>{expired?"Expired ":expiringSoon?"Expires soon ":"Expires "}{d.expiry}</span> : "—"}</span>
                    <span style={{gap:".3rem"}}>
                      {d.dataUrl && <a href={d.dataUrl} download={d.name} className="jdc-iconbtn" title="Download">⬇</a>}
                      <button className="jdc-iconbtn" title="Edit details" onClick={()=>setEditingDoc({...d})}>✎</button>
                      <button className="jdc-iconbtn" title="Delete" onClick={()=>{ if(confirm("Delete document?")) actions.deleteDocument(d.id); }}>✕</button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {filtered.length===0 && <div className="jd-empty-state">No documents match.</div>}
      </div>
      {editingDoc && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingDoc(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Edit document details</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Name<input value={editingDoc.name} onChange={e=>setEditingDoc({...editingDoc,name:e.target.value})}/></label>
                <label>Category<select value={editingDoc.category} onChange={e=>setEditingDoc({...editingDoc,category:e.target.value})}><option>Contract</option><option>NDA</option><option>Brand Asset</option><option>Policy</option><option>Other</option></select></label>
                <label>Linked client<select value={editingDoc.linkedClient||""} onChange={e=>setEditingDoc({...editingDoc,linkedClient:e.target.value||null})}><option value="">None</option>{state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                <label>Expiry date<input type="date" value={editingDoc.expiry||""} onChange={e=>setEditingDoc({...editingDoc,expiry:e.target.value||null})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={()=>{actions.updateDocument(editingDoc.id,editingDoc);setEditingDoc(null);}}>Save</button>
                <button className="btn btn--ghost" onClick={()=>setEditingDoc(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`
        .jdadmin-upload-row{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.8rem}
        .jdadmin-upload-row select,.jdadmin-upload-row input[type=date]{padding:.5rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px}
      `}</style>
    </div>
  );
}

function ExportTab(){
  const { state } = useJDOS();
  function exportJSON(key){
    const data = JSON.stringify(state[key],null,2);
    const blob = new Blob([data],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=`jdos-${key}.json`; a.click();
    URL.revokeObjectURL(url);
  }
  function exportAll(){
    const data = JSON.stringify(state,null,2);
    const blob = new Blob([data],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download="jdos-full-backup.json"; a.click();
    URL.revokeObjectURL(url);
  }
  const exportable = ["clients","invoices","leads","content","tasks","employees","leaveRequests","reimbursements","kpiEntries"];
  return (
    <div className="card">
      <span className="eyebrow">Data Export / Backup</span>
      <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Export any module as JSON, or download a full workspace backup.</p>
      <div className="jdr-template-chips" style={{marginTop:"1rem"}}>
        {exportable.map(k=><button key={k} className="jdr-chip" onClick={()=>exportJSON(k)}>⬇ {k}</button>)}
      </div>
      <button className="btn btn--primary btn--sm" style={{marginTop:"1.2rem"}} onClick={exportAll}>⬇ Full workspace backup (JSON)</button>
    </div>
  );
}

window.Admin = Admin;

function IntegrationsTab({ canFull }){
  const [connections,setConnections] = useState(()=>{ try{return JSON.parse(localStorage.getItem("jdos_integrations")||"null")||{ jibble:false, clickup:false, gcal:false };}catch{return { jibble:false, clickup:false, gcal:false };} });
  const [webhook,setWebhook] = useState(()=>{ try{return localStorage.getItem("jdos_webhook_url")||"";}catch{return "";} });

  function toggle(key){
    const next = {...connections,[key]:!connections[key]};
    setConnections(next);
    try{localStorage.setItem("jdos_integrations",JSON.stringify(next));}catch{}
  }
  function saveWebhook(){ try{localStorage.setItem("jdos_webhook_url",webhook);}catch{} }

  const cards = [
    {key:"jibble", name:"Jibble", desc:"Time & attendance tracking — currently the Team module's compliance field is entered manually."},
    {key:"clickup", name:"ClickUp", desc:"Task management — currently JD OS's own Tasks module tracks completion % manually."},
    {key:"gcal", name:"Google Calendar", desc:"Two-way sync of renewals, content deadlines, and task due dates into a shared team calendar."},
  ];

  return (
    <div>
      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">Connected Services</span>
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>This environment can't make real outbound API calls — these toggles configure the intent so a backend integration can be wired in later without changing the UI.</p>
        <div style={{marginTop:"1rem",display:"flex",flexDirection:"column",gap:".8rem"}}>
          {cards.map(c=>(
            <div key={c.key} className="jdint-row">
              <div><strong>{c.name}</strong><span>{c.desc}</span></div>
              <button className={"jdtk-toggle"+(connections[c.key]?" on":"")} disabled={!canFull} onClick={()=>toggle(c.key)}>{connections[c.key]?"✓ Connected":"Connect"}</button>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        <span className="eyebrow">Outbound Webhook (Zapier / Make)</span>
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Paste a Zapier/Make catch-hook URL — once a backend exists, key events (new lead, invoice overdue, task overdue) can POST here.</p>
        <div style={{display:"flex",gap:".5rem",marginTop:".8rem"}}>
          <input value={webhook} onChange={e=>setWebhook(e.target.value)} placeholder="https://hooks.zapier.com/…" disabled={!canFull} style={{flex:1,padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
          <button className="btn btn--primary btn--sm" disabled={!canFull} onClick={saveWebhook}>Save</button>
        </div>
      </div>
      <style>{`
        .jdint-row{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:.8rem;background:var(--surface-2);border-radius:8px}
        .jdint-row strong{display:block;font-size:13px;color:var(--teal-ink)}
        .jdint-row span{font-size:11.5px;color:var(--muted)}
      `}</style>
    </div>
  );
}
