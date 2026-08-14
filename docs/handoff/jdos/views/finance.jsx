function Finance({ go, params }){
  const { state, actions, role, hasFeature } = useJDOS();
  const f = window.JDOS_DATA.finance;
  const canEdit = role.canEditFinance;
  const canForecast = role.canForecast;
  const [scenario,setScenario] = useState(null);
  const [editingInv,setEditingInv] = useState(null);
  const [tab,setTab] = useState(params?.tab || "overview");
  useEffect(()=>{ if(params?.tab) setTab(params.tab); },[params?.tab]);
  const [balanceSheet,setBalanceSheet] = useState(null);
  const [newRev,setNewRev] = useState({category:"",amount:0,date:"",note:""});
  const [newExp,setNewExp] = useState({category:"",amount:0,date:"",note:""});
  const [askOpen,setAskOpen] = useState(null);
  const [viewingInv,setViewingInv] = useState(null);
  const [editingDecision,setEditingDecision] = useState(null);
  const [editingBudget,setEditingBudget] = useState(null);
  const fileRef = useRef();

  const totalRev = f.revenueBreakdown.reduce((a,b)=>a+b.value,0) + state.revenueEntries.reduce((a,e)=>a+e.amount,0);
  const totalExp = f.expenseBreakdown.reduce((a,b)=>a+b.value,0) + state.expenseEntries.reduce((a,e)=>a+e.amount,0);

  const scenarios = {
    newClient:{ label:"+1 new Scale client (KES 300K/mo)", impact: totalRev+300_000, expImpact: totalExp+30_000 },
    lostClient:{ label:"Lose Keldine and Co. (KES 80K/mo)", impact: totalRev-80_000, expImpact: totalExp },
    hire:{ label:"Hire 1 video editor (KES 65K/mo fixed)", impact: totalRev, expImpact: totalExp+65_000 },
    priceChange:{ label:"+8% price increase across retainers", impact: totalRev*1.08, expImpact: totalExp },
  };

  function saveInv(){ if(editingInv.id) actions.updateInvoice(editingInv.id,editingInv); else actions.addInvoice(editingInv); setEditingInv(null); }

  function generateBalanceSheet(){
    const cash = f.cashPosition;
    const ar = state.invoices.filter(i=>i.status!=="Overdue").reduce((a,i)=>a+(i.status==="Pending"?i.amount:0),0);
    const assets = cash + ar;
    const wageAccrual = Math.round(f.mrr * (f.wageBillRatio/100) * 0.5);
    const payables = state.expenseEntries.filter(e=>e.status==="Unpaid").reduce((a,e)=>a+e.amount,0);
    const liabilities = wageAccrual + payables + state.invoices.filter(i=>i.status==="Overdue").length*0; // overdue are receivable not liability
    const equity = assets - liabilities;
    setBalanceSheet({ cash, ar, assets, wageAccrual, payables, liabilities, equity, at:new Date().toLocaleString() });
  }

  function handleReceipt(e){
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      actions.addReceipt({ name:file.name, category:"Uncategorized", date:new Date().toISOString().slice(0,10), dataUrl:reader.result, isImage:file.type.startsWith("image/") });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const financeQuestions = [
    {q:"What's our current margin trend?", a:`Profit margin is ${f.profitMargin}%, up ${f.profitMarginDelta}pts this quarter. Wage bill ratio sits at ${f.wageBillRatio}% — within the healthy 35–45% band. Margin trend is stable-to-improving.`},
    {q:"Can we afford to hire?", a:`Current MRR is ${fmtKES(f.mrr)} against ${fmtKES(totalExp)} in tracked monthly expenses. A new KES 65K/mo hire would move wage bill ratio up roughly 1.5pts — still within band. Affordable, but monitor client concentration risk first.`},
    {q:"What's our cash runway?", a:`Cash position is ${fmtKES(f.cashPosition)}. Against current monthly burn (~${fmtKES(totalExp)}), that's approximately ${Math.round(f.cashPosition/totalExp)} months of runway at zero revenue — comfortable given steady MRR.`},
    {q:"Should we increase prices?", a:`A modeled 8% retainer increase would lift revenue to ${fmtKES(totalRev*1.08)} with margin improving further, assuming client retention holds. Recommend piloting with Scale-tier clients first.`},
  ];

  return (
    <div>
      <TopBar title="Finance" sub={canEdit?"Revenue, expenses & forecasting":"View only — contact MD to edit"} go={go}/>

      <FinanceNav tab={tab} setTab={setTab} canForecast={canForecast} role={role} hasFeature={hasFeature}/>

      {tab==="overview" && (
        <>
        <div className="jdf-kpis">
          <KPI label="MRR" value={fmtKES(f.mrr)} delta={`+${f.mrrDelta}%`} deltaGood/>
          <KPI label="Profit Margin" value={f.profitMargin+"%"} delta={`+${f.profitMarginDelta}pts`} deltaGood/>
          <KPI label="Cash Position" value={fmtKES(f.cashPosition)}/>
          <KPI label="Outstanding" value={fmtKES(state.invoices.filter(i=>i.status!=="Paid").reduce((a,i)=>a+i.amount,0))} sub={`${fmtKES(state.invoices.filter(i=>i.status==="Overdue").reduce((a,i)=>a+i.amount,0))} overdue`}/>
        </div>

        <div className="card" style={{marginBottom:"1rem"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
            <div>
              <span className="eyebrow">Tax Filing Package</span>
              <p style={{color:"var(--muted)",fontSize:12,marginTop:".3rem"}}>Everything a tax filer/accountant needs — VAT collected, PAYE/NSSF/SHA/Housing Levy withheld, WHT on contractors, invoices, expenses, P&amp;L — bundled into one Excel-ready file.</p>
            </div>
            <button className="btn btn--primary btn--sm" onClick={()=>downloadTaxPackage(state,f,totalRev,totalExp)}>⬇ Download Tax Package (.csv)</button>
          </div>
        </div>

        <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr 1fr"}}>
          <div className="card">
            <span className="eyebrow">Tax Liability Snapshot (this month)</span>
            {(()=>{ const t=computeTaxSnapshot(state); return (
              <div className="jdf-list" style={{marginTop:".6rem"}}>
                <div className="jdf-list__row"><span>VAT payable (output)</span><span className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.vat)}</span></div>
                <div className="jdf-list__row"><span>PAYE payable</span><span className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.paye)}</span></div>
                <div className="jdf-list__row"><span>NSSF (employer+employee)</span><span className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.nssf)}</span></div>
                <div className="jdf-list__row"><span>SHA</span><span className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.sha)}</span></div>
                <div className="jdf-list__row"><span>Housing Levy</span><span className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.housing)}</span></div>
                <div className="jdf-list__row"><span>WHT withheld (contractors)</span><span className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.wht)}</span></div>
                <div className="jdf-list__row" style={{borderTop:"1px solid var(--border)",paddingTop:".5rem",marginTop:".3rem"}}><strong>Total statutory liability</strong><strong className="mono" style={{marginLeft:"auto"}}>{fmtKES(t.vat+t.paye+t.nssf+t.sha+t.housing+t.wht)}</strong></div>
              </div>
            );})()}
          </div>
          <div className="card">
            <span className="eyebrow">Budget Compliance</span>
            {(()=>{ const over=state.budgets.filter(b=>{ const source=b.type==="Revenue"?[...f.revenueBreakdown,...state.revenueEntries.map(e=>({label:e.category,value:e.amount}))]:[...f.expenseBreakdown,...state.expenseEntries.map(e=>({label:e.category,value:e.amount}))]; const actual=source.filter(e=>e.label===b.category).reduce((a,e)=>a+e.value,0); return b.type==="Revenue"?actual<b.budgeted:actual>b.budgeted; });
              return (
              <div style={{marginTop:".6rem"}}>
                <div style={{fontFamily:"var(--font-display)",fontSize:26,color:over.length>0?"var(--heart)":"var(--green)"}}>{over.length}/{state.budgets.length}</div>
                <div style={{fontSize:11,color:"var(--muted)",marginTop:".2rem"}}>budget lines {over.length>0?"exceeded / missing target":"on track"}</div>
                <div style={{display:"flex",flexDirection:"column",gap:".3rem",marginTop:".7rem"}}>
                  {over.map(b=><div key={b.id} style={{fontSize:11.5,color:"var(--heart)"}}>⚑ {b.category} ({b.type})</div>)}
                  {over.length===0 && <div style={{fontSize:11.5,color:"var(--muted)"}}>All lines within target.</div>}
                </div>
                <button className="btn btn--ghost btn--sm" style={{marginTop:".8rem"}} onClick={()=>setTab("budgets")}>View Budget vs Actual →</button>
              </div>
              );})()}
          </div>
          <div className="card">
            <span className="eyebrow">Top Clients by Invoiced Revenue</span>
            <div className="jdf-list" style={{marginTop:".6rem"}}>
              {Object.entries(state.invoices.reduce((acc,i)=>{acc[i.client]=(acc[i.client]||0)+i.amount;return acc;},{})).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([client,amt])=>(
                <div key={client} className="jdf-list__row"><span>{client}</span><div className="jdf-list__bar"><div style={{width:(amt/Math.max(...Object.values(state.invoices.reduce((acc,i)=>{acc[i.client]=(acc[i.client]||0)+i.amount;return acc;},{})))*100)+"%",background:"var(--teal)"}}/></div><span className="mono">{fmtKES(amt)}</span></div>
              ))}
            </div>
          </div>
        </div>

        <div className="jdf-grid">
          <div className="card">
            <span className="eyebrow">MRR Trend — 12 Months</span>
            <svg viewBox="0 0 300 100" className="jdf-trend">
              <polyline fill="none" stroke="var(--teal)" strokeWidth="2" points={f.monthlyTrend.map((v,i)=>`${(i/(f.monthlyTrend.length-1))*290+5},${100-((v-2.5)/2)*90}`).join(" ")}/>
              {f.monthlyTrend.map((v,i)=>(<circle key={i} cx={(i/(f.monthlyTrend.length-1))*290+5} cy={100-((v-2.5)/2)*90} r="2.5" fill="var(--orange)"/>))}
            </svg>
            <div className="mono" style={{fontSize:10.5,color:"var(--muted)",marginTop:".4rem"}}>KES {f.monthlyTrend[0]}M → KES {f.monthlyTrend[f.monthlyTrend.length-1]}M</div>
          </div>
          <div className="card">
            <span className="eyebrow">Revenue by Source</span>
            <div className="jdf-list">{f.revenueBreakdown.map((r)=>(<div key={r.label} className="jdf-list__row"><span>{r.label}</span><div className="jdf-list__bar"><div style={{width:(r.value/totalRev*100)+"%",background:"var(--teal)"}}/></div><span className="mono">{fmtKES(r.value)}</span></div>))}</div>
          </div>
          <div className="card">
            <span className="eyebrow">Expenses by Category</span>
            <div className="jdf-list">{f.expenseBreakdown.map((r)=>(<div key={r.label} className="jdf-list__row"><span>{r.label}</span><div className="jdf-list__bar"><div style={{width:(r.value/totalExp*100)+"%",background:"var(--orange)"}}/></div><span className="mono">{fmtKES(r.value)}</span></div>))}</div>
          </div>
        </div>
        </>
      )}

      {tab==="ledger" && (
        <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
          <div className="card">
            <span className="eyebrow">Add Revenue Entry</span>
            <div className="jdf-form">
              <select value={state.budgets.some(b=>b.type==="Revenue"&&b.category===newRev.category)?newRev.category:(newRev.category?"__custom":"")}
                onChange={e=>setNewRev({...newRev,category:e.target.value==="__custom"?"":e.target.value})}>
                <option value="">Select budget line (category)…</option>
                {state.budgets.filter(b=>b.type==="Revenue").map(b=><option key={b.id} value={b.category}>{b.category} — {b.department}</option>)}
                <option value="__custom">+ Custom / unbudgeted category</option>
              </select>
              {(!state.budgets.some(b=>b.type==="Revenue"&&b.category===newRev.category)) && (
                <input placeholder="Custom category name" value={newRev.category} onChange={e=>setNewRev({...newRev,category:e.target.value})}/>
              )}
              <input type="number" placeholder="Amount (KES)" value={newRev.amount||""} onChange={e=>setNewRev({...newRev,amount:Number(e.target.value)})}/>
              <input type="date" value={newRev.date} onChange={e=>setNewRev({...newRev,date:e.target.value})}/>
              <input placeholder="Note (optional)" value={newRev.note} onChange={e=>setNewRev({...newRev,note:e.target.value})}/>
              <button className="btn btn--primary btn--sm" disabled={!canEdit||!newRev.category||!newRev.amount} onClick={()=>{actions.addRevenueEntry(newRev);setNewRev({category:"",amount:0,date:"",note:""});}}>+ Add revenue</button>
            </div>
            <div className="jdf-ledger-list">
              {state.revenueEntries.map(e=>{ const linked=state.budgets.find(b=>b.type==="Revenue"&&b.category===e.category); return (
                <div key={e.id} className="jdf-ledger-row"><span>{e.category} {linked?<span className="pill pill--green" style={{marginLeft:".4rem",fontSize:9}}>Budgeted</span>:<span className="pill pill--gray" style={{marginLeft:".4rem",fontSize:9}}>Unbudgeted</span>}</span><span className="mono">{fmtKES(e.amount)}</span><span className="mono" style={{color:"var(--muted)"}}>{e.date}</span>{canEdit && <button className="jdc-iconbtn" onClick={()=>actions.deleteRevenueEntry(e.id)}>✕</button>}</div>
              );})}
              {state.revenueEntries.length===0 && <div className="jd-empty-state">No manual revenue entries logged yet.</div>}
            </div>
          </div>
          <div className="card">
            <span className="eyebrow">Add Expense Entry</span>
            <div className="jdf-form">
              <select value={state.budgets.some(b=>b.type!=="Revenue"&&b.category===newExp.category)?newExp.category:(newExp.category?"__custom":"")}
                onChange={e=>setNewExp({...newExp,category:e.target.value==="__custom"?"":e.target.value})}>
                <option value="">Select budget line (category)…</option>
                {state.budgets.filter(b=>b.type!=="Revenue").map(b=><option key={b.id} value={b.category}>{b.category} — {b.department}</option>)}
                <option value="__custom">+ Custom / unbudgeted category</option>
              </select>
              {(!state.budgets.some(b=>b.type!=="Revenue"&&b.category===newExp.category)) && (
                <input placeholder="Custom category name" value={newExp.category} onChange={e=>setNewExp({...newExp,category:e.target.value})}/>
              )}
              <input type="number" placeholder="Amount (KES)" value={newExp.amount||""} onChange={e=>setNewExp({...newExp,amount:Number(e.target.value)})}/>
              <input type="date" value={newExp.date} onChange={e=>setNewExp({...newExp,date:e.target.value})}/>
              <select value={newExp.status||"Paid"} onChange={e=>setNewExp({...newExp,status:e.target.value})}><option>Paid</option><option>Unpaid</option></select>
              <button className="btn btn--primary btn--sm" disabled={!canEdit||!newExp.category||!newExp.amount} onClick={()=>{actions.addExpenseEntry(newExp);setNewExp({category:"",amount:0,date:"",note:""});}}>+ Add expense</button>
            </div>
            <div className="jdf-ledger-list">
              {state.expenseEntries.map(e=>{ const linked=state.budgets.find(b=>b.type!=="Revenue"&&b.category===e.category); return (
                <div key={e.id} className="jdf-ledger-row"><span>{e.category} {linked?<span className="pill pill--green" style={{marginLeft:".4rem",fontSize:9}}>Budgeted</span>:<span className="pill pill--gray" style={{marginLeft:".4rem",fontSize:9}}>Unbudgeted</span>}</span><span className="mono">{fmtKES(e.amount)}</span><span className="pill pill--gray">{e.status||"Paid"}</span>{canEdit && <button className="jdc-iconbtn" onClick={()=>actions.deleteExpenseEntry(e.id)}>✕</button>}</div>
              );})}
              {state.expenseEntries.length===0 && <div className="jd-empty-state">No manual expense entries logged yet.</div>}
            </div>
          </div>
        </div>
      )}

      {tab==="invoices" && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Invoice Status</span>
            {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditingInv({client:"",amount:0,status:"Pending",daysOverdue:0,date:"",dueDate:"",invoiceNumber:"INV-"+Math.floor(1000+Math.random()*9000)})}>+ New invoice</button>}
          </div>
          <div className="jdf-invoices">
            <div className="jdf-inv-row jdf-inv-row--head"><span>Invoice #</span><span>Client</span><span>Amount</span><span>Status</span><span>Due</span>{canEdit && <span>Actions</span>}</div>
            {state.invoices.map((inv)=>(
              <div key={inv.id} className="jdf-inv-row">
                <button className="jdc-linklike mono" onClick={()=>setViewingInv(inv)}>{inv.invoiceNumber||inv.id}</button>
                <span>{inv.client}</span><span className="mono">{fmtKES(inv.amount)}</span>
                <span><span className={"pill "+(inv.status==="Paid"?"pill--green":inv.status==="Pending"?"pill--gray":"pill--red")}>{inv.status}</span></span>
                <span className="mono" style={{color:"var(--muted)"}}>{inv.dueDate||inv.date}</span>
                {canEdit && <span style={{gap:".3rem"}}>
                  {inv.status!=="Paid" && <button className="jdc-iconbtn" title="Record payment" onClick={()=>actions.recordPayment(inv.id)}>✓</button>}
                  <button className="jdc-iconbtn" onClick={()=>setEditingInv({...inv})}>✎</button>
                  <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete invoice?")) actions.deleteInvoice(inv.id); }}>✕</button>
                </span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab==="pnl" && (
        <div className="card">
          <span className="eyebrow">Income Statement (Current Month)</span>
          <div className="jdf-pnl">
            <div className="jdf-pnl__row jdf-pnl__row--head"><span>Revenue</span><span className="mono">{fmtKES(totalRev)}</span></div>
            {f.revenueBreakdown.map(r=><div key={r.label} className="jdf-pnl__row"><span>{r.label}</span><span className="mono">{fmtKES(r.value)}</span></div>)}
            {state.revenueEntries.map(e=><div key={e.id} className="jdf-pnl__row"><span>{e.category} (logged)</span><span className="mono">{fmtKES(e.amount)}</span></div>)}
            <div className="jdf-pnl__row jdf-pnl__row--head" style={{marginTop:"1rem"}}><span>Expenses</span><span className="mono">{fmtKES(totalExp)}</span></div>
            {f.expenseBreakdown.map(r=><div key={r.label} className="jdf-pnl__row"><span>{r.label}</span><span className="mono">{fmtKES(r.value)}</span></div>)}
            {state.expenseEntries.map(e=><div key={e.id} className="jdf-pnl__row"><span>{e.category} (logged)</span><span className="mono">{fmtKES(e.amount)}</span></div>)}
            <div className="jdf-pnl__row jdf-pnl__row--total"><span>Net Income</span><span className="mono" style={{color:totalRev-totalExp>=0?"var(--green)":"var(--heart)"}}>{fmtKES(totalRev-totalExp)}</span></div>
          </div>
        </div>
      )}

      {tab==="decisions" && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Financial Decisions Log</span>
            {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditingDecision({date:new Date().toISOString().slice(0,10),by:role.label,decision:"",rationale:""})}>+ Log decision</button>}
          </div>
          <div className="jdf-ledger-list" style={{marginTop:".8rem"}}>
            {state.decisionsLog.map(d=>(
              <div key={d.id} className="jdf-decision">
                <span className="mono">{d.date}</span>
                <strong>{d.decision}</strong>
                <span>{d.rationale}</span>
                <span className="mono" style={{color:"var(--muted)"}}>{d.by}</span>
              </div>
            ))}
            {state.decisionsLog.length===0 && <div className="jd-empty-state">No decisions logged yet.</div>}
          </div>
        </div>
      )}

      {tab==="balance" && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Balance Sheet Snapshot</span>
            <button className="btn btn--primary btn--sm" onClick={generateBalanceSheet}>Generate now</button>
          </div>
          {!balanceSheet && <p style={{color:"var(--muted)",fontSize:13,marginTop:".8rem"}}>Click "Generate now" to compute a live balance sheet snapshot from current data.</p>}
          {balanceSheet && (
            <div className="jdf-balance">
              <div className="jdf-balance__col">
                <span className="eyebrow">Assets</span>
                <div className="jdf-balance__row"><span>Cash position</span><span className="mono">{fmtKES(balanceSheet.cash)}</span></div>
                <div className="jdf-balance__row"><span>Accounts receivable</span><span className="mono">{fmtKES(balanceSheet.ar)}</span></div>
                <div className="jdf-balance__row jdf-balance__row--total"><span>Total assets</span><span className="mono">{fmtKES(balanceSheet.assets)}</span></div>
              </div>
              <div className="jdf-balance__col">
                <span className="eyebrow">Liabilities</span>
                <div className="jdf-balance__row"><span>Accrued wages (est.)</span><span className="mono">{fmtKES(balanceSheet.wageAccrual)}</span></div>
                <div className="jdf-balance__row"><span>Unpaid expenses</span><span className="mono">{fmtKES(balanceSheet.payables)}</span></div>
                <div className="jdf-balance__row jdf-balance__row--total"><span>Total liabilities</span><span className="mono">{fmtKES(balanceSheet.liabilities)}</span></div>
              </div>
              <div className="jdf-balance__col">
                <span className="eyebrow">Equity</span>
                <div className="jdf-balance__row jdf-balance__row--total"><span>Net equity</span><span className="mono" style={{color:"var(--green)"}}>{fmtKES(balanceSheet.equity)}</span></div>
                <div className="mono" style={{fontSize:10,color:"var(--muted)",marginTop:".8rem"}}>As of {balanceSheet.at}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab==="receipts" && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Uploaded Receipts</span>
            <div>
              <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{display:"none"}} onChange={handleReceipt}/>
              <button className="btn btn--primary btn--sm" onClick={()=>fileRef.current.click()}>+ Upload receipt</button>
            </div>
          </div>
          <div className="jdf-receipts">
            {state.receipts.map(r=>(
              <div key={r.id} className="jdf-receipt">
                {r.isImage ? <img src={r.dataUrl} alt={r.name}/> : <div className="jdf-receipt__file">📄</div>}
                <span>{r.name}</span>
                <span className="mono" style={{color:"var(--muted)"}}>{r.date}</span>
                <button className="jdc-iconbtn" onClick={()=>actions.deleteReceipt(r.id)}>✕</button>
              </div>
            ))}
            {state.receipts.length===0 && <div className="jd-empty-state">No receipts uploaded yet.</div>}
          </div>
        </div>
      )}

      {tab==="ask" && (
        <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
          {financeQuestions.map((qa,i)=>(
            <button key={i} className={"card jda-q"+(askOpen===i?" active":"")} onClick={()=>setAskOpen(askOpen===i?null:i)}>
              <span className="eyebrow eyebrow--accent">Ask</span><strong>{qa.q}</strong>
            </button>
          ))}
          {askOpen!==null && (
            <div className="card jda-answer" style={{gridColumn:"1/-1"}}>
              <span className="eyebrow">Answer</span>
              <p style={{marginTop:".5rem",fontSize:14,color:"var(--teal-ink)",lineHeight:1.6}}>{financeQuestions[askOpen].a}</p>
            </div>
          )}
        </div>
      )}

      {tab==="forecast" && canForecast && (
        <ForecastPanel/>
      )}

      {tab==="targets" && canForecast && (
        <TargetsPanel/>
      )}

      {tab==="reimbursements" && <FinanceReimbursementsTab/>}
      {tab==="coa" && <ChartOfAccountsTab canEdit={canEdit}/>}
      {tab==="journal" && <JournalTab canEdit={canEdit}/>}
      {tab==="aging" && <AgingTab/>}
      {tab==="bank" && <BankReconTab canEdit={canEdit}/>}
      {tab==="recurring" && <RecurringInvoicesTab canEdit={canEdit}/>}
      {tab==="payroll" && <PayrollCalculatorTab/>}

      {editingInv && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingInv(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editingInv.id?"Edit invoice":"New invoice"}</span>
              <div className="jdc-form-grid">
                <label>Client<input value={editingInv.client} onChange={e=>setEditingInv({...editingInv,client:e.target.value})}/></label>
                <label>Amount (KES)<input type="number" value={editingInv.amount} onChange={e=>setEditingInv({...editingInv,amount:Number(e.target.value)})}/></label>
                <label>Status<select value={editingInv.status} onChange={e=>setEditingInv({...editingInv,status:e.target.value})}><option>Paid</option><option>Pending</option><option>Overdue</option></select></label>
                <label>Days overdue<input type="number" value={editingInv.daysOverdue} onChange={e=>setEditingInv({...editingInv,daysOverdue:Number(e.target.value)})}/></label>
                <label>Date<input type="date" value={editingInv.date} onChange={e=>setEditingInv({...editingInv,date:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editingInv.client} onClick={saveInv}>{editingInv.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditingInv(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingInv && (
        <div className="jd-palette-backdrop" onClick={()=>setViewingInv(null)}>
          <div className="jd-palette jdc-modal jdf-invoice-print" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <div><span className="mono" style={{color:"var(--orange)"}}>{viewingInv.invoiceNumber||viewingInv.id}</span><h2 style={{marginTop:".3rem",fontSize:20}}>{viewingInv.client}</h2></div>
                <span className={"pill "+(viewingInv.status==="Paid"?"pill--green":viewingInv.status==="Pending"?"pill--gray":"pill--red")}>{viewingInv.status}</span>
              </div>
              <div className="jdf-invoice-detail">
                <div><span className="mono">AMOUNT</span><strong>{fmtKES(viewingInv.amount)}</strong></div>
                <div><span className="mono">ISSUED</span><strong>{viewingInv.date}</strong></div>
                <div><span className="mono">DUE</span><strong>{viewingInv.dueDate||"—"}</strong></div>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.4rem"}}>
                {canEdit && viewingInv.status!=="Paid" && <button className="btn btn--primary btn--sm" onClick={()=>{actions.recordPayment(viewingInv.id);setViewingInv(null);}}>Record payment</button>}
                <button className="btn btn--ghost btn--sm" onClick={()=>window.print()}>⬇ Print / Export PDF</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setViewingInv(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab==="budgets" && (
        <div className="card">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Budget vs Actual (this month)</span>
            {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditingBudget({category:"",department:"",budgeted:0,type:"Expense"})}>+ Add budget line</button>}
          </div>
          <div className="jdf-budget-grid" style={{marginTop:"1rem"}}>
            {[...state.budgets].map(b=>{
              const isRev = b.type==="Revenue";
              const source = isRev ? [...f.revenueBreakdown, ...state.revenueEntries.map(e=>({label:e.category,value:e.amount}))] : [...f.expenseBreakdown, ...state.expenseEntries.map(e=>({label:e.category,value:e.amount}))];
              const actual = source.filter(e=>e.label===b.category).reduce((a,e)=>a+e.value,0);
              const pct = Math.round((actual/b.budgeted)*100);
              const over = isRev ? actual<b.budgeted : actual>b.budgeted;
              const remaining = b.budgeted-actual;
              const statusLabel = isRev ? (actual>=b.budgeted?"Target met":pct>=85?"Near target":"Below target") : (actual>b.budgeted?"Over budget":pct>=85?"Near limit":"On track");
              const badgeGood = isRev ? actual>=b.budgeted : actual<=b.budgeted;
              return (
                <div key={b.id} className={"jdf-budget-card"+((isRev?actual<b.budgeted:actual>b.budgeted)?" over":pct>=85?" watch":"")}>
                  <div className="jdf-budget-card__top">
                    <div>
                      <strong>{b.category}</strong>
                      <span className="mono">{b.department} · {b.type||"Expense"}</span>
                    </div>
                    <span className={"pill "+(badgeGood?(pct>=85&&!isRev?"pill--amber":"pill--green"):"pill--red")}>{statusLabel}</span>
                  </div>
                  <div className="jdf-budget-card__figures">
                    <div><span className="mono">{isRev?"ACTUAL":"SPENT"}</span><strong>{fmtKES(actual)}</strong></div>
                    <div><span className="mono">{isRev?"TARGET":"BUDGET"}</span><strong>{fmtKES(b.budgeted)}</strong></div>
                    <div><span className="mono">{isRev?(actual>=b.budgeted?"AHEAD BY":"SHORT BY"):(actual>b.budgeted?"OVER BY":"REMAINING")}</span><strong style={{color:(isRev?actual<b.budgeted:actual>b.budgeted)?"var(--heart)":"var(--teal-ink)"}}>{fmtKES(Math.abs(remaining))}</strong></div>
                  </div>
                  <div className="jdf-budget-card__bar"><div style={{width:Math.min(100,pct)+"%",background:(isRev?actual<b.budgeted:actual>b.budgeted)?"var(--heart)":pct>=85?"var(--amber)":"var(--teal)"}}/></div>
                  <div className="mono jdf-budget-card__pct">{pct}% of {isRev?"target":"budget"}</div>
                  {canEdit && <div style={{display:"flex",gap:".8rem",marginTop:".6rem"}}>
                    <button className="jdc-linklike" style={{fontSize:11.5}} onClick={()=>setEditingBudget({...b})}>Edit</button>
                    <button className="jdc-linklike" style={{fontSize:11.5}} onClick={()=>{ if(confirm("Remove this budget line?")) actions.deleteBudget(b.id); }}>Remove line</button>
                  </div>}
                </div>
              );
            })}
            {state.budgets.length===0 && <div className="jd-empty-state">No budget lines set up yet.</div>}
          </div>
        </div>
      )}

      {editingBudget && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingBudget(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editingBudget.id?"Edit budget line":"New budget line"}</span>
              <div className="jdc-form-grid">
                <label>Type<select value={editingBudget.type||"Expense"} onChange={e=>setEditingBudget({...editingBudget,type:e.target.value})}><option>Expense</option><option>Revenue</option></select></label>
                <label>Category<input value={editingBudget.category} onChange={e=>setEditingBudget({...editingBudget,category:e.target.value})}/></label>
                <label>Department<input value={editingBudget.department} onChange={e=>setEditingBudget({...editingBudget,department:e.target.value})}/></label>
                <label>Budgeted / Target (KES)<input type="number" value={editingBudget.budgeted} onChange={e=>setEditingBudget({...editingBudget,budgeted:Number(e.target.value)})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editingBudget.category} onClick={()=>{ editingBudget.id?actions.updateBudget(editingBudget.id,editingBudget):actions.addBudget(editingBudget); setEditingBudget(null); }}>{editingBudget.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditingBudget(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {editingDecision && (
        <div className="jd-palette-backdrop" onClick={()=>setEditingDecision(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Log a financial decision</span>
              <div className="jdc-form-grid">
                <label>Date<input type="date" value={editingDecision.date} onChange={e=>setEditingDecision({...editingDecision,date:e.target.value})}/></label>
                <label>Decided by<input value={editingDecision.by} onChange={e=>setEditingDecision({...editingDecision,by:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Decision<input value={editingDecision.decision} onChange={e=>setEditingDecision({...editingDecision,decision:e.target.value})}/></label>
                <label style={{gridColumn:"1/-1"}}>Rationale<input value={editingDecision.rationale} onChange={e=>setEditingDecision({...editingDecision,rationale:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editingDecision.decision} onClick={()=>{actions.addDecision(editingDecision);setEditingDecision(null);}}>Save</button>
                <button className="btn btn--ghost" onClick={()=>setEditingDecision(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .jdf-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1rem}
        .jdf-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem}
        .jdf-trend{width:100%;height:90px;margin-top:.6rem}
        .jdf-list{margin-top:.8rem;display:flex;flex-direction:column;gap:.6rem}
        .jdf-list__row{display:grid;grid-template-columns:110px 1fr 65px;align-items:center;gap:.6rem;font-size:12px}
        .jdf-list__bar{height:7px;background:var(--surface-3);border-radius:4px;overflow:hidden}
        .jdf-list__bar div{height:100%;border-radius:4px}
        .jdf-scenarios{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.8rem}
        .jdf-scenario{padding:.5rem .9rem;border:1px solid var(--border);border-radius:999px;font-size:12px;background:var(--surface)}
        .jdf-scenario.on{background:var(--teal-ink);color:var(--snow);border-color:var(--teal-ink)}
        .jdf-scenario-result{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-top:1rem;padding-top:1rem;border-top:1px dashed var(--border)}
        .jdf-scenario-result div{display:flex;flex-direction:column;gap:.3rem}
        .jdf-scenario-result .mono{font-size:10px;color:var(--muted);letter-spacing:.1em}
        .jdf-scenario-result strong{font-family:var(--font-display);font-size:18px;color:var(--teal-ink)}
        .jdf-invoices{margin-top:.8rem}
        .jdf-inv-row{display:grid;grid-template-columns:2fr 1fr 1fr .8fr 1fr .8fr;gap:.7rem;padding:.7rem .3rem;font-size:12.5px;border-bottom:1px solid var(--border);align-items:center}
        .jdf-inv-row:last-child{border-bottom:none}
        .jdf-inv-row--head{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
        .jdf-form{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;margin-top:.8rem}
        .jdf-form input,.jdf-form select{padding:.55rem .7rem;border:1px solid var(--border);border-radius:6px;font-size:13px;color:var(--teal-ink)}
        .jdf-ledger-list{margin-top:1rem;display:flex;flex-direction:column;gap:.4rem}
        .jdf-ledger-row{display:grid;grid-template-columns:1fr 100px 90px 24px;gap:.6rem;align-items:center;font-size:12px;padding:.4rem 0;border-bottom:1px solid var(--border)}
        .jdf-balance{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem;margin-top:1rem}
        .jdf-balance__col{background:var(--surface-2);border-radius:var(--radius);padding:1rem}
        .jdf-balance__row{display:flex;justify-content:space-between;font-size:12.5px;padding:.4rem 0;border-bottom:1px solid var(--border)}
        .jdf-balance__row--total{font-weight:700;border-bottom:none;border-top:1px solid var(--border-strong);margin-top:.3rem;padding-top:.5rem}
        .jdf-receipts{display:grid;grid-template-columns:repeat(4,1fr);gap:.8rem;margin-top:1rem}
        .jdf-receipt{background:var(--surface-2);border-radius:8px;padding:.6rem;display:flex;flex-direction:column;gap:.3rem;align-items:center;text-align:center;font-size:11px}
        .jdf-receipt img{width:100%;height:80px;object-fit:cover;border-radius:6px}
        .jdf-receipt__file{width:100%;height:80px;display:grid;place-items:center;font-size:28px;background:var(--surface);border-radius:6px}
        .jda-q{text-align:left}
        .jda-q strong{display:block;margin-top:.6rem;font-size:14px;color:var(--teal-ink);font-family:var(--font-display)}
        .jda-q.active{border-color:var(--orange)}
        .jdf-pnl__row{display:flex;justify-content:space-between;padding:.4rem 0;font-size:12.5px;border-bottom:1px solid var(--border)}
        .jdf-pnl__row--head{font-weight:700;color:var(--teal-ink);border-bottom:1px solid var(--border-strong)}
        .jdf-pnl__row--total{font-weight:700;font-size:15px;border-top:2px solid var(--teal);border-bottom:none;margin-top:.5rem;padding-top:.6rem}
        .jdf-decision{background:var(--surface-2);border-radius:8px;padding:.7rem;display:flex;flex-direction:column;gap:.25rem;font-size:12.5px;margin-bottom:.5rem}
        .jdf-decision strong{color:var(--teal-ink);font-size:13.5px}
        .jdf-invoice-detail{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-top:1.2rem;padding-top:1rem;border-top:1px dashed var(--border)}
        .jdf-invoice-detail .mono{font-size:10px;color:var(--muted);letter-spacing:.1em}
        .jdf-invoice-detail strong{display:block;font-family:var(--font-display);font-size:16px;color:var(--teal-ink);margin-top:.3rem}
        @media print{ .rail,.jd-topbar,.jd-palette-backdrop>.jd-palette:not(.jdf-invoice-print){display:none} }
        @media(max-width:1100px){.jdf-kpis,.jdf-grid{grid-template-columns:1fr 1fr}.jdf-balance{grid-template-columns:1fr}}
        @media(max-width:700px){.jdf-inv-row span:nth-child(n+4){display:none}.jdf-receipts{grid-template-columns:1fr 1fr}}
        .jdf-budget-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem}
        .jdf-budget-card{background:var(--surface-2);border-radius:var(--radius);padding:1.1rem;border-left:3px solid var(--green)}
        .jdf-budget-card.watch{border-left-color:var(--amber)}
        .jdf-budget-card.over{border-left-color:var(--heart)}
        .jdf-budget-card__top{display:flex;justify-content:space-between;align-items:flex-start;gap:.6rem}
        .jdf-budget-card__top strong{display:block;font-size:13.5px;color:var(--teal-ink)}
        .jdf-budget-card__top .mono{font-size:10px;color:var(--muted)}
        .jdf-budget-card__figures{display:grid;grid-template-columns:repeat(3,1fr);gap:.6rem;margin-top:.9rem}
        .jdf-budget-card__figures .mono{font-size:9px;color:var(--muted);letter-spacing:.06em}
        .jdf-budget-card__figures strong{display:block;font-family:var(--font-display);font-size:14px;color:var(--teal-ink);margin-top:.2rem}
        .jdf-budget-card__bar{height:6px;background:var(--surface-3);border-radius:3px;overflow:hidden;margin-top:.8rem}
        .jdf-budget-card__bar div{height:100%;border-radius:3px}
        .jdf-budget-card__pct{font-size:9.5px;color:var(--muted);margin-top:.4rem}
        @media(max-width:900px){.jdf-budget-grid{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
window.Finance = Finance;

/* ── Forecast Panel — recurring/fixed expense manager, 12mo projection, scenario builder ── */
function ForecastPanel(){
  const { state, actions, computeForecast } = useJDOS();
  const f = window.JDOS_DATA.finance;
  const [adjClients,setAdjClients] = useState([]); // client ids to remove
  const [addedClientValue,setAddedClientValue] = useState(0);
  const [scenarioExpenses,setScenarioExpenses] = useState([]); // {label,amount,frequency,recurring,fixed}
  const [newExp,setNewExp] = useState({label:"",amount:0,frequency:"monthly",fixed:false});
  const [scenarioName,setScenarioName] = useState("");
  const [compareId,setCompareId] = useState(null);

  const baseline = computeForecast({});
  const adjustments = {
    removeClientIds: adjClients,
    addClients: addedClientValue>0 ? [{value:addedClientValue}] : [],
    addExpenses: scenarioExpenses,
  };
  const projected = computeForecast(adjustments);
  const hasAdjustments = adjClients.length>0 || addedClientValue>0 || scenarioExpenses.length>0;

  function addScenarioExpense(){
    if(!newExp.label||!newExp.amount) return;
    setScenarioExpenses(list=>[...list,{...newExp}]);
    setNewExp({label:"",amount:0,frequency:"monthly",fixed:false});
  }

  const compareScenario = compareId ? state.forecastScenarios.find(s=>s.id===compareId) : null;
  const comparedForecast = compareScenario ? computeForecast(compareScenario.adjustments) : null;

  const maxVal = Math.max(...baseline.map(m=>m.revenue), ...projected.map(m=>m.revenue), 1);

  // AI-style narrative insight, generated from the actual computed forecast figures
  const active = hasAdjustments ? projected : baseline;
  const growth = Math.round(((active[11].revenue-active[0].revenue)/active[0].revenue)*100);
  const marginTrend = active[11].net - active[0].net;
  const insights = [];
  insights.push(growth>=0
    ? `Revenue is projected to grow ${growth}% over the next 12 months at the current trajectory${hasAdjustments?" under this scenario":""}.`
    : `Revenue is projected to decline ${Math.abs(growth)}% over 12 months${hasAdjustments?" under this scenario":""} — worth investigating before committing to new fixed costs.`);
  if(hasAdjustments){
    const deltaNet = projected[11].net - baseline[11].net;
    insights.push(deltaNet>=0
      ? `This scenario improves month-12 net position by ${fmtKES(deltaNet)} versus the unadjusted baseline.`
      : `This scenario reduces month-12 net position by ${fmtKES(Math.abs(deltaNet))} versus the unadjusted baseline — confirm the trade-off is worth it.`);
  }
  const fixedShare = f.expenseBreakdown.filter(e=>e.fixed).reduce((a,e)=>a+e.value,0) / f.expenseBreakdown.reduce((a,e)=>a+e.value,0);
  insights.push(`${Math.round(fixedShare*100)}% of tracked expenses are fixed costs — the more that share grows, the less flexibility you have if a client is lost.`);
  const riskyClients = state.clients.filter(c=>c.health!=="green");
  if(riskyClients.length>0){
    const atRiskRevenue = riskyClients.reduce((a,c)=>a+c.value,0);
    insights.push(`${riskyClients.length} client${riskyClients.length!==1?"s":""} currently flagged at-risk represent ${fmtKES(atRiskRevenue)}/mo (${Math.round(atRiskRevenue/active[0].revenue*100)}% of current MRR) — model their loss above under "Remove existing client(s)" to stress-test this forecast.`);
  }

  return (
    <div>
      <div className="card" style={{marginBottom:"1rem",borderLeft:"3px solid var(--orange)"}}>
        <span className="eyebrow eyebrow--accent">✦ AI Forecast Insights</span>
        <ul className="jdf-ai-insights">
          {insights.map((t,i)=><li key={i}>{t}</li>)}
        </ul>
      </div>

      <div className="card" style={{marginBottom:"1rem"}}>
        <span className="eyebrow">12-Month Rolling Projection</span>
        <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>Based on current recurring revenue and recurring/fixed expenses, projected forward with a mild organic-growth assumption. Adjust below to model scenarios.</p>
        <svg viewBox="0 0 600 200" style={{width:"100%",height:200,marginTop:"1rem"}}>
          {[0,.25,.5,.75,1].map((f,i)=>(
            <g key={i}>
              <line x1="10" y1={170-f*150} x2="590" y2={170-f*150} stroke="var(--border)" strokeWidth="1"/>
              <text x="0" y={170-f*150-3} fontFamily="var(--font-mono)" fontSize="7.5" fill="var(--muted)">{fmtKES(Math.round(maxVal*f))}</text>
            </g>
          ))}
          {baseline.map((m,i)=>{
            const x = (i/11)*580+10;
            const revY = 170-(m.revenue/maxVal)*150;
            const expY = 170-(m.expense/maxVal)*150;
            return (
              <g key={i}>
                {i<11 && <line x1={x} y1={revY} x2={(i+1)/11*580+10} y2={170-(baseline[i+1].revenue/maxVal)*150} stroke="var(--teal)" strokeWidth="2" opacity=".35"/>}
                {i<11 && <line x1={x} y1={expY} x2={(i+1)/11*580+10} y2={170-(baseline[i+1].expense/maxVal)*150} stroke="var(--muted-2)" strokeWidth="1.5" strokeDasharray="3 3" opacity=".5"/>}
                <circle cx={x} cy={revY} r="3" fill="var(--teal)" opacity=".5"><title>{m.label}: {fmtKES(m.revenue)} revenue</title></circle>
              </g>
            );
          })}
          {hasAdjustments && projected.map((m,i)=>{
            const x = (i/11)*580+10;
            const revY = 170-(m.revenue/maxVal)*150;
            const expY = 170-(m.expense/maxVal)*150;
            return (
              <g key={"p"+i}>
                {i<11 && <line x1={x} y1={revY} x2={(i+1)/11*580+10} y2={170-(projected[i+1].revenue/maxVal)*150} stroke="var(--orange)" strokeWidth="2.5"/>}
                {i<11 && <line x1={x} y1={expY} x2={(i+1)/11*580+10} y2={170-(projected[i+1].expense/maxVal)*150} stroke="var(--heart)" strokeWidth="1.5" strokeDasharray="3 3"/>}
                <circle cx={x} cy={revY} r="3.5" fill="var(--orange)"><title>{m.label}: {fmtKES(m.revenue)} revenue (scenario)</title></circle>
              </g>
            );
          })}
          {baseline.map((m,i)=>{
            const x = (i/11)*580+10;
            return <text key={"lbl"+i} x={x} y="192" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="8" fill="var(--muted)">{m.label}</text>;
          })}
        </svg>
        <div style={{display:"flex",gap:"1.2rem",marginTop:".5rem",fontSize:11,color:"var(--muted)"}}>
          <span><span style={{display:"inline-block",width:10,height:2,background:"var(--teal)",marginRight:4}}/>Baseline revenue</span>
          <span><span style={{display:"inline-block",width:10,height:2,background:"var(--muted-2)",marginRight:4}}/>Baseline expense</span>
          {hasAdjustments && <span><span style={{display:"inline-block",width:10,height:2,background:"var(--orange)",marginRight:4}}/>Scenario revenue</span>}
          {hasAdjustments && <span><span style={{display:"inline-block",width:10,height:2,background:"var(--heart)",marginRight:4}}/>Scenario expense</span>}
        </div>
        <div className="jdf-forecast-summary">
          <div><span className="mono">MONTH 12 REVENUE</span><strong>{fmtKES((hasAdjustments?projected:baseline)[11].revenue)}</strong></div>
          <div><span className="mono">MONTH 12 EXPENSE</span><strong>{fmtKES((hasAdjustments?projected:baseline)[11].expense)}</strong></div>
          <div><span className="mono">MONTH 12 NET</span><strong style={{color:(hasAdjustments?projected:baseline)[11].net>=0?"var(--green)":"var(--heart)"}}>{fmtKES((hasAdjustments?projected:baseline)[11].net)}</strong></div>
        </div>
      </div>

      <div className="jdf-grid" style={{gridTemplateColumns:"1fr 1fr"}}>
        <div className="card">
          <span className="eyebrow">Scenario: Add / Remove a Client</span>
          <div style={{marginTop:".8rem"}}>
            <span className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>REMOVE EXISTING CLIENT(S)</span>
            <div className="jdr-template-chips" style={{marginTop:".5rem"}}>
              {state.clients.map(c=>(
                <button key={c.id} className={"jdr-chip"+(adjClients.includes(c.id)?" on":"")}
                  onClick={()=>setAdjClients(list=>list.includes(c.id)?list.filter(x=>x!==c.id):[...list,c.id])}>{c.name}</button>
              ))}
            </div>
          </div>
          <div style={{marginTop:"1rem"}}>
            <span className="mono" style={{fontSize:10.5,color:"var(--muted)"}}>ADD HYPOTHETICAL NEW CLIENT (KES/mo)</span>
            <input type="number" style={{marginTop:".4rem",padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,width:"100%"}} value={addedClientValue||""} onChange={e=>setAddedClientValue(Number(e.target.value))}/>
          </div>
        </div>

        <div className="card">
          <span className="eyebrow">Scenario: Add an Expense</span>
          <div className="jdf-form" style={{marginTop:".8rem"}}>
            <input placeholder="Expense label" value={newExp.label} onChange={e=>setNewExp({...newExp,label:e.target.value})}/>
            <input type="number" placeholder="Amount (KES)" value={newExp.amount||""} onChange={e=>setNewExp({...newExp,amount:Number(e.target.value)})}/>
            <select value={newExp.frequency} onChange={e=>setNewExp({...newExp,frequency:e.target.value})}>
              <option value="monthly">Recurring — monthly</option>
              <option value="annual">One-off / Annual</option>
            </select>
            <label style={{display:"flex",alignItems:"center",gap:".4rem",fontSize:12.5,color:"var(--teal-ink)"}}>
              <input type="checkbox" checked={newExp.fixed} onChange={e=>setNewExp({...newExp,fixed:e.target.checked})}/> Fixed cost
            </label>
            <button className="btn btn--primary btn--sm" onClick={addScenarioExpense} disabled={!newExp.label||!newExp.amount}>+ Add to scenario</button>
          </div>
          <div className="jdf-ledger-list">
            {scenarioExpenses.map((e,i)=>(
              <div key={i} className="jdf-ledger-row">
                <span>{e.label} {e.fixed?"(fixed)":""}</span>
                <span className="mono">{fmtKES(e.amount)}</span>
                <span className="pill pill--gray">{e.frequency==="monthly"?"Monthly":"One-off"}</span>
                <button className="jdc-iconbtn" onClick={()=>setScenarioExpenses(list=>list.filter((_,j)=>j!==i))}>✕</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{marginTop:"1rem"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:".6rem"}}>
          <span className="eyebrow">Save &amp; Compare Named Scenarios</span>
          <div style={{display:"flex",gap:".5rem"}}>
            <input placeholder="Scenario name e.g. Hire 2 editors" value={scenarioName} onChange={e=>setScenarioName(e.target.value)} style={{padding:".5rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5}}/>
            <button className="btn btn--primary btn--sm" disabled={!scenarioName||!hasAdjustments} onClick={()=>{actions.saveForecastScenario({name:scenarioName,adjustments});setScenarioName("");}}>Save scenario</button>
          </div>
        </div>
        <div className="jdr-template-chips" style={{marginTop:"1rem"}}>
          {state.forecastScenarios.map(s=>(
            <button key={s.id} className={"jdr-chip"+(compareId===s.id?" on":"")} onClick={()=>setCompareId(compareId===s.id?null:s.id)}>{s.name}</button>
          ))}
          {state.forecastScenarios.length===0 && <span style={{color:"var(--muted)",fontSize:12}}>No saved scenarios yet.</span>}
        </div>
        {comparedForecast && (
          <div className="jdf-scenario-result" style={{marginTop:"1rem"}}>
            <div><span className="mono">"{compareScenario.name}" · MONTH 12 REVENUE</span><strong>{fmtKES(comparedForecast[11].revenue)}</strong></div>
            <div><span className="mono">MONTH 12 EXPENSE</span><strong>{fmtKES(comparedForecast[11].expense)}</strong></div>
            <div><span className="mono">MONTH 12 NET</span><strong style={{color:comparedForecast[11].net>=0?"var(--green)":"var(--heart)"}}>{fmtKES(comparedForecast[11].net)}</strong></div>
          </div>
        )}
      </div>

      <style>{`
        .jdf-forecast-summary{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-top:1rem;padding-top:1rem;border-top:1px dashed var(--border)}
        .jdf-forecast-summary .mono{font-size:9.5px;color:var(--muted);letter-spacing:.08em}
        .jdf-forecast-summary strong{display:block;font-family:var(--font-display);font-size:18px;color:var(--teal-ink);margin-top:.3rem}
        .jdf-ai-insights{list-style:none;margin-top:.8rem;display:flex;flex-direction:column;gap:.6rem}
        .jdf-ai-insights li{font-size:13px;color:var(--teal-ink);line-height:1.5;padding-left:1.2rem;position:relative}
        .jdf-ai-insights li::before{content:"✦";position:absolute;left:0;color:var(--orange);font-size:11px;top:2px}
      `}</style>
    </div>
  );
}
window.ForecastPanel = ForecastPanel;

/* ── Targets & Settings — FY revenue target, wage band, expense assumptions used across Forecasting & Dashboard ── */
function TargetsPanel(){
  const { actions } = useJDOS();
  const f = window.JDOS_DATA.finance;
  const [form,setForm] = useState({
    annualRevenueTarget: f.annualRevenueTarget,
    wageBillMin: f.wageBillTarget[0],
    wageBillMax: f.wageBillTarget[1],
    growthAssumption: 0.5, // % monthly organic growth used in forecast
  });
  const [saved,setSaved] = useState(false);

  function save(){
    f.annualRevenueTarget = form.annualRevenueTarget;
    f.wageBillTarget = [form.wageBillMin, form.wageBillMax];
    f.growthAssumption = form.growthAssumption;
    setSaved(true);
    setTimeout(()=>setSaved(false),2000);
  }

  return (
    <div className="card">
      <span className="eyebrow">FY Targets & Modelling Assumptions</span>
      <p style={{color:"var(--muted)",fontSize:12.5,marginTop:".4rem"}}>These figures drive the Director dashboard's goal-progress bar and the 12-month forecast's growth assumption.</p>
      <div className="jdc-form-grid" style={{marginTop:"1rem"}}>
        <label>Annual Revenue Target (KES)
          <input type="number" value={form.annualRevenueTarget} onChange={e=>setForm({...form,annualRevenueTarget:Number(e.target.value)})}/>
        </label>
        <label>Monthly Growth Assumption (%)
          <input type="number" step="0.1" value={form.growthAssumption} onChange={e=>setForm({...form,growthAssumption:Number(e.target.value)})}/>
        </label>
        <label>Wage Bill Target — Min (%)
          <input type="number" value={form.wageBillMin} onChange={e=>setForm({...form,wageBillMin:Number(e.target.value)})}/>
        </label>
        <label>Wage Bill Target — Max (%)
          <input type="number" value={form.wageBillMax} onChange={e=>setForm({...form,wageBillMax:Number(e.target.value)})}/>
        </label>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:".8rem",marginTop:"1.2rem"}}>
        <button className="btn btn--primary btn--sm" onClick={save}>Save targets</button>
        {saved && <span className="mono" style={{color:"var(--green)",fontSize:11}}>✓ Saved</span>}
      </div>
      <p style={{color:"var(--muted)",fontSize:11,marginTop:"1rem"}}>Note: these apply for the current session. For values to persist across reloads by default, they'll need to be set in the underlying data source.</p>
    </div>
  );
}
window.TargetsPanel = TargetsPanel;

/* ── Reimbursements embedded in Finance — full submit+review panel, single source of truth ── */
function FinanceReimbursementsTab(){
  return <window.ReimbursementsPanel embedded/>;
}

/* ── Chart of Accounts — full CRUD ── */
function ChartOfAccountsTab({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const groups = {};
  state.chartOfAccounts.forEach(a=>{ (groups[a.type]=groups[a.type]||[]).push(a); });
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Chart of Accounts</span>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({code:"",name:"",type:"Expense"})}>+ Add account</button>}
      </div>
      {["Asset","Liability","Equity","Revenue","Expense"].map(type=>(
        (groups[type]||[]).length>0 && (
        <div key={type} style={{marginTop:"1rem"}}>
          <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".08em"}}>{type.toUpperCase()}</span>
          <div className="jdt-table" style={{marginTop:".5rem"}}>
            {groups[type].map(a=>(
              <div key={a.id} className="jdt-row" style={{gridTemplateColumns:"80px 1fr .6fr"}}>
                <span className="mono">{a.code}</span><span>{a.name}</span>
                {canEdit && <span style={{gap:".3rem"}}>
                  <button className="jdc-iconbtn" onClick={()=>setEditing({...a})}>✎</button>
                  <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete account?")) actions.deleteAccount(a.id); }}>✕</button>
                </span>}
              </div>
            ))}
          </div>
        </div>
        )
      ))}
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit account":"New account"}</span>
              <div className="jdc-form-grid">
                <label>Code<input value={editing.code} onChange={e=>setEditing({...editing,code:e.target.value})}/></label>
                <label>Name<input value={editing.name} onChange={e=>setEditing({...editing,name:e.target.value})}/></label>
                <label>Type<select value={editing.type} onChange={e=>setEditing({...editing,type:e.target.value})}><option>Asset</option><option>Liability</option><option>Equity</option><option>Revenue</option><option>Expense</option></select></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.code||!editing.name} onClick={()=>{ editing.id?actions.updateAccount(editing.id,editing):actions.addAccount(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Journal — double-entry ledger ── */
function JournalTab({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const accName = (code)=>state.chartOfAccounts.find(a=>a.code===code)?.name||code;
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Journal Entries (Double-Entry)</span>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({date:new Date().toISOString().slice(0,10),memo:"",debitAccount:"1000",creditAccount:"4000",amount:0})}>+ Post entry</button>}
      </div>
      <div className="jdt-table" style={{marginTop:"1rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 2fr 1.2fr 1.2fr 1fr .7fr"}}><span>Date</span><span>Memo</span><span>Debit</span><span>Credit</span><span>Amount</span><span>Actions</span></div>
        {state.journalEntries.slice().reverse().map(j=>(
          <div key={j.id} className="jdt-row" style={{gridTemplateColumns:"1fr 2fr 1.2fr 1.2fr 1fr .7fr"}}>
            <span className="mono">{j.date}</span><span>{j.memo}</span>
            <span className="mono" style={{color:"var(--teal)"}}>{j.debitAccount} {accName(j.debitAccount)}</span>
            <span className="mono" style={{color:"var(--orange)"}}>{j.creditAccount} {accName(j.creditAccount)}</span>
            <span className="mono">{fmtKES(j.amount)}</span>
            {canEdit && <span style={{gap:".3rem"}}><button className="jdc-iconbtn" onClick={()=>setEditing({...j})}>✎</button><button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete journal entry?")) actions.deleteJournalEntry(j.id); }}>✕</button></span>}
          </div>
        ))}
        {state.journalEntries.length===0 && <div className="jd-empty-state">No journal entries yet.</div>}
      </div>
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit journal entry":"Post journal entry"}</span>
              <div className="jdc-form-grid">
                <label>Date<input type="date" value={editing.date} onChange={e=>setEditing({...editing,date:e.target.value})}/></label>
                <label>Amount<input type="number" value={editing.amount} onChange={e=>setEditing({...editing,amount:Number(e.target.value)})}/></label>
                <label>Debit account<select value={editing.debitAccount} onChange={e=>setEditing({...editing,debitAccount:e.target.value})}>{state.chartOfAccounts.map(a=><option key={a.id} value={a.code}>{a.code} — {a.name}</option>)}</select></label>
                <label>Credit account<select value={editing.creditAccount} onChange={e=>setEditing({...editing,creditAccount:e.target.value})}>{state.chartOfAccounts.map(a=><option key={a.id} value={a.code}>{a.code} — {a.name}</option>)}</select></label>
                <label style={{gridColumn:"1/-1"}}>Memo<input value={editing.memo} onChange={e=>setEditing({...editing,memo:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.memo||!editing.amount} onClick={()=>{ editing.id?actions.updateJournalEntry(editing.id,editing):actions.addJournalEntry(editing); setEditing(null); }}>{editing.id?"Save":"Post"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── AR/AP Aging ── */
function AgingTab(){
  const { state } = useJDOS();
  const today = new Date();
  function bucket(inv){
    const days = Math.round((today-new Date(inv.dueDate||inv.date))/(1000*60*60*24));
    if(inv.status==="Paid") return null;
    if(days<=0) return "Current";
    if(days<=30) return "1-30 days";
    if(days<=60) return "31-60 days";
    return "60+ days";
  }
  const buckets = {"Current":[],"1-30 days":[],"31-60 days":[],"60+ days":[]};
  state.invoices.forEach(i=>{ const b=bucket(i); if(b) buckets[b].push(i); });
  return (
    <div className="card">
      <span className="eyebrow">Accounts Receivable Aging</span>
      <div className="jdf-grid" style={{gridTemplateColumns:"repeat(4,1fr)",marginTop:"1rem"}}>
        {Object.entries(buckets).map(([label,invs])=>(
          <div key={label} className="jdf-budget-card" style={{borderLeftColor:label==="60+ days"?"var(--heart)":label==="31-60 days"?"var(--amber)":"var(--green)"}}>
            <span className="mono">{label.toUpperCase()}</span>
            <div style={{fontFamily:"var(--font-display)",fontSize:20,color:"var(--teal-ink)",marginTop:".4rem"}}>{fmtKES(invs.reduce((a,i)=>a+i.amount,0))}</div>
            <div style={{fontSize:11,color:"var(--muted)",marginTop:".3rem"}}>{invs.length} invoice{invs.length!==1?"s":""}</div>
            {invs.map(i=><div key={i.invoiceNumber} style={{fontSize:11,color:"var(--teal-ink)",marginTop:".3rem"}}>{i.client}</div>)}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Bank Reconciliation ── */
function BankReconTab({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  const unreconciled = state.bankTransactions.filter(b=>!b.reconciled).length;
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Bank Reconciliation — {unreconciled} unreconciled</span>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({date:new Date().toISOString().slice(0,10),description:"",amount:0})}>+ Add transaction</button>}
      </div>
      <div className="jdt-table" style={{marginTop:"1rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 2fr 1fr .8fr .7fr"}}><span>Date</span><span>Description</span><span>Amount</span><span>Status</span><span>Actions</span></div>
        {state.bankTransactions.map(b=>(
          <div key={b.id} className="jdt-row" style={{gridTemplateColumns:"1fr 2fr 1fr .8fr .7fr"}}>
            <span className="mono">{b.date}</span><span>{b.description}</span>
            <span className="mono" style={{color:b.amount<0?"var(--heart)":"var(--green)"}}>{fmtKES(b.amount)}</span>
            <span><button className={"pill "+(b.reconciled?"pill--green":"pill--amber")} onClick={()=>actions.toggleReconciled(b.id)}>{b.reconciled?"Reconciled":"Pending"}</button></span>
            {canEdit && <span style={{gap:".3rem"}}><button className="jdc-iconbtn" onClick={()=>setEditing({...b})}>✎</button><button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete transaction?")) actions.deleteBankTransaction(b.id); }}>✕</button></span>}
          </div>
        ))}
      </div>
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit transaction":"New bank transaction"}</span>
              <div className="jdc-form-grid">
                <label>Date<input type="date" value={editing.date} onChange={e=>setEditing({...editing,date:e.target.value})}/></label>
                <label>Amount (+ in / - out)<input type="number" value={editing.amount} onChange={e=>setEditing({...editing,amount:Number(e.target.value)})}/></label>
                <label style={{gridColumn:"1/-1"}}>Description<input value={editing.description} onChange={e=>setEditing({...editing,description:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.description} onClick={()=>{ editing.id?actions.updateBankTransaction(editing.id,editing):actions.addBankTransaction(editing); setEditing(null); }}>{editing.id?"Save":"Add"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Recurring Invoices ── */
function RecurringInvoicesTab({ canEdit }){
  const { state, actions } = useJDOS();
  const [editing,setEditing] = useState(null);
  return (
    <div className="card">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="eyebrow">Recurring Invoice Templates</span>
        {canEdit && <button className="btn btn--primary btn--sm" onClick={()=>setEditing({client:"",amount:0,dayOfMonth:1})}>+ New template</button>}
      </div>
      <div className="jdt-table" style={{marginTop:"1rem"}}>
        <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.3fr 1fr .8fr 1fr .9fr"}}><span>Client</span><span>Amount</span><span>Day of Month</span><span>Last Generated</span><span>Actions</span></div>
        {state.recurringInvoiceTemplates.map(t=>(
          <div key={t.id} className="jdt-row" style={{gridTemplateColumns:"1.3fr 1fr .8fr 1fr .9fr"}}>
            <span>{t.client}</span><span className="mono">{fmtKES(t.amount)}</span><span className="mono">{t.dayOfMonth}</span><span className="mono">{t.lastGenerated}</span>
            {canEdit && <span style={{gap:".3rem"}}>
              <button className="jdc-iconbtn" onClick={()=>setEditing({...t})}>✎</button>
              <button className="btn btn--ghost btn--sm" onClick={()=>actions.generateFromTemplate(t.id)}>Generate now</button>
              <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete template?")) actions.deleteRecurringTemplate(t.id); }}>✕</button>
            </span>}
          </div>
        ))}
      </div>
      {editing && (
        <div className="jd-palette-backdrop" onClick={()=>setEditing(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">{editing.id?"Edit template":"New recurring template"}</span>
              <div className="jdc-form-grid">
                <label>Client<input value={editing.client} onChange={e=>setEditing({...editing,client:e.target.value})}/></label>
                <label>Amount<input type="number" value={editing.amount} onChange={e=>setEditing({...editing,amount:Number(e.target.value)})}/></label>
                <label>Day of month<input type="number" min="1" max="28" value={editing.dayOfMonth} onChange={e=>setEditing({...editing,dayOfMonth:Number(e.target.value)})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!editing.client} onClick={()=>{ editing.id?actions.updateRecurringTemplate(editing.id,editing):actions.addRecurringTemplate(editing); setEditing(null); }}>{editing.id?"Save":"Create"}</button>
                <button className="btn btn--ghost" onClick={()=>setEditing(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Kenyan Payroll — per-employee breakdown + fully editable tax settings ── */
function PayrollCalculatorTab(){
  const { state, actions, computePayrollCost, role } = useJDOS();
  const [gross,setGross] = useState(80000);
  const [type,setType] = useState("Contractor");
  const [viewingEmp,setViewingEmp] = useState(null);
  const [subtab,setSubtab] = useState("employees");
  const [newBand,setNewBand] = useState({upTo:0,rate:0.1});
  const [toast,setToast] = useState("");
  const [addingEmp,setAddingEmp] = useState(null);
  const result = computePayrollCost(gross,type);
  const m = state.payrollTaxModel;
  const canEditSettings = role.canManageAdmin;

  function flash(msg){ setToast(msg); setTimeout(()=>setToast(""),2500); }
  function generateAndConfirm(e){ actions.generatePayslipFromPayroll(e.id,new Date().toISOString().slice(0,7)); flash(`Payslip generated for ${e.name} — see Team → Payslips or your history below.`); }
  function saveNewEmp(){
    actions.addEmployee({...addingEmp});
    setAddingEmp(null); flash(`${addingEmp.name} added to payroll.`);
  }

  return (
    <div>
      <div className="jdr-tabs">
        <button className={subtab==="employees"?"on":""} onClick={()=>setSubtab("employees")}>Per-Employee Payroll</button>
        <button className={subtab==="calc"?"on":""} onClick={()=>setSubtab("calc")}>Quick Calculator</button>
        {canEditSettings && <button className={subtab==="settings"?"on":""} onClick={()=>setSubtab("settings")}>Tax Settings</button>}
      </div>

      {subtab==="employees" && (
        <div className="card">
          {toast && <div className="jdp-toast">✓ {toast}</div>}
          <div className="jdp-statutory">
            {["PAYE","NSSF","SHA"].map(k=>{
              const day = state.statutoryDueDates[k.toLowerCase()+"Day"];
              const today = new Date().getDate();
              const daysLeft = day-today;
              return <div key={k} className="jdp-statutory__chip"><span className="mono">{k} due</span><strong className={daysLeft<=3?"soon":""}>{day===today?"Today":daysLeft>0?`in ${daysLeft}d`:"Overdue"}</strong></div>;
            })}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span className="eyebrow">Payment Details — Every Employee, Live From Current Tax Settings</span>
            <button className="btn btn--primary btn--sm" onClick={()=>setAddingEmp({name:"",role:"",department:"Operations",contractType:"Full-time",grossMonthly:0,startDate:new Date().toISOString().slice(0,10)})}>+ Add to payroll</button>
          </div>
          <div className="jdt-table" style={{marginTop:"1rem"}}>
            <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr .9fr 1fr 1fr 1fr .9fr"}}><span>Employee</span><span>Type</span><span>Gross</span><span>Deductions</span><span>Net / Employer Cost</span><span>Actions</span></div>
            {state.employees.map(e=>{
              const loanTotal = (e.loanDeductions||[]).reduce((a,l)=>a+l.amount,0);
              const r = computePayrollCost(e.grossMonthly||0, e.contractType, loanTotal);
              const netOrCost = e.contractType==="Contractor" ? r.netToContractor : r.netPay;
              return (
                <div key={e.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr .9fr 1fr 1fr 1fr .9fr"}}>
                  <span><Avatar name={e.name} size="sm"/>&nbsp;{e.name} {e.contractType!=="Contractor" && <span className={"pill "+(e.shaStatus==="Registered"?"pill--green":"pill--amber")} style={{marginLeft:".3rem",fontSize:9}}>{e.shaStatus}</span>}</span>
                  <span><span className="pill pill--gray">{e.contractType}</span></span>
                  <span className="mono">{fmtKES(e.grossMonthly||0)}</span>
                  <span className="mono" style={{color:"var(--heart)"}}>{fmtKES((e.grossMonthly||0)-netOrCost)}</span>
                  <span className="mono" style={{fontWeight:700}}>{fmtKES(netOrCost)}</span>
                  <span style={{gap:".3rem"}}>
                    <button className="btn btn--ghost btn--sm" onClick={()=>setViewingEmp(e)}>View</button>
                    <button className="btn btn--ghost btn--sm" onClick={()=>generateAndConfirm(e)}>Generate payslip</button>
                    <button className="jdc-iconbtn" title="Remove from payroll" onClick={()=>{ if(confirm(`Remove ${e.name} from payroll/employees?`)) actions.deleteEmployee(e.id); }}>✕</button>
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{marginTop:"1rem",display:"flex",justifyContent:"space-between",padding:"1rem",background:"var(--surface-2)",borderRadius:8}}>
            <span className="mono" style={{fontSize:11,color:"var(--muted)"}}>TOTAL MONTHLY EMPLOYER COST (ALL STAFF)</span>
            <strong style={{fontFamily:"var(--font-display)",fontSize:18,color:"var(--teal-ink)"}}>{fmtKES(state.employees.reduce((a,e)=>a+computePayrollCost(e.grossMonthly||0,e.contractType,(e.loanDeductions||[]).reduce((x,l)=>x+l.amount,0)).employerCost,0))}</strong>
          </div>

          <div style={{marginTop:"1.4rem"}}>
            <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".08em"}}>RECENT PAYSLIPS GENERATED FROM THIS MODULE</span>
            <div className="jdt-table" style={{marginTop:".6rem"}}>
              <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1.2fr 1fr 1fr 1fr .8fr .8fr"}}><span>Employee</span><span>Month</span><span>Gross</span><span>Net</span><span>Status</span><span>Actions</span></div>
              {state.payslipLog.slice().reverse().slice(0,8).map(p=>(
                <div key={p.id} className="jdt-row" style={{gridTemplateColumns:"1.2fr 1fr 1fr 1fr .8fr .8fr"}}>
                  <span>{p.employee}</span><span className="mono">{p.month}</span><span className="mono">{fmtKES(p.gross)}</span><span className="mono">{fmtKES(p.net)}</span>
                  <span><button className={"pill "+(p.status==="Paid"?"pill--green":"pill--amber")} onClick={()=>actions.updatePayslip(p.id,{status:p.status==="Paid"?"Pending":"Paid"})}>{p.status}</button></span>
                  <span style={{gap:".3rem"}}>
                    <button className="jdc-iconbtn" title="Download payslip" onClick={()=>downloadPayslip(p, state.employees.find(e=>e.name===p.employee))}>⬇</button>
                    <button className="jdc-iconbtn" onClick={()=>{ if(confirm("Delete payslip?")) actions.deletePayslip(p.id); }}>✕</button>
                  </span>
                </div>
              ))}
              {state.payslipLog.length===0 && <div className="jd-empty-state">No payslips generated yet.</div>}
            </div>
          </div>
        </div>
      )}

      {addingEmp && (
        <div className="jd-palette-backdrop" onClick={()=>setAddingEmp(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem"}}>
              <span className="eyebrow">Add person to payroll</span>
              <div className="jdc-form-grid">
                <label>Name<input value={addingEmp.name} onChange={e=>setAddingEmp({...addingEmp,name:e.target.value})}/></label>
                <label>Role/title<input value={addingEmp.role} onChange={e=>setAddingEmp({...addingEmp,role:e.target.value})}/></label>
                <label>Department<input value={addingEmp.department} onChange={e=>setAddingEmp({...addingEmp,department:e.target.value})}/></label>
                <label>Contract type<select value={addingEmp.contractType} onChange={e=>setAddingEmp({...addingEmp,contractType:e.target.value})}><option>Full-time</option><option>Contractor</option></select></label>
                <label>Gross monthly (KES)<input type="number" value={addingEmp.grossMonthly} onChange={e=>setAddingEmp({...addingEmp,grossMonthly:Number(e.target.value)})}/></label>
                <label>Start date<input type="date" value={addingEmp.startDate} onChange={e=>setAddingEmp({...addingEmp,startDate:e.target.value})}/></label>
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1.2rem"}}>
                <button className="btn btn--primary" disabled={!addingEmp.name||!addingEmp.role} onClick={saveNewEmp}>Add to payroll</button>
                <button className="btn btn--ghost" onClick={()=>setAddingEmp(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {subtab==="calc" && (
        <div className="card">
          <span className="eyebrow">Quick Calculator — Contractor (WHT) vs Permanent Employee (PAYE/NSSF/SHA/Housing Levy)</span>
          <div style={{display:"flex",gap:"1rem",marginTop:"1rem",flexWrap:"wrap"}}>
            <label style={{display:"flex",flexDirection:"column",gap:".3rem",fontSize:11.5,color:"var(--muted)",fontFamily:"var(--font-mono)"}}>
              Gross monthly amount (KES)
              <input type="number" value={gross} onChange={e=>setGross(Number(e.target.value))} style={{padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13,width:200}}/>
            </label>
            <label style={{display:"flex",flexDirection:"column",gap:".3rem",fontSize:11.5,color:"var(--muted)",fontFamily:"var(--font-mono)"}}>
              Engagement type
              <select value={type} onChange={e=>setType(e.target.value)} style={{padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13}}>
                <option>Contractor</option><option>Full-time</option>
              </select>
            </label>
          </div>
          <div style={{marginTop:"1.2rem",display:"flex",flexDirection:"column",gap:".4rem"}}>
            {result.breakdown.map((b,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",padding:".5rem .7rem",background:b.label.startsWith("=")||b.label.startsWith("Net")?"var(--surface-2)":"transparent",borderRadius:6,fontSize:13,fontWeight:b.label.startsWith("=")?700:400}}>
                <span style={{color:"var(--teal-ink)"}}>{b.label}</span>
                <span className="mono" style={{color:b.amount<0?"var(--heart)":"var(--teal-ink)"}}>{fmtKES(Math.abs(b.amount))}{b.amount<0?" (deduction)":""}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subtab==="settings" && canEditSettings && (
        <div className="card">
          <span className="eyebrow">Payroll Tax Settings — fully editable, nothing hardcoded</span>
          <p style={{color:"var(--muted)",fontSize:12,marginTop:".4rem"}}>Update these the moment KRA/NSSF/SHA rates change — every payroll figure across the app recalculates instantly.</p>
          <div className="jdc-form-grid" style={{marginTop:"1rem"}}>
            <label>Contractor WHT rate (%)<input type="number" step="0.1" value={m.whtContractorRate*100} onChange={e=>actions.updatePayrollTaxModel({whtContractorRate:Number(e.target.value)/100})}/></label>
            <label>NSSF employee rate (%)<input type="number" step="0.1" value={m.nssfTierRate*100} onChange={e=>actions.updatePayrollTaxModel({nssfTierRate:Number(e.target.value)/100})}/></label>
            <label>NSSF pensionable cap (KES)<input type="number" value={m.nssfCap} onChange={e=>actions.updatePayrollTaxModel({nssfCap:Number(e.target.value)})}/></label>
            <label>SHA rate (%)<input type="number" step="0.01" value={m.shaRate*100} onChange={e=>actions.updatePayrollTaxModel({shaRate:Number(e.target.value)/100})}/></label>
            <label>SHA minimum (KES)<input type="number" value={m.shaMin} onChange={e=>actions.updatePayrollTaxModel({shaMin:Number(e.target.value)})}/></label>
            <label>Housing Levy rate (%)<input type="number" step="0.1" value={m.housingLevyRate*100} onChange={e=>actions.updatePayrollTaxModel({housingLevyRate:Number(e.target.value)/100})}/></label>
          </div>

          <div style={{marginTop:"1.4rem"}}>
            <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".08em"}}>STATUTORY REMITTANCE DUE DATES (DAY OF MONTH)</span>
            <div className="jdc-form-grid" style={{marginTop:".6rem"}}>
              <label>PAYE due day<input type="number" min="1" max="28" value={state.statutoryDueDates.payeDay} onChange={e=>actions.updateStatutoryDueDates({payeDay:Number(e.target.value)})}/></label>
              <label>NSSF due day<input type="number" min="1" max="28" value={state.statutoryDueDates.nssfDay} onChange={e=>actions.updateStatutoryDueDates({nssfDay:Number(e.target.value)})}/></label>
              <label>SHA due day<input type="number" min="1" max="28" value={state.statutoryDueDates.shaDay} onChange={e=>actions.updateStatutoryDueDates({shaDay:Number(e.target.value)})}/></label>
            </div>
          </div>

          <div style={{marginTop:"1.4rem"}}>
            <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".08em"}}>PAYE BANDS (MONTHLY, CUMULATIVE)</span>
            <div className="jdt-table" style={{marginTop:".6rem"}}>
              <div className="jdt-row jdt-row--head" style={{gridTemplateColumns:"1fr 1fr .6fr"}}><span>Up To (KES)</span><span>Rate (%)</span><span>Actions</span></div>
              {m.paye.map((b,i)=>(
                <div key={i} className="jdt-row" style={{gridTemplateColumns:"1fr 1fr .6fr"}}>
                  <span><input type="number" value={b.upTo===Infinity?"":b.upTo} placeholder={b.upTo===Infinity?"∞ (top band)":""} onChange={e=>actions.updatePayeBand(i,{upTo:Number(e.target.value)})} style={{width:"90%",padding:".3rem .5rem",border:"1px solid var(--border)",borderRadius:6}}/></span>
                  <span><input type="number" step="0.1" value={b.rate*100} onChange={e=>actions.updatePayeBand(i,{rate:Number(e.target.value)/100})} style={{width:70,padding:".3rem .5rem",border:"1px solid var(--border)",borderRadius:6}}/></span>
                  <span><button className="jdc-iconbtn" onClick={()=>actions.removePayeBand(i)}>✕</button></span>
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:".4rem",marginTop:".6rem"}}>
              <input type="number" placeholder="Up to (KES)" value={newBand.upTo||""} onChange={e=>setNewBand({...newBand,upTo:Number(e.target.value)})} style={{width:140,padding:".4rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
              <input type="number" step="0.1" placeholder="Rate %" value={newBand.rate*100} onChange={e=>setNewBand({...newBand,rate:Number(e.target.value)/100})} style={{width:100,padding:".4rem .5rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
              <button className="btn btn--ghost btn--sm" onClick={()=>{actions.addPayeBand(newBand);setNewBand({upTo:0,rate:0.1});}}>+ Add band</button>
            </div>
          </div>
        </div>
      )}

      {viewingEmp && (
        <div className="jd-palette-backdrop" onClick={()=>setViewingEmp(null)}>
          <div className="jd-palette jdc-modal" onClick={e=>e.stopPropagation()}>
            <div style={{padding:"1.5rem",maxHeight:"85vh",overflowY:"auto"}}>
              <span className="eyebrow">{viewingEmp.name} — Payment Detail</span>
              <label style={{display:"block",marginTop:".8rem",fontSize:11.5,color:"var(--muted)",fontFamily:"var(--font-mono)"}}>
                Gross monthly (KES)
                <input type="number" value={viewingEmp.grossMonthly||0} onChange={e=>{ const v=Number(e.target.value); setViewingEmp({...viewingEmp,grossMonthly:v}); actions.setEmployeeGross(viewingEmp.id,v); }}
                  style={{display:"block",marginTop:".3rem",padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13,width:200}}/>
              </label>
              {viewingEmp.contractType!=="Contractor" && (
                <label style={{display:"block",marginTop:".8rem",fontSize:11.5,color:"var(--muted)",fontFamily:"var(--font-mono)"}}>
                  SHA registration status
                  <select value={viewingEmp.shaStatus||"Registered"} onChange={e=>{ setViewingEmp({...viewingEmp,shaStatus:e.target.value}); actions.setEmployeeShaStatus(viewingEmp.id,e.target.value); }}
                    style={{display:"block",marginTop:".3rem",padding:".55rem .7rem",border:"1px solid var(--border)",borderRadius:6,fontSize:13,width:200}}>
                    <option>Registered</option><option>Pending</option>
                  </select>
                </label>
              )}
              <div style={{marginTop:"1rem"}}>
                <span className="mono" style={{fontSize:10,color:"var(--orange)",letterSpacing:".08em"}}>LOAN / ADVANCE DEDUCTIONS</span>
                <div style={{display:"flex",flexDirection:"column",gap:".3rem",marginTop:".4rem"}}>
                  {(viewingEmp.loanDeductions||[]).map(l=>(
                    <div key={l.id} style={{display:"flex",justifyContent:"space-between",fontSize:12.5,color:"var(--teal-ink)"}}>
                      <span>{l.label} — {fmtKES(l.amount)}/mo</span>
                      <button className="jdc-iconbtn" onClick={()=>actions.removeLoanDeduction(viewingEmp.id,l.id)}>✕</button>
                    </div>
                  ))}
                  {(viewingEmp.loanDeductions||[]).length===0 && <span style={{fontSize:12,color:"var(--muted)"}}>None active.</span>}
                </div>
                <LoanAddRow empId={viewingEmp.id}/>
              </div>
              <div style={{marginTop:"1rem",display:"flex",flexDirection:"column",gap:".4rem"}}>
                {computePayrollCost(viewingEmp.grossMonthly||0,viewingEmp.contractType,(viewingEmp.loanDeductions||[]).reduce((a,l)=>a+l.amount,0)).breakdown.map((b,i)=>(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",padding:".5rem .7rem",background:b.label.startsWith("=")||b.label.startsWith("Net")?"var(--surface-2)":"transparent",borderRadius:6,fontSize:13,fontWeight:b.label.startsWith("=")?700:400}}>
                    <span style={{color:"var(--teal-ink)"}}>{b.label}</span>
                    <span className="mono" style={{color:b.amount<0?"var(--heart)":"var(--teal-ink)"}}>{fmtKES(Math.abs(b.amount))}</span>
                  </div>
                ))}
              </div>
              <div style={{display:"flex",gap:".5rem",marginTop:"1rem"}}>
                <button className="btn btn--ghost btn--sm" onClick={()=>exportP9(viewingEmp,state.payslipLog)}>Export P9 (annual)</button>
                <button className="btn btn--ghost btn--sm" onClick={()=>setViewingEmp(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <p style={{color:"var(--muted)",fontSize:11,marginTop:"1rem"}}>Simplified model for planning purposes — verify exact bands with KRA/NSSF/SHA before running real payroll.</p>
    </div>
  );
}

function LoanAddRow({ empId }){
  const { actions } = useJDOS();
  const [label,setLabel] = useState(""); const [amount,setAmount] = useState(0);
  return (
    <div style={{display:"flex",gap:".4rem",marginTop:".5rem"}}>
      <input placeholder="e.g. Salary advance" value={label} onChange={e=>setLabel(e.target.value)} style={{flex:1,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
      <input type="number" placeholder="KES/mo" value={amount||""} onChange={e=>setAmount(Number(e.target.value))} style={{width:100,padding:".4rem .6rem",border:"1px solid var(--border)",borderRadius:6,fontSize:12}}/>
      <button className="btn btn--ghost btn--sm" disabled={!label.trim()||!amount} onClick={()=>{actions.addLoanDeduction(empId,{label:label.trim(),amount});setLabel("");setAmount(0);}}>+ Add</button>
    </div>
  );
}
function downloadPayslip(p, emp, breakdown){
  const lines = [
    `JAMEELA DIGITAL — PAYSLIP`,
    `Employee: ${p.employee}`,
    emp?.kraPin ? `KRA PIN: ${emp.kraPin}` : "",
    `Pay period: ${p.month}`,
    `Status: ${p.status}`,
    ``,
    ...(breakdown ? breakdown.map(b=>`${b.label.padEnd(32," ")} ${fmtKES(Math.abs(b.amount))}${b.amount<0?" (deduction)":""}`) : [`Gross: ${fmtKES(p.gross)}`,`Deductions: ${fmtKES(p.deductions)}`,`Net pay: ${fmtKES(p.net)}`]),
    ``,
    `Generated ${new Date().toLocaleString()} · Simplified figures for internal record — not a statutory document.`,
  ].filter(Boolean);
  const blob = new Blob([lines.join("\n")],{type:"text/plain"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Payslip-${p.employee.replace(/\s+/g,"_")}-${p.month}.txt`; a.click();
}
function exportP9(emp, payslipLog){
  const year = new Date().getFullYear();
  const rows = payslipLog.filter(p=>p.employee===emp.name && p.month.startsWith(String(year)));
  const totalGross = rows.reduce((a,r)=>a+r.gross,0);
  const totalDeductions = rows.reduce((a,r)=>a+r.deductions,0);
  const csv = ["Month,Gross,Deductions,Net", ...rows.map(r=>`${r.month},${r.gross},${r.deductions},${r.net}`), `TOTAL,${totalGross},${totalDeductions},${totalGross-totalDeductions}`].join("\n");
  const blob = new Blob([`P9 Annual Tax Deduction Card — ${emp.name} — KRA PIN ${emp.kraPin||"N/A"} — ${year}\n\n${csv}`],{type:"text/csv"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `P9-${emp.name.replace(/\s+/g,"_")}-${year}.csv`; a.click();
}
const FINANCE_SECTIONS = [
  {key:"overview", label:"Overview", tabs:[["overview","Overview"]]},
  {key:"money", label:"Money In & Out", tabs:[["ledger","Ledger"],["invoices","Invoices"],["recurring","Recurring Invoices"],["receipts","Receipts"]]},
  {key:"statements", label:"Statements", tabs:[["pnl","P&L"],["balance","Balance Sheet"],["aging","AR/AP Aging"]]},
  {key:"planning", label:"Budgets & Decisions", tabs:[["budgets","Budget vs Actual"],["decisions","Decisions"]]},
  {key:"accounting", label:"Accounting", tabs:[["coa","Chart of Accounts"],["journal","Journal"],["bank","Bank Reconciliation"]]},
  {key:"reimb", label:"Reimbursements", tabs:[["reimbursements","Reimbursements"]]},
  {key:"payroll", label:"Payroll", tabs:[["payroll","Payroll"]]},
  {key:"ask", label:"Ask Finance", tabs:[["ask","Ask Finance"]]},
  {key:"forecast", label:"Forecasting", forecastOnly:true, tabs:[["forecast","Forecasting"],["targets","Targets & Settings"]]},
];
function FinanceNav({ tab, setTab, canForecast, role, hasFeature }){
  const sections = FINANCE_SECTIONS.filter(s=>!s.forecastOnly||canForecast).filter(s=>hasFeature(role,"finance",s.key));
  const activeSection = sections.find(s=>s.tabs.some(([k])=>k===tab)) || sections[0];
  return (
    <div className="jdfn">
      <div className="jdfn__sections">
        {sections.map(s=>(
          <button key={s.key} className={activeSection.key===s.key?"on":""} onClick={()=>setTab(s.tabs[0][0])}>{s.label}</button>
        ))}
      </div>
      {activeSection.tabs.length>1 && (
        <div className="jdfn__subtabs">
          {activeSection.tabs.map(([k,label])=>(
            <button key={k} className={tab===k?"on":""} onClick={()=>setTab(k)}>{label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
window.FinanceNav = FinanceNav;

function computeTaxSnapshot(state){
  const vat = state.invoices.reduce((a,i)=>a+i.amount*(i.vatRate||0)/(1+(i.vatRate||0)),0); // VAT portion assuming amount is VAT-inclusive
  const m = state.payrollTaxModel;
  let paye=0, nssf=0, sha=0, housing=0, wht=0;
  state.employees.forEach(e=>{
    const g = e.grossMonthly||0;
    if(e.contractType==="Contractor"){ wht += Math.round(g*m.whtContractorRate); return; }
    let p=0,remaining=g,lastCap=0; for(const band of m.paye){ const taxable=Math.max(0,Math.min(remaining,band.upTo-lastCap)); p+=taxable*band.rate; remaining-=taxable; lastCap=band.upTo; if(remaining<=0) break; }
    const nssfE = Math.round(Math.min(g,m.nssfCap)*m.nssfTierRate);
    paye += Math.round(p); nssf += nssfE*2; sha += Math.round(Math.max(m.shaMin,g*m.shaRate)); housing += Math.round(g*m.housingLevyRate)*2;
  });
  return { vat:Math.round(vat), paye, nssf, sha, housing, wht };
}
function downloadTaxPackage(state, f, totalRev, totalExp){
  const t = computeTaxSnapshot(state);
  const sec = (title,rows)=>[`\n${title}`, ...rows];
  const lines = [
    "JAMEELA DIGITAL — TAX FILING PACKAGE",
    `Generated: ${new Date().toLocaleString()}`,
    ...sec("PROFIT & LOSS SUMMARY",[
      `Category,Amount`,
      `Total Revenue,${totalRev}`,
      `Total Expenses,${totalExp}`,
      `Net Income,${totalRev-totalExp}`,
    ]),
    ...sec("STATUTORY LIABILITY SUMMARY (CURRENT MONTH)",[
      `Item,Amount`,
      `VAT Payable (Output),${t.vat}`,
      `PAYE Payable,${t.paye}`,
      `NSSF (Employer+Employee),${t.nssf}`,
      `SHA,${t.sha}`,
      `Housing Levy,${t.housing}`,
      `WHT Withheld (Contractors),${t.wht}`,
    ]),
    ...sec("INVOICES (AR)",[
      `Invoice #,Client,Amount,VAT Rate,Status,Date,Due Date`,
      ...state.invoices.map(i=>`${i.invoiceNumber||i.id},${i.client},${i.amount},${i.vatRate||0},${i.status},${i.date},${i.dueDate||""}`),
    ]),
    ...sec("EXPENSES",[
      `Category,Amount,Status,Date`,
      ...state.expenseEntries.map(e=>`${e.category},${e.amount},${e.status||"Paid"},${e.date||""}`),
    ]),
    ...sec("PAYROLL — EMPLOYEES (KRA PIN, GROSS, DEDUCTIONS)",[
      `Name,KRA PIN,Contract Type,Gross Monthly,PAYE,NSSF (emp),SHA,Housing Levy,WHT,Net`,
      ...state.employees.map(e=>{
        const loanTotal=(e.loanDeductions||[]).reduce((a,l)=>a+l.amount,0);
        const m=state.payrollTaxModel; const g=e.grossMonthly||0;
        if(e.contractType==="Contractor"){ const wht=Math.round(g*m.whtContractorRate); return `${e.name},${e.kraPin||""},Contractor,${g},,,,,${wht},${g-wht-loanTotal}`; }
        let paye=0,remaining=g,lastCap=0; for(const band of m.paye){ const taxable=Math.max(0,Math.min(remaining,band.upTo-lastCap)); paye+=taxable*band.rate; remaining-=taxable; lastCap=band.upTo; if(remaining<=0) break; }
        const nssfE=Math.round(Math.min(g,m.nssfCap)*m.nssfTierRate); const shaAmt=Math.round(Math.max(m.shaMin,g*m.shaRate)); const housingE=Math.round(g*m.housingLevyRate);
        const net=Math.round(g-paye-nssfE-shaAmt-housingE-loanTotal);
        return `${e.name},${e.kraPin||""},Full-time,${g},${Math.round(paye)},${nssfE},${shaAmt},${housingE},,${net}`;
      }),
    ]),
    ...sec("REIMBURSEMENTS (APPROVED, TAX-DEDUCTIBLE EXPENSE)",[
      `Submitted By,Category,Amount,Date,Status`,
      ...state.reimbursements.filter(r=>r.status==="Approved").map(r=>`${r.submittedBy},${r.category},${r.amount},${r.date},${r.status}`),
    ]),
    "",
    "Prepared for external accountant/tax filer use. Verify all figures and statutory bands with KRA before filing.",
  ];
  const blob = new Blob([lines.join("\n")],{type:"text/csv"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `Jameela-Digital-Tax-Package-${new Date().toISOString().slice(0,7)}.csv`; a.click();
}
Object.assign(window,{ FinanceReimbursementsTab, ChartOfAccountsTab, JournalTab, AgingTab, BankReconTab, RecurringInvoicesTab, PayrollCalculatorTab, downloadPayslip, exportP9, computeTaxSnapshot, downloadTaxPackage });

