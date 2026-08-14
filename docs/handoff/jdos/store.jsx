/* ═══════════════════════════════════════════════════════════════
   JD OS STORE — central state, CRUD actions, roles, auth, audit,
   notifications, calendar events, health scoring, benchmarking
═══════════════════════════════════════════════════════════════ */
const { createContext, useContext, useState:useStateStore, useMemo, useEffect:useEffectStore, useCallback:useCallbackStore } = React;

const BASE_ROLE_DEFS = {
  "owner": { label:"Platform Owner", department:"Platform", kind:"staff", landing:"admin", person:"Platform Owner",
    modules:["dashboard","clients","team","pipeline","finance","reporting","content","calendar","tasks","requests","chat","admin","audit","ops","bi"],
    canEditFinance:true, canEditTeam:true, canForecast:true, canManageReportTemplates:true, ownOnly:false, canApproveReimbursements:true, canSubmitReimbursements:false, canApproveLeave:true, canManageHR:true, canManageAdmin:true, canViewRevenue:true, canSignReports:true, canBrand:true, isPlatformOwner:true, employeeName:"Platform Owner" },
  "md":  { label:"Director", kind:"staff", landing:"dashboard",
    modules:["dashboard","clients","team","pipeline","finance","reporting","content","calendar","tasks","requests","chat","admin","audit","ops","bi"],
    canEditFinance:true, canEditTeam:true, canForecast:true, canManageReportTemplates:true, ownOnly:false, canApproveReimbursements:true, canSubmitReimbursements:false, canApproveLeave:true, canManageHR:true, canManageAdmin:true, canViewRevenue:true, canSignReports:true, canBrand:true, employeeName:"Director" },
  "ops": { label:"Head of Operations", kind:"staff", landing:"dashboard",
    modules:["dashboard","clients","team","pipeline","finance","reporting","content","calendar","tasks","requests","chat","admin","audit","ops","bi"],
    canEditFinance:true, canEditTeam:true, canForecast:false, canManageReportTemplates:true, ownOnly:false, canApproveReimbursements:false, canRecommendReimbursements:true, canSubmitReimbursements:true, canApproveLeave:true, canApproveSickLeave:true, canManageHR:true, canManageAdmin:false, canViewRevenue:true, canSignReports:true, employeeName:"Head of Operations" },
  "am-derrick": { label:"Account Manager — Derrick", kind:"staff", landing:"clients", person:"Derrick",
    modules:["dashboard","clients","pipeline","reporting","content","calendar","tasks","requests","chat","reimbursements"],
    canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, ownOnly:true, canApproveReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false, employeeName:"Derrick" },
  "am-annabel": { label:"Account Manager — Annabel", kind:"staff", landing:"clients", person:"Annabel",
    modules:["dashboard","clients","pipeline","reporting","content","calendar","tasks","requests","chat","reimbursements"],
    canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, ownOnly:true, canApproveReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false, employeeName:"Annabel" },
  "am-mitch": { label:"Account Manager — Mitch", kind:"staff", landing:"clients", person:"Mitch",
    modules:["dashboard","clients","pipeline","reporting","content","calendar","tasks","requests","chat","reimbursements"],
    canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, ownOnly:true, canApproveReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false, employeeName:"Mitch" },
  "strategy": { label:"Strategy Lead", department:"Strategy", kind:"staff", landing:"clients", person:"Wanjiru Kamau",
    modules:["dashboard","clients","reporting","bi","calendar","tasks","chat","reimbursements"],
    canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, ownOnly:false, canApproveReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:true, canCosignReports:true, canRecommend:true, employeeName:"Wanjiru Kamau" },
};

function buildClientRoles(){
  const roles = {};
  (window.JDOS_DATA.clients||[]).forEach(c=>{
    roles["client-"+c.id] = { label:c.name+" (Client)", kind:"client", landing:"portal", clientId:c.id, clientName:c.name,
      modules:["portal"], canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, ownOnly:false };
  });
  return roles;
}

const STATUS_LEGEND = [
  { tone:"green", label:"Healthy / On track / Compliant" },
  { tone:"amber", label:"Watch / Needs attention / Renewal due" },
  { tone:"red",   label:"At risk / Overdue / Non-compliant" },
];

// Signal → score maps for automated health scoring (0=bad,1,2,3=great)
const SIGNAL_SCORES = {
  payment:{"On time":3}, // anything containing "overdue"/"late" scored via heuristic below
  communication:{"Excellent":3,"Responsive":3,"Mixed":1.5,"Slow to approve":1,"Poor — missed 2 calls":0.5,"Unresponsive 2 weeks":0},
  performance:{"Strong":3,"Steady":2.2,"Moderate":1.5,"Below target":1,"Stalled":0.3,"Declining":0.5},
  approvalSpeed:{"Fast":3,"Moderate":1.8,"Slow":0.8,"None":0},
};
function scoreSignal(map,val){
  if(map[val]!==undefined) return map[val];
  const v=(val||"").toLowerCase();
  if(v.includes("overdue")||v.includes("late")) return v.match(/(\d+)\+?\s*day/) ? Math.max(0,3-Number(v.match(/(\d+)/)[1])/12) : 0.5;
  return 1.5;
}
function computeClientHealth(client){
  const scores = [
    scoreSignal(SIGNAL_SCORES.payment, client.payment),
    scoreSignal(SIGNAL_SCORES.communication, client.communication),
    scoreSignal(SIGNAL_SCORES.performance, client.performance),
    scoreSignal(SIGNAL_SCORES.approvalSpeed, client.approvalSpeed),
  ];
  const avg = scores.reduce((a,b)=>a+b,0)/scores.length;
  return avg>=2.2 ? "green" : avg>=1.2 ? "amber" : "red";
}

  // Client Health Score v2 — blends operational signals + client star ratings + package-journey adherence into one 0-100 composite
  function computeHealthScoreV2(client){
  const opScores = [
    scoreSignal(SIGNAL_SCORES.payment, client.payment),
    scoreSignal(SIGNAL_SCORES.communication, client.communication),
    scoreSignal(SIGNAL_SCORES.performance, client.performance),
    scoreSignal(SIGNAL_SCORES.approvalSpeed, client.approvalSpeed),
  ];
  const opAvg = opScores.reduce((a,b)=>a+b,0)/opScores.length; // 0-3
  const opPct = (opAvg/3)*100;

  const ratings = client.ratings||[];
  const avgStars = ratings.length ? ratings.reduce((a,r)=>a+r.stars,0)/ratings.length : null;
  const starPct = avgStars!==null ? (avgStars/5)*100 : opPct; // fall back to op score if no ratings yet

  const journeyPct = computeJourneyAdherence(client)?.pct ?? opPct;

  const composite = Math.round(opPct*0.5 + starPct*0.25 + journeyPct*0.25);
  return { composite, opPct:Math.round(opPct), starPct:Math.round(starPct), journeyPct:Math.round(journeyPct), avgStars };
}

// Package-journey adherence — how a client's tracked KPIs compare to that package's expected trajectory
function computeJourneyAdherence(client, kpiEntries, packageJourneys){
  const journey = (packageJourneys||window.JDOS_DATA.packageJourneys)?.[client.package];
  if(!journey || !journey.primaryKPIs.length) return null;
  const entries = (kpiEntries||[]).filter(e=>e.clientId===client.id).sort((a,b)=>a.month.localeCompare(b.month));
  if(entries.length===0) return { pct:50, status:"No data yet", monthsIn:monthsSince(client.start) };
  const latest = entries[entries.length-1];
  const monthsIn = monthsSince(client.start);
  // simple heuristic: did the primary KPI(s) show growth vs. the earliest entry?
  let growthHits=0, total=0;
  journey.primaryKPIs.forEach(k=>{
    const first = entries[0].values?.[k];
    const last = latest.values?.[k];
    if(first!==undefined && last!==undefined){
      total++;
      if(last>=first) growthHits++;
    }
  });
  const pct = total>0 ? Math.round((growthHits/total)*100) : 50;
  const status = pct>=journey.onTrackPct ? "On track" : pct>=journey.onTrackPct*0.5 ? "Behind pace" : "Off track";
  return { pct, status, monthsIn, journey };
}
function monthsSince(dateStr){
  if(!dateStr) return 0;
  return Math.max(0, Math.round((new Date()-new Date(dateStr))/(1000*60*60*24*30.44)));
}

// Per-KPI on-track check for a single month's entry, against the package's journey milestone nearest that tenure
function computeKPIOnTrackForEntry(client, kpiId, entryValues, allEntriesForClient, packageJourneys){
  const journey = (packageJourneys||window.JDOS_DATA.packageJourneys)?.[client.package];
  if(!journey || !journey.primaryKPIs.includes(kpiId)) return null;
  const sorted = [...(allEntriesForClient||[])].sort((a,b)=>a.month.localeCompare(b.month));
  const first = sorted[0]?.values?.[kpiId];
  const current = entryValues?.[kpiId];
  if(first===undefined || current===undefined) return null;
  const grew = current>=first;
  return grew ? "on-track" : "behind";
}

// Simple linear forecast for one client's KPI, 3 months forward, from historical entries
function computeClientKPIForecast(clientId, kpiId, kpiEntries){
  const entries = (kpiEntries||[]).filter(e=>e.clientId===clientId && e.values?.[kpiId]!==undefined).sort((a,b)=>a.month.localeCompare(b.month));
  if(entries.length<2) return null;
  const vals = entries.map(e=>e.values[kpiId]);
  const avgDelta = (vals[vals.length-1]-vals[0])/(vals.length-1);
  const last = vals[vals.length-1];
  return [1,2,3].map(i=>Math.max(0,Math.round(last+avgDelta*i)));
}

function clone(x){ return JSON.parse(JSON.stringify(x)); }
function uid(prefix){ return prefix+"-"+Math.random().toString(36).slice(2,9); }
const SEED_VERSION = 18; // bump when demo/seed data changes shape so returning sessions reseed those collections

function mergeSeedArray(seedArr, savedArr){
  const saved = savedArr||[];
  const savedIds = new Set(saved.map(x=>x.id));
  const missing = seedArr.filter(x=>!savedIds.has(x.id));
  return [...saved, ...missing];
}
// One-time repair for sessions corrupted by the earlier random-id duplication bug
function dedupeByName(arr,key){
  key = key||"name";
  const seen = new Set(); const out=[];
  for(const x of arr){ if(seen.has(x[key])) continue; seen.add(x[key]); out.push(x); }
  return out;
}

const JDOSStoreCtx = createContext(null);

function JDOSProvider({ children }){
  const seed = window.JDOS_DATA;
  const withIdSeed = (arr)=>arr.map(x=>x.id?x:{...x,id:uid("seed")});

  const [state,setState] = useStateStore(()=>{
    const defaultState = {
      authed:false,
      role:"md",
      clients: clone(seed.clients),
      leads: clone(seed.leads),
      lostDeals: clone(seed.lostDeals),
      content: clone(seed.content),
      invoices: withIdSeed(clone(seed.invoices)),
      contracts: clone(seed.contracts),
      subscriptions: clone(seed.subscriptions),
      team: {
        ...clone(seed.team),
        accountManagers: withIdSeed(clone(seed.team.accountManagers)),
        production: withIdSeed(clone(seed.team.production)),
      },
      reportConfig: clone(seed.reportConfig),
      clientKPITemplates: clone(seed.clientKPITemplates),
      kpiEntries: clone(seed.kpiEntries),
      revenueEntries: [],
      expenseEntries: [],
      receipts: [],
      auditLog: [],
      decisionsLog: clone(seed.decisionsLog||[]),
      checklistHistory: [],
      tasks: clone(seed.tasks||[]),
      serviceRequests: clone(seed.serviceRequests||[]),
      chatMessages: clone(seed.chatMessages||[]),
      chatChannels: clone(seed.chatChannels||window.JDOS_DATA.chatChannels||[]),
      chatReadState: clone(seed.chatReadState||{}),
      chatStarred: clone(seed.chatStarred||{}),
      chatTyping: {},
      reimbursements: clone(seed.reimbursements||[]),
      budgets: clone(seed.budgets||[]),
      employees: clone(seed.employees||[]),
      leaveRequests: clone(seed.leaveRequests||[]),
      appraisals: clone(seed.appraisals||[]),
      onboardingItems: clone(seed.onboardingItems||[]),
      onboardingTemplates: clone(seed.onboardingTemplates||{}),
      assets: clone(seed.assets||[]),
      goals: clone(seed.goals||[]),
      talentPool: clone(seed.talentPool||[]),
      recognitionLog: clone(seed.recognitionLog||[]),
      contractorPayables: clone(seed.contractorPayables||[]),
      policyAcknowledgments: clone(seed.policyAcknowledgments||{}),
      employeePulse: [],
      payslipLog: clone(seed.payslipLog||[]),
      documents: clone(seed.documents||[]),
      staffDirectory: clone(seed.staffDirectory||[]),
      customRoles: clone(seed.customRoles||{}),
      clientRecommendations: clone(seed.clientRecommendations||{}),
      roleTemplates: clone(seed.roleTemplates||{}),
      roleOverrides: clone(seed.roleOverrides||{}),
      biDashboards: clone(seed.biDashboards||[]),
      qaChecklist: clone(seed.qaChecklist||[]),
      qaChecklistRuns: clone(seed.qaChecklistRuns||[]),
      complianceNotes: clone(seed.complianceNotes||[]).map(n=>typeof n==="string"?{id:uid("cn"),text:n}:n),
      complianceAcks: clone(seed.complianceAcks||{}),
      incidents: clone(seed.incidents||[]),
      contractTemplates: clone(seed.contractTemplates||[]),
      clauseLibrary: clone(seed.clauseLibrary||[]),
      variableLibrary: clone(seed.variableLibrary||[]),
      generatedContracts: clone(seed.generatedContracts||[]),
      companySettings: clone(seed.companySettings||{}),
      kpiCatalog: clone(seed.kpiCatalog||[]),
      reportRequests: clone(seed.reportRequests||[]),
      clientReportSections: clone(seed.clientReportSections||{}),
      clientCustomKPIs: clone(seed.clientCustomKPIs||{}),
      contentTemplates: clone(seed.contentTemplates||[]),
      clientAssets: clone(seed.clientAssets||{}),
      taskTemplates: clone(seed.taskTemplates||[]),
      cannedReplies: clone(seed.cannedReplies||[]),
      seedVersion: SEED_VERSION,
      forecastScenarios: [],
      chartOfAccounts: clone(seed.chartOfAccounts||[]),
      clientKPITemplateHistory: [],
      journalEntries: clone(seed.journalEntries||[]),
      recurringInvoiceTemplates: clone(seed.recurringInvoiceTemplates||[]),
      bankTransactions: clone(seed.bankTransactions||[]),
      payrollTaxModel: clone(seed.payrollTaxModel||{}),
      statutoryDueDates: {payeDay:9, nssfDay:9, shaDay:9},
      packageJourneys: clone(seed.packageJourneys||{}),
    };
    try{
      const saved = JSON.parse(localStorage.getItem("jdos_store")||"null");
      if(saved){
        const reseed = saved.seedVersion !== SEED_VERSION;
        // One-time migration: fix stale "Managing Director" strings left over from the rename,
        // across every field where it could appear as a name/actor/reference.
        const fixMD = (v)=> v==="Managing Director" ? "Director" : v;
        const migrateArr = (arr,fields)=>(arr||[]).map(x=>{ const y={...x}; fields.forEach(f=>{ if(f in y) y[f]=fixMD(y[f]); }); return y; });
        saved.employees = migrateArr(saved.employees, ["name","role","manager"]);
        saved.tasks = migrateArr(saved.tasks, ["assignee","assignedBy"]);
        saved.chatMessages = migrateArr(saved.chatMessages, ["author"]);
        saved.decisionsLog = migrateArr(saved.decisionsLog, ["by"]);
        saved.staffDirectory = migrateArr(saved.staffDirectory, ["name"]);
        saved.reimbursements = migrateArr(saved.reimbursements, ["approvedBy"]);
        saved.invoices = migrateArr(saved.invoices, []);
        saved.documents = migrateArr(saved.documents, ["uploadedBy"]);
        saved.leaveRequests = migrateArr(saved.leaveRequests, ["approvedBy"]);
        saved.appraisals = migrateArr(saved.appraisals, ["reviewer"]);
        saved.auditLog = migrateArr(saved.auditLog, ["actor"]);
        return {
          ...defaultState,
          ...saved,
          authed: saved.authed||false,
          // Array fields: union by id so newly-added seed rows (from data.js updates)
          // surface for returning users instead of being clobbered by a stale saved array.
          kpiEntries: mergeSeedArray(defaultState.kpiEntries, saved.kpiEntries),
          leads: mergeSeedArray(defaultState.leads, saved.leads).map(savedL=>{
            const seedL = defaultState.leads.find(x=>x.id===savedL.id);
            return { ...savedL, stageEnteredAt: savedL.stageEnteredAt||seedL?.stageEnteredAt, source: savedL.source||seedL?.source, additionalContacts: savedL.additionalContacts||seedL?.additionalContacts||[] };
          }),
          lostDeals: dedupeByName(mergeSeedArray(defaultState.lostDeals, saved.lostDeals),"company"),
          clients: mergeSeedArray(defaultState.clients, saved.clients).map(savedC=>{
            const seedC = defaultState.clients.find(x=>x.id===savedC.id);
            return {
              ...savedC,
              tags: savedC.tags?.length ? savedC.tags : (seedC?.tags||[]),
              ratings: savedC.ratings?.length ? savedC.ratings : (seedC?.ratings||[]),
            };
          }),
          contracts: dedupeByName(mergeSeedArray(defaultState.contracts, saved.contracts)),
          subscriptions: dedupeByName(mergeSeedArray(defaultState.subscriptions, saved.subscriptions)),
          decisionsLog: mergeSeedArray(defaultState.decisionsLog, saved.decisionsLog),
          checklistHistory: saved.checklistHistory||[],
          tasks: reseed ? clone(defaultState.tasks) : mergeSeedArray(defaultState.tasks, saved.tasks),
          serviceRequests: reseed ? clone(defaultState.serviceRequests) : mergeSeedArray(defaultState.serviceRequests, saved.serviceRequests),
          chatMessages: reseed ? clone(defaultState.chatMessages) : mergeSeedArray(defaultState.chatMessages, saved.chatMessages),
          chatChannels: reseed ? clone(defaultState.chatChannels) : mergeSeedArray(defaultState.chatChannels, saved.chatChannels),
          chatReadState: { ...defaultState.chatReadState, ...(saved.chatReadState||{}) },
          chatStarred: { ...defaultState.chatStarred, ...(saved.chatStarred||{}) },
          chatTyping: {},
          reimbursements: reseed ? clone(defaultState.reimbursements) : mergeSeedArray(defaultState.reimbursements, saved.reimbursements),
          budgets: mergeSeedArray(defaultState.budgets, saved.budgets).map(b=>({type:b.type||"Expense",...b})),
          employees: mergeSeedArray(defaultState.employees, saved.employees).map(savedE=>{
            const seedE = defaultState.employees.find(x=>x.id===savedE.id);
            return { ...savedE, workMode: savedE.workMode||seedE?.workMode, location: savedE.location||seedE?.location, timezone: savedE.timezone||seedE?.timezone, grossMonthly: savedE.grossMonthly||seedE?.grossMonthly, shaStatus: savedE.shaStatus||"Registered", loanDeductions: savedE.loanDeductions||[] };
          }),
          leaveRequests: mergeSeedArray(defaultState.leaveRequests, saved.leaveRequests),
          appraisals: mergeSeedArray(defaultState.appraisals, saved.appraisals),
          onboardingItems: mergeSeedArray(defaultState.onboardingItems, saved.onboardingItems),
          onboardingTemplates: { ...defaultState.onboardingTemplates, ...(saved.onboardingTemplates||{}) },
          assets: mergeSeedArray(defaultState.assets, saved.assets),
          goals: mergeSeedArray(defaultState.goals, saved.goals),
          talentPool: mergeSeedArray(defaultState.talentPool, saved.talentPool),
          recognitionLog: mergeSeedArray(defaultState.recognitionLog, saved.recognitionLog),
          contractorPayables: mergeSeedArray(defaultState.contractorPayables, saved.contractorPayables),
          policyAcknowledgments: { ...defaultState.policyAcknowledgments, ...(saved.policyAcknowledgments||{}) },
          employeePulse: saved.employeePulse||[],
          payslipLog: mergeSeedArray(defaultState.payslipLog, saved.payslipLog),
          documents: mergeSeedArray(defaultState.documents, saved.documents),
          staffDirectory: mergeSeedArray(defaultState.staffDirectory, saved.staffDirectory),
          customRoles: { ...defaultState.customRoles, ...(saved.customRoles||{}) },
          clientRecommendations: { ...defaultState.clientRecommendations, ...(saved.clientRecommendations||{}) },
          roleTemplates: { ...defaultState.roleTemplates, ...(saved.roleTemplates||{}) },
          roleOverrides: { ...defaultState.roleOverrides, ...(saved.roleOverrides||{}) },
          biDashboards: mergeSeedArray(defaultState.biDashboards, saved.biDashboards),
          qaChecklist: saved.qaChecklist?.length ? saved.qaChecklist : defaultState.qaChecklist,
          qaChecklistRuns: mergeSeedArray(defaultState.qaChecklistRuns, saved.qaChecklistRuns),
          complianceNotes: saved.complianceNotes?.length ? saved.complianceNotes.map(n=>typeof n==="string"?{id:uid("cn"),text:n}:n) : defaultState.complianceNotes,
          complianceAcks: { ...defaultState.complianceAcks, ...(saved.complianceAcks||{}) },
          incidents: mergeSeedArray(defaultState.incidents, saved.incidents),
          contractTemplates: mergeSeedArray(defaultState.contractTemplates, saved.contractTemplates),
          clauseLibrary: mergeSeedArray(defaultState.clauseLibrary, saved.clauseLibrary),
          variableLibrary: mergeSeedArray(defaultState.variableLibrary, saved.variableLibrary),
          generatedContracts: mergeSeedArray(defaultState.generatedContracts, saved.generatedContracts),
          companySettings: { ...defaultState.companySettings, ...(saved.companySettings||{}) },
          kpiCatalog: mergeSeedArray(defaultState.kpiCatalog, saved.kpiCatalog),
          reportRequests: mergeSeedArray(defaultState.reportRequests, saved.reportRequests),
          clientReportSections: { ...defaultState.clientReportSections, ...(saved.clientReportSections||{}) },
          team: {
            ...defaultState.team,
            ...saved.team,
            hooChecklist: (saved.team?.hooChecklist||[]).every(i=>i.category) ? saved.team.hooChecklist : defaultState.team.hooChecklist,
          },
          clientCustomKPIs: { ...defaultState.clientCustomKPIs, ...(saved.clientCustomKPIs||{}) },
          contentTemplates: reseed ? clone(defaultState.contentTemplates) : mergeSeedArray(defaultState.contentTemplates, saved.contentTemplates),
          clientAssets: reseed ? clone(defaultState.clientAssets) : { ...defaultState.clientAssets, ...(saved.clientAssets||{}) },
          taskTemplates: reseed ? clone(defaultState.taskTemplates) : mergeSeedArray(defaultState.taskTemplates, saved.taskTemplates),
          cannedReplies: mergeSeedArray(defaultState.cannedReplies, saved.cannedReplies),
          forecastScenarios: saved.forecastScenarios||[],
          chartOfAccounts: mergeSeedArray(defaultState.chartOfAccounts, saved.chartOfAccounts),
          clientKPITemplateHistory: saved.clientKPITemplateHistory||[],
          journalEntries: mergeSeedArray(defaultState.journalEntries, saved.journalEntries),
          recurringInvoiceTemplates: mergeSeedArray(defaultState.recurringInvoiceTemplates, saved.recurringInvoiceTemplates),
          bankTransactions: mergeSeedArray(defaultState.bankTransactions, saved.bankTransactions),
          payrollTaxModel: { ...defaultState.payrollTaxModel, ...(saved.payrollTaxModel||{}), paye: (saved.payrollTaxModel?.paye?.length ? saved.payrollTaxModel.paye : defaultState.payrollTaxModel.paye) },
          statutoryDueDates: { ...defaultState.statutoryDueDates, ...(saved.statutoryDueDates||{}) },
          invoices: dedupeByName(mergeSeedArray(defaultState.invoices, saved.invoices).map(savedI=>({vatRate:0.16,...savedI})),"invoiceNumber"),
          packageJourneys: { ...defaultState.packageJourneys, ...(saved.packageJourneys||{}) },
          // Object fields keyed by id: merge so new keys (e.g. new clients) appear
          // while preserving any user customization on existing keys.
          clientKPITemplates: { ...defaultState.clientKPITemplates, ...saved.clientKPITemplates },
          reportConfig: { sections: { ...defaultState.reportConfig.sections, ...(saved.reportConfig?.sections||{}) } },
          content: reseed ? clone(defaultState.content) : mergeSeedArray(defaultState.content, saved.content),
          seedVersion: SEED_VERSION,
        };
      }
    }catch{}
    return defaultState;
  });

  useEffectStore(()=>{ try{ localStorage.setItem("jdos_store", JSON.stringify(state)); }catch{} },[state]);

  const [brandVer,setBrandVer] = useStateStore(0);
  useEffectStore(()=>{
    const bump = ()=>setBrandVer(n=>n+1);
    window.addEventListener("jdos-brand-change", bump);
    return ()=>window.removeEventListener("jdos-brand-change", bump);
  },[]);

  /* Role labels resolve through the brand's terminology map, so renaming
     "Account Manager" to "Engagement Lead" carries into the role switcher,
     permissions matrix, audit trail and every role-labelled surface. */
  const ROLE_DEFS = useMemo(()=>{
    const merged = { ...BASE_ROLE_DEFS, ...buildClientRoles(), ...(state.customRoles||{}) };
    Object.entries(state.roleOverrides||{}).forEach(([k,patch])=>{ if(merged[k]) merged[k] = {...merged[k], ...patch}; });
    const TERM_BY_ROLE = { md:"director", ops:"headOfOps", strategy:"strategyLead" };
    Object.keys(merged).forEach(k=>{
      const r = merged[k];
      if(TERM_BY_ROLE[k]){
        const renamed = window.jdT(TERM_BY_ROLE[k], r.label);
        if(renamed !== r.label) merged[k] = {...r, label:renamed};
        return;
      }
      if(k.startsWith("am-")){
        const term = window.jdT("accountManager","Account Manager");
        if(term !== "Account Manager") merged[k] = {...r, label:r.label.replace("Account Manager", term)};
        return;
      }
      if(r.isProduction && r.deptLabel){
        const term = window.jdT("productionTeam", r.deptLabel);
        if(term !== r.deptLabel) merged[k] = {...r, label:r.label.replace(r.deptLabel, term), deptLabel:term};
        return;
      }
      if(r.kind==="client"){
        const term = window.jdT("client","Client");
        if(term !== "Client") merged[k] = {...r, label:r.label.replace("(Client)","("+term+")")};
      }
    });
    return merged;
  },[state.customRoles, state.roleOverrides, brandVer]);
  const role = ROLE_DEFS[state.role] || ROLE_DEFS.md;

  const audit = (action,detail)=>setState(s=>({...s,auditLog:[{id:uid("aud"),at:new Date().toISOString(),actor:role.label,action,detail},...s.auditLog].slice(0,300)}));

  const login = useCallbackStore((roleKey)=>setState(s=>({...s,role:roleKey,authed:true})),[]);
  const logout = useCallbackStore(()=>setState(s=>({...s,authed:false})),[]);
  const setRole = useCallbackStore(r=>setState(s=>({...s,role:r})),[]);

  const addItem   = (key,item)=>setState(s=>({...s,[key]:[...s[key], item]}));
  const updateItem= (key,id,patch)=>setState(s=>({...s,[key]:s[key].map(x=>x.id===id?{...x,...patch}:x)}));
  const deleteItem= (key,id)=>setState(s=>({...s,[key]:s[key].filter(x=>x.id!==id)}));

  const actions = useMemo(()=>({
    login, logout, setRole,
    addClient:(c)=>{
      const id=uid("cl");
      addItem("clients",{...c,id});
      const defaults = window.JDOS_DATA.packageDefaultKPIs?.[c.package];
      if(defaults?.length) setState(s=>({...s,clientKPITemplates:{...s.clientKPITemplates,[id]:defaults}}));
      audit("Client created",c.name);
    },
    updateClient:(id,patch)=>{
      updateItem("clients",id,patch);
      const c=state.clients.find(x=>x.id===id);
      if(patch.package && patch.package!==c?.package && !state.clientKPITemplates[id]?.length){
        const defaults = window.JDOS_DATA.packageDefaultKPIs?.[patch.package];
        if(defaults?.length) setState(s=>({...s,clientKPITemplates:{...s.clientKPITemplates,[id]:defaults}}));
      }
      audit("Client updated", `${c?.name||id}: ${Object.keys(patch).join(", ")}`);
    },
    deleteClient:(id)=>{ const c=state.clients.find(x=>x.id===id); deleteItem("clients",id); audit("Client deleted", c?.name||id); },
    addClientRating:(clientId,stars,comment)=>{
      const month = new Date().toISOString().slice(0,7);
      setState(s=>({...s,clients:s.clients.map(c=>{
        if(c.id!==clientId) return c;
        const ratings=(c.ratings||[]).filter(r=>r.month!==month);
        return {...c,ratings:[...ratings,{month,stars,comment}]};
      })}));
      audit("Client submitted rating", `${clientId}: ${stars}★`);
    },
    addClientTag:(clientId,tag)=>setState(s=>({...s,clients:s.clients.map(c=>c.id===clientId?{...c,tags:[...new Set([...(c.tags||[]),tag])]}:c)})),
    removeClientTag:(clientId,tag)=>setState(s=>({...s,clients:s.clients.map(c=>c.id===clientId?{...c,tags:(c.tags||[]).filter(t=>t!==tag)}:c)})),
    bulkReassignAM:(clientIds,am)=>{ setState(s=>({...s,clients:s.clients.map(c=>clientIds.includes(c.id)?{...c,am}:c)})); audit("Bulk AM reassignment", `${clientIds.length} client(s) → ${am}`); },
    bulkTag:(clientIds,tag)=>setState(s=>({...s,clients:s.clients.map(c=>clientIds.includes(c.id)?{...c,tags:[...new Set([...(c.tags||[]),tag])]}:c)})),

    addLead:(l)=>addItem("leads",{...l,id:uid("ld"),stageEnteredAt:new Date().toISOString(),additionalContacts:l.additionalContacts||[]}),
    updateLead:(id,patch)=>updateItem("leads",id,patch),
    deleteLead:(id)=>deleteItem("leads",id),
    moveLeadStage:(id,stage)=>{
      updateItem("leads",id,{stage,stageEnteredAt:new Date().toISOString()});
      const l = state.leads.find(x=>x.id===id);
      if(l){
        const followUpDate = new Date(); followUpDate.setDate(followUpDate.getDate()+3);
        addItem("tasks",{id:uid("tsk"),title:`Follow up: ${l.company} — now at "${stage}"`,description:`Auto-created when ${l.company} moved to ${stage}.`,assignee:l.assigned,assignedBy:"System",dueDate:followUpDate.toISOString().slice(0,10),status:"Todo",priority:stage==="Negotiation"||stage==="Proposal Sent"?"high":"medium",clientId:null,comments:[]});
        audit("Lead stage changed", `${l.company} → ${stage} (follow-up task created)`);
      }
    },
    markLeadWon:(id,reason)=>{
      updateItem("leads",id,{stage:"Contract Signed",wonReason:reason,stageEnteredAt:new Date().toISOString()});
      const l = state.leads.find(x=>x.id===id); audit("Deal won", `${l?.company}: ${reason}`);
    },
    markLeadLost:(id,reason)=>{
      const l = state.leads.find(x=>x.id===id);
      if(l) addItem("lostDeals",{id:uid("lost"),company:l.company,reason,stage:l.stage});
      deleteItem("leads",id);
      audit("Deal lost", `${l?.company}: ${reason}`);
    },
    addLeadContact:(id,contact)=>setState(s=>({...s,leads:s.leads.map(l=>l.id===id?{...l,additionalContacts:[...(l.additionalContacts||[]),contact]}:l)})),
    removeLeadContact:(id,idx)=>setState(s=>({...s,leads:s.leads.map(l=>l.id===id?{...l,additionalContacts:(l.additionalContacts||[]).filter((_,i)=>i!==idx)}:l)})),
    addLeadActivity:(id,type,note)=>setState(s=>({...s,leads:s.leads.map(l=>l.id===id?{...l,activities:[...(l.activities||[]),{id:uid("act"),type,note,at:new Date().toISOString()}]}:l)})),
    addLeadAttachment:(id,att)=>setState(s=>({...s,leads:s.leads.map(l=>l.id===id?{...l,attachments:[...(l.attachments||[]),att]}:l)})),
    removeLeadAttachment:(id,attId)=>setState(s=>({...s,leads:s.leads.map(l=>l.id===id?{...l,attachments:(l.attachments||[]).filter(a=>a.id!==attId)}:l)})),

    addContent:(c)=>addItem("content",{...c,id:uid("ct"),type:c.type||"Blog",brief:c.brief||"",revisions:0,stageEnteredAt:new Date().toISOString(),attachments:c.attachments||[],comments:c.comments||[],approval:c.approval||null,checklist:c.checklist||(window.JDOS_DATA.contentApprovalChecklists[c.type||"Blog"]||[]).map(item=>({item,done:false}))}),
    updateContent:(id,patch)=>updateItem("content",id,patch),
    deleteContent:(id)=>deleteItem("content",id),
    toggleContentChecklist:(id,idx)=>setState(s=>({...s,content:s.content.map(x=>x.id===id?{...x,checklist:x.checklist.map((it,i)=>i===idx?{...it,done:!it.done}:it)}:x)})),
    addContentChecklistItem:(id,item)=>setState(s=>({...s,content:s.content.map(x=>x.id===id?{...x,checklist:[...(x.checklist||[]),{item,done:false}]}:x)})),
    removeContentChecklistItem:(id,idx)=>setState(s=>({...s,content:s.content.map(x=>x.id===id?{...x,checklist:x.checklist.filter((_,i)=>i!==idx)}:x)})),
    recordContentPublished:(clientName)=>{
      const client = state.clients.find(c=>c.name===clientName);
      if(!client) return;
      const month = new Date().toISOString().slice(0,7);
      setState(s=>{
        const existing = s.kpiEntries.find(e=>e.clientId===client.id && e.month===month);
        if(existing) return {...s,kpiEntries:s.kpiEntries.map(e=>e===existing?{...e,values:{...e.values,contentPublished:(e.values.contentPublished||0)+1}}:e)};
        return {...s,kpiEntries:[...s.kpiEntries,{id:uid("kpi"),clientId:client.id,month,values:{contentPublished:1},notes:"Auto-logged from content pipeline."}]};
      });
    },
    moveContentStage:(id,stage)=>{
      updateItem("content",id,{stage,stageEnteredAt:new Date().toISOString()});
      const c=state.content.find(x=>x.id===id); audit("Content stage moved", `${c?.title||id} → ${stage}`);
      if(c?.linkedTaskId){
        const taskStatus = ["Scheduled","Published"].includes(stage) ? "Done" : "In Progress";
        updateItem("tasks", c.linkedTaskId, {status:taskStatus});
      }
      if(stage==="Published" && c) actions.recordContentPublished(c.client);
    },
    addClientAsset:(clientId,att)=>setState(s=>({...s,clientAssets:{...s.clientAssets,[clientId]:[...(s.clientAssets[clientId]||[]),att]}})),
    removeClientAsset:(clientId,attId)=>setState(s=>({...s,clientAssets:{...s.clientAssets,[clientId]:(s.clientAssets[clientId]||[]).filter(a=>a.id!==attId)}})),
    addContentTemplate:(t)=>{ addItem("contentTemplates",{...t,id:uid("cttpl"),lastSpawned:null}); audit("Recurring content template created", t.title); },
    updateContentTemplate:(id,patch)=>updateItem("contentTemplates",id,patch),
    deleteContentTemplate:(id)=>deleteItem("contentTemplates",id),
    spawnDueContentTemplates:()=>{
      const today = new Date();
      state.contentTemplates.forEach(t=>{
        const last = t.lastSpawned ? new Date(t.lastSpawned) : null;
        const dueDays = t.recurrence==="weekly"?7:30;
        const due = !last || (today-last)/86400000 >= dueDays;
        if(due){
          actions.addContent({title:`${t.title} — ${today.toLocaleDateString("en-GB",{month:"short",day:"numeric"})}`, client:t.client, owner:t.owner, type:t.type, brief:t.brief, stage:"Idea", priority:t.priority||"medium", deadline:"", attachments:[], comments:[]});
          updateItem("contentTemplates",t.id,{lastSpawned:today.toISOString()});
        }
      });
    },
    addContentAttachment:(id,att)=>setState(s=>({...s,content:s.content.map(x=>x.id===id?{...x,attachments:[...(x.attachments||[]),att]}:x)})),
    removeContentAttachment:(id,attId)=>setState(s=>({...s,content:s.content.map(x=>x.id===id?{...x,attachments:(x.attachments||[]).filter(a=>a.id!==attId)}:x)})),
    addContentComment:(id,text,author)=>setState(s=>({...s,content:s.content.map(x=>x.id===id?{...x,comments:[...(x.comments||[]),{id:uid("cm"),text,author,at:new Date().toISOString()}]}:x)})),
    setContentApproval:(id,status)=>{
      const c0=state.content.find(x=>x.id===id);
      const newStage = status==="approved"?"Scheduled":status==="rejected"?"Editing":undefined;
      updateItem("content",id,{approval:status, stage: newStage, stageEnteredAt:new Date().toISOString(), revisions: status==="rejected"?(c0?.revisions||0)+1:c0?.revisions});
      const c=state.content.find(x=>x.id===id); audit("Client "+status+" content", c?.title||id);
      if(c0?.linkedTaskId && newStage){
        updateItem("tasks", c0.linkedTaskId, {status: newStage==="Scheduled"?"In Progress":"In Progress"});
      }
    },

    addInvoice:(inv)=>addItem("invoices",{...inv,id:uid("inv")}),
    updateInvoice:(id,patch)=>{ updateItem("invoices",id,patch); const i=state.invoices.find(x=>x.id===id); audit("Invoice updated", `${i?.invoiceNumber||id}: ${Object.keys(patch).join(", ")}`); },
    deleteInvoice:(id)=>deleteItem("invoices",id),
    recordPayment:(id)=>{ updateItem("invoices",id,{status:"Paid",daysOverdue:0}); const i=state.invoices.find(x=>x.id===id); audit("Payment recorded", i?.invoiceNumber||id); },

    addContract:(c)=>addItem("contracts",{...c,id:uid("ctr")}),
    updateContract:(id,patch)=>updateItem("contracts",id,patch),
    deleteContract:(id)=>deleteItem("contracts",id),

    addSubscription:(s)=>addItem("subscriptions",{...s,id:uid("sub")}),
    updateSubscription:(id,patch)=>updateItem("subscriptions",id,patch),
    deleteSubscription:(id)=>deleteItem("subscriptions",id),

    // QA checklist templates + run history (per content item)
    addQAChecklistItem:(item)=>setState(s=>({...s,qaChecklist:[...s.qaChecklist,{item,status:"pending"}]})),
    updateQAChecklistItem:(i,patch)=>setState(s=>({...s,qaChecklist:s.qaChecklist.map((it,idx)=>idx===i?{...it,...patch}:it)})),
    removeQAChecklistItem:(i)=>setState(s=>({...s,qaChecklist:s.qaChecklist.filter((_,idx)=>idx!==i)})),
    cycleQAChecklistItem:(i)=>setState(s=>({...s,qaChecklist:s.qaChecklist.map((it,idx)=>idx===i?{...it,status:it.status==="pass"?"fail":it.status==="fail"?"pending":"pass"}:it)})),
    runQAChecklist:(contentId,results,by)=>{
      const passed = results.every(r=>r.status==="pass");
      addItem("qaChecklistRuns",{contentId,results,by,at:new Date().toISOString(),passed});
      const c = state.content.find(x=>x.id===contentId);
      audit(passed?"QA checklist passed":"QA checklist run (issues found)", c?.title||contentId);
    },
    deleteQAChecklistRun:(id)=>deleteItem("qaChecklistRuns",id),

    // Compliance / policy notes (editable, with acknowledgment tracking)
    addComplianceNote:(text)=>addItem("complianceNotes",{id:uid("cn"),text}),
    updateComplianceNote:(id,text)=>updateItem("complianceNotes",id,{text}),
    deleteComplianceNote:(id)=>deleteItem("complianceNotes",id),
    acknowledgeComplianceNote:(id,person)=>setState(s=>({...s,complianceAcks:{...s.complianceAcks,[id]:[...new Set([...(s.complianceAcks[id]||[]),person])]}})),

    // Incident / escalation log
    addIncident:(inc)=>{ addItem("incidents",{...inc,id:uid("inc"),status:"Open",createdAt:new Date().toISOString()}); audit("Incident logged", inc.title); },
    updateIncident:(id,patch)=>updateItem("incidents",id,patch),
    resolveIncident:(id,resolution)=>{ updateItem("incidents",id,{status:"Resolved",resolution,resolvedAt:new Date().toISOString()}); const inc=state.incidents.find(x=>x.id===id); audit("Incident resolved", inc?.title||id); },
    reopenIncident:(id)=>{ updateItem("incidents",id,{status:"Open",resolvedAt:null}); const inc=state.incidents.find(x=>x.id===id); audit("Incident reopened", inc?.title||id); },
    deleteIncident:(id)=>deleteItem("incidents",id),
    convertIncidentToTask:(id)=>{
      const inc = state.incidents.find(x=>x.id===id); if(!inc) return;
      const taskId = uid("tsk");
      setState(s=>({...s,
        tasks:[...s.tasks,{ id:taskId, title:`[Incident] ${inc.title}`, description:inc.description||"", assignee:inc.owner||role.label, assignedBy:role.label, dueDate:"", status:"Todo", priority:inc.severity==="high"?"high":"medium", clientId:inc.clientId||null, recurrence:"none", category:"General", comments:[], subtasks:[] }],
        incidents:s.incidents.map(x=>x.id===id?{...x,linkedTaskId:taskId}:x),
      }));
      audit("Incident converted to task", inc.title);
    },

    // Contract/NDA/SLA Template Builder + generated documents
    addContractTemplate:(tpl)=>{ const id=uid("ctpl"); addItem("contractTemplates",{...tpl,id,version:1,versionHistory:[],status:tpl.status||"draft",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}); audit("Contract template created", tpl.name); return id; },
    updateContractTemplate:(id,patch)=>{
      const cur = state.contractTemplates.find(t=>t.id===id); if(!cur) return;
      const snapshot = { version:cur.version, at:cur.updatedAt, by:patch._by||role.label, sections:cur.sections, variables:cur.variables, name:cur.name };
      updateItem("contractTemplates",id,{...patch, version:cur.version+1, versionHistory:[...(cur.versionHistory||[]),snapshot], updatedAt:new Date().toISOString()});
      audit("Contract template updated", cur.name);
    },
    deleteContractTemplate:(id)=>{ const t=state.contractTemplates.find(x=>x.id===id); deleteItem("contractTemplates",id); audit("Contract template deleted", t?.name||id); },
    duplicateContractTemplate:(id)=>{
      const t = state.contractTemplates.find(x=>x.id===id); if(!t) return;
      const newId = uid("ctpl");
      addItem("contractTemplates",{...t,id:newId,name:t.name+" (Copy)",version:1,versionHistory:[],status:"draft",createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
      audit("Contract template duplicated", t.name);
      return newId;
    },
    addTemplateSection:(tplId,title)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections:[...(t.sections||[]),{id:uid("sec"),title,body:"",subsections:[]}]}:t)})),
    updateTemplateSection:(tplId,secId,patch)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections:t.sections.map(sec=>sec.id===secId?{...sec,...patch}:sec)}:t)})),
    deleteTemplateSection:(tplId,secId)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections:t.sections.filter(sec=>sec.id!==secId)}:t)})),
    addTemplateSubsection:(tplId,secId,title)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections:t.sections.map(sec=>sec.id===secId?{...sec,subsections:[...(sec.subsections||[]),{id:uid("sub"),title,body:""}]}:sec)}:t)})),
    updateTemplateSubsection:(tplId,secId,subId,patch)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections:t.sections.map(sec=>sec.id===secId?{...sec,subsections:sec.subsections.map(sub=>sub.id===subId?{...sub,...patch}:sub)}:sec)}:t)})),
    deleteTemplateSubsection:(tplId,secId,subId)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections:t.sections.map(sec=>sec.id===secId?{...sec,subsections:sec.subsections.filter(sub=>sub.id!==subId)}:sec)}:t)})),
    reorderTemplateSections:(tplId,sections)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,sections}:t)})),
    addTemplateVariable:(tplId,v)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,variables:[...(t.variables||[]),{...v,key:uid("var")}]}:t)})),
    removeTemplateVariable:(tplId,key)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,variables:(t.variables||[]).filter(v=>v.key!==key)}:t)})),
    addTemplateSignatory:(tplId,sig)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,signatories:[...(t.signatories||[]),{...sig,id:uid("sig")}]}:t)})),
    updateTemplateSignatory:(tplId,sigId,patch)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,signatories:(t.signatories||[]).map(sg=>sg.id===sigId?{...sg,...patch}:sg)}:t)})),
    removeTemplateSignatory:(tplId,sigId)=>setState(s=>({...s,contractTemplates:s.contractTemplates.map(t=>t.id===tplId?{...t,signatories:(t.signatories||[]).filter(sg=>sg.id!==sigId)}:t)})),

    addClause:(c)=>{ addItem("clauseLibrary",{...c,id:uid("cl")}); audit("Clause added to library", c.title); },
    updateClause:(id,patch)=>updateItem("clauseLibrary",id,patch),
    deleteClause:(id)=>deleteItem("clauseLibrary",id),

    addLibraryVariable:(v)=>{ const key=uid("gv"); addItem("variableLibrary",{...v,id:key}); audit("Variable added to library", v.label); return key; },
    updateLibraryVariable:(id,patch)=>updateItem("variableLibrary",id,patch),
    deleteLibraryVariable:(id)=>deleteItem("variableLibrary",id),

    generateContract:(templateId,overrides)=>{
      const tpl = state.contractTemplates.find(t=>t.id===templateId); if(!tpl) return;
      const id = uid("gc");
      const client = overrides.linkedClientId ? state.clients.find(c=>c.id===overrides.linkedClientId) : null;
      const signatories = (tpl.signatories||[]).map(sg=>{
        if(sg.party==="client") return {...sg, resolvedName: client?client.contact||client.name:"", resolvedTitle: client?client.name:""};
        if(sg.party==="director"||sg.party==="hoo"){
          const staffMember = state.staffDirectory.find(u=>u.roleKey===(sg.party==="director"?"md":"ops") && u.active);
          return {...sg, resolvedName: staffMember?.name||(sg.party==="director"?"Director":"Head of Operations"), resolvedTitle: sg.party==="director"?"Director, "+state.companySettings.name:"Head of Operations, "+state.companySettings.name, resolvedSignatureUrl: staffMember?.signatureDataUrl||null};
        }
        if(sg.party==="staff") return {...sg, resolvedName: sg.staffName||"", resolvedTitle: sg.staffName?"Staff Representative":""};
        return {...sg, resolvedName: sg.individualName||"", resolvedTitle: sg.individualTitle||""};
      });
      addItem("generatedContracts",{
        id, templateId, templateName:tpl.name, docType:tpl.docType,
        title: overrides.title||tpl.name,
        sections: JSON.parse(JSON.stringify(tpl.sections||[])),
        variableValues: overrides.variableValues||{},
        linkedClientId: overrides.linkedClientId||null,
        linkedEmployeeId: overrides.linkedEmployeeId||null,
        signatories,
        status:"Draft", approvalStatus:"none", approvedBy:null,
        signedFile:null, expiresAt: overrides.expiresAt||null,
        createdBy: role.label, createdAt:new Date().toISOString(), sentAt:null, signedAt:null,
      });
      audit("Contract generated from template", tpl.name);
      return id;
    },
    updateGeneratedContract:(id,patch)=>updateItem("generatedContracts",id,patch),
    deleteGeneratedContract:(id)=>{ const c=state.generatedContracts.find(x=>x.id===id); deleteItem("generatedContracts",id); audit("Generated document deleted", c?.title||id); },
    setGeneratedContractStatus:(id,status)=>{
      const patch = {status};
      if(status==="Sent") patch.sentAt = new Date().toISOString();
      if(status==="Signed") patch.signedAt = new Date().toISOString();
      updateItem("generatedContracts",id,patch);
      const c=state.generatedContracts.find(x=>x.id===id); audit("Document status changed", `${c?.title||id} → ${status}`);
    },
    submitContractForApproval:(id)=>{ updateItem("generatedContracts",id,{approvalStatus:"pending"}); const c=state.generatedContracts.find(x=>x.id===id); audit("Contract submitted for approval", c?.title||id); },
    approveGeneratedContract:(id,by)=>{ updateItem("generatedContracts",id,{approvalStatus:"approved",approvedBy:by}); const c=state.generatedContracts.find(x=>x.id===id); audit("Contract approved", c?.title||id); },
    rejectGeneratedContract:(id,note)=>{ updateItem("generatedContracts",id,{approvalStatus:"rejected",rejectionNote:note}); const c=state.generatedContracts.find(x=>x.id===id); audit("Contract rejected", c?.title||id); },
    attachSignedFile:(id,file)=>{ updateItem("generatedContracts",id,{signedFile:file,status:"Signed",signedAt:new Date().toISOString()}); const c=state.generatedContracts.find(x=>x.id===id); audit("Signed document attached", c?.title||id); },
    addTeamMember:(type,member)=>setState(s=>({...s,team:{...s.team,[type]:[...s.team[type],{...member,id:uid("tm")}]}})),
    updateTeamMember:(type,id,patch)=>setState(s=>({...s,team:{...s.team,[type]:s.team[type].map(x=>x.id===id?{...x,...patch}:x)}})),
    deleteTeamMember:(type,id)=>setState(s=>({...s,team:{...s.team,[type]:s.team[type].filter(x=>x.id!==id)}})),
    toggleChecklist:(i)=>setState(s=>({...s,team:{...s.team,hooChecklist:s.team.hooChecklist.map((it,idx)=>idx===i?{...it,done:!it.done}:it)}})),
    addChecklistItem:(category,item)=>setState(s=>({...s,team:{...s.team,hooChecklist:[...s.team.hooChecklist,{category,item,done:false}]}})),
    removeChecklistItem:(i)=>setState(s=>({...s,team:{...s.team,hooChecklist:s.team.hooChecklist.filter((_,idx)=>idx!==i)}})),
    resetWeeklyChecklist:()=>{
      setState(s=>{
        const weekOf = new Date().toISOString().slice(0,10);
        const pct = Math.round((s.team.hooChecklist.filter(i=>i.done).length/s.team.hooChecklist.length)*100);
        const log = [...(s.checklistHistory||[]),{weekOf,pct}].slice(-12);
        return {...s, checklistHistory:log, team:{...s.team,hooChecklist:s.team.hooChecklist.map(it=>({...it,done:false}))}};
      });
      audit("Weekly HOO checklist reset", "New week started");
    },

    upsertKpiEntry:(clientId,month,values,notes,commentary)=>{
      setState(s=>{
        const existing = s.kpiEntries.find(e=>e.clientId===clientId && e.month===month);
        if(existing) return {...s,kpiEntries:s.kpiEntries.map(e=>e===existing?{...e,values,notes,commentary:commentary!==undefined?commentary:e.commentary,reportStatus:e.reportStatus==="Approved"||e.reportStatus==="Sent"?"Draft":(e.reportStatus||"Draft")}:e)};
        return {...s,kpiEntries:[...s.kpiEntries,{id:uid("kpi"),clientId,month,values,notes,commentary:commentary||"",reportStatus:"Draft"}]};
      });
      audit("KPI entry saved", `${clientId} · ${month}`);
    },
    submitReportForApproval:(entryId)=>{ updateItem("kpiEntries",entryId,{reportStatus:"Pending Approval"}); audit("Report submitted for approval", entryId); },
    approveReport:(entryId,by)=>{ updateItem("kpiEntries",entryId,{reportStatus:"Approved",approvedBy:by,approvedAt:new Date().toISOString()}); audit("Report approved", `${entryId} by ${by}`); },
    markReportSent:(entryId)=>{ updateItem("kpiEntries",entryId,{reportStatus:"Sent",sentAt:new Date().toISOString()}); audit("Report marked sent", entryId); },
    setClientKPITemplate:(clientId,kpiIds)=>{
      setState(s=>({...s,clientKPITemplates:{...s.clientKPITemplates,[clientId]:kpiIds},
        clientKPITemplateHistory:[...(s.clientKPITemplateHistory||[]),{id:uid("tplh"),clientId,kpiIds,at:new Date().toISOString(),by:s.role}]}));
    },
    setReportSection:(section,on)=>setState(s=>({...s,reportConfig:{...s.reportConfig,sections:{...s.reportConfig.sections,[section]:on}}})),

    addRevenueEntry:(e)=>{ addItem("revenueEntries",{...e,id:uid("rev")}); audit("Revenue logged", `${e.category}: KES ${e.amount}`); },
    deleteRevenueEntry:(id)=>deleteItem("revenueEntries",id),
    addExpenseEntry:(e)=>{ addItem("expenseEntries",{...e,id:uid("exp")}); audit("Expense logged", `${e.category}: KES ${e.amount}`); },
    deleteExpenseEntry:(id)=>deleteItem("expenseEntries",id),
    addReceipt:(r)=>addItem("receipts",{...r,id:uid("rcpt")}),
    deleteReceipt:(id)=>deleteItem("receipts",id),
    addDecision:(d)=>{ addItem("decisionsLog",{...d,id:uid("dec")}); audit("Decision logged", d.decision); },

    // Tasks
    addTask:(t)=>{ addItem("tasks",{...t,id:uid("tsk"),comments:t.comments||[],recurrence:t.recurrence||"none",category:t.category||"General",linkedContentId:t.linkedContentId||null,subtasks:t.subtasks||[],ragOverride:t.ragOverride||null,blockedBy:t.blockedBy||[],estimateHrs:t.estimateHrs||null,loggedHrs:t.loggedHrs||0}); audit("Task created", t.title); },
    updateTask:(id,patch)=>updateItem("tasks",id,patch),
    deleteTask:(id)=>deleteItem("tasks",id),
    setTaskRAG:(id,rag)=>{ updateItem("tasks",id,{ragOverride:rag}); const t=state.tasks.find(x=>x.id===id); audit("Task flag set", `${t?.title||id} \u2192 ${rag||"auto"}`); },
    setTaskBlockers:(id,blockedBy)=>updateItem("tasks",id,{blockedBy}),
    logTaskTime:(id,hrs)=>setState(s=>({...s,tasks:s.tasks.map(x=>x.id===id?{...x,loggedHrs:(x.loggedHrs||0)+hrs}:x)})),
    setTaskLoggedHours:(id,hrs)=>updateItem("tasks",id,{loggedHrs:hrs}),
    bulkUpdateTasks:(ids,patch)=>{ setState(s=>({...s,tasks:s.tasks.map(x=>ids.includes(x.id)?{...x,...patch}:x)})); audit("Bulk task update", `${ids.length} task(s): ${Object.keys(patch).join(", ")}`); },
    bulkDeleteTasks:(ids)=>{ setState(s=>({...s,tasks:s.tasks.filter(x=>!ids.includes(x.id))})); audit("Bulk task delete", `${ids.length} task(s) removed`); },
    addTaskTemplate:(tpl)=>{ addItem("taskTemplates",{...tpl,id:uid("tsktpl")}); audit("Task template saved", tpl.title); },
    updateTaskTemplate:(id,patch)=>updateItem("taskTemplates",id,patch),
    deleteTaskTemplate:(id)=>deleteItem("taskTemplates",id),
    applyTaskTemplate:(tplId,overrides)=>{
      const tpl = state.taskTemplates.find(t=>t.id===tplId); if(!tpl) return;
      actions.addTask({ title:tpl.title, description:tpl.description||"", assignee:overrides.assignee, assignedBy:overrides.assignedBy, dueDate:overrides.dueDate||"", status:"Todo", priority:tpl.priority||"medium", clientId:overrides.clientId||null, recurrence:"none", category:tpl.category||"General", subtasks:(tpl.subtasks||[]).map(item=>({item,done:false})), estimateHrs:tpl.estimateHrs||null });
    },
    toggleTaskSubtask:(id,idx)=>setState(s=>({...s,tasks:s.tasks.map(x=>x.id===id?{...x,subtasks:x.subtasks.map((it,i)=>i===idx?{...it,done:!it.done}:it)}:x)})),
    addTaskSubtask:(id,item)=>setState(s=>({...s,tasks:s.tasks.map(x=>x.id===id?{...x,subtasks:[...(x.subtasks||[]),{item,done:false}]}:x)})),
    removeTaskSubtask:(id,idx)=>setState(s=>({...s,tasks:s.tasks.map(x=>x.id===id?{...x,subtasks:x.subtasks.filter((_,i)=>i!==idx)}:x)})),
    createContentTask:(t)=>{
      const contentId = uid("ct");
      const taskId = uid("tsk");
      const client = state.clients.find(c=>c.id===t.clientId);
      setState(s=>({...s,
        content:[...s.content,{ id:contentId, title:t.title, client: client?.name||"", owner:t.assignee, type:t.contentType||"Blog", brief:t.description||"", stage:"Idea", priority:t.priority||"medium", deadline:t.dueDate||"", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:new Date().toISOString(), linkedTaskId:taskId, checklist:(window.JDOS_DATA.contentApprovalChecklists[t.contentType||"Blog"]||[]).map(item=>({item,done:false})) }],
        tasks:[...s.tasks,{ id:taskId, title:t.title, description:t.description||"", assignee:t.assignee, assignedBy:t.assignedBy, dueDate:t.dueDate||"", status:"Todo", priority:t.priority||"medium", clientId:t.clientId||null, recurrence:"none", comments:[], category:"Content", linkedContentId:contentId }]
      }));
      audit("Content task created", `${t.title} → pipeline item + task`);
    },
    moveTaskStatus:(id,status)=>{
      updateItem("tasks",id,{status});
      const t = state.tasks.find(x=>x.id===id);
      if(status==="Done" && t && t.recurrence && t.recurrence!=="none" && t.dueDate){
        const next = new Date(t.dueDate);
        if(t.recurrence==="weekly") next.setDate(next.getDate()+7);
        else if(t.recurrence==="monthly") next.setMonth(next.getMonth()+1);
        const nextDue = next.toISOString().slice(0,10);
        addItem("tasks",{...t,id:uid("tsk"),status:"Todo",dueDate:nextDue,comments:[]});
        audit("Recurring task re-created", `${t.title} → next due ${nextDue}`);
      }
    },
    addTaskComment:(id,text,author)=>setState(s=>({...s,tasks:s.tasks.map(x=>x.id===id?{...x,comments:[...(x.comments||[]),{id:uid("cm"),text,author,at:new Date().toISOString()}]}:x)})),

    // Service requests (client ↔ staff)
    addServiceRequest:(r)=>{
      const client = state.clients.find(c=>c.id===r.clientId);
      addItem("serviceRequests",{...r,id:uid("sr"),status:"New",createdAt:new Date().toISOString().slice(0,10),createdAtISO:new Date().toISOString(),response:"",messages:[],priority:r.priority||"medium",assignee:r.assignee||client?.am||"",attachments:r.attachments||[],internalNotes:r.internalNotes||[],firstResponseAt:null,resolvedAt:null,csat:null,reopenCount:0,loggedBy:r.loggedBy||"client",linkedTaskId:null});
      audit("Service request logged", r.title);
    },
    updateServiceRequest:(id,patch)=>updateItem("serviceRequests",id,{...patch,lastActivityAt:new Date().toISOString()}),
    addServiceRequestMessage:(id,text,author,isStaff)=>setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,messages:[...(x.messages||[]),{id:uid("msg"),text,author,at:new Date().toISOString()}],firstResponseAt:(isStaff && !x.firstResponseAt)?new Date().toISOString():x.firstResponseAt,lastActivityAt:new Date().toISOString()}:x)})),
    addServiceRequestInternalNote:(id,text,author)=>{
      const mentioned = (window.JDOS_DATA.roster||[]).filter(name=>text.includes("@"+name));
      setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,internalNotes:[...(x.internalNotes||[]),{id:uid("nt"),text,author,at:new Date().toISOString()}],watchers:[...new Set([...(x.watchers||[]),...mentioned])],lastActivityAt:new Date().toISOString()}:x)}));
      if(mentioned.length) audit("Team looped into request", `${mentioned.join(", ")} → ${state.serviceRequests.find(x=>x.id===id)?.title||id}`);
    },
    markRequestRead:(id,person)=>setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,readBy:{...(x.readBy||{}),[person]:new Date().toISOString()}}:x)})),
    addServiceRequestAttachment:(id,att)=>setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,attachments:[...(x.attachments||[]),att]}:x)})),
    removeServiceRequestAttachment:(id,attId)=>setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,attachments:(x.attachments||[]).filter(a=>a.id!==attId)}:x)})),
    resolveServiceRequest:(id)=>{ updateItem("serviceRequests",id,{status:"Resolved",resolvedAt:new Date().toISOString(),lastActivityAt:new Date().toISOString()}); const r=state.serviceRequests.find(x=>x.id===id); audit("Service request resolved", r?.title||id); },
    reopenServiceRequest:(id)=>setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,status:"In Review",resolvedAt:null,reopenCount:(x.reopenCount||0)+1,lastActivityAt:new Date().toISOString()}:x)})),
    setRequestCSAT:(id,stars,comment)=>updateItem("serviceRequests",id,{csat:{stars,comment,at:new Date().toISOString()},lastActivityAt:new Date().toISOString()}),
    bulkUpdateServiceRequests:(ids,patch)=>{ setState(s=>({...s,serviceRequests:s.serviceRequests.map(x=>ids.includes(x.id)?{...x,...patch}:x)})); audit("Bulk request update", `${ids.length} request(s): ${Object.keys(patch).join(", ")}`); },
    bulkDeleteServiceRequests:(ids)=>{ setState(s=>({...s,serviceRequests:s.serviceRequests.filter(x=>!ids.includes(x.id))})); audit("Bulk request delete", `${ids.length} request(s) removed`); },
    escalateServiceRequest:(id)=>{ updateItem("serviceRequests",id,{priority:"high",escalated:true,lastActivityAt:new Date().toISOString()}); const r=state.serviceRequests.find(x=>x.id===id); audit("Request auto-escalated (SLA breach)", r?.title||id); },
    mergeServiceRequests:(keepId,mergeId)=>{
      const keep = state.serviceRequests.find(x=>x.id===keepId);
      const merge = state.serviceRequests.find(x=>x.id===mergeId);
      if(!keep||!merge) return;
      setState(s=>({...s,serviceRequests:s.serviceRequests
        .map(x=>x.id===keepId?{...x,messages:[...(x.messages||[]),{id:uid("msg"),text:`[Merged from duplicate] ${merge.title}: ${merge.description}`,author:"System",at:new Date().toISOString()}],attachments:[...(x.attachments||[]),...(merge.attachments||[])]}:x)
        .filter(x=>x.id!==mergeId)
      }));
      audit("Requests merged", `${merge.title} → ${keep.title}`);
    },
    addCannedReply:(text)=>setState(s=>({...s,cannedReplies:[...(s.cannedReplies||[]),{id:uid("cr"),text}]})),
    deleteCannedReply:(id)=>setState(s=>({...s,cannedReplies:(s.cannedReplies||[]).filter(x=>x.id!==id)})),
    convertRequestToTask:(id)=>{
      const r = state.serviceRequests.find(x=>x.id===id); if(!r) return;
      const client = state.clients.find(c=>c.id===r.clientId);
      const taskId = uid("tsk");
      setState(s=>({...s,
        tasks:[...s.tasks,{ id:taskId, title:r.title, description:r.description||"", assignee:r.assignee||client?.am||"", assignedBy:"Service Requests", dueDate:"", status:"Todo", priority:r.priority||"medium", clientId:r.clientId, recurrence:"none", comments:[], category:"General", subtasks:[], blockedBy:[], estimateHrs:null, loggedHrs:0, ragOverride:null, linkedRequestId:id }],
        serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,linkedTaskId:taskId,status:x.status==="New"?"In Review":x.status}:x),
      }));
      audit("Service request converted to task", r.title);
    },
    convertRequestToContent:(id,contentType)=>{
      const r = state.serviceRequests.find(x=>x.id===id); if(!r) return;
      const client = state.clients.find(c=>c.id===r.clientId);
      const contentId = uid("ct");
      setState(s=>({...s,
        content:[...s.content,{ id:contentId, title:r.title, client: client?.name||"", owner:r.assignee||client?.am||"", type:contentType||"Blog", brief:r.description||"", stage:"Idea", priority:r.priority||"medium", deadline:"", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:new Date().toISOString(), linkedRequestId:id, checklist:(window.JDOS_DATA.contentApprovalChecklists[contentType||"Blog"]||[]).map(item=>({item,done:false})) }],
        serviceRequests:s.serviceRequests.map(x=>x.id===id?{...x,linkedContentId:contentId,status:x.status==="New"?"In Review":x.status}:x),
      }));
      audit("Service request converted to content pipeline item", r.title);
    },

    // Pipeline verification + bulk import
    verifyLead:(id)=>{ updateItem("leads",id,{verified:true}); const l=state.leads.find(x=>x.id===id); audit("Lead verified", l?.company||id); },
    addLeadsBulk:(leads)=>{ setState(s=>({...s,leads:[...s.leads, ...leads.map(l=>({...l,id:uid("ld")}))]})); audit("Bulk leads imported", `${leads.length} leads added`); },

    addChatMessage:(channel,text,author,opts={})=>{
      const id=uid("chat");
      addItem("chatMessages",{channel,text,author,id,at:new Date().toISOString(),reactions:{},replyToId:opts.replyToId||null,attachments:opts.attachments||[],pinned:false,edited:false,deleted:false,system:opts.system||false});
      const broadcast = text.includes("@channel")||text.includes("@here");
      const mentioned = broadcast ? (window.JDOS_DATA.roster||[]).filter(n=>n!==author) : (window.JDOS_DATA.roster||[]).filter(name=>name!==author && text.includes("@"+name));
      if(mentioned.length) audit("Team mentioned in chat", `${broadcast?"Everyone":mentioned.join(", ")} in #${channel}`);
    },
    editChatMessage:(id,text)=>updateItem("chatMessages",id,{text,edited:true}),
    deleteChatMessage:(id)=>updateItem("chatMessages",id,{deleted:true,text:""}),
    toggleChatReaction:(id,emoji,person)=>setState(s=>({...s,chatMessages:s.chatMessages.map(m=>{
      if(m.id!==id) return m;
      const cur = m.reactions?.[emoji]||[];
      const next = cur.includes(person) ? cur.filter(p=>p!==person) : [...cur,person];
      return {...m,reactions:{...m.reactions,[emoji]:next}};
    })})),
    togglePinChatMessage:(id)=>updateItem("chatMessages",id,{pinned:!state.chatMessages.find(m=>m.id===id)?.pinned}),
    addChatChannel:(name)=>{ if(!name.trim()) return; setState(s=>({...s,chatChannels:[...new Set([...s.chatChannels,name.trim()])]})); audit("Chat channel created", name.trim()); },
    archiveChatChannel:(name)=>setState(s=>({...s,chatChannels:s.chatChannels.filter(c=>c!==name)})),
    markChatRead:(channelKey,person)=>setState(s=>({...s,chatReadState:{...s.chatReadState,[person]:{...(s.chatReadState[person]||{}),[channelKey]:new Date().toISOString()}}})),
    toggleStarMessage:(id,person)=>setState(s=>{
      const cur = s.chatStarred[person]||[];
      const next = cur.includes(id) ? cur.filter(x=>x!==id) : [...cur,id];
      return {...s,chatStarred:{...s.chatStarred,[person]:next}};
    }),
    setChatTyping:(channel,person)=>setState(s=>({...s,chatTyping:{...s.chatTyping,[channel]:{...(s.chatTyping[channel]||{}),[person]:Date.now()}}})),
    clearChatTyping:(channel,person)=>setState(s=>{ const ch={...(s.chatTyping[channel]||{})}; delete ch[person]; return {...s,chatTyping:{...s.chatTyping,[channel]:ch}}; }),
    dmKey:(a,b)=>"dm::"+[a,b].sort().join("::"),

    // Reimbursements — anyone below Director submits, Director approves; approval posts to expense ledger
    addReimbursement:(r)=>{ addItem("reimbursements",{...r,id:uid("rb"),status:"Pending",approvedBy:"",note:""}); audit("Reimbursement submitted", `${r.submittedBy}: KES ${r.amount} (${r.category})`); },
    approveReimbursement:(id,approvedBy)=>{
      const r = state.reimbursements.find(x=>x.id===id);
      updateItem("reimbursements",id,{status:"Approved",approvedBy});
      if(r) addItem("expenseEntries",{id:uid("exp"),category:`Reimbursement — ${r.submittedBy} (${r.category})`,amount:r.amount,date:r.date,status:"Paid",note:r.description});
      audit("Reimbursement approved", `${r?.submittedBy||id}: KES ${r?.amount}`);
    },
    rejectReimbursement:(id,note)=>{ updateItem("reimbursements",id,{status:"Rejected",note}); const r=state.reimbursements.find(x=>x.id===id); audit("Reimbursement rejected", r?.submittedBy||id); },
    updateReimbursement:(id,patch)=>{ updateItem("reimbursements",id,patch); audit("Reimbursement edited", id); },
    deleteReimbursement:(id)=>{ const r=state.reimbursements.find(x=>x.id===id); deleteItem("reimbursements",id); audit("Reimbursement deleted", r?.submittedBy||id); },
    recommendReimbursement:(id,by)=>{ updateItem("reimbursements",id,{status:"Ops-Recommended",recommendedBy:by}); const r=state.reimbursements.find(x=>x.id===id); audit("Reimbursement recommended for Director approval", `${r?.submittedBy}: KES ${r?.amount}`); },

    // Reporting: per-client section override + custom KPIs + client requests
    setClientReportSection:(clientId,section,on)=>setState(s=>({...s,clientReportSections:{...s.clientReportSections,[clientId]:{...(s.clientReportSections[clientId]||{}),[section]:on}}})),
    addCustomKPI:(clientId,kpi)=>setState(s=>({...s,clientCustomKPIs:{...s.clientCustomKPIs,[clientId]:[...(s.clientCustomKPIs[clientId]||[]),{...kpi,id:uid("ckpi")}]}})),
    removeCustomKPI:(clientId,kpiId)=>setState(s=>({...s,clientCustomKPIs:{...s.clientCustomKPIs,[clientId]:(s.clientCustomKPIs[clientId]||[]).filter(k=>k.id!==kpiId)}})),
    requestReportKPI:(clientId,label)=>{
      addItem("reportRequests",{id:uid("rr"),clientId,kpiId:uid("kpi"),label,status:"Pending",requestedAt:new Date().toISOString().slice(0,10)});
      const c = state.clients.find(x=>x.id===clientId);
      if(c) addItem("tasks",{id:uid("tsk"),title:`Review KPI request: "${label}" — ${c.name}`,description:`${c.name} requested a new metric to track: "${label}". Approve or reject in Reporting.`,assignee:c.am,assignedBy:"System",dueDate:new Date().toISOString().slice(0,10),status:"Todo",priority:"medium",clientId:c.id,comments:[]});
    },
    approveReportRequest:(id)=>{
      const r = state.reportRequests.find(x=>x.id===id);
      if(r){
        setState(s=>({...s,clientCustomKPIs:{...s.clientCustomKPIs,[r.clientId]:[...(s.clientCustomKPIs[r.clientId]||[]),{id:r.kpiId,label:r.label,unit:"count"}]}}));
        updateItem("reportRequests",id,{status:"Approved"});
        audit("Client KPI request approved", `${r.label} for ${r.clientId}`);
      }
    },
    rejectReportRequest:(id)=>updateItem("reportRequests",id,{status:"Rejected"}),
    deleteReportRequest:(id)=>deleteItem("reportRequests",id),
    deleteKpiEntry:(id)=>{ const e=state.kpiEntries.find(x=>x.id===id); deleteItem("kpiEntries",id); audit("KPI report deleted", e?`${e.clientId} · ${e.month}`:id); },

    // Report sign-off — Director/HOO signs, Strategy Lead cosigns
    signReport:(id,person,roleLabel)=>{ updateItem("kpiEntries",id,{signOff:{...(state.kpiEntries.find(x=>x.id===id)?.signOff||{}),signedBy:person,signedRole:roleLabel,signedAt:new Date().toISOString()}}); audit("Report signed off",`${roleLabel}: ${person}`); },
    cosignReport:(id,person)=>{ updateItem("kpiEntries",id,{signOff:{...(state.kpiEntries.find(x=>x.id===id)?.signOff||{}),cosignedBy:person,cosignedAt:new Date().toISOString()}}); audit("Report cosigned (Strategy)",person); },
    resetReportSignOff:(id)=>{ updateItem("kpiEntries",id,{signOff:null}); audit("Report sign-off reset",id); },

    // Client strategic recommendations (Strategy Lead / Director)
    addRecommendation:(clientId,rec)=>setState(s=>({...s,clientRecommendations:{...s.clientRecommendations,[clientId]:[...(s.clientRecommendations[clientId]||[]),{...rec,id:uid("rec"),at:new Date().toISOString(),status:"open"}]}})),
    updateRecommendation:(clientId,recId,patch)=>setState(s=>({...s,clientRecommendations:{...s.clientRecommendations,[clientId]:(s.clientRecommendations[clientId]||[]).map(r=>r.id===recId?{...r,...patch}:r)}})),
    deleteRecommendation:(clientId,recId)=>setState(s=>({...s,clientRecommendations:{...s.clientRecommendations,[clientId]:(s.clientRecommendations[clientId]||[]).filter(r=>r.id!==recId)}})),

    // Finance: budgets
    addBudget:(b)=>addItem("budgets",{...b,id:uid("bud")}),
    updateBudget:(id,patch)=>updateItem("budgets",id,patch),
    deleteBudget:(id)=>deleteItem("budgets",id),

    // Chart of Accounts — full CRUD
    addAccount:(a)=>addItem("chartOfAccounts",{...a,id:uid("coa")}),
    updateAccount:(id,patch)=>updateItem("chartOfAccounts",id,patch),
    deleteAccount:(id)=>deleteItem("chartOfAccounts",id),

    // Double-entry journal
    addJournalEntry:(j)=>{ addItem("journalEntries",{...j,id:uid("je")}); audit("Journal entry posted", `${j.memo}: KES ${j.amount}`); },
    updateJournalEntry:(id,patch)=>updateItem("journalEntries",id,patch),
    deleteJournalEntry:(id)=>deleteItem("journalEntries",id),

    // Recurring invoice templates
    addRecurringTemplate:(t)=>addItem("recurringInvoiceTemplates",{...t,id:uid("rt"),active:true}),
    updateRecurringTemplate:(id,patch)=>updateItem("recurringInvoiceTemplates",id,patch),
    deleteRecurringTemplate:(id)=>deleteItem("recurringInvoiceTemplates",id),
    generateFromTemplate:(id)=>{
      const t = state.recurringInvoiceTemplates.find(x=>x.id===id); if(!t) return;
      const today = new Date().toISOString().slice(0,10);
      addItem("invoices",{id:uid("inv"),client:t.client,amount:t.amount,status:"Pending",daysOverdue:0,date:today,dueDate:today,invoiceNumber:"INV-"+Math.floor(1000+Math.random()*9000),vatRate:0.16});
      updateItem("recurringInvoiceTemplates",id,{lastGenerated:today});
      audit("Recurring invoice generated", `${t.client}: KES ${t.amount}`);
    },

    // Bank reconciliation
    addBankTransaction:(b)=>addItem("bankTransactions",{...b,id:uid("bt"),reconciled:false}),
    updateBankTransaction:(id,patch)=>updateItem("bankTransactions",id,patch),
    toggleReconciled:(id)=>setState(s=>({...s,bankTransactions:s.bankTransactions.map(b=>b.id===id?{...b,reconciled:!b.reconciled}:b)})),
    deleteBankTransaction:(id)=>deleteItem("bankTransactions",id),

    // Payroll tax model — fully editable by Director, nothing hardcoded
    updatePayrollTaxModel:(patch)=>{ setState(s=>({...s,payrollTaxModel:{...s.payrollTaxModel,...patch}})); audit("Payroll tax settings updated", Object.keys(patch).join(", ")); },
    updatePayeBand:(idx,patch)=>setState(s=>({...s,payrollTaxModel:{...s.payrollTaxModel,paye:s.payrollTaxModel.paye.map((b,i)=>i===idx?{...b,...patch}:b)}})),
    addPayeBand:(band)=>setState(s=>({...s,payrollTaxModel:{...s.payrollTaxModel,paye:[...s.payrollTaxModel.paye,band].sort((a,b)=>a.upTo-b.upTo)}})),
    removePayeBand:(idx)=>setState(s=>({...s,payrollTaxModel:{...s.payrollTaxModel,paye:s.payrollTaxModel.paye.filter((_,i)=>i!==idx)}})),
    setEmployeeGross:(id,grossMonthly)=>updateItem("employees",id,{grossMonthly}),
    setEmployeeShaStatus:(id,shaStatus)=>updateItem("employees",id,{shaStatus}),
    addLoanDeduction:(empId,loan)=>setState(s=>({...s,employees:s.employees.map(e=>e.id===empId?{...e,loanDeductions:[...(e.loanDeductions||[]),{...loan,id:uid("loan")}]}:e)})),
    updateLoanDeduction:(empId,loanId,patch)=>setState(s=>({...s,employees:s.employees.map(e=>e.id===empId?{...e,loanDeductions:(e.loanDeductions||[]).map(l=>l.id===loanId?{...l,...patch}:l)}:e)})),
    removeLoanDeduction:(empId,loanId)=>setState(s=>({...s,employees:s.employees.map(e=>e.id===empId?{...e,loanDeductions:(e.loanDeductions||[]).filter(l=>l.id!==loanId)}:e)})),
    updateStatutoryDueDates:(patch)=>setState(s=>({...s,statutoryDueDates:{...s.statutoryDueDates,...patch}})),
    generatePayslipFromPayroll:(empId,month)=>{
      const e = state.employees.find(x=>x.id===empId); if(!e) return;
      const r = computePayrollCost(e.grossMonthly||0, e.contractType, (e.loanDeductions||[]).reduce((a,l)=>a+l.amount,0));
      const net = e.contractType==="Contractor" ? r.netToContractor : r.netPay;
      addItem("payslipLog",{id:uid("ps"),employee:e.name,month,gross:e.grossMonthly||0,deductions:(e.grossMonthly||0)-net,net,status:"Pending"});
      audit("Payslip generated from live payroll settings", `${e.name} — ${month}`);
    },

    // Package definitions — editable growth journeys used across health scoring, reporting, forecasting
    updatePackageJourney:(pkg,patch)=>{ setState(s=>({...s,packageJourneys:{...s.packageJourneys,[pkg]:{...s.packageJourneys[pkg],...patch}}})); audit("Package journey updated", pkg); },
    setPackageMilestones:(pkg,milestones)=>setState(s=>({...s,packageJourneys:{...s.packageJourneys,[pkg]:{...s.packageJourneys[pkg],milestones}}})),
    setPackagePrimaryKPIs:(pkg,kpiIds)=>setState(s=>({...s,packageJourneys:{...s.packageJourneys,[pkg]:{...s.packageJourneys[pkg],primaryKPIs:kpiIds}}})),

    // Finance: forecast scenarios
    saveForecastScenario:(sc)=>{ addItem("forecastScenarios",{...sc,id:uid("fsc"),createdAt:new Date().toISOString()}); audit("Forecast scenario saved", sc.name); },
    deleteForecastScenario:(id)=>deleteItem("forecastScenarios",id),

    // HR: employees
    addEmployee:(e)=>{ addItem("employees",{...e,id:uid("emp")}); audit("Employee added", e.name); },
    updateEmployee:(id,patch)=>updateItem("employees",id,patch),
    deleteEmployee:(id)=>{ const e=state.employees.find(x=>x.id===id); deleteItem("employees",id); audit("Employee removed", e?.name||id); },

    // HR: leave
    addLeaveRequest:(l)=>{ addItem("leaveRequests",{...l,id:uid("lv"),status:"Pending",approvedBy:""}); audit("Leave requested", `${l.employee}: ${l.type} (${l.days}d)`); },
    approveLeave:(id,approvedBy)=>{ updateItem("leaveRequests",id,{status:"Approved",approvedBy}); const l=state.leaveRequests.find(x=>x.id===id); audit("Leave approved", `${l?.employee}: ${l?.type}`); },
    rejectLeave:(id,approvedBy)=>{ updateItem("leaveRequests",id,{status:"Rejected",approvedBy}); const l=state.leaveRequests.find(x=>x.id===id); audit("Leave rejected", `${l?.employee}: ${l?.type}`); },
    deleteLeaveRequest:(id)=>deleteItem("leaveRequests",id),
    attachLeaveDocument:(id,doc)=>updateItem("leaveRequests",id,{document:doc}),

    // HR: appraisals
    addAppraisal:(a)=>addItem("appraisals",{...a,id:uid("ap")}),
    updateAppraisal:(id,patch)=>updateItem("appraisals",id,patch),
    deleteAppraisal:(id)=>deleteItem("appraisals",id),

    // HR: onboarding
    addOnboardingItem:(o)=>addItem("onboardingItems",{...o,id:uid("ob")}),
    toggleOnboardingItem:(id)=>setState(s=>({...s,onboardingItems:s.onboardingItems.map(x=>x.id===id?{...x,done:!x.done}:x)})),
    deleteOnboardingItem:(id)=>deleteItem("onboardingItems",id),
    updateOnboardingTemplate:(type,steps)=>{ setState(s=>({...s,onboardingTemplates:{...s.onboardingTemplates,[type]:steps}})); audit("Onboarding template updated", type); },
    addOnboardingTemplateType:(type)=>setState(s=>({...s,onboardingTemplates:{...s.onboardingTemplates,[type]:s.onboardingTemplates[type]||[]}})),

    // Assets/equipment register
    addAsset:(a)=>{ addItem("assets",{...a,id:uid("as")}); audit("Asset issued", `${a.item} → ${a.employee}`); },
    updateAsset:(id,patch)=>updateItem("assets",id,patch),
    returnAsset:(id)=>{ updateItem("assets",id,{status:"Returned"}); audit("Asset returned", id); },
    deleteAsset:(id)=>deleteItem("assets",id),

    // Goals / OKRs
    addGoal:(g)=>addItem("goals",{...g,id:uid("g")}),
    updateGoal:(id,patch)=>updateItem("goals",id,patch),
    deleteGoal:(id)=>deleteItem("goals",id),

    // Talent pool
    addTalent:(t)=>addItem("talentPool",{...t,id:uid("tp")}),
    updateTalent:(id,patch)=>updateItem("talentPool",id,patch),
    deleteTalent:(id)=>deleteItem("talentPool",id),

    // Recognition log
    addRecognition:(r)=>{ addItem("recognitionLog",{...r,id:uid("rg"),date:new Date().toISOString().slice(0,10)}); audit("Recognition logged", `${r.employee}: ${r.note}`); },
    deleteRecognition:(id)=>deleteItem("recognitionLog",id),

    // Contractor payables
    addContractorPayable:(p)=>addItem("contractorPayables",{...p,id:uid("cp")}),
    updateContractorPayable:(id,patch)=>updateItem("contractorPayables",id,patch),
    deleteContractorPayable:(id)=>deleteItem("contractorPayables",id),

    // Policy acknowledgment
    acknowledgePolicy:(docName,employeeName)=>setState(s=>({...s,policyAcknowledgments:{...s.policyAcknowledgments,[docName]:[...new Set([...(s.policyAcknowledgments[docName]||[]),employeeName])]}})),

    // Employee pulse (satisfaction) — mirrors client 5-star pattern
    addEmployeePulse:(employee,stars,comment)=>{
      const month = new Date().toISOString().slice(0,7);
      setState(s=>({...s,employeePulse:[...s.employeePulse.filter(p=>!(p.employee===employee&&p.month===month)),{employee,month,stars,comment}]}));
    },

    // HR: payslip log
    addPayslip:(p)=>addItem("payslipLog",{...p,id:uid("ps")}),
    updatePayslip:(id,patch)=>updateItem("payslipLog",id,patch),
    deletePayslip:(id)=>deleteItem("payslipLog",id),

    // Admin: users, company settings, documents
    addStaffUser:(u)=>{ addItem("staffDirectory",{...u,id:uid("u"),active:true}); audit("Staff user added", u.name); },
    addCustomStaffRole:(name, roleType)=>{
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
      const roleKey = `${roleType}-${slug}`;
      const template = roleType==="ops2" ? BASE_ROLE_DEFS.ops : BASE_ROLE_DEFS["am-derrick"];
      const newRole = { ...template, label: roleType==="ops2"?`Head of Operations — ${name}`:`Account Manager — ${name}`, person:name, employeeName:name };
      setState(s=>({...s,customRoles:{...s.customRoles,[roleKey]:newRole}}));
      audit("New role created", `${newRole.label} (${roleKey})`);
      return roleKey;
    },
    removeCustomStaffRole:(roleKey)=>setState(s=>{ const cr={...s.customRoles}; delete cr[roleKey]; return {...s,customRoles:cr}; }),
    setRoleFeatureFlag:(roleKey,module,featureKey,value)=>{
      const current = ROLE_DEFS[roleKey]?.featureFlags||{};
      const patch = { featureFlags: { ...current, [module]: { ...(current[module]||{}), [featureKey]: value } } };
      if(state.customRoles[roleKey]) setState(s=>({...s,customRoles:{...s.customRoles,[roleKey]:{...s.customRoles[roleKey],...patch}}}));
      else setState(s=>({...s,roleOverrides:{...s.roleOverrides,[roleKey]:{...(s.roleOverrides[roleKey]||{}),...patch}}}));
    },
    updateAnyRole:(roleKey,patch)=>{
      setState(s=>{
        if(s.customRoles[roleKey]) return {...s,customRoles:{...s.customRoles,[roleKey]:{...s.customRoles[roleKey],...patch}}};
        return {...s,roleOverrides:{...s.roleOverrides,[roleKey]:{...(s.roleOverrides[roleKey]||{}),...patch}}};
      });
      audit("Role permissions updated", roleKey);
    },
    deleteAnyRole:(roleKey)=>{
      setState(s=>{
        const cr={...s.customRoles}; delete cr[roleKey];
        const ro={...s.roleOverrides}; delete ro[roleKey];
        return {...s,customRoles:cr,roleOverrides:ro};
      });
      audit("Role deleted", roleKey);
    },
    addBIDashboard:(name)=>{ const id=uid("dash"); addItem("biDashboards",{id,name,widgets:[]}); return id; },
    renameBIDashboard:(id,name)=>updateItem("biDashboards",id,{name}),
    deleteBIDashboard:(id)=>deleteItem("biDashboards",id),
    addBIWidget:(dashId,widget)=>setState(s=>({...s,biDashboards:s.biDashboards.map(d=>d.id===dashId?{...d,widgets:[...d.widgets,{...widget,id:uid("wid")}]}:d)})),
    updateBIWidget:(dashId,widgetId,patch)=>setState(s=>({...s,biDashboards:s.biDashboards.map(d=>d.id===dashId?{...d,widgets:d.widgets.map(w=>w.id===widgetId?{...w,...patch}:w)}:d)})),
    removeBIWidget:(dashId,widgetId)=>setState(s=>({...s,biDashboards:s.biDashboards.map(d=>d.id===dashId?{...d,widgets:d.widgets.filter(w=>w.id!==widgetId)}:d)})),
    createPersonalRole:(name, baseKey, ownOnly)=>{
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
      let template, department, isProduction=false;
      if(baseKey==="md"){ template = BASE_ROLE_DEFS.md; department="Directors"; }
      else if(baseKey==="ops"){ template = BASE_ROLE_DEFS.ops; department="Operations"; }
      else if(baseKey==="am"){ template = BASE_ROLE_DEFS["am-derrick"]; department="Account Management"; }
      else { const tpl = state.roleTemplates[baseKey]; if(!tpl) return null; template = tpl; department = tpl.department; isProduction = !!tpl.isProduction; }
      const roleKey = `${baseKey}-${slug}`;
      const newRole = { ...template, label:`${department} — ${name}`, person:name, employeeName:name, department, isProduction, ownOnly: ownOnly!==undefined?ownOnly:template.ownOnly };
      setState(s=>({...s,customRoles:{...s.customRoles,[roleKey]:newRole}}));
      audit("New role created", `${newRole.label} (${roleKey})`);
      return roleKey;
    },
    addRoleTemplate:(tpl)=>{ const key="tpl-"+uid("t"); setState(s=>({...s,roleTemplates:{...s.roleTemplates,[key]:tpl}})); audit("Role template created", tpl.label); return key; },
    updateRoleTemplate:(key,patch)=>setState(s=>({...s,roleTemplates:{...s.roleTemplates,[key]:{...s.roleTemplates[key],...patch}}})),
    deleteRoleTemplate:(key)=>setState(s=>{ const rt={...s.roleTemplates}; delete rt[key]; return {...s,roleTemplates:rt}; }),
    updateStaffUser:(id,patch)=>{ updateItem("staffDirectory",id,patch); audit("Staff user updated", patch.name||id); },
    toggleStaffUserActive:(id)=>setState(s=>({...s,staffDirectory:s.staffDirectory.map(x=>x.id===id?{...x,active:!x.active}:x)})),
    deleteStaffUser:(id)=>deleteItem("staffDirectory",id),
    updateCompanySettings:(patch)=>{ setState(s=>({...s,companySettings:{...s.companySettings,...patch}})); audit("Company settings updated", Object.keys(patch).join(", ")); },
    addDocument:(d)=>{ addItem("documents",{...d,id:uid("doc"),uploadedAt:new Date().toISOString().slice(0,10)}); audit("Document uploaded", d.name); },
    deleteDocument:(id)=>{ const d=state.documents.find(x=>x.id===id); deleteItem("documents",id); audit("Document deleted", d?.name||id); },
    addKPICatalogItem:(item)=>{ setState(s=>({...s,kpiCatalog:[...(s.kpiCatalog||window.JDOS_DATA.kpiCatalog),{...item,id:uid("kpi")}]})); audit("KPI catalog item added", item.label); },
    updateKPICatalogItem:(id,patch)=>{ setState(s=>({...s,kpiCatalog:(s.kpiCatalog||window.JDOS_DATA.kpiCatalog).map(k=>k.id===id?{...k,...patch}:k)})); audit("KPI catalog item updated", patch.label||id); },
    removeKPICatalogItem:(id)=>{ setState(s=>({...s,kpiCatalog:(s.kpiCatalog||window.JDOS_DATA.kpiCatalog).filter(k=>k.id!==id)})); audit("KPI catalog item removed", id); },
    addReportSectionType:(name)=>{ if(!name.trim()) return; setState(s=>({...s,reportConfig:{...s.reportConfig,sections:{...s.reportConfig.sections,[name.trim()]:true}},companySettings:{...s.companySettings,reportSectionCatalog:[...new Set([...(s.companySettings.reportSectionCatalog||[]),name.trim()])]}})); audit("Report section type added", name.trim()); },
    renameReportSectionType:(oldName,newName)=>{
      if(!newName.trim() || newName===oldName) return;
      setState(s=>{
        const sections={...s.reportConfig.sections}; const val=sections[oldName]; delete sections[oldName]; sections[newName.trim()]=val;
        const clientReportSections = Object.fromEntries(Object.entries(s.clientReportSections).map(([cid,ov])=>{ if(ov && oldName in ov){ const o2={...ov}; o2[newName.trim()]=o2[oldName]; delete o2[oldName]; return [cid,o2]; } return [cid,ov]; }));
        return {...s,reportConfig:{...s.reportConfig,sections},clientReportSections,companySettings:{...s.companySettings,reportSectionCatalog:(s.companySettings.reportSectionCatalog||[]).map(x=>x===oldName?newName.trim():x)}};
      });
      audit("Report section renamed", `${oldName} → ${newName.trim()}`);
    },
    removeReportSectionType:(name)=>{ setState(s=>{ const sections={...s.reportConfig.sections}; delete sections[name]; return {...s,reportConfig:{...s.reportConfig,sections},companySettings:{...s.companySettings,reportSectionCatalog:(s.companySettings.reportSectionCatalog||[]).filter(x=>x!==name)}}; }); audit("Report section type removed", name); },
    updateDocument:(id,patch)=>{ updateItem("documents",id,patch); audit("Document metadata updated", patch.name||id); },

    resetDemoData:()=>{ try{localStorage.removeItem("jdos_store");}catch{}; window.location.reload(); },
  }),[state]);

  useEffectStore(()=>{
    setState(s=>{
      let changed=false;
      const withId=(arr)=>arr.map(x=>{ if(!x.id){changed=true; return {...x,id:uid("seed")};} return x; });
      const ns = {...s,
        clients:withId(s.clients), leads:withId(s.leads), content:withId(s.content),
        invoices:withId(s.invoices), contracts:withId(s.contracts), subscriptions:withId(s.subscriptions),
        team:{...s.team, accountManagers:withId(s.team.accountManagers), production:withId(s.team.production)},
      };
      return changed?ns:s;
    });
  },[]);
  const notifications = useMemo(()=>{
    const list=[];
    state.clients.filter(c=>c.health==="red").forEach(c=>list.push({id:"cr-"+c.id,severity:"red",text:`${c.name} is at risk — payment/communication breakdown`,link:"clients",params:{clientId:c.id}}));
    state.clients.filter(c=>c.health==="amber").forEach(c=>list.push({id:"ca-"+c.id,severity:"amber",text:`${c.name} needs attention`,link:"clients",params:{clientId:c.id}}));
    state.invoices.filter(i=>i.status==="Overdue").forEach(i=>list.push({id:"inv-"+i.id,severity:"red",text:`Invoice overdue: ${i.client} (${i.daysOverdue}d)`,link:"finance",params:{}}));
    state.contracts.filter(c=>c.status.toLowerCase().includes("due")||c.status.toLowerCase().includes("expired")).forEach(c=>list.push({id:"ctr-"+c.id,severity:c.status.toLowerCase().includes("expired")?"red":"amber",text:`Contract: ${c.name} — ${c.status}`,link:"ops",params:{}}));
    state.subscriptions.filter(s=>/^\d{4}-\d{2}-\d{2}$/.test(s.renewal)).forEach(s=>{ const days=Math.round((new Date(s.renewal)-new Date())/86400000); if(days>=0 && days<=14) list.push({id:"sub-"+s.id,severity:days<=3?"red":"amber",text:`Subscription renews in ${days}d: ${s.name}`,link:"ops",params:{}}); });
    (state.incidents||[]).filter(i=>i.status==="Open").forEach(i=>list.push({id:"inc-"+i.id,severity:i.severity==="high"?"red":"amber",text:`Open incident: ${i.title}`,link:"ops",params:{}}));
    (state.generatedContracts||[]).forEach(c=>{
      if(c.approvalStatus==="pending") list.push({id:"gcap-"+c.id,severity:"amber",text:`Contract awaiting approval: ${c.title}`,link:"ops",params:{}});
      if(c.expiresAt){ const days=Math.round((new Date(c.expiresAt)-new Date())/86400000); if(c.status==="Active" && days<=30 && days>=0) list.push({id:"gcexp-"+c.id,severity:days<=7?"red":"amber",text:`Document expiring in ${days}d: ${c.title}`,link:"ops",params:{}}); }
    });
    state.leads.filter(l=>l.stage==="New Lead").forEach(l=>list.push({id:"ld-"+l.id,severity:"amber",text:`${l.company} has had no outreach yet`,link:"pipeline",params:{}}));
    state.leads.forEach(l=>{
      const days = l.stageEnteredAt ? Math.round((new Date()-new Date(l.stageEnteredAt))/(1000*60*60*24)) : 0;
      if(days>14 && l.stage!=="Onboarding") list.push({id:"stale-"+l.id,severity:"amber",text:`${l.company} has been stuck in "${l.stage}" for ${days} days`,link:"pipeline",params:{}});
    });
    state.content.filter(c=>c.approval==="pending").forEach(c=>list.push({id:"appr-"+c.id,severity:"amber",text:`${c.title} awaiting client approval`,link:"content",params:{}}));
    const today = new Date().toISOString().slice(0,10);
    state.tasks.filter(t=>t.status!=="Done" && t.dueDate && t.dueDate<today).forEach(t=>list.push({id:"tsk-"+t.id,severity:"red",text:`✉ Reminder queued — overdue task: ${t.title} (${t.assignee})`,link:"tasks",params:{}}));
    const me = role.person;
    if(me){
      state.tasks.forEach(t=>(t.comments||[]).forEach(cm=>{ if(cm.text.includes("@"+me)) list.push({id:"mn-tsk-"+cm.id,severity:"amber",text:`💬 ${cm.author} mentioned you on task: ${t.title}`,link:"tasks",params:{}}); }));
      state.content.forEach(c=>(c.comments||[]).forEach(cm=>{ if(cm.text.includes("@"+me)) list.push({id:"mn-ct-"+cm.id,severity:"amber",text:`💬 ${cm.author} mentioned you on content: ${c.title}`,link:"content",params:{}}); }));
    }
    state.serviceRequests.filter(r=>r.status==="New").forEach(r=>list.push({id:"sr-"+r.id,severity:"red",text:`New client request awaiting reply: ${r.title}`,link:"requests",params:{}}));
    const SR_SLA_HRS = {high:4,medium:24,low:72};
    state.serviceRequests.filter(r=>r.status!=="Resolved" && !r.firstResponseAt).forEach(r=>{
      const created = new Date(r.createdAtISO||r.createdAt);
      const hrs = (Date.now()-created)/3600000;
      const sla = SR_SLA_HRS[r.priority||"medium"];
      if(hrs>sla) list.push({id:"srsla-"+r.id,severity:"red",text:`SLA breached — no first response on "${r.title}" (${Math.round(hrs)}h, ${r.priority||"medium"} priority)`,link:"requests",params:{}});
      if(hrs>sla && r.escalated) list.push({id:"srescal-"+r.id,severity:"red",text:`⚠ Auto-escalated to HIGH priority: ${r.title}`,link:"requests",params:{}});
    });
    if(me){
      state.serviceRequests.forEach(r=>{
        const watching = r.assignee===me || (r.watchers||[]).includes(me);
        if(watching && r.lastActivityAt){
          const lastRead = r.readBy?.[me];
          if(!lastRead || new Date(r.lastActivityAt)>new Date(lastRead)){
            list.push({id:"sract-"+r.id+"-"+r.lastActivityAt,severity:"amber",text:`💬 New activity on request: ${r.title}`,link:"requests",params:{}});
          }
        }
        (r.internalNotes||[]).forEach(n=>{ if(n.text.includes("@"+me) && n.author!==me) list.push({id:"srmn-"+n.id,severity:"amber",text:`💬 ${n.author} looped you into request: ${r.title}`,link:"requests",params:{}}); });
      });
    }
    state.reimbursements.filter(r=>r.status==="Pending").forEach(r=>list.push({id:"rb-"+r.id,severity:"amber",text:`Reimbursement pending approval: ${r.submittedBy} — KES ${r.amount}`,link: role.modules.includes("reimbursements")?"reimbursements":"finance",params: role.modules.includes("reimbursements")?{}:{tab:"reimbursements"}}));
    state.leaveRequests.filter(l=>l.status==="Pending").forEach(l=>list.push({id:"lv-"+l.id,severity:"amber",text:`Leave request pending: ${l.employee} (${l.type}, ${l.days}d)`,link:"team",params:{}}));
    state.reportRequests.filter(r=>r.status==="Pending").forEach(r=>list.push({id:"rr-"+r.id,severity:"amber",text:`Client KPI request pending review: ${r.label}`,link:"reporting",params:{}}));
    state.documents.filter(d=>d.expiry).forEach(d=>{
      const days = Math.round((new Date(d.expiry)-new Date())/86400000);
      if(days<0) list.push({id:"docx-"+d.id,severity:"red",text:`Document expired: ${d.name} (${d.expiry})`,link:"admin",params:{}});
      else if(days<=30) list.push({id:"docx-"+d.id,severity:"amber",text:`Document expiring in ${days}d: ${d.name}`,link:"admin",params:{}});
    });
    if(me){
      const seen = new Set();
      state.chatMessages.filter(m=>!m.deleted && m.author!==me).forEach(m=>{
        const isDm = m.channel.startsWith("dm::");
        const isMine = isDm ? m.channel===`dm::${[me,m.author].sort().join("::")}` : true;
        if(!isMine || seen.has(m.channel)) return;
        const lastRead = state.chatReadState?.[me]?.[m.channel];
        const unread = state.chatMessages.filter(x=>x.channel===m.channel && !x.deleted && x.author!==me && (!lastRead || new Date(x.at)>new Date(lastRead)));
        if(unread.length===0) return;
        seen.add(m.channel);
        const mentionedInUnread = unread.some(x=>x.text.includes("@"+me)||x.text.includes("@channel")||x.text.includes("@here"));
        const other = isDm ? [...new Set(unread.map(x=>x.author))].join(", ") : null;
        list.push({
          id:"chatunread-"+m.channel,
          severity: mentionedInUnread||isDm ? "amber" : "amber",
          text: isDm ? `💬 ${unread.length} new DM${unread.length>1?"s":""} from ${other}` : mentionedInUnread ? `💬 You were mentioned in #${m.channel}` : `💬 ${unread.length} new message${unread.length>1?"s":""} in #${m.channel}`,
          link:"chat", params:{}
        });
      });
    }
    if(new Date().getDate()>=25){
      const curMonth = new Date().toISOString().slice(0,7);
      state.clients.forEach(c=>{ if(!state.kpiEntries.some(e=>e.clientId===c.id && e.month===curMonth)) list.push({id:"rpt-due-"+c.id,severity:"amber",text:`Monthly report due soon: ${c.name} has no ${curMonth} KPI entry yet`,link:"reporting",params:{}}); });
    }
    state.clients.forEach(c=>{
      if(!c.renewal) return;
      const days = Math.round((new Date(c.renewal)-new Date())/(1000*60*60*24));
      if(days>=0 && days<=14) list.push({id:"ren-"+c.id,severity:days<=7?"red":"amber",text:`${c.name} renews in ${days} day${days!==1?"s":""}`,link:"clients",params:{clientId:c.id}});
    });
    return list;
  },[state]);

  // Aggregated calendar events: client renewals, content deadlines, contract renewals
  const calendarEvents = useMemo(()=>{
    const evts=[];
    state.clients.forEach(c=>evts.push({date:c.renewal, type:"renewal", label:`${c.name} — renewal`, severity:"amber", link:"clients", params:{clientId:c.id}}));
    state.content.forEach(c=>evts.push({date:c.deadline, type:"content", label:`${c.title} (${c.client})`, severity:c.priority==="high"?"red":c.priority==="medium"?"amber":"green", link:"content", params:{}}));
    state.contracts.forEach(c=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(c.renewal)) evts.push({date:c.renewal, type:"contract", label:c.name, severity:"red", link:"ops", params:{}}); });
    state.subscriptions.forEach(s=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(s.renewal)) evts.push({date:s.renewal, type:"subscription", label:s.name, severity:"amber", link:"ops", params:{}}); });
    (state.generatedContracts||[]).filter(c=>c.expiresAt && c.status==="Active").forEach(c=>evts.push({date:c.expiresAt, type:"contract", label:c.title+" (expiry)", severity:"red", link:"ops", params:{}}));
    (state.incidents||[]).filter(i=>i.status==="Open").forEach(i=>evts.push({date:i.createdAt?.slice(0,10), type:"incident", label:i.title, severity:"red", link:"ops", params:{}}));
    state.tasks.forEach(t=>{
      if(!t.dueDate) return;
      const people = [...new Set([t.assignee,t.assignedBy].filter(Boolean))];
      people.forEach(p=>evts.push({date:t.dueDate, type:"task", label:`Task: ${t.title} (${p===t.assignee?"assigned to":"created by"} ${p})`, severity:t.status==="Done"?"green":t.priority==="high"?"red":"amber", link:"tasks", params:{}, person:p}));
    });
    return evts.filter(e=>e.date).sort((a,b)=>a.date.localeCompare(b.date));
  },[state]);

  // Percentile of a client's KPI value among latest entries of all clients for that KPI
  function percentileFor(kpiId, clientId){
    const latestByClient = {};
    state.kpiEntries.forEach(e=>{ if(!latestByClient[e.clientId] || e.month>latestByClient[e.clientId].month) latestByClient[e.clientId]=e; });
    const values = Object.values(latestByClient).map(e=>e.values?.[kpiId]).filter(v=>v!==undefined);
    const mine = latestByClient[clientId]?.values?.[kpiId];
    if(mine===undefined || values.length<2) return null;
    const below = values.filter(v=>v<=mine).length;
    return Math.round((below/values.length)*100);
  }

  // Kenyan Employment Act leave accrual: policy.accrualPerMonth per completed month since start, capped at policy.annualDays/yr (with optional rollover cap)
  function computeLeaveBalance(employeeName, startDate){
    const policy = window.JDOS_DATA.leavePolicy;
    if(!startDate) return { accrued:0, taken:0, balance:0 };
    const months = Math.max(0, Math.floor((new Date()-new Date(startDate))/(1000*60*60*24*30.44)));
    const rawAccrued = months * policy.accrualPerMonth;
    const cappedAccrued = policy.rollover ? rawAccrued : Math.min(rawAccrued, policy.annualDays + policy.rolloverCap);
    const taken = state.leaveRequests.filter(l=>l.employee===employeeName && l.type==="Annual" && l.status==="Approved").reduce((a,l)=>a+l.days,0);
    return { accrued: Math.round(cappedAccrued*10)/10, taken, balance: Math.round((cappedAccrued-taken)*10)/10 };
  }

  // Automated retention playbook — next-best-action suggestions per client, derived from health signals
  function retentionPlaybook(client){
    const actions_ = [];
    if(client.health==="green") return actions_;
    const pay = (client.payment||"").toLowerCase();
    if(pay.includes("overdue")||pay.includes("late")) actions_.push({priority:"high", action:"Call to resolve payment", note:`Payment status: "${client.payment}". Escalate to a direct call before next invoice cycle.`});
    const comm = (client.communication||"").toLowerCase();
    if(comm.includes("unresponsive")||comm.includes("poor")||comm.includes("slow")) actions_.push({priority:"high", action:"Schedule a check-in call", note:`Communication signal: "${client.communication}". A live conversation usually resets the relationship faster than email.`});
    const perf = (client.performance||"").toLowerCase();
    if(perf.includes("declin")||perf.includes("stall")||perf.includes("below")) actions_.push({priority:"medium", action:"Revisit campaign strategy", note:`Performance signal: "${client.performance}". Bring a revised approach to the next review, don't wait for them to ask.`});
    const appr = (client.approvalSpeed||"").toLowerCase();
    if(appr==="slow"||appr==="none") actions_.push({priority:"medium", action:"Simplify the approval step", note:"Slow approvals are usually a friction problem, not a satisfaction problem — offer a single-click approve option."});
    const daysToRenewal = client.renewal ? Math.round((new Date(client.renewal)-new Date())/(1000*60*60*24)) : null;
    if(daysToRenewal!==null && daysToRenewal<=30 && daysToRenewal>=0) actions_.push({priority:"high", action:"Start renewal conversation now", note:`Renews in ${daysToRenewal} days — an at-risk client this close to renewal needs a proactive save conversation, not a reactive one.`});
    if(actions_.length===0) actions_.push({priority:"medium", action:"Monitor closely", note:"Marked as needing attention but no single dominant signal — check in informally this week."});
    return actions_;
  }

  // 12-month rolling forecast from current run-rate, with optional scenario adjustments
  function computeForecast(adjustments={}){
    const f = window.JDOS_DATA.finance;
    const { addClients=[], removeClientIds=[], addExpenses=[], removeExpenseCategories=[] } = adjustments;
    const baseMonthlyRevenue = state.clients.filter(c=>!removeClientIds.includes(c.id)).reduce((a,c)=>a+c.value,0)
      + addClients.reduce((a,c)=>a+(c.value||0),0);
    const recurringExpenses = f.expenseBreakdown.filter(e=>e.recurring && !removeExpenseCategories.includes(e.label));
    const baseMonthlyExpense = recurringExpenses.reduce((a,e)=>a+e.value,0)
      + addExpenses.filter(e=>e.frequency==="monthly").reduce((a,e)=>a+e.amount,0);
    const annualOneOffs = addExpenses.filter(e=>e.frequency==="annual");
    const months=[];
    const now = new Date();
    for(let i=0;i<12;i++){
      const d = new Date(now.getFullYear(), now.getMonth()+i, 1);
      const label = d.toLocaleDateString("en-GB",{month:"short",year:"2-digit"});
      let expense = baseMonthlyExpense;
      annualOneOffs.forEach(e=>{ if(i===0) expense += e.amount; }); // applied once at forecast start
      const revenue = Math.round(baseMonthlyRevenue*(1+i*0.005)); // mild organic growth assumption
      months.push({ label, revenue, expense: Math.round(expense), net: revenue-Math.round(expense) });
    }
    return months;
  }

  // Simple lead score (0-100): budget size + verification + source quality + recency of activity
  function computeLeadScore(l){
    const budgetPts = Math.min(40, Math.round(parseBudgetKESLocal(l.budget)/10000));
    const verifiedPts = l.verified ? 20 : 0;
    const sourcePts = ["Client Referral","Referral"].includes(l.source) ? 20 : ["LinkedIn","Event/Conference"].includes(l.source) ? 12 : 6;
    const activityPts = (l.activities||[]).length>0 ? 20 : 0;
    return Math.min(100, budgetPts+verifiedPts+sourcePts+activityPts);
  }
  function parseBudgetKESLocal(b){ const m=(b||"").match(/[\d,]+/); return m ? Number(m[0].replace(/,/g,""))*1000 : 0; }

  // Duplicate detection — fuzzy match on company name against existing leads/clients
  function findDuplicates(companyName, excludeId){
    const norm = (s)=>(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
    const target = norm(companyName);
    if(!target) return [];
    const matches = [];
    state.leads.forEach(l=>{ if(l.id!==excludeId && norm(l.company).includes(target.slice(0,6))) matches.push({type:"lead",name:l.company}); });
    state.clients.forEach(c=>{ if(norm(c.name).includes(target.slice(0,6))) matches.push({type:"client",name:c.name}); });
    return matches;
  }

  // Kenyan payroll cost calculator — computes total employer cost for a permanent hire vs a contractor
  function computePayrollCost(grossMonthly, type, loanTotal){
    loanTotal = loanTotal||0;
    const m = state.payrollTaxModel;
    if(type==="Contractor"){
      const wht = Math.round(grossMonthly * m.whtContractorRate);
      const netToContractor = grossMonthly-wht-loanTotal;
      return { gross:grossMonthly, wht, netToContractor, employerCost: grossMonthly, breakdown:[
        {label:"Gross payment", amount:grossMonthly},
        {label:`WHT withheld (${m.whtContractorRate*100}%)`, amount:-wht},
        ...(loanTotal>0?[{label:"Loan/advance deduction", amount:-loanTotal}]:[]),
        {label:"Net paid to contractor", amount:netToContractor},
      ]};
    }
    // Permanent employee: PAYE (employee-side, informational), NSSF (employer+employee), SHA, Housing Levy
    let paye=0, remaining=grossMonthly, lastCap=0;
    for(const band of m.paye){ const taxable=Math.max(0,Math.min(remaining,band.upTo-lastCap)); paye+=taxable*band.rate; remaining-=taxable; lastCap=band.upTo; if(remaining<=0) break; }
    const nssfEmployee = Math.round(Math.min(grossMonthly,m.nssfCap)*m.nssfTierRate);
    const nssfEmployer = nssfEmployee; // matched contribution
    const sha = Math.round(Math.max(m.shaMin, grossMonthly*m.shaRate));
    const housingLevyEmployee = Math.round(grossMonthly*m.housingLevyRate);
    const housingLevyEmployer = housingLevyEmployee;
    const netPay = Math.round(grossMonthly - paye - nssfEmployee - sha - housingLevyEmployee - loanTotal);
    const employerCost = Math.round(grossMonthly + nssfEmployer + housingLevyEmployer);
    return { gross:grossMonthly, paye:Math.round(paye), nssfEmployee, nssfEmployer, sha, housingLevyEmployee, housingLevyEmployer, netPay, employerCost, breakdown:[
      {label:"Gross salary", amount:grossMonthly},
      {label:"PAYE (employee)", amount:-Math.round(paye)},
      {label:"NSSF (employee)", amount:-nssfEmployee},
      {label:"SHA (employee)", amount:-sha},
      {label:"Housing Levy (employee)", amount:-housingLevyEmployee},
      ...(loanTotal>0?[{label:"Loan/advance deduction", amount:-loanTotal}]:[]),
      {label:"Net pay to employee", amount:netPay},
      {label:"+ NSSF (employer match)", amount:nssfEmployer},
      {label:"+ Housing Levy (employer)", amount:housingLevyEmployer},
      {label:"= Total employer cost", amount:employerCost},
    ]};
  }

  function hasFeature(r, module, key){
    return r?.featureFlags?.[module]?.[key] !== false;
  }
  const dynamicRoster = useMemo(()=>[...new Set([...(window.JDOS_DATA.roster||[]), ...Object.values(state.customRoles||{}).map(r=>r.person)])],[state.customRoles]);
  const value = { state, actions, role, roleKey:state.role, ROLE_DEFS, notifications, STATUS_LEGEND, calendarEvents, hasFeature, computeClientHealth, computeHealthScoreV2, computeJourneyAdherence, computeKPIOnTrackForEntry, computeClientKPIForecast, percentileFor, roster:dynamicRoster, computeLeaveBalance, computeForecast, retentionPlaybook, computeLeadScore, findDuplicates, computePayrollCost };
  return <JDOSStoreCtx.Provider value={value}>{children}</JDOSStoreCtx.Provider>;
}

function useJDOS(){ return useContext(JDOSStoreCtx); }

Object.assign(window,{ JDOSProvider, useJDOS, STATUS_LEGEND, computeClientHealth, computeHealthScoreV2, computeJourneyAdherence });
