const PIPELINE_STAGES = ["New Lead","Qualified","Proposal Sent","Negotiation","Contract Signed","Onboarding"];

function emptyLead(){ return { company:"", contact:"", decisionMaker:"", stage:"New Lead", budget:"", assigned:"Derrick", painPoints:"", nextAction:"", source:"Referral", additionalContacts:[] }; }

function daysSince(iso){ if(!iso) return 0; return Math.max(0,Math.round((new Date()-new Date(iso))/(1000*60*60*24))); }
function parseBudgetKES(budget){ const m=(budget||"").match(/[\d,]+/); return m ? Number(m[0].replace(/,/g,""))*1000 : 0; }

function Pipeline({ go }){
  const { state, actions, role, computeLeadScore, findDuplicates } = useJDOS();
  const [selected,setSelected] = useState(null);
  const [editing,setEditing] = useState(null);
  const [showBulk,setShowBulk] = useState(false);
  const [bulkText,setBulkText] = useState("");
  const [bulkPreview,setBulkPreview] = useState(null);
  const [losing,setLosing] = useState(null);
  const [lossReason,setLossReason] = useState("");
  const [winning,setWinning] = useState(null);
  const [winReason,setWinReason] = useState("");
  const [newContact,setNewContact] = useState("");
  const [newActivity,setNewActivity] = useState({type:"Call",note:""});
  const [view,setView] = useState("board");
  const [amFilter,setAmFilter] = useState("all");
  const fileRef = useRef();
  const isAM = role.ownOnly;
  const probs = window.JDOS_DATA.stageProbabilities;

  const baseLeads = isAM ? state.leads.filter(l=>l.assigned===role.person) : state.leads;
  const leads = amFilter==="all" ? baseLeads : baseLeads.filter(l=>l.assigned===amFilter);
  const lead = selected ? state.leads.find(l=>l.id===selected) : null;
  const weightedValue = leads.reduce((a,l)=>a+parseBudgetKES(l.budget)*((probs[l.stage]||0)/100),0);
  const duplicates = editing ? findDuplicates(editing.company, editing.id) : [];

  function handleAttachment(e){
    const file = e.target.files[0]; if(!file || !lead) return;
    const reader = new FileReader();
    reader.onload = ()=>actions.addLeadAttachment(lead.id,{id:Math.random().toString(36).slice(2),name:file.name,dataUrl:reader.result});
    reader.readAsDataURL(file);
    e.target.value="";
  }
  function postActivity(){
    if(!newActivity.note.trim()||!lead) return;
    actions.addLeadActivity(lead.id,newActivity.type,newActivity.note.trim());
    setNewActivity({type:"Call",note:""});
  }

  function saveEditing(){
    if(editing.id) actions.updateLead(editing.id, editing); else actions.addLead(editing);
    setEditing(null);
  }
  function advance(l){
    const i = PIPELINE_STAGES.indexOf(l.stage);
    if(i<PIPELINE_STAGES.length-1) actions.moveLeadStage(l.id, PIPELINE_STAGES[i+1]);
  }

  function categorize(){
    const lines = bulkText.split("\n").map(l=>l.trim()).filter(Boolean);
    const rows = lines.map(line=>{
      const parts = line.split(",").map(p=>p.trim());
      const company = parts[0]||"Unnamed";
      const contact = parts[1]||"";
      const note = parts[2]||"";
      // simple heuristic categorization — "Ask JD OS" style stratification
      const guessBudget = /hospital|group|specialist/i.test(company) ? "KES 300K+/mo" : /clinic|centre|center/i.test(company) ? "KES 100K–250K/mo" : "KES 50K–100K/mo";
      const guessStage = note.toLowerCase().includes("signed")||note.toLowerCase().includes("onboard") ? "Contract Signed" : note.toLowerCase().includes("negot") ? "Negotiation" : "New Lead";
      return { company, contact, decisionMaker:contact, stage:guessStage, budget:guessBudget, assigned:isAM?role.person:"Derrick", painPoints:note, nextAction:"Initial outreach call", verified:false };
    });
    setBulkPreview(rows);
  }
  function confirmBulk(){
    actions.addLeadsBulk(bulkPreview);
    setBulkPreview(null); setBulkText(""); setShowBulk(false);
  }

  return (
    <div>
      <TopBar title="Sales Pipeline (CRM)" sub={isAM?`Your leads — ${leads.length}`:`${leads.length} active leads`} go={go}/>

      <div className="jdp-stats-row">
        <div className="jdp-stat"><span className="mono">PIPELINE VALUE</span><strong>{fmtKES(window.JDOS_DATA.pipeline.value)}</strong></div>
        <div className="jdp-stat"><span className="mono">WEIGHTED FORECAST</span><strong style={{color:"var(--orange)"}}>{fmtKES(Math.round(weightedValue))}</strong></div>
        <div className="jdp-stat"><span className="mono">AVG SALES CYCLE</span><strong>{window.JDOS_DATA.pipeline.avgSalesCycleDays}d</strong></div>
        <div className="jdp-stat"><span className="mono">CONVERSION RATE</span><strong>{window.JDOS_DATA.pipeline.conversionRate}%</strong></div>
      </div>

      {!isAM && (
        <div className="card" style={{marginBottom:"1.2rem"}}>
          <span className="eyebrow">Conversion Funnel</span>
          <div className="jdp-funnel">
            {PIPELINE_STAGES.map((stage,i)=>{
              const count = leads.filter(l=>PIPELINE_STAGES.indexOf(l.stage)>=i).length;
              const first = leads.length || 1;
              const pct = Math.round((count/first)*100);
              return (
                <div key={stage} className="jdp-funnel__stage">
                  <span className="mono jdp-funnel__label">{stage}</span>
                  <div className="jdp-funnel__track"><div className="jdp-funnel__bar" style={{width:pct+"%"}}>{count}</div></div>
                  <span className="mono jdp-funnel__pct">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!isAM && (
        <Disclosure summary={<span className="jdpk-disc-label">Lost-Deal Reasons <span className="mono">({state.lostDeals.length})</span></span>}>
          <div className="jdp-lost">{state.lostDeals.map((l,i)=><div key={l.id||i}><span>{l.company}</span><span className="mono">{l.reason}</span></div>)}</div>
        </Disclosure>
      )}

      <div className="jdp-toolbar">
        <div className="jdtk-seg">
          <button className={view==="board"?"on":""} onClick={()=>setView("board")}>Board</button>
          <button className={view==="list"?"on":""} onClick={()=>setView("list")}>List</button>
        </div>
        {!isAM && (
          <select value={amFilter} onChange={e=>setAmFilter(e.target.value)} className="jdc-select">
            <option value="all">All AMs</option>
            {state.team.accountManagers.map(am=><option key={am.name} value={am.name}>{am.name}</option>)}
          </select>
        )}
        <div style={{display:"flex",gap:".5rem",marginLeft:"auto"}}>
          <button className="btn btn--ghost btn--sm" onClick={()=>setShowBulk(true)}>⇪ Bulk import + verify</button>
          <button className="btn btn--primary btn--sm" onClick={()=>setEditing({...emptyLead(), assigned:isAM?role.person:"Derrick"})}>+ New lead</button>
        </div>
      </div>

      {view==="board" ? (
      <div className="jdp-board">
        {PIPELINE_STAGES.map(stage=>(
          <div key={stage} className="jdp-col">
            <div className="jdp-col__head"><span>{stage}</span><span className="mono">{leads.filter(l=>l.stage===stage).length}</span></div>
            <div className="jdp-col__cards">
              {leads.filter(l=>l.stage===stage).map(l=>{
                const age = daysSince(l.stageEnteredAt);
                const score = computeLeadScore(l);
                return (
                <div key={l.id} className="jdp-card">
                  <button className="jdp-card__main" onClick={()=>setSelected(l.id)}>
                    <div className="jdp-card__top">
                      <Avatar name={l.company} size="sm"/>
                      <strong>{l.company}</strong>
                      {l.verified && <span title="Verified" className="jdp-card__verified">✓</span>}
                    </div>
                    <span className="mono jdp-card__budget">{l.budget}{l.source && <span className="jdp-card__source"> · {l.source}</span>}</span>
                    <div className="jdp-card__footrow">
                      <span className="jdp-card__am">{l.assigned}</span>
                      <span className={"mono jdp-card__age"+(age>14?" stale":"")}>{age}d</span>
                    </div>
                    <div className="jdp-score" title={"Lead score: "+score}><div style={{width:score+"%",background:score>=70?"var(--green)":score>=40?"var(--amber)":"var(--heart)"}}/></div>
                  </button>
                  <div className="jdp-card__actions">
                    <button title="Edit" onClick={()=>setEditing({...l})}>✎</button>
                    {!l.verified && <button title="Verify lead" onClick={()=>actions.verifyLead(l.id)}>✓</button>}
                    {stage!=="Onboarding" && stage!=="Contract Signed" && <button title="Advance stage" onClick={()=>advance(l)}>→</button>}
                    {stage!=="Contract Signed" && stage!=="Onboarding" && <button title="Mark Won" style={{color:"var(--green)"}} onClick={()=>{setWinning(l);setWinReason("");}}>W</button>}
                    {stage!=="Contract Signed" && stage!=="Onboarding" && <button title="Mark Lost" style={{color:"var(--heart)"}} onClick={()=>{setLosing(l);setLossReason("");}}>L</button>}
                    <button title="Delete" onClick={()=>{ if(confirm(`Delete lead ${l.company}?`)) actions.deleteLead(l.id); }}>✕</button>
                  </div>
                </div>
                );
              })}
              {leads.filter(l=>l.stage===stage).length===0 && <div className="jd-empty-state" style={{padding:"1rem"}}>No leads</div>}
            </div>
          </div>
        ))}
      </div>
      ) : (
      <div className="jdt-table">
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.6fr 1fr 1fr .8fr .8fr .7fr .8fr"}}>
          <span>Company</span><span>Stage</span><span>Budget</span><span>Score</span><span>Age</span><span>AM</span><span>Actions</span>
        </div>
        {leads.slice().sort((a,b)=>computeLeadScore(b)-computeLeadScore(a)).map(l=>{
          const age = daysSince(l.stageEnteredAt);
          const score = computeLeadScore(l);
          return (
            <div key={l.id} className="jdt-row" style={{gridTemplateColumns:"1.6fr 1fr 1fr .8fr .8fr .7fr .8fr"}}>
              <button className="jdc-linklike" onClick={()=>setSelected(l.id)}><Avatar name={l.company} size="sm"/>&nbsp;{l.company}</button>
              <span><span className="pill pill--gray">{l.stage}</span></span>
              <span className="mono">{l.budget}</span>
              <span className="mono" style={{color:score>=70?"var(--green)":score>=40?"var(--amber)":"var(--heart)"}}>{score}</span>
              <span className={"mono"+(age>14?" ":"")} style={{color:age>14?"var(--heart)":"var(--muted)"}}>{age}d</span>
              <span>{l.assigned}</span>
              <span style={{gap:".3rem"}}>
                <button className="jdc-iconbtn" onClick={()=>setEditing({...l})}>✎</button>
                <button className="jdc-iconbtn" onClick={()=>{ if(confirm(`Delete lead ${l.company}?`)) actions.deleteLead(l.id); }}>✕</button>
              </span>
            </div>
          );
        })}
        {leads.length===0 && <div className="jd-empty-state">No leads match.</div>}
      </div>
      )}

      {lead && (
        <div className="jd-palette-backdrop" onClick={()=>setSelected(null)}>
          <div className="jd-palette jdp-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="pill pill--gray">{lead.stage}</span>
              <h2 style={{marginTop:".6rem"}}>{lead.company}</h2>
              <div className="jdp-modal__grid">
                <div><span className="eyebrow">Contact</span><p>{lead.contact}</p></div>
                <div><span className="eyebrow">Decision Maker</span><p>{lead.decisionMaker}</p></div>
                <div><span className="eyebrow">Budget Estimate</span><p>{lead.budget}</p></div>
                <div><span className="eyebrow">Assigned</span><p>{lead.assigned}</p></div>
              </div>
              <div style={{marginTop:"1rem"}}><span className="eyebrow">Pain Points</span><p>{lead.painPoints}</p></div>
              <div style={{marginTop:"1rem"}}><span className="eyebrow eyebrow--accent">Next Action</span><p>{lead.nextAction}</p></div>
              <div style={{marginTop:"1rem"}}>
                <span className="eyebrow">Additional Contacts</span>
                <div style={{display:"flex",flexDirection:"column",gap:".3rem",marginTop:".4rem"}}>
                  {(lead.additionalContacts||[]).map((c,i)=>(
                    <div key={i} style={{display:"flex",justifyContent:"space-between",fontSize:12.5,color:"var(--teal-ink)"}}>
                      <span>{c}</span>
                      <button className="jdc-iconbtn" onClick={()=>actions.removeLeadContact(lead.id,i)}>✕</button>
                    </div>
                  ))}
                  {(lead.additionalContacts||[]).length===0 && <span style={{fontSize:12,color:"var(--muted)"}}>None added.</span>}
                </div>
                <div style={{display:"flex",gap:".4rem",marginTop:".5rem"}}>
                  <input placeholder="Name, role, email…" value={newContact} onChange={e=>setNewContact(e.target.value)} style={{flex:1,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                  <button className="btn btn--ghost btn--sm" disabled={!newContact.trim()} onClick={()=>{actions.addLeadContact(lead.id,newContact.trim());setNewContact("");}}>+ Add</button>
                </div>
              </div>

              <div style={{marginTop:"1rem"}}>
                <span className="eyebrow">Activity Log</span>
                <div style={{display:"flex",flexDirection:"column",gap:".4rem",marginTop:".4rem",maxHeight:140,overflowY:"auto"}}>
                  {(lead.activities||[]).slice().reverse().map(a=>(
                    <div key={a.id} style={{fontSize:12,color:"var(--teal-ink)",background:"var(--surface-2)",padding:".4rem .6rem",borderRadius:6}}>
                      <span className="mono" style={{color:"var(--orange)",fontSize:10}}>{a.type}</span> — {a.note}
                      <span className="mono" style={{color:"var(--muted)",fontSize:9.5,display:"block"}}>{new Date(a.at).toLocaleString()}</span>
                    </div>
                  ))}
                  {(lead.activities||[]).length===0 && <span style={{fontSize:12,color:"var(--muted)"}}>No activity logged yet.</span>}
                </div>
                <div style={{display:"flex",gap:".4rem",marginTop:".5rem"}}>
                  <select value={newActivity.type} onChange={e=>setNewActivity({...newActivity,type:e.target.value})} style={{padding:".4rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}>
                    <option>Call</option><option>Email</option><option>Meeting</option><option>Note</option>
                  </select>
                  <input placeholder="What happened?" value={newActivity.note} onChange={e=>setNewActivity({...newActivity,note:e.target.value})} style={{flex:1,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
                  <button className="btn btn--ghost btn--sm" onClick={postActivity}>Log</button>
                </div>
              </div>

              <div style={{marginTop:"1rem"}}>
                <span className="eyebrow">Attachments (proposals, quotes)</span>
                <div style={{display:"flex",flexWrap:"wrap",gap:".4rem",marginTop:".4rem"}}>
                  {(lead.attachments||[]).map(a=>(
                    <a key={a.id} href={a.dataUrl} download={a.name} className="pill pill--gray">📎 {a.name}</a>
                  ))}
                </div>
                <input ref={fileRef} type="file" style={{display:"none"}} onChange={handleAttachment}/>
                <button className="btn btn--ghost btn--sm" style={{marginTop:".5rem"}} onClick={()=>fileRef.current.click()}>+ Attach file</button>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--ghost btn--sm" onClick={()=>{setEditing({...lead});setSelected(null);}}>Edit</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setSelected(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdp-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"80vh",overflowY:"auto"}}>
              <span className="eyebrow">{editing.id?"Edit lead":"New lead"}</span>
              {duplicates.length>0 && (
                <div className="jdp-dup-warn">⚠ Possible duplicate: {duplicates.map(d=>d.name).join(", ")}</div>
              )}
              <div className="jdp-form-grid">
                <label>Company<input value={editing.company} onChange={e=>setEditing({...editing,company:e.target.value})}/></label>
                <label>Contact<input value={editing.contact} onChange={e=>setEditing({...editing,contact:e.target.value})}/></label>
                <label>Decision maker<input value={editing.decisionMaker} onChange={e=>setEditing({...editing,decisionMaker:e.target.value})}/></label>
                <label>Budget estimate<input value={editing.budget} onChange={e=>setEditing({...editing,budget:e.target.value})}/></label>
                <label>Source<select value={editing.source||"Referral"} onChange={e=>setEditing({...editing,source:e.target.value})}>{window.JDOS_DATA.leadSources.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
                <label>Stage
                  <select value={editing.stage} onChange={e=>setEditing({...editing,stage:e.target.value})}>
                    {PIPELINE_STAGES.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label>Assigned
                  <select value={editing.assigned} onChange={e=>setEditing({...editing,assigned:e.target.value})}>
                    {["Derrick","Annabel","Mitch"].map(a=><option key={a} value={a}>{a}</option>)}
                  </select>
                </label>
                <label style={{gridColumn:"1/-1"}}>Pain points<input value={editing.painPoints} onChange={e=>setEditing({...editing,painPoints:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Next action<input value={editing.nextAction} onChange={e=>setEditing({...editing,nextAction:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.company} onClick={saveEditing}>{editing.id?"Save changes":"Create lead"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {winning && (
        <div className="jd-palette-backdrop" onClick={()=>setWinning(null)}>
          <div className="jd-palette jdp-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow" style={{color:"var(--green)"}}>Mark "{winning.company}" as Won</span>
              <label style={{display:"flex",flexDirection:"column",gap:".4rem",marginTop:"1rem",fontSize:11.5,color:"var(--muted)",fontFamily:"var(--font-mono)"}}>
                Why did we win this deal?
                <textarea rows="3" value={winReason} onChange={e=>setWinReason(e.target.value)} style={{padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontFamily:"var(--font-body)",fontSize:13}}/>
              </label>
              <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                <button className="btn btn--primary" disabled={!winReason.trim()} onClick={()=>{actions.markLeadWon(winning.id,winReason.trim());setWinning(null);}}>Confirm Won</button>
                <button className="btn btn--ghost" onClick={()=>setWinning(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {losing && (
        <div className="jd-palette-backdrop" onClick={()=>setLosing(null)}>
          <div className="jd-palette jdp-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow" style={{color:"var(--heart)"}}>Mark "{losing.company}" as Lost</span>
              <label style={{display:"flex",flexDirection:"column",gap:".4rem",marginTop:"1rem",fontSize:11.5,color:"var(--muted)",fontFamily:"var(--font-mono)"}}>
                Why did we lose this deal?
                <textarea rows="3" value={lossReason} onChange={e=>setLossReason(e.target.value)} style={{padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontFamily:"var(--font-body)",fontSize:13}}/>
              </label>
              <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                <button className="btn btn--primary" style={{background:"var(--heart)"}} disabled={!lossReason.trim()} onClick={()=>{actions.markLeadLost(losing.id,lossReason.trim());setLosing(null);}}>Confirm Lost</button>
                <button className="btn btn--ghost" onClick={()=>setLosing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showBulk && (
        <div className="jd-palette-backdrop" onClick={()=>{setShowBulk(false);setBulkPreview(null);}}>
          <div className="jd-palette jdp-modal" style={{width:"min(720px,92vw)"}} onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Bulk import client list</span>
              <p style={{fontSize:12.5,color:"var(--muted)",marginTop:".4rem"}}>Paste one lead per line: <em>Company, Contact, Notes</em>. Ask JD OS will suggest a budget tier and pipeline stage for each — review and edit before adding.</p>
              {!bulkPreview ? (
                <>
                  <textarea rows="8" style={{width:"100%",marginTop:"1rem",padding:".7rem",border:"1px solid var(--border)",borderRadius:8,fontSize:13,fontFamily:"var(--font-mono)"}}
                    placeholder={"Karen Medical Group, Dr. Kimani, multi-location, exploring options\nRiverside Dental, Dr. Kiptoo, no reviews yet"}
                    value={bulkText} onChange={e=>setBulkText(e.target.value)}/>
                  <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                    <button className="btn btn--primary btn--sm" disabled={!bulkText.trim()} onClick={categorize}>Categorize leads →</button>
                    <button className="btn btn--ghost btn--sm" onClick={()=>setShowBulk(false)}>Cancel</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="jdt-table" style={{marginTop:"1rem",maxHeight:320,overflowY:"auto"}}>
                    <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.3fr 1fr 1fr 1fr"}}><span>Company</span><span>Suggested budget</span><span>Suggested stage</span><span>Notes</span></div>
                    {bulkPreview.map((r,i)=>(
                      <div key={i} className="jdt-row" style={{gridTemplateColumns:"1.3fr 1fr 1fr 1fr"}}>
                        <span>{r.company}</span>
                        <span className="mono">{r.budget}</span>
                        <span>
                          <select value={r.stage} onChange={e=>setBulkPreview(p=>p.map((x,j)=>j===i?{...x,stage:e.target.value}:x))}>
                            {PIPELINE_STAGES.map(s=><option key={s} value={s}>{s}</option>)}
                          </select>
                        </span>
                        <span style={{color:"var(--muted)",fontSize:11}}>{r.painPoints}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                    <button className="btn btn--primary btn--sm" onClick={confirmBulk}>Add all {bulkPreview.length} to pipeline</button>
                    <button className="btn btn--ghost btn--sm" onClick={()=>setBulkPreview(null)}>← Back</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdp-stats-row{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.2rem}
        .jdp-stat{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:1rem 1.2rem}
        .jdp-stat .mono{font-size:9.5px;color:var(--muted);letter-spacing:.08em}
        .jdp-stat strong{display:block;font-family:var(--font-display);font-size:22px;color:var(--teal-ink);margin-top:.4rem}
        .jdp-toolbar{display:flex;align-items:center;gap:.8rem;margin:1rem 0;flex-wrap:wrap}
        .jdp-funnel{display:flex;flex-direction:column;gap:.5rem;margin-top:.9rem}
        .jdp-funnel__stage{display:grid;grid-template-columns:130px 1fr 40px;align-items:center;gap:.8rem}
        .jdp-funnel__label{font-size:10px;color:var(--teal-ink);white-space:nowrap}
        .jdp-funnel__track{height:20px;background:var(--surface-3);border-radius:4px;overflow:hidden}
        .jdp-funnel__bar{height:100%;background:var(--teal);color:#fff;font-family:var(--font-mono);font-size:10.5px;display:flex;align-items:center;padding-left:.5rem;border-radius:4px;transition:width .3s}
        .jdp-funnel__pct{font-size:10px;color:var(--muted);text-align:right}
        .jdp-lost{margin-top:.7rem;display:flex;flex-direction:column;gap:.4rem}
        .jdp-lost div{display:flex;justify-content:space-between;font-size:11.5px}
        .jdp-lost span:first-child{color:var(--teal-ink)}
        .jdp-lost span:last-child{color:var(--muted)}
        .jdp-board{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:.8rem;overflow-x:auto}
        .jdp-col{background:var(--surface-2);border-radius:var(--radius-lg);padding:.8rem;min-width:0}
        .jdp-col__head{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--teal-ink);padding:.3rem .3rem .8rem;text-transform:uppercase;letter-spacing:.04em}
        .jdp-col__cards{display:flex;flex-direction:column;gap:.6rem;min-height:60px}
        .jdp-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;overflow:hidden;transition:border-color .15s}
        .jdp-card:hover{border-color:var(--teal)}
        .jdp-card__main{display:flex;flex-direction:column;gap:.4rem;padding:.8rem;text-align:left;width:100%}
        .jdp-card__top{display:flex;align-items:center;gap:.5rem}
        .jdp-card__top strong{font-size:12.5px;color:var(--teal-ink);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .jdp-card__verified{color:var(--green);font-size:12px}
        .jdp-card__budget{font-size:11px;color:var(--orange)}
        .jdp-card__source{color:var(--muted)}
        .jdp-card__footrow{display:flex;justify-content:space-between}
        .jdp-card__am{font-size:10.5px;color:var(--muted)}
        .jdp-card__age{font-size:9.5px;color:var(--muted)}
        .jdp-card__age.stale{color:var(--heart);font-weight:700}
        .jdp-score{height:3px;background:var(--surface-3);border-radius:2px;overflow:hidden;margin:.3rem 0 0}
        .jdp-score div{height:100%;border-radius:2px}
        .jdp-card__actions{display:flex;border-top:1px solid var(--border)}
        .jdp-card__actions button{flex:1;padding:.35rem;font-size:11px;color:var(--muted)}
        .jdp-card__actions button:hover{background:var(--surface-2);color:var(--teal-ink)}
        .jdp-dup-warn{background:color-mix(in oklab,var(--amber) 15%,var(--surface-2));border:1px solid var(--amber);border-radius:6px;padding:.5rem .7rem;font-size:11.5px;color:var(--teal-ink);margin-top:.6rem}
        .jdp-modal{width:min(520px,90vw)}
        .jdp-modal__grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:1rem}
        .jdp-modal__grid p{font-size:13px;margin-top:.3rem;color:var(--teal-ink)}
        .jdp-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:.9rem;margin-top:1rem}
        .jdp-form-grid label{display:flex;flex-direction:column;gap:.3rem;font-size:11.5px;color:var(--muted);font-family:var(--font-mono)}
        .jdp-form-grid input,.jdp-form-grid select{padding:.55rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:13px;font-family:var(--font-body);color:var(--teal-ink)}
        @media(max-width:1100px){.jdp-stats-row{grid-template-columns:1fr 1fr}.jdp-board{grid-template-columns:repeat(3,minmax(160px,1fr))}}
      `}</style>
    </div>
  );
}
window.Pipeline = Pipeline;
