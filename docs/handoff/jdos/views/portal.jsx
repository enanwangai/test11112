function Portal({ go }){
  const { state, role, actions } = useJDOS();
  const [commentDrafts,setCommentDrafts] = useState({});
  const [newRequest,setNewRequest] = useState({type:"content",title:"",description:""});
  const [rateStars,setRateStars] = useState(0);
  const [rateComment,setRateComment] = useState("");
  const [rated,setRated] = useState(false);
  const client = state.clients.find(c=>c.id===role.clientId);
  if(!client) return <div>No project found.</div>;
  const thisMonth = new Date().toISOString().slice(0,7);
  const existingRating = (client.ratings||[]).find(r=>r.month===thisMonth);
  function submitRating(){
    if(!rateStars) return;
    actions.addClientRating(client.id, rateStars, rateComment);
    setRated(true);
  }

  const myRequests = state.serviceRequests.filter(r=>r.clientId===client.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  function submitRequest(){
    if(!newRequest.title) return;
    actions.addServiceRequest({...newRequest, clientId:client.id});
    setNewRequest({type:"content",title:"",description:""});
  }

  const items = state.content.filter(c=>c.client===client.name);
  const done = items.filter(c=>["Scheduled","Published"].includes(c.stage));
  const inProgress = items.filter(c=>["Production","Editing","Internal Review","Client Approval"].includes(c.stage));
  const upcoming = items.filter(c=>["Idea","Brief","Script"].includes(c.stage));
  const needsApproval = items.filter(c=>c.stage==="Client Approval" && c.approval!=="approved");

  const reports = state.kpiEntries.filter(e=>e.clientId===client.id).sort((a,b)=>b.month.localeCompare(a.month));
  const latest = reports[0];

  // ROI computation
  const monthsActive = client.start ? Math.max(1, Math.round((new Date()-new Date(client.start))/(1000*60*60*24*30))) : 1;
  const totalInvestment = client.value * monthsActive;
  const totalInquiries = reports.reduce((a,r)=>a+(r.values?.inquiries||r.values?.leadsGenerated||0),0);
  const costPerLead = totalInquiries>0 ? Math.round(totalInvestment/totalInquiries) : null;

  function approve(item){ actions.setContentApproval(item.id,"approved"); }
  function reject(item){
    const text = commentDrafts[item.id];
    if(text) actions.addContentComment(item.id, text, client.name+" (Client)");
    actions.setContentApproval(item.id,"rejected");
    setCommentDrafts(d=>({...d,[item.id]:""}));
  }

  return (
    <div>
      <TopBar title={`Welcome, ${client.name}`} sub="Your project with Jameela DigiFirm" go={go}/>

      <div className="card jdpo-summary">
        <div><span className="mono">PACKAGE</span><strong>{client.package}</strong></div>
        <div><span className="mono">ACCOUNT MANAGER</span><strong>{client.am}</strong></div>
        <div><span className="mono">RENEWAL</span><strong className="mono">{client.renewal}</strong></div>
        <div><span className="mono">STATUS</span><strong><span className={"dot dot--"+client.health}/> {client.health==="green"?"On track":client.health==="amber"?"Needs a check-in":"Attention needed"}</strong></div>
      </div>

      <div className="card jdpo-rate">
        <span className="eyebrow">How are we doing this month?</span>
        {(rated || existingRating) ? (
          <div className="jdpo-rate__row">
            <StarRating value={(existingRating?.stars)||rateStars} readOnly/>
            <span className="mono" style={{color:"var(--green)",fontSize:11.5}}>✓ Thanks for your feedback this month.</span>
          </div>
        ) : (
          <>
            <div className="jdpo-rate__row">
              <StarRating value={rateStars} onRate={setRateStars}/>
              <button className="btn btn--primary btn--sm" disabled={!rateStars} onClick={submitRating}>Submit rating</button>
            </div>
            <textarea placeholder="Anything you'd like us to know? (optional)" value={rateComment} onChange={e=>setRateComment(e.target.value)}/>
          </>
        )}
      </div>

      {/* ROI Section */}
      <div className="card jdpo-roi">
        <span className="eyebrow">Your Return on Investment</span>
        <div className="jdpo-roi__grid">
          <div><span className="mono">TOTAL INVESTED</span><strong>{fmtKES(totalInvestment)}</strong><span className="jdpo-roi__note">Over {monthsActive} month{monthsActive!==1?"s":""}</span></div>
          <div><span className="mono">INQUIRIES / LEADS GENERATED</span><strong>{totalInquiries||"—"}</strong><span className="jdpo-roi__note">Across all recorded months</span></div>
          <div><span className="mono">EST. COST PER LEAD</span><strong>{costPerLead?fmtKES(costPerLead):"—"}</strong><span className="jdpo-roi__note">Investment ÷ leads generated</span></div>
        </div>
        {reports.length>1 && (
          <div style={{marginTop:"1rem"}}>
            <span className="mono" style={{fontSize:10,color:"var(--muted)",letterSpacing:".1em"}}>TREND — INQUIRIES BY MONTH</span>
            <svg viewBox="0 0 300 60" style={{width:"100%",height:60,marginTop:".4rem"}}>
              {(()=>{ const sorted=[...reports].reverse(); const vals=sorted.map(r=>r.values?.inquiries||r.values?.leadsGenerated||0); const max=Math.max(...vals,1);
                return <polyline fill="none" stroke="var(--orange)" strokeWidth="2" points={vals.map((v,i)=>`${(i/(vals.length-1||1))*290+5},${55-(v/max)*45}`).join(" ")}/>;
              })()}
            </svg>
          </div>
        )}
        <p style={{color:"var(--muted)",fontSize:12,marginTop:".8rem"}}>Figures reflect data your account manager has logged monthly. Ask your AM for a deeper walkthrough anytime.</p>
      </div>

      {needsApproval.length>0 && (
        <div className="card jdpo-approvals">
          <span className="eyebrow eyebrow--accent">Awaiting Your Approval</span>
          {needsApproval.map(item=>(
            <div key={item.id} className="jdpo-approval-item">
              <strong>{item.title}</strong>
              <textarea placeholder="Optional feedback if requesting changes…" value={commentDrafts[item.id]||""} onChange={e=>setCommentDrafts(d=>({...d,[item.id]:e.target.value}))}/>
              <div style={{display:"flex",gap:".5rem"}}>
                <button className="btn btn--primary btn--sm" onClick={()=>approve(item)}>✓ Approve</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>reject(item)}>Request changes</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="jdpo-board">
        <div className="jdpo-col">
          <div className="jdpo-col__head jdpo-col__head--done">✓ Done</div>
          {done.map(c=><div key={c.id} className="jdpo-card"><strong>{c.title}</strong><span className="mono">{c.stage}</span></div>)}
          {done.length===0 && <div className="jdpo-empty">Nothing published yet.</div>}
        </div>
        <div className="jdpo-col">
          <div className="jdpo-col__head jdpo-col__head--wip">◐ In Progress</div>
          {inProgress.map(c=><div key={c.id} className="jdpo-card"><strong>{c.title}</strong><span className="mono">{c.stage} · due {c.deadline}</span></div>)}
          {inProgress.length===0 && <div className="jdpo-empty">Nothing in progress right now.</div>}
        </div>
        <div className="jdpo-col">
          <div className="jdpo-col__head jdpo-col__head--soon">○ Upcoming</div>
          {upcoming.map(c=><div key={c.id} className="jdpo-card"><strong>{c.title}</strong><span className="mono">{c.stage}</span></div>)}
          {upcoming.length===0 && <div className="jdpo-empty">Nothing queued.</div>}
        </div>
      </div>

      {latest && (
        <div className="card" style={{marginTop:"1.2rem"}}>
          <span className="eyebrow">Latest Monthly Report</span>
          <ReportView clientId={client.id} month={latest.month} readOnly/>
        </div>
      )}

      <div className="card" style={{marginTop:"1.2rem"}}>
        <span className="eyebrow">Your Tracked Metrics</span>
        <ClientKPIsPanel client={client} canEdit={false}/>
      </div>

      <div className="card" style={{marginTop:"1.2rem"}}>
        <span className="eyebrow">Request a Metric to Track</span>
        <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Want us to track something specific for you (e.g. a metric that matters to your board)? Request it — Ops will review and add it to your monthly report.</p>
        <RequestKPIForm clientId={client.id}/>
      </div>

      <div className="card" style={{marginTop:"1.2rem"}}>
        <span className="eyebrow">Service Requests</span>
        <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Need extra content, a meeting, or something else? Send a request — your account manager will respond here.</p>
        <div className="jdpo-request-form">
          <select value={newRequest.type} onChange={e=>setNewRequest({...newRequest,type:e.target.value})}>
            <option value="content">Content Request</option>
            <option value="meeting">Meeting Request</option>
            <option value="billing">Billing Request</option>
            <option value="technical">Technical Request</option>
            <option value="other">Other Request</option>
          </select>
          <input placeholder="Short title" value={newRequest.title} onChange={e=>setNewRequest({...newRequest,title:e.target.value})}/>
          <textarea placeholder="Details…" rows="2" value={newRequest.description} onChange={e=>setNewRequest({...newRequest,description:e.target.value})}/>
          <span className="jdpo-eta">Estimated first response: within {newRequest.type==="meeting"?4:24} hours</span>
          <button className="btn btn--primary btn--sm" disabled={!newRequest.title} onClick={submitRequest}>Submit request</button>
        </div>
        <div className="jdpo-requests-list">
          {myRequests.map(r=>(
            <div key={r.id} className="jdpo-request">
              <div><strong>{r.title}</strong><span className="mono">{r.type}</span></div>
              <span className={"pill "+(r.status==="Resolved"?"pill--green":r.status==="New"?"pill--red":"pill--amber")}>{r.status}</span>
              {r.status!=="Resolved" && !r.firstResponseAt && <span className="jdpo-eta" style={{marginTop:".2rem"}}>Expected response within {r.priority==="high"?4:r.priority==="low"?72:24}h</span>}
              {r.response && <p style={{fontSize:12,color:"var(--muted)",marginTop:".3rem"}}>Response: {r.response}</p>}
            </div>
          ))}
          {myRequests.length===0 && <div className="jd-empty-state">No requests submitted yet.</div>}
        </div>
      </div>

      <style>{`
        .jdpo-summary{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.2rem}
        .jdpo-summary>div{display:flex;flex-direction:column;gap:.3rem}
        .jdpo-summary .mono{font-size:10px;color:var(--muted);letter-spacing:.14em}
        .jdpo-summary strong{font-family:var(--font-display);font-size:14px;color:var(--teal-ink);display:flex;align-items:center;gap:.4rem}

        .jdpo-rate{margin-bottom:1.2rem}
        .jdpo-rate__row{display:flex;align-items:center;gap:1rem;margin-top:.8rem;flex-wrap:wrap}
        .jdpo-rate textarea{width:100%;margin-top:.7rem;padding:.6rem .8rem;border:1px solid var(--border);border-radius:8px;font-size:12.5px;resize:vertical;min-height:44px}

        .jdpo-rate{margin-bottom:1.2rem}
        .jdpo-rate__row{display:flex;align-items:center;gap:1rem;margin-top:.8rem;flex-wrap:wrap}
        .jdpo-rate textarea{width:100%;margin-top:.7rem;padding:.6rem .8rem;border:1px solid var(--border);border-radius:8px;font-size:12.5px;resize:vertical;min-height:44px}

        .jdpo-roi{margin-bottom:1.2rem}
        .jdpo-roi__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-top:.8rem}
        .jdpo-roi__grid>div{background:var(--surface-2);border-radius:8px;padding:.9rem;display:flex;flex-direction:column;gap:.3rem}
        .jdpo-roi__grid .mono{font-size:9.5px;color:var(--muted);letter-spacing:.08em}
        .jdpo-roi__grid strong{font-family:var(--font-display);font-size:20px;color:var(--teal-ink)}
        .jdpo-roi__note{font-size:10.5px;color:var(--muted)}

        .jdpo-approvals{margin-bottom:1.2rem;border-color:var(--orange)}
        .jdpo-approval-item{padding:.9rem;background:var(--surface-2);border-radius:8px;margin-top:.7rem;display:flex;flex-direction:column;gap:.6rem}
        .jdpo-approval-item textarea{padding:.6rem;border:1px solid var(--border);border-radius:6px;font-size:12.5px;font-family:var(--font-body);resize:vertical;min-height:44px}

        .jdpo-board{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdpo-col{background:var(--surface-2);border-radius:var(--radius);padding:.9rem}
        .jdpo-col__head{font-size:12px;font-weight:700;padding-bottom:.7rem;letter-spacing:.02em}
        .jdpo-col__head--done{color:var(--green)}
        .jdpo-col__head--wip{color:var(--orange)}
        .jdpo-col__head--soon{color:var(--muted)}
        .jdpo-card{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.7rem;margin-bottom:.5rem;display:flex;flex-direction:column;gap:.3rem}
        .jdpo-card strong{font-size:12.5px;color:var(--teal-ink)}
        .jdpo-card .mono{font-size:10px;color:var(--muted)}
        .jdpo-empty{font-size:11.5px;color:var(--muted);padding:.5rem 0}

        .jdpo-request-form{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;margin-top:.8rem}
        .jdpo-request-form select,.jdpo-request-form input{padding:.55rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:13px}
        .jdpo-request-form textarea{grid-column:1/-1;padding:.55rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:13px;resize:vertical}
        .jdpo-request-form button{grid-column:1/-1;justify-self:start}
        .jdpo-eta{grid-column:1/-1;font-size:11px;color:var(--muted)}
        .jdpo-requests-list{margin-top:1rem;display:flex;flex-direction:column;gap:.6rem}
        .jdpo-request{background:var(--surface-2);border-radius:8px;padding:.7rem;display:flex;flex-direction:column;gap:.3rem}
        .jdpo-request>div:first-child{display:flex;justify-content:space-between;align-items:baseline}
        .jdpo-request .mono{font-size:9.5px;color:var(--muted);text-transform:uppercase}

        @media(max-width:900px){
          .jdpo-summary{grid-template-columns:1fr 1fr}
          .jdpo-roi__grid{grid-template-columns:1fr}
          .jdpo-board{grid-template-columns:1fr}
        }
        @media(max-width:600px){
          .jdpo-summary{grid-template-columns:1fr}
          main{padding:1rem!important}
          .btn{min-height:44px}
        }
      `}</style>
    </div>
  );
}
window.Portal = Portal;

function RequestKPIForm({ clientId }){
  const { state, actions } = useJDOS();
  const [label,setLabel] = useState("");
  const [sent,setSent] = useState(false);
  const mine = state.reportRequests.filter(r=>r.clientId===clientId);
  function submit(){
    if(!label.trim()) return;
    actions.requestReportKPI(clientId, label.trim());
    setLabel(""); setSent(true);
    setTimeout(()=>setSent(false),2000);
  }
  return (
    <div>
      <div style={{display:"flex",gap:".5rem",marginTop:".8rem"}}>
        <input placeholder="e.g. Return visits, Referral rate…" value={label} onChange={e=>setLabel(e.target.value)} style={{flex:1,padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13}}/>
        <button className="btn btn--primary btn--sm" onClick={submit} disabled={!label.trim()}>Request</button>
      </div>
      {sent && <div className="mono" style={{color:"var(--green)",fontSize:11,marginTop:".5rem"}}>✓ Request sent to Ops for review.</div>}
      {mine.length>0 && (
        <div style={{marginTop:".8rem",display:"flex",flexWrap:"wrap",gap:".4rem"}}>
          {mine.map(r=>(
            <span key={r.id} className={"pill "+(r.status==="Approved"?"pill--green":r.status==="Rejected"?"pill--red":"pill--amber")}>{r.label} · {r.status}</span>
          ))}
        </div>
      )}
    </div>
  );
}
