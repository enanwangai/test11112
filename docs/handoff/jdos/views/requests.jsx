/* ═══════════════════════════════════════════════════════════════
   SERVICE REQUESTS — helpdesk-style conversation view with routing,
   SLA, internal notes, attachments, conversion, CSAT
═══════════════════════════════════════════════════════════════ */
const REQUEST_TYPES = {content:"Content", meeting:"Meeting", billing:"Billing", technical:"Technical", other:"Other"};
const REQUEST_TYPE_ICON = {content:"▢", meeting:"◷", billing:"◈", technical:"⚙", other:"✦"};
const SLA_HOURS = {high:4, medium:24, low:72};

function slaState(r){
  if(r.firstResponseAt || r.status==="Resolved") return "met";
  const created = new Date(r.createdAtISO);
  const deadline = new Date(created.getTime() + (SLA_HOURS[r.priority]||24)*3600000);
  const now = new Date();
  if(now>deadline) return "breached";
  if((deadline-now)/3600000 <= 2) return "soon";
  return "ontrack";
}
const SLA_LABEL = { met:"Responded", breached:"SLA breached", soon:"SLA due soon", ontrack:"Within SLA" };

function emptyManualRequest(){ return { clientId:"", type:"content", title:"", description:"", priority:"medium", assignee:"" }; }
function isOutOfScope(r, client){
  if(!client) return false;
  const kws = (window.JDOS_DATA.packageOutOfScopeKeywords||{})[client.package]||[];
  const hay = (r.title+" "+r.description).toLowerCase();
  return kws.some(k=>hay.includes(k));
}
function findDuplicates(items){
  const groups=[];
  items.forEach(r=>{
    if(r.status==="Resolved") return;
    const match = groups.find(g=>g[0].clientId===r.clientId && g[0].id!==r.id && g[0].title.toLowerCase().slice(0,12)===r.title.toLowerCase().slice(0,12));
    if(match) match.push(r); else groups.push([r]);
  });
  return groups.filter(g=>g.length>1);
}

function buildTimeline(r){
  const events=[];
  (r.messages||[]).forEach(m=>events.push({at:m.at,kind:"message",author:m.author,text:m.text}));
  (r.internalNotes||[]).forEach(n=>events.push({at:n.at,kind:"note",author:n.author,text:n.text}));
  if(r.resolvedAt) events.push({at:r.resolvedAt,kind:"status",author:"System",text:"Marked Resolved"});
  if(r.csat) events.push({at:r.csat.at,kind:"csat",author:"Client",text:`Rated ${r.csat.stars}/5${r.csat.comment?` — "${r.csat.comment}"`:""}`});
  events.push({at:r.createdAtISO,kind:"created",author:r.loggedBy==="staff"?(r.assignee||"Staff"):"Client",text:`Request opened: ${r.title}`});
  return events.sort((a,b)=>new Date(a.at)-new Date(b.at));
}

function Requests({ go }){
  const { state, actions, role, roster } = useJDOS();
  const [filter,setFilter] = useState("open");
  const [openId,setOpenId] = useState(null);
  const [replyText,setReplyText] = useState("");
  const [noteText,setNoteText] = useState("");
  const [noteMentionOpen,setNoteMentionOpen] = useState(false);
  const [q,setQ] = useState("");
  const [typeFilter,setTypeFilter] = useState("");
  const [assigneeFilter,setAssigneeFilter] = useState("");
  const [logging,setLogging] = useState(null);
  const [convertPick,setConvertPick] = useState(null);
  const [selectedIds,setSelectedIds] = useState([]);
  const [bulkPriority,setBulkPriority] = useState("medium");
  const [bulkAssignee,setBulkAssignee] = useState("");
  const [showCanned,setShowCanned] = useState(false);
  const [newCanned,setNewCanned] = useState("");
  const [view,setView] = useState("inbox");
  const [myOnly,setMyOnly] = useState(false);
  const fileRef = useRef();
  const isAM = role.ownOnly;
  const me = role.person || role.label;

  useEffect(()=>{
    state.serviceRequests.forEach(r=>{
      if(r.status!=="Resolved" && !r.firstResponseAt && !r.escalated && slaState(r)==="breached"){
        actions.escalateServiceRequest(r.id);
      }
    });
  },[]);

  const myClientIds = isAM ? state.clients.filter(c=>c.am===role.person).map(c=>c.id) : null;
  const items = state.serviceRequests.filter(r=>{
    if(myClientIds && !myClientIds.includes(r.clientId)) return false;
    if(myOnly && r.assignee!==me && !(r.watchers||[]).includes(me)) return false;
    if(filter==="open" && r.status==="Resolved") return false;
    if(filter==="resolved" && r.status!=="Resolved") return false;
    if(filter==="breached" && slaState(r)!=="breached") return false;
    if(typeFilter && r.type!==typeFilter) return false;
    if(assigneeFilter && r.assignee!==assigneeFilter) return false;
    if(q){
      const client = state.clients.find(c=>c.id===r.clientId);
      const hay = (r.title+" "+r.description+" "+(client?.name||"")).toLowerCase();
      if(!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  }).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));

  const open = openId ? state.serviceRequests.find(r=>r.id===openId) : null;
  const openClient = open ? state.clients.find(c=>c.id===open.clientId) : null;

  function send(){
    if(!replyText.trim() || !open) return;
    actions.addServiceRequestMessage(open.id, replyText, me, true);
    if(!open.firstResponseAt) actions.updateServiceRequest(open.id,{firstResponseAt:new Date().toISOString()});
    if(open.status==="New") actions.updateServiceRequest(open.id,{status:"In Review"});
    setReplyText("");
  }
  function toggleSelect(id){ setSelectedIds(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]); }
  const duplicateGroups = findDuplicates(state.serviceRequests.filter(r=>!myClientIds || myClientIds.includes(r.clientId)));
  function postNote(){
    if(!noteText.trim() || !open) return;
    actions.addServiceRequestInternalNote(open.id, noteText, me);
    setNoteText("");
    setNoteMentionOpen(false);
  }
  function handleAttach(e){
    const file=e.target.files[0]; if(!file||!open) return;
    const reader=new FileReader();
    reader.onload=()=>actions.addServiceRequestAttachment(open.id,{id:Math.random().toString(36).slice(2),name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")});
    reader.readAsDataURL(file);
    e.target.value="";
  }

  const counts = {
    new: state.serviceRequests.filter(r=>r.status==="New").length,
    open: state.serviceRequests.filter(r=>r.status!=="Resolved").length,
    breached: state.serviceRequests.filter(r=>r.status!=="Resolved" && slaState(r)==="breached").length,
    avgCsat: (()=>{ const rated=state.serviceRequests.filter(r=>r.csat); return rated.length? (rated.reduce((s,r)=>s+r.csat.stars,0)/rated.length).toFixed(1) : "—"; })(),
  };

  return (
    <div>
      <TopBar title="Service Requests" sub="Client conversations — content, meetings, billing, and everything else" go={go}/>
      <div className="jdtk-stats" style={{marginBottom:"1.2rem"}}>
        <div><strong>{counts.open}</strong><span>Open conversations</span></div>
        <div><strong style={{color:counts.new>0?"var(--heart)":"var(--teal-ink)"}}>{counts.new}</strong><span>New / unread</span></div>
        <div><strong style={{color:counts.breached>0?"var(--heart)":"var(--teal-ink)"}}>{counts.breached}</strong><span>SLA breached</span></div>
        <div><strong>{counts.avgCsat}★</strong><span>Avg. satisfaction</span></div>
      </div>

      <div className="jdrq-toolbar">
        <div className="jdtk-seg">
          <button className={view==="inbox"?"on":""} onClick={()=>setView("inbox")}>Inbox</button>
          <button className={view==="analytics"?"on":""} onClick={()=>setView("analytics")}>Analytics</button>
        </div>
        {view==="inbox" && (
        <div className="jdtk-seg">
          <button className={filter==="open"?"on":""} onClick={()=>setFilter("open")}>Open</button>
          <button className={filter==="resolved"?"on":""} onClick={()=>setFilter("resolved")}>Resolved</button>
          <button className={filter==="breached"?"on":""} onClick={()=>setFilter("breached")}>SLA breached</button>
          <button className={filter==="all"?"on":""} onClick={()=>setFilter("all")}>All</button>
        </div>
        )}
        {view==="inbox" && (
        <button className={"jdtk-toggle"+(myOnly?" on":"")} onClick={()=>setMyOnly(m=>!m)}>{myOnly?"✓ ":""}My requests</button>
        )}
        {view==="inbox" && (
        <div className="jdrq-filters">
          <input placeholder="Search client or title…" value={q} onChange={e=>setQ(e.target.value)}/>
          <select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>
            <option value="">All types</option>
            {Object.entries(REQUEST_TYPES).map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </select>
          {!isAM && (
            <select value={assigneeFilter} onChange={e=>setAssigneeFilter(e.target.value)}>
              <option value="">All assignees</option>
              {roster.map(r=><option key={r} value={r}>{r}</option>)}
            </select>
          )}
          <button className="btn btn--primary btn--sm" onClick={()=>setLogging(emptyManualRequest())}>+ Log request</button>
        </div>
        )}
      </div>

      {view==="inbox" && duplicateGroups.length>0 && (
        <div className="jdrq-dupbanner">
          <strong>⚠ Possible duplicate requests:</strong>
          {duplicateGroups.map((g,i)=>(
            <span key={i}>
              {state.clients.find(c=>c.id===g[0].clientId)?.name}: "{g[0].title}" ({g.length}×)
              <button onClick={()=>{actions.mergeServiceRequests(g[0].id,g[1].id);}}>Merge newest two</button>
            </span>
          ))}
        </div>
      )}

      {view==="analytics" ? (
        <RequestAnalytics items={state.serviceRequests.filter(r=>!myClientIds||myClientIds.includes(r.clientId))} clients={state.clients} roster={roster}/>
      ) : (
      <div className="jdrq-layout">
        <div className="jdrq-list">
          {selectedIds.length>0 && (
            <div className="jdtk-bulkbar">
              <span>{selectedIds.length} selected</span>
              <select value={bulkAssignee} onChange={e=>setBulkAssignee(e.target.value)}>
                <option value="">Reassign to…</option>
                {roster.map(r=><option key={r} value={r}>{r}</option>)}
              </select>
              <button className="btn btn--ghost btn--sm" disabled={!bulkAssignee} onClick={()=>{actions.bulkUpdateServiceRequests(selectedIds,{assignee:bulkAssignee});setSelectedIds([]);setBulkAssignee("");}}>Apply</button>
              <select value={bulkPriority} onChange={e=>setBulkPriority(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
              <button className="btn btn--ghost btn--sm" onClick={()=>{actions.bulkUpdateServiceRequests(selectedIds,{priority:bulkPriority});setSelectedIds([]);}}>Set priority</button>
              <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)",marginLeft:"auto"}} onClick={()=>{if(confirm(`Delete ${selectedIds.length} request(s)?`)){actions.bulkDeleteServiceRequests(selectedIds);setSelectedIds([]);}}}>Delete</button>
              <button className="btn btn--ghost btn--sm" onClick={()=>setSelectedIds([])}>Clear</button>
            </div>
          )}
          {items.map(r=>{
            const client = state.clients.find(c=>c.id===r.clientId);
            const lastMsg = (r.messages||[])[r.messages?.length-1];
            const sla = slaState(r);
            const oos = isOutOfScope(r, client);
            return (
              <div key={r.id} className={"jdrq-item"+(openId===r.id?" active":"")}>
                <span onClick={e=>e.stopPropagation()} style={{paddingTop:".2rem"}}><input type="checkbox" checked={selectedIds.includes(r.id)} onChange={()=>toggleSelect(r.id)}/></span>
                <button className="jdrq-item__click" onClick={()=>{setOpenId(r.id);actions.markRequestRead(r.id,me);}}>
                  <Avatar name={client?.name||"?"}/>
                  <div className="jdrq-item__body">
                    <div className="jdrq-item__head"><strong>{client?.name||"Unknown"}</strong><span className="mono">{REQUEST_TYPE_ICON[r.type]}</span></div>
                    <span className="jdrq-item__title">{r.title}</span>
                    <span className="jdrq-item__preview">{lastMsg?lastMsg.text:(r.response||r.description)}</span>
                    <div className="jdrq-item__meta">
                      <span className={"jdtk-priority jdtk-priority--"+r.priority}/>
                      {r.assignee && <span className="mono">{r.assignee}</span>}
                      {r.status!=="Resolved" && <span className={"jdrq-sla jdrq-sla--"+sla}>{SLA_LABEL[sla]}</span>}
                      {oos && <span className="jdrq-oos">Out of scope?</span>}
                    </div>
                  </div>
                  <span className={"pill "+(r.status==="Resolved"?"pill--green":r.status==="New"?"pill--red":"pill--amber")}>{r.status}</span>
                </button>
              </div>
            );
          })}
          {items.length===0 && <div className="jd-empty-state">No requests in this filter.</div>}
        </div>

        <div className="jdrq-thread">
          {!open ? (
            <div className="jdrq-empty">Select a conversation to view details.</div>
          ) : (
            <>
              <div className="jdrq-thread__head">
                <div style={{display:"flex",gap:".7rem",alignItems:"center"}}>
                  <Avatar name={openClient?.name||"?"} size="lg"/>
                  <div>
                    <strong style={{display:"block",fontSize:15}}>{openClient?.name}</strong>
                    <span className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>{REQUEST_TYPES[open.type]} REQUEST · {open.createdAt} · {open.loggedBy==="staff"?"logged by staff":"from client portal"}</span>
                  </div>
                </div>
                <div style={{display:"flex",gap:".4rem",alignItems:"center"}}>
                  {(open.watchers||[]).length>0 && <span className="mono" title={"Looped in: "+open.watchers.join(", ")}>👥 {open.watchers.length}</span>}
                  {open.status!=="Resolved" && <span className={"jdrq-sla jdrq-sla--"+slaState(open)}>{SLA_LABEL[slaState(open)]}</span>}
                  <span className={"pill "+(open.status==="Resolved"?"pill--green":open.status==="New"?"pill--red":"pill--amber")}>{open.status}</span>
                </div>
              </div>

              <div className="jdrq-controlbar">
                <label className="mono">Assignee
                  <select value={open.assignee||""} onChange={e=>actions.updateServiceRequest(open.id,{assignee:e.target.value})}>
                    <option value="">Unassigned</option>
                    {roster.map(r=><option key={r} value={r}>{r}</option>)}
                  </select>
                </label>
                <label className="mono">Priority
                  <select value={open.priority} onChange={e=>actions.updateServiceRequest(open.id,{priority:e.target.value})}>
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                  </select>
                </label>
                {!open.linkedTaskId && <button className="btn btn--ghost btn--sm" onClick={()=>actions.convertRequestToTask(open.id)}>→ Convert to task</button>}
                {open.linkedTaskId && <button className="btn btn--ghost btn--sm" onClick={()=>go("tasks")}>☑ Open linked task</button>}
                {open.type==="content" && !open.linkedContentId && <button className="btn btn--ghost btn--sm" onClick={()=>setConvertPick(open.id)}>→ Convert to content item</button>}
                {open.linkedContentId && <button className="btn btn--ghost btn--sm" onClick={()=>go("content")}>📄 Open linked content</button>}
                {isOutOfScope(open, openClient) && <span className="jdrq-oos">⚠ May be out of {openClient?.package} package scope</span>}
              </div>

              <div className="jdrq-thread__body">
                <div className="jdrq-msg jdrq-msg--client">
                  <Avatar name={openClient?.name||"?"} size="sm"/>
                  <div><strong>{open.title}</strong><p>{open.description}</p></div>
                </div>
                {(open.attachments||[]).length>0 && (
                  <div className="jdrq-attachments">
                    {open.attachments.map(a=>(
                      <div key={a.id} className="jdrq-attachment">
                        {a.isImage ? <img src={a.dataUrl} alt={a.name}/> : <div className="jdrq-attachment__file">📄</div>}
                        <span>{a.name}</span>
                        <button onClick={()=>actions.removeServiceRequestAttachment(open.id,a.id)}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
                {open.response && (!open.messages || open.messages.length===0) && (
                  <div className="jdrq-msg jdrq-msg--staff"><Avatar name="Jameela Team" size="sm"/><div><p>{open.response}</p></div></div>
                )}
                <div className="jdrq-timeline">
                  {buildTimeline(open).map((ev,i)=>(
                    <div key={i} className={"jdrq-tl-row jdrq-tl-row--"+ev.kind}>
                      <span className="jdrq-tl-dot"/>
                      <div className="jdrq-tl-body">
                        <div className="jdrq-tl-head"><strong>{ev.author}</strong><span className="mono">{ev.kind==="note"?"🔒 internal note":ev.kind==="status"?"status":ev.kind==="csat"?"rating":ev.kind==="created"?"opened":"reply"} · {new Date(ev.at).toLocaleString()}</span></div>
                        <p>{ev.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
                {open.csat && (
                  <div className="jdrq-csat">⭐ Client rated this {open.csat.stars}/5{open.csat.comment?` — "${open.csat.comment}"`:""}</div>
                )}
              </div>

              {open.status!=="Resolved" ? (
                <>
                  {showCanned && (
                    <div className="jdrq-canned">
                      {(state.cannedReplies||[]).map(c=>(
                        <div key={c.id} className="jdrq-canned__item">
                          <button onClick={()=>{setReplyText(c.text);setShowCanned(false);}}>{c.text}</button>
                          <button className="jdrq-canned__del" onClick={()=>actions.deleteCannedReply(c.id)}>✕</button>
                        </div>
                      ))}
                      <div className="jdrq-canned__new">
                        <input placeholder="Save a new canned reply…" value={newCanned} onChange={e=>setNewCanned(e.target.value)}/>
                        <button className="btn btn--ghost btn--sm" disabled={!newCanned.trim()} onClick={()=>{actions.addCannedReply(newCanned.trim());setNewCanned("");}}>Save</button>
                      </div>
                    </div>
                  )}
                  <div className="jdrq-reply">
                    <input placeholder="Write a reply to the client…" value={replyText} onChange={e=>setReplyText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") send();}}/>
                    <button className="btn btn--ghost btn--sm" onClick={()=>setShowCanned(s=>!s)}>💬 Canned</button>
                    <input ref={fileRef} type="file" style={{display:"none"}} onChange={handleAttach}/>
                    <button className="btn btn--ghost btn--sm" onClick={()=>fileRef.current.click()}>📎</button>
                    <button className="btn btn--ghost btn--sm" onClick={send} disabled={!replyText.trim()}>Send</button>
                    <button className="btn btn--primary btn--sm" onClick={()=>actions.resolveServiceRequest(open.id)}>Mark Resolved</button>
                  </div>
                  <div className="jdrq-reply jdrq-reply--note" style={{position:"relative"}}>
                    <input placeholder="Internal note (staff only) — type @ to loop someone in…" value={noteText} onChange={e=>{setNoteText(e.target.value);setNoteMentionOpen(e.target.value.endsWith("@"));}} onKeyDown={e=>{if(e.key==="Enter") postNote();}}/>
                    {noteMentionOpen && (
                      <div className="jdrq-mention">
                        {roster.map(r=><button key={r} onClick={()=>{setNoteText(t=>t+r+" ");setNoteMentionOpen(false);}}>{r}</button>)}
                      </div>
                    )}
                    <button className="btn btn--ghost btn--sm" onClick={postNote} disabled={!noteText.trim()}>Add note</button>
                  </div>
                </>
              ) : (
                <div className="jdrq-reply">
                  <span style={{fontSize:12,color:"var(--muted)"}}>{open.reopenCount>0?`Reopened ${open.reopenCount}×. `:""}Resolved {open.resolvedAt?new Date(open.resolvedAt).toLocaleDateString():""}.</span>
                  <button className="btn btn--ghost btn--sm" style={{marginLeft:"auto"}} onClick={()=>actions.reopenServiceRequest(open.id)}>Reopen</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      )}

      {logging && (
        <div className="jd-palette-backdrop" onClick={()=>setLogging(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Log a request on behalf of a client</span>
              <p style={{fontSize:11.5,color:"var(--muted)",marginTop:".3rem"}}>For calls, emails, or in-person asks that didn't come through the client portal.</p>
              <div className="jdc-form-grid" style={{marginTop:".8rem"}}>
                <label style={{gridColumn:"1/-1"}}>Client
                  <select value={logging.clientId} onChange={e=>setLogging({...logging,clientId:e.target.value})}>
                    <option value="">Select…</option>
                    {(isAM?state.clients.filter(c=>c.am===role.person):state.clients).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label>Type<select value={logging.type} onChange={e=>setLogging({...logging,type:e.target.value})}>{Object.entries(REQUEST_TYPES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
                <label>Priority<select value={logging.priority} onChange={e=>setLogging({...logging,priority:e.target.value})}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
                <label style={{gridColumn:"1/-1"}}>Title<input value={logging.title} onChange={e=>setLogging({...logging,title:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Description<input value={logging.description} onChange={e=>setLogging({...logging,description:e.target.value})}/></label>
                <label>Assign to<select value={logging.assignee} onChange={e=>setLogging({...logging,assignee:e.target.value})}><option value="">Unassigned</option>{roster.map(r=><option key={r} value={r}>{r}</option>)}</select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!logging.clientId||!logging.title} onClick={()=>{actions.addServiceRequest({...logging,loggedBy:"staff"});setLogging(null);}}>Log request</button>
                <button className="btn btn--ghost" onClick={()=>setLogging(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {convertPick && (
        <div className="jd-palette-backdrop" onClick={()=>setConvertPick(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Convert to content pipeline item</span>
              <p style={{fontSize:11.5,color:"var(--muted)",marginTop:".3rem"}}>Pick the content type — it'll enter the pipeline at "Idea" with the request's brief attached.</p>
              <div style={{display:"flex",flexWrap:"wrap",gap:".5rem",marginTop:"1rem"}}>
                {(window.JDOS_DATA.contentTypes||["Blog"]).map(ct=>(
                  <button key={ct} className="btn btn--ghost btn--sm" onClick={()=>{actions.convertRequestToContent(convertPick,ct);setConvertPick(null);}}>{ct}</button>
                ))}
              </div>
              <button className="btn btn--ghost btn--sm" style={{marginTop:"1.2rem"}} onClick={()=>setConvertPick(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdrq-toolbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:.6rem}
        .jdrq-filters{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
        .jdrq-filters input,.jdrq-filters select{padding:.45rem .7rem;border:1px solid var(--border);border-radius:8px;font-size:12.5px}

        .jdrq-layout{display:grid;grid-template-columns:380px 1fr;gap:1rem;height:660px}
        .jdrq-list{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:.8rem;overflow-y:auto;display:flex;flex-direction:column;gap:.4rem}
        .jdrq-item{display:flex;gap:.7rem;align-items:flex-start;padding:.7rem;border-radius:8px;text-align:left;border:1px solid transparent}
        .jdrq-item:hover{background:var(--surface-2)}
        .jdrq-item.active{background:var(--surface-2);border-color:var(--teal)}
        .jdrq-item__body{flex:1;min-width:0}
        .jdrq-item__head{display:flex;justify-content:space-between;font-size:12.5px}
        .jdrq-item__head strong{color:var(--teal-ink)}
        .jdrq-item__title{display:block;font-size:11.5px;color:var(--teal);margin-top:.15rem}
        .jdrq-item__preview{display:block;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:.15rem}
        .jdrq-item__meta{display:flex;align-items:center;gap:.4rem;margin-top:.35rem;font-size:9.5px;color:var(--muted)}

        .jdrq-sla{font-size:9px;font-weight:700;letter-spacing:.03em;padding:.15rem .5rem;border-radius:999px;text-transform:uppercase}
        .jdrq-sla--breached{background:color-mix(in oklab,var(--heart) 15%,var(--surface));color:var(--heart)}
        .jdrq-sla--soon{background:color-mix(in oklab,var(--orange) 15%,var(--surface));color:var(--orange)}
        .jdrq-sla--ontrack{background:color-mix(in oklab,var(--green) 12%,var(--surface));color:var(--green)}
        .jdrq-sla--met{background:var(--surface-2);color:var(--muted)}

        .jdrq-thread{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);display:flex;flex-direction:column;overflow:hidden}
        .jdrq-empty{display:grid;place-items:center;height:100%;color:var(--muted);font-size:13px}
        .jdrq-thread__head{display:flex;justify-content:space-between;align-items:center;padding:1rem 1.2rem;border-bottom:1px solid var(--border)}
        .jdrq-controlbar{display:flex;gap:1rem;align-items:center;padding:.7rem 1.2rem;border-bottom:1px solid var(--border);flex-wrap:wrap;background:var(--surface-2)}
        .jdrq-controlbar label{display:flex;flex-direction:column;gap:.2rem;font-size:9.5px;color:var(--muted)}
        .jdrq-controlbar select{padding:.3rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:12px}
        .jdrq-thread__body{flex:1;overflow-y:auto;padding:1.2rem;display:flex;flex-direction:column;gap:.9rem}
        .jdrq-msg{display:flex;gap:.6rem;max-width:75%}
        .jdrq-msg--staff{align-self:flex-end;flex-direction:row-reverse}
        .jdrq-msg div{background:var(--surface-2);border-radius:10px;padding:.6rem .8rem}
        .jdrq-msg--staff div{background:color-mix(in oklab,var(--teal) 10%,var(--surface-2))}
        .jdrq-msg strong{display:block;font-size:11px;color:var(--teal-ink);margin-bottom:.2rem}
        .jdrq-msg p{font-size:12.5px;color:var(--teal-ink);margin:0}
        .jdrq-msg .mono{display:block;font-size:9px;color:var(--muted);margin-top:.3rem}

        .jdrq-attachments{display:flex;flex-wrap:wrap;gap:.5rem}
        .jdrq-attachment{display:flex;flex-direction:column;align-items:center;gap:.25rem;font-size:9.5px;background:var(--surface-2);padding:.4rem;border-radius:6px;width:76px;text-align:center}
        .jdrq-attachment img{width:100%;height:44px;object-fit:cover;border-radius:4px}
        .jdrq-attachment__file{width:100%;height:44px;display:grid;place-items:center;font-size:18px}
        .jdrq-attachment button{color:var(--heart);font-size:10px}

        .jdrq-notes{background:color-mix(in oklab,var(--orange) 8%,var(--surface));border:1px dashed color-mix(in oklab,var(--orange) 40%,var(--border));border-radius:8px;padding:.7rem .9rem;display:flex;flex-direction:column;gap:.5rem}
        .jdrq-note strong{font-size:11px;color:var(--teal-ink)}
        .jdrq-note p{font-size:12px;margin:.15rem 0 0;color:var(--teal-ink)}
        .jdrq-note .mono{font-size:9px;color:var(--muted)}
        .jdrq-csat{font-size:12.5px;color:var(--teal-ink);background:var(--surface-2);padding:.6rem .9rem;border-radius:8px}

        .jdrq-reply{display:flex;gap:.5rem;padding:1rem;border-top:1px solid var(--border);align-items:center}
        .jdrq-reply input{flex:1;padding:.6rem .8rem;border:1px solid var(--border);border-radius:8px;font-size:13px}
        .jdrq-reply--note{border-top:none;padding-top:0}
        .jdrq-reply--note input{background:color-mix(in oklab,var(--orange) 5%,var(--surface))}

        @media(max-width:900px){.jdrq-layout{grid-template-columns:1fr;height:auto}.jdrq-list{max-height:260px}.jdrq-thread{min-height:400px}}

        .jdrq-item{display:flex;gap:.5rem;align-items:flex-start;padding:.5rem;border-radius:8px}
        .jdrq-item__click{display:flex;gap:.7rem;align-items:flex-start;flex:1;text-align:left;border:none;background:none;padding:0}
        .jdrq-oos{font-size:9px;font-weight:700;letter-spacing:.02em;padding:.15rem .5rem;border-radius:999px;background:color-mix(in oklab,var(--orange) 18%,var(--surface));color:var(--orange)}
        .jdrq-dupbanner{display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;background:color-mix(in oklab,var(--orange) 8%,var(--surface));border:1px dashed color-mix(in oklab,var(--orange) 40%,var(--border));border-radius:8px;padding:.7rem 1rem;margin-bottom:1rem;font-size:12px;color:var(--teal-ink)}
        .jdrq-dupbanner span{display:flex;align-items:center;gap:.5rem}
        .jdrq-dupbanner button{font-size:11px;background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:.25rem .6rem}

        .jdrq-canned{display:flex;flex-direction:column;gap:.4rem;padding:.8rem 1.2rem;border-top:1px solid var(--border);background:var(--surface-2)}
        .jdrq-canned__item{display:flex;gap:.5rem;align-items:center}
        .jdrq-canned__item button:first-child{flex:1;text-align:left;font-size:12px;padding:.5rem .7rem;background:var(--surface);border:1px solid var(--border);border-radius:6px;color:var(--teal-ink)}
        .jdrq-canned__item button:first-child:hover{border-color:var(--teal)}
        .jdrq-canned__del{color:var(--heart);font-size:11px}
        .jdrq-canned__new{display:flex;gap:.5rem;margin-top:.3rem}
        .jdrq-canned__new input{flex:1;padding:.5rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:12px}
        .jdtk-bulkbar{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;background:var(--surface-2);padding:.6rem .8rem;border-radius:8px;margin-bottom:.6rem;font-size:12px}
        .jdtk-bulkbar select{padding:.35rem .5rem;border:1px solid var(--border);border-radius:6px;font-size:12px}
        .jdrq-mention{position:absolute;bottom:100%;left:1rem;background:var(--surface);border:1px solid var(--border);border-radius:8px;box-shadow:var(--shadow);display:flex;flex-direction:column;max-height:180px;overflow-y:auto;z-index:5}
        .jdrq-mention button{padding:.5rem .9rem;text-align:left;font-size:12.5px;color:var(--teal-ink)}
        .jdrq-mention button:hover{background:var(--surface-2)}
        .jdrq-timeline{display:flex;flex-direction:column;gap:0}
        .jdrq-tl-row{display:flex;gap:.7rem;padding:.5rem 0;position:relative}
        .jdrq-tl-row:not(:last-child)::before{content:"";position:absolute;left:4px;top:20px;bottom:-4px;width:1px;background:var(--border)}
        .jdrq-tl-dot{width:9px;height:9px;border-radius:50%;background:var(--teal);margin-top:.3rem;flex-shrink:0;z-index:1}
        .jdrq-tl-row--note .jdrq-tl-dot{background:var(--orange)}
        .jdrq-tl-row--status .jdrq-tl-dot,.jdrq-tl-row--created .jdrq-tl-dot{background:var(--muted)}
        .jdrq-tl-row--csat .jdrq-tl-dot{background:#C9992F}
        .jdrq-tl-body{flex:1;background:var(--surface-2);border-radius:8px;padding:.55rem .8rem}
        .jdrq-tl-row--note .jdrq-tl-body{background:color-mix(in oklab,var(--orange) 8%,var(--surface-2));border:1px dashed color-mix(in oklab,var(--orange) 35%,var(--border))}
        .jdrq-tl-head{display:flex;justify-content:space-between;gap:.6rem;flex-wrap:wrap}
        .jdrq-tl-head strong{font-size:11.5px;color:var(--teal-ink)}
        .jdrq-tl-head .mono{font-size:9px;color:var(--muted);text-transform:uppercase}
        .jdrq-tl-body p{font-size:12.5px;color:var(--teal-ink);margin:.2rem 0 0}
        .jdrq-workload{display:flex;flex-direction:column;gap:.5rem;margin-top:.7rem}
        .jdrq-workload-row{display:grid;grid-template-columns:120px 1fr 40px;align-items:center;gap:.6rem;font-size:11.5px;color:var(--teal-ink)}
        .jdrq-workload-row.over .jdrq-bar-fill{background:var(--heart)}
      `}</style>
    </div>
  );
}
window.Requests = Requests;

function RequestAnalytics({ items, clients, roster }){
  const total = items.length;
  const resolved = items.filter(r=>r.status==="Resolved");
  const avgResHrs = resolved.length ? (resolved.reduce((s,r)=>{ const created=new Date(r.createdAtISO); const done=new Date(r.resolvedAt||r.createdAtISO); return s+(done-created)/3600000; },0)/resolved.length) : 0;
  const byType = {}; items.forEach(r=>{ byType[r.type]=(byType[r.type]||0)+1; });
  const byClient = {}; items.forEach(r=>{ const c=clients.find(x=>x.id===r.clientId); const name=c?.name||"Unknown"; byClient[name]=(byClient[name]||0)+1; });
  const topClients = Object.entries(byClient).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const csatByMonth = {};
  items.filter(r=>r.csat).forEach(r=>{ const m=(r.csat.at||"").slice(0,7); (csatByMonth[m]=csatByMonth[m]||[]).push(r.csat.stars); });
  const csatTrend = Object.entries(csatByMonth).sort((a,b)=>a[0].localeCompare(b[0])).map(([m,arr])=>({m,avg:arr.reduce((s,v)=>s+v,0)/arr.length}));
  const maxClientCount = Math.max(...topClients.map(c=>c[1]),1);
  const openItems = items.filter(r=>r.status!=="Resolved");
  const byAssignee = {}; (roster||[]).forEach(r=>byAssignee[r]=0); openItems.forEach(r=>{ if(r.assignee) byAssignee[r.assignee]=(byAssignee[r.assignee]||0)+1; });
  const workload = Object.entries(byAssignee).filter(([n,c])=>c>0 || (roster||[]).includes(n)).sort((a,b)=>b[1]-a[1]);
  const maxWorkload = Math.max(...workload.map(w=>w[1]),1);
  const avgWorkload = workload.length ? openItems.length/workload.filter(w=>w[1]>0).length || 0 : 0;
  return (
    <div className="jdrq-analytics">
      <div className="jdtk-stats">
        <div><strong>{total}</strong><span>Total requests</span></div>
        <div><strong>{avgResHrs?avgResHrs.toFixed(1)+"h":"—"}</strong><span>Avg. resolution time</span></div>
        <div><strong>{resolved.length}</strong><span>Resolved all-time</span></div>
        <div><strong>{Object.keys(byType).length}</strong><span>Request types active</span></div>
      </div>
      <div className="jdrq-analytics__grid">
        <div className="card">
          <span className="eyebrow">Team workload (open requests)</span>
          <div className="jdrq-workload">
            {workload.map(([name,n])=>(
              <div key={name} className={"jdrq-workload-row"+(n>Math.ceil(avgWorkload*1.5)&&n>2?" over":"")}>
                <span>{name}</span>
                <div className="jdrq-bar-track"><div className="jdrq-bar-fill" style={{width:(n/maxWorkload*100)+"%"}}/></div>
                <span className="mono">{n}</span>
              </div>
            ))}
            {workload.length===0 && <div className="jd-empty-state">No open requests assigned.</div>}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Requests by type</span>
          <div className="jdrq-bars">
            {Object.entries(byType).map(([t,n])=>(
              <div key={t} className="jdrq-bar-row">
                <span>{REQUEST_TYPE_ICON[t]} {REQUEST_TYPES[t]||t}</span>
                <div className="jdrq-bar-track"><div className="jdrq-bar-fill" style={{width:(n/total*100)+"%"}}/></div>
                <span className="mono">{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">Busiest clients</span>
          <div className="jdrq-bars">
            {topClients.map(([name,n])=>(
              <div key={name} className="jdrq-bar-row">
                <span>{name}</span>
                <div className="jdrq-bar-track"><div className="jdrq-bar-fill" style={{width:(n/maxClientCount*100)+"%"}}/></div>
                <span className="mono">{n}</span>
              </div>
            ))}
            {topClients.length===0 && <div className="jd-empty-state">No data yet.</div>}
          </div>
        </div>
        <div className="card">
          <span className="eyebrow">CSAT trend</span>
          {csatTrend.length>0 ? (
            <svg viewBox="0 0 300 70" style={{width:"100%",height:70,marginTop:".6rem"}}>
              <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={csatTrend.map((d,i)=>`${(i/(csatTrend.length-1||1))*290+5},${65-(d.avg/5)*55}`).join(" ")}/>
              {csatTrend.map((d,i)=><circle key={d.m} cx={(i/(csatTrend.length-1||1))*290+5} cy={65-(d.avg/5)*55} r="2.5" fill="var(--orange)"/>)}
            </svg>
          ) : <div className="jd-empty-state" style={{marginTop:".5rem"}}>No CSAT ratings yet.</div>}
          <div className="jdrq-analytics__caption">{csatTrend.map(d=><span key={d.m}>{d.m}: {d.avg.toFixed(1)}★</span>)}</div>
        </div>
      </div>
      <style>{`
        .jdrq-analytics__grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-top:1rem}
        .jdrq-bars{display:flex;flex-direction:column;gap:.5rem;margin-top:.7rem}
        .jdrq-bar-row{display:grid;grid-template-columns:110px 1fr 30px;align-items:center;gap:.5rem;font-size:11.5px;color:var(--teal-ink)}
        .jdrq-bar-track{background:var(--surface-2);border-radius:4px;height:8px;overflow:hidden}
        .jdrq-bar-fill{background:var(--teal);height:100%;border-radius:4px}
        .jdrq-analytics__caption{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.5rem;font-size:9.5px;color:var(--muted)}
        @media(max-width:1000px){.jdrq-analytics__grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
