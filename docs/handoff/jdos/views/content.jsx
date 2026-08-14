function emptyContent(){ return { title:"", client:"", owner:"", type:"Blog", brief:"", stage:"Idea", priority:"medium", deadline:"", attachments:[], comments:[], approval:null }; }

const TYPE_GLYPH = { Blog:"📝", Reel:"🎬", Carousel:"🖼", Video:"🎥", Email:"✉", "Case Study":"📊", "Ad Creative":"🎯", Graphic:"◆" };
const STAGE_SLA_DAYS = { Idea:3, Brief:2, Script:2, Production:4, Editing:2, "Internal Review":1, "Client Approval":3, Scheduled:1 };

function daysSince(iso){ if(!iso) return 0; return Math.floor((Date.now()-new Date(iso).getTime())/86400000); }
function deadlineUrgency(deadline){
  if(!deadline) return null;
  const days = Math.ceil((new Date(deadline).getTime()-Date.now())/86400000);
  if(days<0) return "overdue";
  if(days<=2) return "soon";
  return null;
}

function Content({ go }){
  const { state, actions, role } = useJDOS();
  const stages = window.JDOS_DATA.contentStages;
  const types = window.JDOS_DATA.contentTypes;
  const [editing,setEditing] = useState(null);
  const [detail,setDetail] = useState(null);
  const [commentText,setCommentText] = useState("");
  const [checklistText,setChecklistText] = useState("");
  const [view,setView] = useState("kanban");
  const [dragOverStage,setDragOverStage] = useState(null);
  const [filters,setFilters] = useState({ q:"", client:"", owner:"", type:"", priority:"" });
  const [showTemplates,setShowTemplates] = useState(false);
  const [newTpl,setNewTpl] = useState(null);
  const [editTplId,setEditTplId] = useState(null);
  const fileRef = useRef();
  const isAM = role.ownOnly;
  useEffect(()=>{ actions.spawnDueContentTemplates(); },[]);
  const baseItems = isAM ? state.content.filter(c=>role.isProduction ? c.owner===role.person : state.clients.some(cl=>cl.name===c.client && cl.am===role.person)) : state.content;
  const owners = [...new Set(state.content.map(c=>c.owner).filter(Boolean))];
  const clientNames = [...new Set(baseItems.map(c=>c.client).filter(Boolean))];

  const items = baseItems.filter(c=>
    (!filters.q || c.title.toLowerCase().includes(filters.q.toLowerCase())) &&
    (!filters.client || c.client===filters.client) &&
    (!filters.owner || c.owner===filters.owner) &&
    (!filters.type || c.type===filters.type) &&
    (!filters.priority || c.priority===filters.priority)
  );

  function save(){ if(editing.id) actions.updateContent(editing.id,editing); else actions.addContent(editing); setEditing(null); }
  function advance(c){ const i=stages.indexOf(c.stage); if(i<stages.length-1) actions.moveContentStage(c.id, stages[i+1]); }
  function handleAttach(e,c){
    const file=e.target.files[0]; if(!file) return;
    const reader=new FileReader();
    reader.onload=()=>actions.addContentAttachment(c.id,{id:Math.random().toString(36).slice(2),name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")});
    reader.readAsDataURL(file);
    e.target.value="";
  }
  function postComment(c){
    if(!commentText.trim()) return;
    actions.addContentComment(c.id, commentText, role.label);
    setCommentText("");
  }
  function onDrop(stage){
    setDragOverStage(null);
    const id = window.__jdkDragId;
    if(!id) return;
    const c = state.content.find(x=>x.id===id);
    if(c && c.stage!==stage) actions.moveContentStage(id, stage);
  }

  const overdueCount = items.filter(c=>c.stage!=="Published" && deadlineUrgency(c.deadline)==="overdue").length;
  const staleCount = items.filter(c=>{ const sla=STAGE_SLA_DAYS[c.stage]; return sla && daysSince(c.stageEnteredAt)>sla; }).length;

  return (
    <div>
      <TopBar title="Content Production Pipeline" sub={`${items.length} items in flight${overdueCount?` · ${overdueCount} overdue`:""}${staleCount?` · ${staleCount} stalled`:""}`} go={go}/>

      <div className="jdk-toolbar">
        <div className="jdk-filters">
          <input placeholder="Search titles…" value={filters.q} onChange={e=>setFilters(f=>({...f,q:e.target.value}))}/>
          <select value={filters.client} onChange={e=>setFilters(f=>({...f,client:e.target.value}))}><option value="">All clients</option>{clientNames.map(c=><option key={c} value={c}>{c}</option>)}</select>
          <select value={filters.owner} onChange={e=>setFilters(f=>({...f,owner:e.target.value}))}><option value="">All owners</option>{owners.map(o=><option key={o} value={o}>{o}</option>)}</select>
          <select value={filters.type} onChange={e=>setFilters(f=>({...f,type:e.target.value}))}><option value="">All types</option>{types.map(t=><option key={t} value={t}>{TYPE_GLYPH[t]} {t}</option>)}</select>
          <select value={filters.priority} onChange={e=>setFilters(f=>({...f,priority:e.target.value}))}><option value="">Any priority</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>
        </div>
        <div style={{display:"flex",gap:".5rem",alignItems:"center"}}>
          <div className="jdk-viewtoggle">
            <button className={view==="kanban"?"on":""} onClick={()=>setView("kanban")}>Board</button>
            <button className={view==="calendar"?"on":""} onClick={()=>setView("calendar")}>Calendar</button>
          </div>
          <button className="btn btn--ghost btn--sm" onClick={()=>setShowTemplates(true)}>↻ Recurring templates</button>
          <button className="btn btn--primary btn--sm" onClick={()=>setEditing(emptyContent())}>+ New content item</button>
        </div>
      </div>

      {owners.length>0 && (
        <div className="jdk-workload">
          {owners.map(o=>{
            const mine = baseItems.filter(c=>c.owner===o && c.stage!=="Published");
            const overloaded = mine.length>=5;
            return <span key={o} className={"jdk-workload__chip"+(overloaded?" hot":"")}>{o} <b>{mine.length}</b></span>;
          })}
        </div>
      )}

      {view==="kanban" && (
      <div className="jdk-board">
        {stages.map(stage=>{
          const stageItems = items.filter(c=>c.stage===stage);
          const sla = STAGE_SLA_DAYS[stage];
          return (
            <div key={stage} className={"jdk-col"+(dragOverStage===stage?" jdk-col--over":"")}
              onDragOver={e=>{e.preventDefault();setDragOverStage(stage);}}
              onDragLeave={()=>setDragOverStage(null)}
              onDrop={e=>{e.preventDefault();onDrop(stage);}}>
              <div className="jdk-col__head"><span>{stage}</span><span className="mono">{stageItems.length}</span></div>
              <div className="jdk-col__cards">
                {stageItems.map(c=>{
                  const stale = sla && daysSince(c.stageEnteredAt)>sla;
                  const urgency = c.stage!=="Published" ? deadlineUrgency(c.deadline) : null;
                  return (
                  <div key={c.id} className="jdk-card" draggable onDragStart={()=>{window.__jdkDragId=c.id;}}>
                    <button className="jdk-card__body" onClick={()=>setDetail(c)}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span className={"pill "+(c.priority==="high"?"pill--red":c.priority==="medium"?"pill--amber":"pill--gray")}>{c.priority}</span>
                        <span title={c.type}>{TYPE_GLYPH[c.type]||"📄"}</span>
                      </div>
                      <strong>{c.title}</strong>
                      <span className="jdk-card__client">{c.client}</span>
                      <div className="jdk-card__foot">
                        <span>{c.owner}</span>
                        <span className="mono" style={{color:urgency==="overdue"?"var(--heart)":urgency==="soon"?"var(--orange)":"var(--muted)"}}>{urgency==="overdue"?"⚠ ":""}{c.deadline?.slice(5)}</span>
                      </div>
                      <div className="jdk-card__meta">
                        {(c.attachments?.length>0) && <span title="Attachments">📎 {c.attachments.length}</span>}
                        {(c.comments?.length>0) && <span title="Comments">💬 {c.comments.length}</span>}
                        {c.revisions>0 && <span title="Revision rounds" className="mono" style={{color:"var(--orange)"}}>↺ r{c.revisions}</span>}
                        {c.approval && <span className={"pill "+(c.approval==="approved"?"pill--green":c.approval==="rejected"?"pill--red":"pill--amber")} style={{fontSize:9}}>{c.approval}</span>}
                        {stale && <span className="pill pill--red" style={{fontSize:9}} title={`In this stage ${daysSince(c.stageEnteredAt)} days — SLA ${sla}d`}>⏱ stalled</span>}
                      </div>
                    </button>
                    <div className="jdk-card__actions">
                      <button onClick={()=>setEditing({...c})} title="Edit">✎</button>
                      {stage!=="Published" && <button onClick={()=>advance(c)} title="Advance">→</button>}
                      <button onClick={()=>{ if(confirm("Delete this item?")) actions.deleteContent(c.id); }} title="Delete">✕</button>
                    </div>
                  </div>
                  );
                })}
                {stageItems.length===0 && <div className="jdk-empty">—</div>}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {view==="calendar" && <ContentCalendar items={items} onOpen={setDetail}/>}

      {detail && (
        <div className="jd-palette-backdrop" onClick={()=>setDetail(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <div style={{display:"flex",gap:".5rem",alignItems:"center"}}>
                <span className="pill pill--gray">{detail.stage}</span>
                <span className="pill pill--gray">{TYPE_GLYPH[detail.type]} {detail.type}</span>
                {detail.revisions>0 && <span className="pill pill--amber">↺ {detail.revisions} revision{detail.revisions>1?"s":""}</span>}
              </div>
              <h2 style={{marginTop:".6rem",fontSize:19}}>{detail.title}</h2>
              <div className="mono" style={{fontSize:11,color:"var(--muted)",marginTop:".3rem"}}>{detail.client} · Owner: {detail.owner} · Due {detail.deadline}</div>
              {detail.linkedTaskId && <button className="btn btn--ghost btn--sm" style={{marginTop:".5rem"}} onClick={()=>go("tasks")}>☑ Open linked task →</button>}
              {detail.checklist?.length>0 && (
                <div style={{marginTop:"1rem"}}>
                  <span className="eyebrow">Approval checklist ({detail.checklist.filter(i=>i.done).length}/{detail.checklist.length})</span>
                  <div className="jdk-checklist">
                    {detail.checklist.map((it,i)=>(
                      <label key={i} className={"jdk-checklist__item"+(it.done?" done":"")}>
                        <input type="checkbox" checked={it.done} onChange={()=>{actions.toggleContentChecklist(detail.id,i);setDetail(d=>({...d,checklist:d.checklist.map((x,xi)=>xi===i?{...x,done:!x.done}:x)}));}}/>
                        {it.item}
                        <button onClick={()=>{actions.removeContentChecklistItem(detail.id,i);setDetail(d=>({...d,checklist:d.checklist.filter((_,xi)=>xi!==i)}));}}>✕</button>
                      </label>
                    ))}
                  </div>
                  <div className="jdk-comment-form">
                    <input placeholder="Add a checklist item…" value={checklistText} onChange={e=>setChecklistText(e.target.value)}/>
                    <button className="btn btn--ghost btn--sm" onClick={()=>{if(checklistText.trim()){actions.addContentChecklistItem(detail.id,checklistText);setDetail(d=>({...d,checklist:[...(d.checklist||[]),{item:checklistText,done:false}]}));setChecklistText("");}}}>Add</button>
                  </div>
                </div>
              )}
              {state.clientAssets[state.clients.find(cl=>cl.name===detail.client)?.id]?.length>0 && (
                <div style={{marginTop:"1rem"}}>
                  <span className="eyebrow">Client brand assets</span>
                  <div className="jdk-attachments">
                    {state.clientAssets[state.clients.find(cl=>cl.name===detail.client)?.id].map(a=>(
                      <div key={a.id} className="jdk-attachment">
                        {a.isImage ? <img src={a.dataUrl} alt={a.name}/> : <div className="jdk-attachment__file">📄</div>}
                        <span>{a.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {detail.brief && (
                <div style={{marginTop:"1rem"}}>
                  <span className="eyebrow">Creative Brief</span>
                  <p style={{fontSize:13,marginTop:".4rem",color:"var(--teal-ink)"}}>{detail.brief}</p>
                </div>
              )}

              <div style={{marginTop:"1.2rem"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span className="eyebrow">Attachments</span>
                  <div><input ref={fileRef} type="file" style={{display:"none"}} onChange={e=>handleAttach(e,detail)}/><button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>+ Attach file</button></div>
                </div>
                <div className="jdk-attachments">
                  {(detail.attachments||[]).map(a=>(
                    <div key={a.id} className="jdk-attachment">
                      {a.isImage ? <img src={a.dataUrl} alt={a.name}/> : <div className="jdk-attachment__file">📄</div>}
                      <span>{a.name}</span>
                      <button onClick={()=>actions.removeContentAttachment(detail.id,a.id)}>✕</button>
                    </div>
                  ))}
                  {(detail.attachments||[]).length===0 && <div className="jd-empty-state">No files attached yet.</div>}
                </div>
              </div>

              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Comments</span>
                <div className="jdk-comments">
                  {(detail.comments||[]).map(cm=>(
                    <div key={cm.id} className="jdk-comment"><strong>{cm.author}</strong><span>{cm.text}</span><span className="mono">{new Date(cm.at).toLocaleDateString()}</span></div>
                  ))}
                  {(detail.comments||[]).length===0 && <div className="jd-empty-state">No comments yet.</div>}
                </div>
                <div className="jdk-comment-form">
                  <input placeholder="Add a comment…" value={commentText} onChange={e=>setCommentText(e.target.value)}/>
                  <button className="btn btn--ghost btn--sm" onClick={()=>postComment(detail)}>Post</button>
                </div>
              </div>

              <button className="btn btn--ghost btn--sm" style={{marginTop:"1.2rem"}} onClick={()=>setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showTemplates && (
        <div className="jd-palette-backdrop" onClick={()=>setShowTemplates(false)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <span className="eyebrow">Recurring content templates</span>
              <p style={{fontSize:12,color:"var(--muted)",marginTop:".3rem"}}>Auto-spawns a fresh "Idea" card each cycle — e.g. a monthly blog or weekly reel that repeats itself.</p>
              <div style={{display:"flex",flexDirection:"column",gap:".5rem",marginTop:"1rem"}}>
                {state.contentTemplates.map(t=>(
                  <div key={t.id} className="jdk-tpl-row">
                    {editTplId===t.id ? (
                      <div style={{display:"flex",gap:".4rem",flexWrap:"wrap",flex:1}}>
                        <input value={t.title} onChange={e=>actions.updateContentTemplate(t.id,{title:e.target.value})} style={{flex:1,minWidth:120}}/>
                        <select value={t.recurrence} onChange={e=>actions.updateContentTemplate(t.id,{recurrence:e.target.value})}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select>
                        <button className="btn btn--ghost btn--sm" onClick={()=>setEditTplId(null)}>Done</button>
                      </div>
                    ) : (
                      <div><strong>{t.title}</strong><span className="mono">{t.client} · {t.owner} · {t.recurrence} · {TYPE_GLYPH[t.type]} {t.type}</span></div>
                    )}
                    <div style={{display:"flex",gap:".4rem"}}>
                      {editTplId!==t.id && <button className="btn btn--ghost btn--sm" onClick={()=>setEditTplId(t.id)}>Edit</button>}
                      <button onClick={()=>actions.deleteContentTemplate(t.id)}>✕</button>
                    </div>
                  </div>
                ))}
                {state.contentTemplates.length===0 && <div className="jd-empty-state">No recurring templates yet.</div>}
              </div>
              <div style={{marginTop:"1.2rem",borderTop:"1px solid var(--border)",paddingTop:"1rem"}}>
                <span className="eyebrow">New template</span>
                <div className="jdc-form-grid">
                  <label style={{gridColumn:"1/-1"}}>Title<input value={newTpl?.title||""} onChange={e=>setNewTpl({...(newTpl||{}),title:e.target.value})}/></label>
                  <label>Client<input value={newTpl?.client||""} onChange={e=>setNewTpl({...(newTpl||{}),client:e.target.value})}/></label>
                  <label>Owner<input value={newTpl?.owner||""} onChange={e=>setNewTpl({...(newTpl||{}),owner:e.target.value})}/></label>
                  <label>Type<select value={newTpl?.type||"Blog"} onChange={e=>setNewTpl({...(newTpl||{}),type:e.target.value})}>{types.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
                  <label>Repeats<select value={newTpl?.recurrence||"monthly"} onChange={e=>setNewTpl({...(newTpl||{}),recurrence:e.target.value})}><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
                  <label style={{gridColumn:"1/-1"}}>Creative brief<input value={newTpl?.brief||""} onChange={e=>setNewTpl({...(newTpl||{}),brief:e.target.value})}/></label>
                </div>
                <button className="btn btn--primary btn--sm" style={{marginTop:".8rem"}} disabled={!newTpl?.title} onClick={()=>{actions.addContentTemplate(newTpl);setNewTpl(null);}}>+ Add template</button>
              </div>
              <button className="btn btn--ghost btn--sm" style={{marginTop:"1.2rem"}} onClick={()=>setShowTemplates(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit content item":"New content item"}</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Title<input value={editing.title} onChange={e=>setEditing({...editing,title:e.target.value})}/></label>
                <label>Client<input value={editing.client} onChange={e=>setEditing({...editing,client:e.target.value})}/></label>
                <label>Owner<input value={editing.owner} onChange={e=>setEditing({...editing,owner:e.target.value})}/></label>
                <label>Type
                  <select value={editing.type||"Blog"} onChange={e=>setEditing({...editing,type:e.target.value})}>{types.map(t=><option key={t} value={t}>{t}</option>)}</select>
                </label>
                <label>Stage
                  <select value={editing.stage} onChange={e=>setEditing({...editing,stage:e.target.value})}>{stages.map(s=><option key={s} value={s}>{s}</option>)}</select>
                </label>
                <label>Priority
                  <select value={editing.priority} onChange={e=>setEditing({...editing,priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
                </label>
                <label>Deadline<input type="date" value={editing.deadline} onChange={e=>setEditing({...editing,deadline:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Creative brief
                  <textarea rows="3" value={editing.brief||""} onChange={e=>setEditing({...editing,brief:e.target.value})} style={{padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontFamily:"var(--font-body)",fontSize:13}}/>
                </label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.title} onClick={save}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdk-toolbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.6rem;margin-bottom:.8rem}
        .jdk-filters{display:flex;gap:.5rem;flex-wrap:wrap}
        .jdk-filters input,.jdk-filters select{padding:.5rem .65rem;border:1px solid var(--border);border-radius:6px;font-size:12px;background:var(--surface)}
        .jdk-filters input{min-width:150px}
        .jdk-viewtoggle{display:flex;border:1px solid var(--border);border-radius:999px;overflow:hidden}
        .jdk-viewtoggle button{padding:.45rem .9rem;font-size:11.5px;color:var(--muted);background:var(--surface)}
        .jdk-viewtoggle button.on{background:var(--teal-ink);color:var(--snow)}
        .jdk-workload{display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.9rem}
        .jdk-workload__chip{font-size:11px;padding:.35rem .65rem;border-radius:999px;background:var(--surface-2);color:var(--muted)}
        .jdk-workload__chip b{color:var(--teal-ink)}
        .jdk-workload__chip.hot{background:color-mix(in oklab,var(--heart) 12%,var(--surface));color:var(--heart)}
        .jdk-workload__chip.hot b{color:var(--heart)}
        .jdk-board{display:grid;grid-auto-flow:column;grid-auto-columns:210px;gap:.8rem;overflow-x:auto;padding-bottom:.5rem}
        .jdk-col{background:var(--surface-2);border-radius:var(--radius);padding:.7rem;transition:background .15s}
        .jdk-col--over{background:color-mix(in oklab,var(--teal) 12%,var(--surface-2))}
        .jdk-col__head{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--teal-ink);padding:.3rem .3rem .7rem;text-transform:uppercase;letter-spacing:.03em}
        .jdk-col__cards{display:flex;flex-direction:column;gap:.55rem;min-height:60px}
        .jdk-card{background:var(--surface);border:1px solid var(--border);border-radius:8px;overflow:hidden;cursor:grab}
        .jdk-card:hover{border-color:var(--teal)}
        .jdk-card__body{display:flex;flex-direction:column;gap:.4rem;padding:.7rem;text-align:left;width:100%}
        .jdk-card__body strong{font-size:12px;color:var(--teal-ink);line-height:1.3}
        .jdk-card__client{font-size:10.5px;color:var(--muted)}
        .jdk-card__foot{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);margin-top:.2rem}
        .jdk-card__meta{display:flex;gap:.5rem;font-size:9.5px;color:var(--muted);margin-top:.2rem;flex-wrap:wrap}
        .jdk-card__actions{display:flex;border-top:1px solid var(--border)}
        .jdk-card__actions button{flex:1;padding:.3rem;font-size:10px;color:var(--muted)}
        .jdk-card__actions button:hover{background:var(--surface-2);color:var(--teal-ink)}
        .jdk-empty{color:var(--muted);font-size:11px;text-align:center;padding:1rem 0}
        .jdk-attachments{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.7rem}
        .jdk-attachment{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-size:10px;background:var(--surface-2);padding:.5rem;border-radius:6px;width:80px;text-align:center}
        .jdk-attachment img{width:100%;height:50px;object-fit:cover;border-radius:4px}
        .jdk-attachment__file{width:100%;height:50px;display:grid;place-items:center;font-size:20px}
        .jdk-attachment button{color:var(--heart);font-size:11px}
        .jdk-comments{display:flex;flex-direction:column;gap:.5rem;margin-top:.7rem;max-height:160px;overflow-y:auto}
        .jdk-comment{display:flex;flex-direction:column;gap:.15rem;background:var(--surface-2);padding:.5rem .7rem;border-radius:8px;font-size:12px}
        .jdk-comment strong{font-size:11px;color:var(--teal-ink)}
        .jdk-comment .mono{font-size:9px;color:var(--muted)}
        .jdk-comment-form{display:flex;gap:.5rem;margin-top:.6rem}
        .jdk-comment-form input{flex:1;padding:.5rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px}
        .jdk-checklist{display:flex;flex-direction:column;gap:.4rem;margin-top:.6rem}
        .jdk-checklist__item{display:flex;align-items:center;gap:.5rem;font-size:12.5px;color:var(--teal-ink)}
        .jdk-checklist__item.done{color:var(--muted);text-decoration:line-through}
        .jdk-checklist__item input{width:15px;height:15px}
        .jdk-checklist__item button{margin-left:auto;color:var(--heart);font-size:11px}
        .jdk-tpl-row{display:flex;justify-content:space-between;align-items:center;background:var(--surface-2);padding:.6rem .8rem;border-radius:8px}
        .jdk-tpl-row strong{display:block;font-size:12.5px;color:var(--teal-ink)}
        .jdk-tpl-row .mono{font-size:10px;color:var(--muted)}
        .jdk-tpl-row button{color:var(--heart);font-size:13px}
      `}</style>
    </div>
  );
}

function ContentCalendar({ items, onOpen }){
  const [monthOffset,setMonthOffset] = useState(0);
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth()+monthOffset);
  const year = base.getFullYear(), month = base.getMonth();
  const first = new Date(year,month,1);
  const startWeekday = first.getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();
  const cells = [];
  for(let i=0;i<startWeekday;i++) cells.push(null);
  for(let d=1;d<=daysInMonth;d++) cells.push(d);

  function itemsOn(d){
    const iso = new Date(year,month,d).toISOString().slice(0,10);
    return items.filter(c=>c.deadline===iso);
  }

  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:".8rem"}}>
        <button className="btn btn--ghost btn--sm" onClick={()=>setMonthOffset(m=>m-1)}>← Prev</button>
        <strong>{base.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</strong>
        <button className="btn btn--ghost btn--sm" onClick={()=>setMonthOffset(m=>m+1)}>Next →</button>
      </div>
      <div className="jdk-cal">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div key={d} className="jdk-cal__dow mono">{d}</div>)}
        {cells.map((d,i)=>{
          const dayItems = d ? itemsOn(d) : [];
          const isToday = d && new Date().toDateString()===new Date(year,month,d).toDateString();
          return (
            <div key={i} className={"jdk-cal__cell"+(isToday?" today":"")+(!d?" empty":"")}>
              {d && <span className="mono jdk-cal__num">{d}</span>}
              {dayItems.map(c=>(
                <button key={c.id} className="jdk-cal__item" onClick={()=>onOpen(c)} title={c.title}>
                  {TYPE_GLYPH[c.type]} {c.title}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <style>{`
        .jdk-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:1px;background:var(--border);border:1px solid var(--border);border-radius:8px;overflow:hidden}
        .jdk-cal__dow{background:var(--surface-2);padding:.4rem;text-align:center;font-size:9.5px;color:var(--muted)}
        .jdk-cal__cell{background:var(--surface);min-height:80px;padding:.3rem;display:flex;flex-direction:column;gap:.2rem}
        .jdk-cal__cell.empty{background:var(--surface-2)}
        .jdk-cal__cell.today{background:color-mix(in oklab,var(--teal) 8%,var(--surface))}
        .jdk-cal__num{font-size:10px;color:var(--muted)}
        .jdk-cal__item{font-size:9.5px;text-align:left;background:var(--surface-2);padding:.2rem .35rem;border-radius:4px;color:var(--teal-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .jdk-cal__item:hover{background:var(--teal);color:var(--snow)}
      `}</style>
    </div>
  );
}
window.Content = Content;
