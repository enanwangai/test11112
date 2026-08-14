/* ═══════════════════════════════════════════════════════════════
   TASKS — refined Linear-style board: List/Board toggle, avatars,
   due-date urgency, compact priority dots.
═══════════════════════════════════════════════════════════════ */
const TASK_STATUSES = ["Todo","In Progress","Done"];
function emptyTask(){ return { title:"", description:"", assignee:"", assignedBy:"", dueDate:"", status:"Todo", priority:"medium", clientId:null, recurrence:"none", category:"General", contentType:"Blog" }; }

function dueUrgency(dateStr,status){
  if(!dateStr || status==="Done") return "normal";
  const d = new Date(dateStr), today = new Date(); today.setHours(0,0,0,0);
  const diff = Math.round((d-today)/(1000*60*60*24));
  if(diff<0) return "overdue";
  if(diff<=2) return "soon";
  return "normal";
}
function ragStatus(t){
  if(t.ragOverride) return t.ragOverride;
  if(t.status==="Done") return "green";
  if(!t.dueDate) return t.priority==="high" ? "amber" : "green";
  const d = new Date(t.dueDate), today = new Date(); today.setHours(0,0,0,0);
  const diff = Math.round((d-today)/(1000*60*60*24));
  if(diff<0) return "red";
  if(diff<=1) return "amber";
  if(t.priority==="high" && diff<=3) return "amber";
  return "green";
}
const RAG_LABEL = { red:"At risk", amber:"Watch", green:"On track" };

function Tasks({ go }){
  const { state, actions, role, roster } = useJDOS();
  const [editing,setEditing] = useState(null);
  const [detail,setDetail] = useState(null);
  const [commentText,setCommentText] = useState("");
  const [subtaskText,setSubtaskText] = useState("");
  const [filterMine,setFilterMine] = useState(false);
  const [view,setView] = useState("board");
  const [dragOverStatus,setDragOverStatus] = useState(null);
  const [selectedIds,setSelectedIds] = useState([]);
  const [bulkPriority,setBulkPriority] = useState("medium");
  const [bulkAssignee,setBulkAssignee] = useState("");
  const [showTemplates,setShowTemplates] = useState(false);
  const [newTpl,setNewTpl] = useState(null);
  const [tplApply,setTplApply] = useState(null);
  const [editTaskTplId,setEditTaskTplId] = useState(null);
  const [newTaskTpl,setNewTaskTpl] = useState(null);
  const me = role.person || role.label;

  const items = filterMine ? state.tasks.filter(t=>t.assignee===me) : state.tasks;
  const sorted = [...items].sort((a,b)=>(a.dueDate||"9999").localeCompare(b.dueDate||"9999"));
  const todayStr = new Date().toISOString().slice(0,10);
  const tomorrowStr = new Date(Date.now()+86400000).toISOString().slice(0,10);
  const overdueList = items.filter(t=>t.status!=="Done" && dueUrgency(t.dueDate,t.status)==="overdue");
  const dueTomorrowList = items.filter(t=>t.status!=="Done" && t.dueDate===tomorrowStr);
  const dueTodayList = items.filter(t=>t.status!=="Done" && t.dueDate===todayStr);
  const [remindersDismissed,setRemindersDismissed] = useState(false);

  function save(){
    if(editing.id){ actions.updateTask(editing.id,editing); }
    else if(editing.category==="Content" && !editing.linkedContentId){ actions.createContentTask({...editing, assignedBy: editing.assignedBy||me}); }
    else { actions.addTask({...editing, assignedBy: editing.assignedBy||me}); }
    setEditing(null);
  }
  function postComment(t){
    if(!commentText.trim()) return;
    actions.addTaskComment(t.id, commentText, me);
    setCommentText("");
  }

  function toggleSelect(id){ setSelectedIds(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]); }
  const myContentDue = state.content.filter(c=>c.owner===me && c.stage!=="Published" && c.deadline && c.deadline<=new Date(Date.now()+86400000).toISOString().slice(0,10));

  const counts = { open: state.tasks.filter(t=>t.status!=="Done").length, overdue: state.tasks.filter(t=>dueUrgency(t.dueDate,t.status)==="overdue").length, mine: state.tasks.filter(t=>t.assignee===me && t.status!=="Done").length };

  return (
    <div>
      <TopBar title="Tasks" sub="Assign, tag, and track work across the team" go={go}/>

      {!remindersDismissed && (overdueList.length>0 || dueTodayList.length>0 || dueTomorrowList.length>0) && (
        <div className="jdtk-reminders">
          <div className="jdtk-reminders__head">
            <strong>⏰ Reminders</strong>
            <button onClick={()=>setRemindersDismissed(true)}>✕</button>
          </div>
          <div className="jdtk-reminders__body">
            {overdueList.length>0 && <div className="jdtk-reminders__group jdtk-reminders__group--red"><span>Overdue ({overdueList.length})</span><div>{overdueList.map(t=><button key={t.id} onClick={()=>setDetail(t)}>{t.title} <i>· {t.assignee}</i></button>)}</div></div>}
            {dueTodayList.length>0 && <div className="jdtk-reminders__group jdtk-reminders__group--amber"><span>Due today ({dueTodayList.length})</span><div>{dueTodayList.map(t=><button key={t.id} onClick={()=>setDetail(t)}>{t.title} <i>· {t.assignee}</i></button>)}</div></div>}
            {dueTomorrowList.length>0 && <div className="jdtk-reminders__group"><span>Due tomorrow ({dueTomorrowList.length})</span><div>{dueTomorrowList.map(t=><button key={t.id} onClick={()=>setDetail(t)}>{t.title} <i>· {t.assignee}</i></button>)}</div></div>}
          </div>
        </div>
      )}

      <div className="jdtk-stats">
        <div><strong>{counts.open}</strong><span>Open tasks</span></div>
        <div><strong style={{color:counts.overdue>0?"var(--heart)":"var(--teal-ink)"}}>{counts.overdue}</strong><span>Overdue</span></div>
        <div><strong>{counts.mine}</strong><span>Assigned to me</span></div>
      </div>

      <div className="jdtk-toolbar">
        <div className="jdtk-seg">
          <button className={view==="board"?"on":""} onClick={()=>setView("board")}>Board</button>
          <button className={view==="list"?"on":""} onClick={()=>setView("list")}>List</button>
          <button className={view==="myday"?"on":""} onClick={()=>setView("myday")}>My Day</button>
        </div>
        <div style={{display:"flex",gap:".5rem"}}>
          <button className={"jdtk-toggle"+(filterMine?" on":"")} onClick={()=>setFilterMine(f=>!f)}>{filterMine?"✓ ":""}My tasks only</button>
          <button className="btn btn--ghost btn--sm" onClick={()=>setShowTemplates(true)}>⭐ Templates</button>
          <button className="btn btn--primary btn--sm" onClick={()=>setEditing({...emptyTask(),assignee:me,assignedBy:me})}>+ New task</button>
        </div>
      </div>

      {view==="myday" && (
        <div className="jdtk-myday">
          <div className="card">
            <span className="eyebrow">Today &amp; Overdue</span>
            <div className="jdtk-myday__list">
              {state.tasks.filter(t=>t.assignee===me && t.status!=="Done" && (dueUrgency(t.dueDate,t.status)==="overdue" || t.dueDate===todayStr)).map(t=>(
                <button key={t.id} className="jdtk-myday__item" onClick={()=>setDetail(t)}>
                  <span className={"jdtk-rag jdtk-rag--"+ragStatus(t)}/>
                  <span>{t.title}</span>
                  <span className={"mono jdtk-card__due--"+dueUrgency(t.dueDate,t.status)}>{t.dueDate||"No due date"}</span>
                </button>
              ))}
              {state.tasks.filter(t=>t.assignee===me && t.status!=="Done" && (dueUrgency(t.dueDate,t.status)==="overdue" || t.dueDate===todayStr)).length===0 && <div className="jdtk-empty">Nothing urgent — nice.</div>}
            </div>
          </div>
          <div className="card">
            <span className="eyebrow">Coming up (next 7 days)</span>
            <div className="jdtk-myday__list">
              {state.tasks.filter(t=>t.assignee===me && t.status!=="Done" && t.dueDate>todayStr && t.dueDate<=new Date(Date.now()+7*86400000).toISOString().slice(0,10)).map(t=>(
                <button key={t.id} className="jdtk-myday__item" onClick={()=>setDetail(t)}>
                  <span className={"jdtk-rag jdtk-rag--"+ragStatus(t)}/>
                  <span>{t.title}</span>
                  <span className="mono">{t.dueDate}</span>
                </button>
              ))}
              {state.tasks.filter(t=>t.assignee===me && t.status!=="Done" && t.dueDate>todayStr && t.dueDate<=new Date(Date.now()+7*86400000).toISOString().slice(0,10)).length===0 && <div className="jdtk-empty">Nothing on the horizon.</div>}
            </div>
          </div>
          <div className="card">
            <span className="eyebrow">Linked content due (mine)</span>
            <div className="jdtk-myday__list">
              {myContentDue.map(c=>(
                <button key={c.id} className="jdtk-myday__item" onClick={()=>go("content")}>
                  <span>{c.title}</span>
                  <span className="mono">{c.deadline}</span>
                </button>
              ))}
              {myContentDue.length===0 && <div className="jdtk-empty">No content deadlines imminent.</div>}
            </div>
          </div>
        </div>
      )}

      {view==="board" && (
        <div className="jdtk-board">
          {TASK_STATUSES.map(status=>{
            const stageItems = items.filter(t=>t.status===status);
            return (
              <div key={status} className={"jdtk-col"+(dragOverStatus===status?" jdtk-col--over":"")}
                onDragOver={e=>{e.preventDefault();setDragOverStatus(status);}}
                onDragLeave={()=>setDragOverStatus(null)}
                onDrop={e=>{e.preventDefault();setDragOverStatus(null);const id=window.__jdtkDragId;if(id){const t=state.tasks.find(x=>x.id===id);if(t&&t.status!==status)actions.moveTaskStatus(id,status);}}}>
                <div className="jdtk-col__head">
                  <span className={"jdtk-col__dot jdtk-col__dot--"+status.toLowerCase().replace(" ","")}/>
                  <span>{status}</span><span className="mono">{stageItems.length}</span>
                </div>
                <div className="jdtk-col__cards">
                  {stageItems.map(t=>{
                    const client = t.clientId ? state.clients.find(c=>c.id===t.clientId) : null;
                    const urgency = dueUrgency(t.dueDate,t.status);
                    const rag = ragStatus(t);
                    const blocked = (t.blockedBy||[]).some(bid=>{const b=state.tasks.find(x=>x.id===bid);return b&&b.status!=="Done";});
                    return (
                      <div key={t.id} className="jdtk-card" draggable onDragStart={()=>{window.__jdtkDragId=t.id;}} onClick={()=>setDetail(t)}>
                        <div className="jdtk-card__top">
                          <span className={"jdtk-priority jdtk-priority--"+t.priority}/>
                          <span className={"jdtk-rag jdtk-rag--"+rag+(t.ragOverride?" jdtk-rag--manual":"")} title={RAG_LABEL[rag]+(t.ragOverride?" (manually set)":"")} onClick={e=>{e.stopPropagation();const order=[null,"green","amber","red"];const cur=order.indexOf(t.ragOverride||null);actions.setTaskRAG(t.id,order[(cur+1)%order.length]);}}/>
                          {blocked && <span title="Blocked by an open task" style={{fontSize:10}}>⛔</span>}
                          {t.recurrence && t.recurrence!=="none" && <span title={"Repeats "+t.recurrence} style={{fontSize:10}}>↻</span>}
                          {t.category==="Content" && <span className="pill pill--gray" style={{fontSize:9}}>📄 content</span>}
                          {client && <span className="jdtk-card__client">{client.name}</span>}
                        </div>
                        <strong>{t.title}</strong>
                        <div className="jdtk-card__foot">
                          <Avatar name={t.assignee} size="sm"/>
                          <span className={"mono jdtk-card__due jdtk-card__due--"+urgency}>{t.dueDate}</span>
                          {(t.subtasks?.length>0) && <span className="mono" style={{fontSize:10,color:"var(--muted)"}}>☑{t.subtasks.filter(s=>s.done).length}/{t.subtasks.length}</span>}
                          {t.estimateHrs && <span className="mono" style={{fontSize:10,color:"var(--muted)"}}>⏱{t.loggedHrs||0}/{t.estimateHrs}h</span>}
                          {(t.comments?.length>0) && <span className="mono jdtk-card__comments">💬{t.comments.length}</span>}
                        </div>
                      </div>
                    );
                  })}
                  {stageItems.length===0 && <div className="jdtk-empty">No tasks</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view==="list" && (
        <div className="jdt-table">
          {selectedIds.length>0 && (
            <div className="jdtk-bulkbar">
              <span>{selectedIds.length} selected</span>
              <select value={bulkAssignee} onChange={e=>setBulkAssignee(e.target.value)}>
                <option value="">Reassign to…</option>
                {roster.map(r=><option key={r} value={r}>{r}</option>)}
              </select>
              <button className="btn btn--ghost btn--sm" disabled={!bulkAssignee} onClick={()=>{actions.bulkUpdateTasks(selectedIds,{assignee:bulkAssignee});setSelectedIds([]);setBulkAssignee("");}}>Apply</button>
              <select value={bulkPriority} onChange={e=>setBulkPriority(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
              <button className="btn btn--ghost btn--sm" onClick={()=>{actions.bulkUpdateTasks(selectedIds,{priority:bulkPriority});setSelectedIds([]);}}>Set priority</button>
              <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)",marginLeft:"auto"}} onClick={()=>{if(confirm(`Delete ${selectedIds.length} task(s)?`)){actions.bulkDeleteTasks(selectedIds);setSelectedIds([]);}}}>Delete</button>
              <button className="btn btn--ghost btn--sm" onClick={()=>setSelectedIds([])}>Clear</button>
            </div>
          )}
          <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:".3fr 1.6fr 2fr 1fr 1fr 1fr .8fr"}}>
            <span></span><span>RAG</span><span>Task</span><span>Assignee</span><span>Status</span><span>Due</span><span>Priority</span>
          </div>
          {sorted.map(t=>{
            const urgency = dueUrgency(t.dueDate,t.status);
            const rag = ragStatus(t);
            return (
              <div key={t.id} className="jdt-row" style={{gridTemplateColumns:".3fr 1.6fr 2fr 1fr 1fr 1fr .8fr",cursor:"pointer"}}>
                <span onClick={e=>e.stopPropagation()}><input type="checkbox" checked={selectedIds.includes(t.id)} onChange={()=>toggleSelect(t.id)}/></span>
                <span onClick={()=>setDetail(t)}><span className={"jdtk-rag jdtk-rag--"+rag+(t.ragOverride?" jdtk-rag--manual":"")} onClick={e=>{e.stopPropagation();const order=[null,"green","amber","red"];const cur=order.indexOf(t.ragOverride||null);actions.setTaskRAG(t.id,order[(cur+1)%order.length]);}}/> {RAG_LABEL[rag]}</span>
                <span onClick={()=>setDetail(t)} style={{fontWeight:600,color:"var(--teal-ink)"}}>{t.title}</span>
                <span onClick={()=>setDetail(t)}><Avatar name={t.assignee} size="sm"/>&nbsp;{t.assignee}</span>
                <span onClick={()=>setDetail(t)}><span className="pill pill--gray">{t.status}</span></span>
                <span onClick={()=>setDetail(t)} className={"mono jdtk-card__due--"+urgency}>{t.dueDate||"—"}</span>
                <span onClick={()=>setDetail(t)}><span className={"jdtk-priority jdtk-priority--"+t.priority}/></span>
              </div>
            );
          })}
        </div>
      )}

      {detail && (
        <div className="jd-palette-backdrop" onClick={()=>setDetail(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <span className="pill pill--gray">{detail.status}</span>
                <div style={{display:"flex",gap:".4rem",alignItems:"center"}}>
                  <span className={"pill jdtk-rag-pill jdtk-rag-pill--"+ragStatus(detail)}>{RAG_LABEL[ragStatus(detail)]}{detail.ragOverride?" (manual)":""}</span>
                  <span className={"jdtk-priority jdtk-priority--"+detail.priority} title={detail.priority+" priority"}/>
                </div>
              </div>
              <div className="jdtk-flagrow">
                <span className="mono">FLAG</span>
                {["green","amber","red"].map(rag=>(
                  <button key={rag} className={"jdtk-flagbtn jdtk-flagbtn--"+rag+(detail.ragOverride===rag?" on":"")} onClick={()=>{actions.setTaskRAG(detail.id,rag);setDetail(d=>({...d,ragOverride:rag}));}}>{RAG_LABEL[rag]}</button>
                ))}
                <button className={"jdtk-flagbtn"+(!detail.ragOverride?" on":"")} onClick={()=>{actions.setTaskRAG(detail.id,null);setDetail(d=>({...d,ragOverride:null}));}}>Auto</button>
              </div>
              <h2 style={{marginTop:".6rem",fontSize:19}}>{detail.title}</h2>
              {detail.linkedContentId && (
                <button className="btn btn--ghost btn--sm" style={{marginTop:".5rem"}} onClick={()=>go("content")}>📄 Open linked content pipeline item →</button>
              )}
              <p style={{marginTop:".5rem",color:"var(--teal-ink)",fontSize:13.5}}>{detail.description}</p>
              <div className="jdtk-detail-meta">
                <div><Avatar name={detail.assignee}/><div><span className="mono">ASSIGNED TO</span><strong>{detail.assignee}</strong></div></div>
                <div><Avatar name={detail.assignedBy}/><div><span className="mono">BY</span><strong>{detail.assignedBy}</strong></div></div>
                <div><span className="mono">DUE</span><strong className={"jdtk-card__due--"+dueUrgency(detail.dueDate,detail.status)}>{detail.dueDate}</strong></div>
              </div>
              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Time</span>
                <div className="jdtk-time">
                  <span><strong>{detail.loggedHrs||0}h</strong> logged{detail.estimateHrs?<> / <strong>{detail.estimateHrs}h</strong> estimated</>:""}</span>
                  <button onClick={()=>{actions.logTaskTime(detail.id,0.5);setDetail(d=>({...d,loggedHrs:(d.loggedHrs||0)+0.5}));}}>+0.5h</button>
                  <button onClick={()=>{actions.logTaskTime(detail.id,1);setDetail(d=>({...d,loggedHrs:(d.loggedHrs||0)+1}));}}>+1h</button>
                  <input type="number" step="0.5" style={{width:60,padding:".25rem .4rem",border:"1px solid var(--border)",borderRadius:6,fontSize:11.5}} value={detail.loggedHrs||0} onChange={e=>{const v=Number(e.target.value)||0;actions.setTaskLoggedHours(detail.id,v);setDetail(d=>({...d,loggedHrs:v}));}}/>
                </div>
              </div>
              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Blocked by</span>
                <div className="jdtk-blockers">
                  {state.tasks.filter(x=>x.id!==detail.id).map(x=>(
                    <label key={x.id} className="jdtk-blockers__item">
                      <input type="checkbox" checked={(detail.blockedBy||[]).includes(x.id)} onChange={()=>{
                        const cur=detail.blockedBy||[]; const next=cur.includes(x.id)?cur.filter(i=>i!==x.id):[...cur,x.id];
                        actions.setTaskBlockers(detail.id,next); setDetail(d=>({...d,blockedBy:next}));
                      }}/>
                      <span className={x.status!=="Done"?"open":""}>{x.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Subtasks ({(detail.subtasks||[]).filter(s=>s.done).length}/{(detail.subtasks||[]).length})</span>
                <div className="jdk-checklist">
                  {(detail.subtasks||[]).map((s,i)=>(
                    <label key={i} className={"jdk-checklist__item"+(s.done?" done":"")}>
                      <input type="checkbox" checked={s.done} onChange={()=>{actions.toggleTaskSubtask(detail.id,i);setDetail(d=>({...d,subtasks:d.subtasks.map((x,xi)=>xi===i?{...x,done:!x.done}:x)}));}}/>
                      {s.item}
                      <button onClick={()=>{actions.removeTaskSubtask(detail.id,i);setDetail(d=>({...d,subtasks:d.subtasks.filter((_,xi)=>xi!==i)}));}}>✕</button>
                    </label>
                  ))}
                  {(detail.subtasks||[]).length===0 && <div className="jd-empty-state">No subtasks yet.</div>}
                </div>
                <div className="jdk-comment-form">
                  <input placeholder="Add a subtask…" value={subtaskText} onChange={e=>setSubtaskText(e.target.value)}/>
                  <button className="btn btn--ghost btn--sm" onClick={()=>{if(subtaskText.trim()){actions.addTaskSubtask(detail.id,subtaskText);setDetail(d=>({...d,subtasks:[...(d.subtasks||[]),{item:subtaskText,done:false}]}));setSubtaskText("");}}}>Add</button>
                </div>
              </div>
              <div style={{marginTop:"1.2rem"}}>
                <span className="eyebrow">Comments &amp; Mentions</span>
                <div className="jdk-comments">
                  {(detail.comments||[]).map(cm=>(
                    <div key={cm.id} className="jdk-comment"><Avatar name={cm.author} size="sm"/><div><strong>{cm.author}</strong><span>{cm.text}</span></div><span className="mono">{new Date(cm.at).toLocaleDateString()}</span></div>
                  ))}
                  {(detail.comments||[]).length===0 && <div className="jd-empty-state">No comments yet. Use @name to tag a teammate.</div>}
                </div>
                <div className="jdk-comment-form">
                  <input placeholder={"Comment… try @"+roster[2]} value={commentText} onChange={e=>setCommentText(e.target.value)}/>
                  <button className="btn btn--ghost btn--sm" onClick={()=>postComment(detail)}>Post</button>
                </div>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--ghost btn--sm" onClick={()=>{setEditing({...detail});setDetail(null);}}>Edit</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>{actions.addTaskTemplate({title:detail.title,description:detail.description,priority:detail.priority,category:detail.category,estimateHrs:detail.estimateHrs,subtasks:(detail.subtasks||[]).map(s=>s.item)});}}>⭐ Save as template</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setDetail(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit task":"New task"}</span>
              <div className="jdc-form-grid">
                <label style={{gridColumn:"1/-1"}}>Title<input value={editing.title} onChange={e=>setEditing({...editing,title:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Description<input value={editing.description} onChange={e=>setEditing({...editing,description:e.target.value})}/></label>
                {!editing.id && (
                  <label>Category
                    <select value={editing.category||"General"} onChange={e=>setEditing({...editing,category:e.target.value})}>
                      <option value="General">General</option>
                      <option value="Content">Content (adds to production pipeline)</option>
                    </select>
                  </label>
                )}
                {editing.category==="Content" && !editing.id && (
                  <label>Content type
                    <select value={editing.contentType||"Blog"} onChange={e=>setEditing({...editing,contentType:e.target.value})}>
                      {(window.JDOS_DATA.contentTypes||["Blog"]).map(ct=><option key={ct} value={ct}>{ct}</option>)}
                    </select>
                  </label>
                )}
                <label>Assign to
                  <select value={editing.assignee} onChange={e=>setEditing({...editing,assignee:e.target.value})}>
                    {roster.map(r=><option key={r} value={r}>{r}</option>)}
                  </select>
                </label>
                <label>Priority
                  <select value={editing.priority} onChange={e=>setEditing({...editing,priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
                </label>
                <label>Due date<input type="date" value={editing.dueDate} onChange={e=>setEditing({...editing,dueDate:e.target.value})}/></label>
                <label>Estimate (hrs)<input type="number" step="0.5" value={editing.estimateHrs||""} onChange={e=>setEditing({...editing,estimateHrs:e.target.value?Number(e.target.value):null})}/></label>
                <label>Status
                  <select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}>{TASK_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
                </label>
                <label style={{gridColumn:"1/-1"}}>Related client (optional)
                  <select value={editing.clientId||""} onChange={e=>setEditing({...editing,clientId:e.target.value||null})}>
                    <option value="">— None —</option>
                    {state.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                {editing.category==="Content" && !editing.clientId && !editing.id && <div style={{gridColumn:"1/-1",fontSize:11,color:"var(--heart)"}}>Pick a client so this shows up correctly in the content pipeline.</div>}
                <label>Repeats
                  <select value={editing.recurrence||"none"} onChange={e=>setEditing({...editing,recurrence:e.target.value})}>
                    <option value="none">Does not repeat</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.title} onClick={save}>{editing.id?"Save":"Create"}</button>
                {editing.id && <button className="btn btn--ghost" style={{color:"var(--heart)"}} onClick={()=>{ if(confirm("Delete task?")){actions.deleteTask(editing.id);setEditing(null);} }}>Delete</button>}
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showTemplates && (
        <div className="jd-palette-backdrop" onClick={()=>setShowTemplates(false)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"82vh",overflowY:"auto"}}>
              <span className="eyebrow">Task templates</span>
              <p style={{fontSize:12,color:"var(--muted)",marginTop:".3rem"}}>Reusable checklists for recurring work — onboarding, monthly reports, offboarding, etc.</p>
              <div style={{display:"flex",flexDirection:"column",gap:".5rem",marginTop:"1rem"}}>
                {state.taskTemplates.map(t=>(
                  <div key={t.id} className="jdk-tpl-row">
                    {editTaskTplId===t.id ? (
                      <div style={{display:"flex",gap:".4rem",flexWrap:"wrap",flex:1}}>
                        <input value={t.title} onChange={e=>actions.updateTaskTemplate(t.id,{title:e.target.value})} style={{flex:1,minWidth:120}}/>
                        <select value={t.priority} onChange={e=>actions.updateTaskTemplate(t.id,{priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
                        <button className="btn btn--ghost btn--sm" onClick={()=>setEditTaskTplId(null)}>Done</button>
                      </div>
                    ) : (
                      <div><strong>{t.title}</strong><span className="mono">{(t.subtasks||[]).length} subtask(s) · {t.priority}</span></div>
                    )}
                    <div style={{display:"flex",gap:".4rem"}}>
                      <button className="btn btn--ghost btn--sm" onClick={()=>setTplApply({tplId:t.id,assignee:me,dueDate:""})}>Use</button>
                      {editTaskTplId!==t.id && <button className="btn btn--ghost btn--sm" onClick={()=>setEditTaskTplId(t.id)}>Edit</button>}
                      <button onClick={()=>actions.deleteTaskTemplate(t.id)}>✕</button>
                    </div>
                  </div>
                ))}
                {state.taskTemplates.length===0 && <div className="jd-empty-state">No templates yet — create one below, or save one from any task's detail view.</div>}
              </div>
              <div style={{marginTop:"1.2rem",borderTop:"1px solid var(--border)",paddingTop:"1rem"}}>
                <span className="eyebrow">New template</span>
                <div className="jdc-form-grid">
                  <label style={{gridColumn:"1/-1"}}>Title<input value={newTaskTpl?.title||""} onChange={e=>setNewTaskTpl({...(newTaskTpl||{}),title:e.target.value})}/></label>
                  <label style={{gridColumn:"1/-1"}}>Description<input value={newTaskTpl?.description||""} onChange={e=>setNewTaskTpl({...(newTaskTpl||{}),description:e.target.value})}/></label>
                  <label>Priority<select value={newTaskTpl?.priority||"medium"} onChange={e=>setNewTaskTpl({...(newTaskTpl||{}),priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
                  <label>Estimate (hrs)<input type="number" step="0.5" value={newTaskTpl?.estimateHrs||""} onChange={e=>setNewTaskTpl({...(newTaskTpl||{}),estimateHrs:e.target.value?Number(e.target.value):null})}/></label>
                  <label style={{gridColumn:"1/-1"}}>Subtasks (one per line)
                    <textarea rows="3" value={newTaskTpl?.subtasksText||""} onChange={e=>setNewTaskTpl({...(newTaskTpl||{}),subtasksText:e.target.value})} style={{padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontFamily:"var(--font-body)",fontSize:13}}/>
                  </label>
                </div>
                <button className="btn btn--primary btn--sm" style={{marginTop:".8rem"}} disabled={!newTaskTpl?.title} onClick={()=>{
                  actions.addTaskTemplate({title:newTaskTpl.title,description:newTaskTpl.description||"",priority:newTaskTpl.priority||"medium",category:"General",estimateHrs:newTaskTpl.estimateHrs||null,subtasks:(newTaskTpl.subtasksText||"").split("\n").map(s=>s.trim()).filter(Boolean)});
                  setNewTaskTpl(null);
                }}>+ Add template</button>
              </div>
              <button className="btn btn--ghost btn--sm" style={{marginTop:"1.2rem"}} onClick={()=>setShowTemplates(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {tplApply && (
        <div className="jd-palette-backdrop" onClick={()=>setTplApply(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Apply template</span>
              <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
                <label>Assign to<select value={tplApply.assignee} onChange={e=>setTplApply({...tplApply,assignee:e.target.value})}>{roster.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
                <label>Due date<input type="date" value={tplApply.dueDate} onChange={e=>setTplApply({...tplApply,dueDate:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" onClick={()=>{actions.applyTaskTemplate(tplApply.tplId,{assignee:tplApply.assignee,assignedBy:me,dueDate:tplApply.dueDate});setTplApply(null);setShowTemplates(false);}}>Create task</button>
                <button className="btn btn--ghost" onClick={()=>setTplApply(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdtk-toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:.6rem}

        .jdtk-reminders{background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius);padding:.9rem 1rem;margin-bottom:1rem}
        .jdtk-reminders__head{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--teal-ink)}
        .jdtk-reminders__head button{color:var(--muted);font-size:13px}
        .jdtk-reminders__body{display:flex;flex-direction:column;gap:.6rem;margin-top:.6rem}
        .jdtk-reminders__group>span{font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.03em}
        .jdtk-reminders__group--red>span{color:var(--heart)}
        .jdtk-reminders__group--amber>span{color:var(--orange)}
        .jdtk-reminders__group div{display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.3rem}
        .jdtk-reminders__group button{font-size:11.5px;background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:.3rem .6rem;color:var(--teal-ink)}
        .jdtk-reminders__group button:hover{border-color:var(--teal)}
        .jdtk-reminders__group button i{color:var(--muted);font-style:normal}

        .jdtk-rag{width:8px;height:8px;border-radius:50%;display:inline-block;cursor:pointer}
        .jdtk-rag--manual{box-shadow:0 0 0 2px var(--surface),0 0 0 3px currentColor}
        .jdtk-rag--red{background:var(--heart)}
        .jdtk-rag--amber{background:var(--orange)}
        .jdtk-rag--green{background:var(--green)}
        .jdtk-rag-pill{font-size:10px}
        .jdtk-rag-pill--red{background:color-mix(in oklab,var(--heart) 15%,var(--surface));color:var(--heart)}
        .jdtk-rag-pill--amber{background:color-mix(in oklab,var(--orange) 15%,var(--surface));color:var(--orange)}
        .jdtk-rag-pill--green{background:color-mix(in oklab,var(--green) 15%,var(--surface));color:var(--green)}
        .jdtk-flagrow{display:flex;align-items:center;gap:.4rem;margin-top:.7rem;flex-wrap:wrap}
        .jdtk-flagrow .mono{font-size:9px;color:var(--muted);letter-spacing:.06em}
        .jdtk-flagbtn{font-size:11px;padding:.3rem .7rem;border-radius:999px;border:1px solid var(--border);color:var(--muted);background:var(--surface)}
        .jdtk-flagbtn--green.on{background:color-mix(in oklab,var(--green) 18%,var(--surface));color:var(--green);border-color:var(--green)}
        .jdtk-flagbtn--amber.on{background:color-mix(in oklab,var(--orange) 18%,var(--surface));color:var(--orange);border-color:var(--orange)}
        .jdtk-flagbtn--red.on{background:color-mix(in oklab,var(--heart) 18%,var(--surface));color:var(--heart);border-color:var(--heart)}
        .jdtk-flagbtn.on{color:var(--teal-ink);border-color:var(--teal-ink)}

        .jdtk-board{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdtk-col{background:var(--surface-2);border-radius:var(--radius);padding:.8rem;transition:background .15s}
        .jdtk-col--over{background:color-mix(in oklab,var(--teal) 12%,var(--surface-2))}
        .jdtk-col__head{display:flex;align-items:center;gap:.5rem;font-size:12px;font-weight:700;color:var(--teal-ink);padding:.3rem .3rem .8rem}
        .jdtk-col__head .mono{margin-left:auto;color:var(--muted);font-weight:400}
        .jdtk-col__dot{width:8px;height:8px;border-radius:50%}
        .jdtk-col__dot--todo{background:var(--muted-2)}
        .jdtk-col__dot--inprogress{background:var(--orange)}
        .jdtk-col__dot--done{background:var(--green)}
        .jdtk-col__cards{display:flex;flex-direction:column;gap:.6rem;min-height:60px}
        .jdtk-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.85rem;cursor:pointer;transition:border-color .2s,transform .15s}
        .jdtk-card:hover{border-color:var(--teal);transform:translateY(-1px)}
        .jdtk-card__top{display:flex;justify-content:space-between;align-items:center;margin-bottom:.4rem}
        .jdtk-card__client{font-size:10px;color:var(--muted);background:var(--surface-2);padding:.15rem .5rem;border-radius:999px}
        .jdtk-card strong{display:block;font-size:13px;color:var(--teal-ink);line-height:1.35;margin-bottom:.6rem}
        .jdtk-card__foot{display:flex;align-items:center;gap:.5rem}
        .jdtk-card__due{font-size:10.5px;color:var(--muted)}
        .jdtk-card__due--overdue{color:var(--heart);font-weight:700}
        .jdtk-card__due--soon{color:var(--orange);font-weight:600}
        .jdtk-card__comments{font-size:10.5px;color:var(--muted);margin-left:auto}
        .jdtk-empty{font-size:11px;color:var(--muted);text-align:center;padding:1rem 0}

        .jd-avatar--sm{width:22px;height:22px;font-size:9.5px}

        .jdtk-detail-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-top:1rem;padding:.9rem;background:var(--surface-2);border-radius:8px}
        .jdtk-detail-meta>div{display:flex;align-items:center;gap:.5rem}
        .jdtk-detail-meta .mono{display:block;font-size:9px;color:var(--muted);letter-spacing:.08em}
        .jdtk-detail-meta strong{font-size:12.5px;color:var(--teal-ink)}

        .jdk-comments{display:flex;flex-direction:column;gap:.5rem;margin-top:.7rem;max-height:160px;overflow-y:auto}
        .jdk-comment{display:flex;gap:.5rem;align-items:flex-start;background:var(--surface-2);padding:.5rem .7rem;border-radius:8px;font-size:12px}
        .jdk-comment strong{font-size:11px;color:var(--teal-ink);display:block}
        .jdk-comment .mono{margin-left:auto;font-size:9px;color:var(--muted)}
        .jdk-comment-form{display:flex;gap:.5rem;margin-top:.6rem}
        .jdk-comment-form input{flex:1;padding:.5rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px}
        .jdk-checklist{display:flex;flex-direction:column;gap:.4rem;margin-top:.6rem}
        .jdk-checklist__item{display:flex;align-items:center;gap:.5rem;font-size:12.5px;color:var(--teal-ink)}
        .jdk-checklist__item.done{color:var(--muted);text-decoration:line-through}
        .jdk-checklist__item input{width:15px;height:15px}
        .jdk-checklist__item button{margin-left:auto;color:var(--heart);font-size:11px;text-decoration:none}

        @media(max-width:1000px){.jdtk-board{grid-template-columns:1fr}}
        @media(max-width:900px){.jdt-row span:nth-child(n+4){display:none}}

        .jdtk-time{display:flex;align-items:center;gap:.6rem;margin-top:.5rem;font-size:12.5px;color:var(--teal-ink)}
        .jdtk-time button{font-size:11px;padding:.25rem .6rem;border:1px solid var(--border);border-radius:999px;color:var(--muted)}
        .jdtk-time button:hover{border-color:var(--teal);color:var(--teal-ink)}
        .jdtk-blockers{display:flex;flex-direction:column;gap:.35rem;margin-top:.5rem;max-height:120px;overflow-y:auto}
        .jdtk-blockers__item{display:flex;align-items:center;gap:.5rem;font-size:12px;color:var(--muted)}
        .jdtk-blockers__item span.open{color:var(--teal-ink)}
        .jdtk-bulkbar{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;background:var(--surface-2);padding:.6rem .8rem;border-radius:8px;margin-bottom:.6rem;font-size:12px}
        .jdtk-bulkbar select{padding:.35rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:12px}
        .jdtk-myday{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdtk-myday__list{display:flex;flex-direction:column;gap:.4rem;margin-top:.6rem}
        .jdtk-myday__item{display:flex;justify-content:space-between;gap:.5rem;text-align:left;padding:.5rem .7rem;background:var(--surface-2);border-radius:8px;font-size:12.5px;color:var(--teal-ink)}
        .jdtk-myday__item:hover{background:color-mix(in oklab,var(--teal) 10%,var(--surface-2))}
        @media(max-width:1000px){.jdtk-myday{grid-template-columns:1fr}}
        .jdk-tpl-row{display:flex;justify-content:space-between;align-items:center;background:var(--surface-2);padding:.6rem .8rem;border-radius:8px}
        .jdk-tpl-row strong{display:block;font-size:12.5px;color:var(--teal-ink)}
        .jdk-tpl-row .mono{font-size:10px;color:var(--muted)}
        .jdk-tpl-row button{color:var(--heart);font-size:13px}
      `}</style>
    </div>
  );
}
window.Tasks = Tasks;
