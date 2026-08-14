/* ═══════════════════════════════════════════════════════════════
   REIMBURSEMENTS — anyone below Director submits with receipt image,
   Director approves/rejects; approval posts to the Finance expense ledger.
═══════════════════════════════════════════════════════════════ */
const EXPENSE_CATEGORIES = ["Client meeting","Transport","Software/Tools","Office supplies","Travel","Other"];

function ReimbursementsPanel({ go, embedded }){
  const { state, actions, role, roleKey } = useJDOS();
  const me = role.person || role.label;
  const canApprove = role.canApproveReimbursements;
  const canRecommend = role.canRecommendReimbursements;
  const canSubmit = role.canSubmitReimbursements;
  const threshold = window.JDOS_DATA.reimbursementApprovalThreshold;
  const [form,setForm] = useState({category:"Client meeting",description:"",amount:0,date:new Date().toISOString().slice(0,10),receipt:null});
  const [rejecting,setRejecting] = useState(null);
  const [rejectNote,setRejectNote] = useState("");
  const fileRef = useRef();

  const mine = state.reimbursements.filter(r=>r.submittedBy===me);
  const pending = state.reimbursements.filter(r=>r.status==="Pending"||r.status==="Ops-Recommended");
  const all = state.reimbursements;
  const canSeeAll = canApprove || canRecommend;
  const canActOn = (r)=> r.amount>threshold ? canRecommend : (canApprove||canRecommend);

  function handleFile(e){
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>setForm(f=>({...f,receipt:{name:file.name,dataUrl:reader.result,isImage:file.type.startsWith("image/")}}));
    reader.readAsDataURL(file);
  }
  function submit(){
    if(!form.description || !form.amount) return;
    actions.addReimbursement({...form, submittedBy:me});
    setForm({category:"Client meeting",description:"",amount:0,date:new Date().toISOString().slice(0,10),receipt:null});
  }

  return (
    <div>
      {!embedded && <TopBar title="Reimbursements" sub={canSeeAll?"Review and approve staff expense claims":"Submit and track your expense claims"} go={go}/>}

      <p style={{color:"var(--muted)",fontSize:12,marginTop:embedded?0:"-.6rem",marginBottom:"1rem"}}>Claims over {fmtKES(threshold)} require Ops recommendation, then Director's final sign-off. Smaller claims are approved directly by Ops.</p>

      <div className="jdtk-stats">
        <div><strong>{canSeeAll?all.length:mine.length}</strong><span>{canSeeAll?"Total claims":"My claims"}</span></div>
        <div><strong style={{color:pending.length>0?"var(--orange)":"var(--teal-ink)"}}>{canSeeAll?pending.length:mine.filter(r=>r.status==="Pending"||r.status==="Ops-Recommended").length}</strong><span>Awaiting approval</span></div>
        <div><strong>{fmtKES((canSeeAll?all:mine).filter(r=>r.status==="Approved").reduce((a,r)=>a+r.amount,0))}</strong><span>{canSeeAll?"Approved (all-time)":"Approved to me"}</span></div>
      </div>

      <div className="jdrb-layout">
        {canSubmit && (
          <div className="card jdrb-form">
            <span className="eyebrow">Submit a reimbursement</span>
            <div className="jdc-form-grid" style={{gridTemplateColumns:"1fr"}}>
              <label>Category
                <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                  {EXPENSE_CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label>Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="What was this expense for?"/></label>
              <label>Amount (KES)<input type="number" value={form.amount||""} onChange={e=>setForm({...form,amount:Number(e.target.value)})}/></label>
              <label>Date<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
              <label>Receipt / invoice image
                <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={handleFile}/>
              </label>
              {form.receipt && (
                <div className="jdrb-receipt-preview">
                  {form.receipt.isImage ? <img src={form.receipt.dataUrl} alt=""/> : <div className="jdrb-receipt-preview__file">📄</div>}
                  <span>{form.receipt.name}</span>
                </div>
              )}
            </div>
            <button className="btn btn--primary btn--sm" style={{marginTop:"1rem"}} disabled={!form.description||!form.amount||!form.receipt} onClick={submit}>Submit claim</button>
            {!form.receipt && <p style={{fontSize:11,color:"var(--muted)",marginTop:".4rem"}}>Attach a receipt or invoice image to submit.</p>}
          </div>
        )}

        <div className={"card "+(canSubmit?"":"jdrb-form")}>
          <span className="eyebrow">{canSeeAll?"All claims":"My claims"}</span>
          <div className="jdrb-list">
            {(canSeeAll?all:mine).slice().sort((a,b)=>b.date.localeCompare(a.date)).map(r=>{
              const needsDirector = r.amount>threshold;
              return (
              <div key={r.id} className="jdrb-claim">
                <div className="jdrb-claim__head">
                  <Avatar name={r.submittedBy} size="sm"/>
                  <div>
                    <strong>{r.submittedBy}</strong>
                    <span className="mono">{r.category} · {r.date}{needsDirector?" · Director sign-off required":""}</span>
                  </div>
                  <span className={"pill "+(r.status==="Approved"?"pill--green":r.status==="Rejected"?"pill--red":"pill--amber")}>{r.status}</span>
                </div>
                <p>{r.description}</p>
                <div className="jdrb-claim__foot">
                  <span className="mono jdrb-claim__amount">{fmtKES(r.amount)}</span>
                  {r.receipt && (
                    r.receipt.isImage
                      ? <a href={r.receipt.dataUrl} target="_blank" rel="noopener" className="jdrb-claim__receipt"><img src={r.receipt.dataUrl} alt=""/> View receipt</a>
                      : <span className="jdrb-claim__receipt">📄 {r.receipt.name}</span>
                  )}
                  {r.status==="Ops-Recommended" && <span className="mono" style={{color:"var(--muted)"}}>Recommended by {r.recommendedBy}</span>}
                  {r.status==="Approved" && <span className="mono" style={{color:"var(--muted)"}}>Approved by {r.approvedBy}</span>}
                  {r.status==="Rejected" && r.note && <span className="mono" style={{color:"var(--heart)"}}>{r.note}</span>}
                </div>
                {r.status==="Pending" && !needsDirector && (canApprove||canRecommend) && (
                  <div style={{display:"flex",gap:".5rem",marginTop:".7rem"}}>
                    <button className="btn btn--primary btn--sm" onClick={()=>actions.approveReimbursement(r.id, role.label)}>Approve</button>
                    <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>setRejecting(r)}>Reject</button>
                  </div>
                )}
                {r.status==="Pending" && needsDirector && canRecommend && (
                  <div style={{display:"flex",gap:".5rem",marginTop:".7rem"}}>
                    <button className="btn btn--primary btn--sm" onClick={()=>actions.recommendReimbursement(r.id, role.label)}>Recommend to Director</button>
                    <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>setRejecting(r)}>Reject</button>
                  </div>
                )}
                {r.status==="Pending" && needsDirector && canApprove && !canRecommend && (
                  <div style={{display:"flex",gap:".5rem",marginTop:".7rem"}}>
                    <button className="btn btn--ghost btn--sm" disabled>Awaiting Ops recommendation</button>
                  </div>
                )}
                {r.status==="Ops-Recommended" && canApprove && (
                  <div style={{display:"flex",gap:".5rem",marginTop:".7rem"}}>
                    <button className="btn btn--primary btn--sm" onClick={()=>actions.approveReimbursement(r.id, role.label)}>Final approve</button>
                    <button className="btn btn--ghost btn--sm" style={{color:"var(--heart)"}} onClick={()=>setRejecting(r)}>Reject</button>
                  </div>
                )}
              </div>
              );
            })}
            {(canSeeAll?all:mine).length===0 && <div className="jd-empty-state">No claims yet.</div>}
          </div>
        </div>
      </div>

      {rejecting && (
        <div className="jd-palette-backdrop" onClick={()=>setRejecting(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Reject claim from {rejecting.submittedBy}</span>
              <textarea rows="3" placeholder="Reason (visible to submitter)…" value={rejectNote} onChange={e=>setRejectNote(e.target.value)}
                style={{width:"100%",marginTop:"1rem",padding:".6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13,fontFamily:"var(--font-body)"}}/>
              <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                <button className="btn btn--primary btn--sm" onClick={()=>{actions.rejectReimbursement(rejecting.id,rejectNote);setRejecting(null);setRejectNote("");}}>Confirm reject</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setRejecting(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdrb-layout{display:grid;grid-template-columns:1fr 1.3fr;gap:1rem;align-items:start}
        .jdrb-form label{margin-top:.9rem;display:block}
        .jdrb-receipt-preview{display:flex;align-items:center;gap:.6rem;margin-top:.6rem;background:var(--surface-2);border-radius:8px;padding:.5rem}
        .jdrb-receipt-preview img{width:40px;height:40px;object-fit:cover;border-radius:4px}
        .jdrb-receipt-preview__file{font-size:20px}
        .jdrb-receipt-preview span{font-size:11.5px;color:var(--muted)}

        .jdrb-list{display:flex;flex-direction:column;gap:.8rem;margin-top:.9rem;max-height:640px;overflow-y:auto}
        .jdrb-claim{background:var(--surface-2);border-radius:10px;padding:.9rem}
        .jdrb-claim__head{display:flex;align-items:center;gap:.6rem}
        .jdrb-claim__head>div{flex:1}
        .jdrb-claim__head strong{display:block;font-size:12.5px;color:var(--teal-ink)}
        .jdrb-claim__head .mono{font-size:10px;color:var(--muted)}
        .jdrb-claim p{font-size:12.5px;color:var(--teal-ink);margin-top:.5rem}
        .jdrb-claim__foot{display:flex;align-items:center;gap:1rem;margin-top:.6rem;flex-wrap:wrap}
        .jdrb-claim__amount{font-size:15px;font-weight:700;color:var(--teal-ink)}
        .jdrb-claim__receipt{display:flex;align-items:center;gap:.4rem;font-size:11px;color:var(--teal)}
        .jdrb-claim__receipt img{width:24px;height:24px;object-fit:cover;border-radius:3px}

        @media(max-width:900px){.jdrb-layout{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
function Reimbursements({ go }){ return <ReimbursementsPanel go={go}/>; }
window.Reimbursements = Reimbursements;
window.ReimbursementsPanel = ReimbursementsPanel;
