(function(){
const D = {
  org:{ name:"Jameela DigiFirm", product:"JD OS", user:{name:"Alvin Ang'ienda", role:"Director"} },

  finance:{
    mrr: 4_180_000, mrrDelta: 6.2,
    arr: 50_160_000,
    profitMargin: 27.4, profitMarginDelta: 1.8,
    cashPosition: 3_920_000,
    outstanding: 612_000, outstandingOverdue: 218_000,
    wageBillRatio: 41.2, wageBillTarget:[35,45],
    annualRevenueTarget: 55_000_000,
    revenueBreakdown:[
      {label:"Retainers", value:3_260_000},
      {label:"Projects", value:520_000},
      {label:"Consulting", value:240_000},
      {label:"Ad management fees", value:160_000},
    ],
    expenseBreakdown:[
      {label:"Salaries", value:1_620_000, recurring:true, fixed:true, frequency:"monthly"},
      {label:"Contractors", value:420_000, recurring:true, fixed:false, frequency:"monthly"},
      {label:"Software", value:96_000, recurring:true, fixed:true, frequency:"monthly"},
      {label:"Paid ads (client-funded excl.)", value:0, recurring:false, fixed:false, frequency:"monthly"},
      {label:"Ops & admin", value:140_000, recurring:true, fixed:true, frequency:"monthly"},
    ],
    monthlyTrend:[2.9,3.1,3.3,3.4,3.6,3.8,3.9,4.0,3.95,4.05,4.12,4.18], // MRR in millions, 12mo
  },

  budgets:[
    {id:"bud1", category:"Salaries", department:"Production", budgeted:1_700_000, type:"Expense"},
    {id:"bud2", category:"Contractors", department:"Production", budgeted:400_000, type:"Expense"},
    {id:"bud3", category:"Software", department:"Ops", budgeted:100_000, type:"Expense"},
    {id:"bud4", category:"Ops & admin", department:"Ops", budgeted:150_000, type:"Expense"},
    {id:"bud5", category:"Marketing & Ads", department:"Growth", budgeted:120_000, type:"Expense"},
    {id:"bud6", category:"Retainers", department:"Client Success", budgeted:3_000_000, type:"Revenue"},
    {id:"bud7", category:"Projects", department:"Client Success", budgeted:800_000, type:"Revenue"},
  ],

  clientsSummary:{ active: 21, atRisk: 3, revenuePerClient: 199_000 },

  pipeline:{
    value: 2_840_000, proposalsPending: 5, expectedRevenue: 1_120_000,
    avgSalesCycleDays: 34, conversionRate: 28,
  },

  tasks:{ overdue: 7, dueThisWeek: 19 },

  clients:[
    {id:"eyecare", name:"Eyecare Consultants Kenya", package:"Momentum", value:220_000, health:"green",
     start:"2025-02-01", renewal:"2026-08-01", am:"Derrick", contact:"Dr. Robert Mugo",
     payment:"On time", communication:"Responsive", performance:"Strong", approvalSpeed:"Fast",
     deliverables:["8 reels/mo","Google Business mgmt","Monthly report"], tags:["Referral source","Expansion candidate"],
     ratings:[{month:"2026-05",stars:5,comment:"Really happy with the reel quality."},{month:"2026-06",stars:5,comment:""}],
     history:[{m:"May",note:"Launched patient-education reel series, +18% profile views"},{m:"Jun",note:"Review count crossed 40"}]},
    {id:"liberty", name:"Liberty Arthritis Clinic", package:"Mwanga", value:95_000, health:"amber",
     start:"2025-09-01", renewal:"2026-09-01", am:"Annabel", contact:"Practice Manager, F. Otieno",
     payment:"15 days late (twice)", communication:"Slow to approve", performance:"Moderate", approvalSpeed:"Slow",
     deliverables:["Foundational SEO","Content calendar","Profile optimization"], tags:["Slow approver"],
     ratings:[{month:"2026-06",stars:3,comment:"Wish things moved a bit faster."}],
     history:[{m:"Jun",note:"Approval delay pushed content calendar back 9 days"}]},
    {id:"westlands", name:"Westlands Specialist Hospital", package:"Scale", value:480_000, health:"green",
     start:"2024-11-01", renewal:"2026-11-01", am:"Mitch", contact:"Marketing Lead, S. Wanjiru",
     payment:"On time", communication:"Excellent", performance:"Strong", approvalSpeed:"Fast",
     deliverables:["Full funnel mgmt","Paid ads","Lead gen campaigns","Quarterly strategy"], tags:["Flagship account","Expansion candidate"],
     ratings:[{month:"2026-05",stars:5,comment:""},{month:"2026-06",stars:5,comment:"Best agency partner we've had."}],
     history:[{m:"May",note:"Lead gen campaign delivered 62 qualified inquiries"},{m:"Jun",note:"Renewed early, expanded to 2nd service line"}]},
    {id:"keldine", name:"Keldine and Co. LLP", package:"Mwanga", value:80_000, health:"red",
     start:"2025-04-01", renewal:"2026-04-01", am:"Annabel", contact:"Partner, K. Keldine",
     payment:"31+ days overdue", communication:"Unresponsive 2 weeks", performance:"Stalled", approvalSpeed:"None",
     deliverables:["Website refresh","Local SEO"], tags:["Churn risk"],
     ratings:[],
     history:[{m:"Jun",note:"No response to 3 outreach attempts. Escalated to HOO."}]},
    {id:"sofia", name:"Sofia Platforms", package:"Momentum", value:180_000, health:"green",
     start:"2025-01-15", renewal:"2026-07-15", am:"Derrick", contact:"COO, J. Sofia",
     payment:"On time", communication:"Responsive", performance:"Strong", approvalSpeed:"Fast",
     deliverables:["Content production","Paid social","Analytics review"], tags:["Expansion candidate"],
     ratings:[{month:"2026-06",stars:4,comment:"Good progress on inquiries."}],
     history:[{m:"Jun",note:"Inquiry volume +24% after new landing page"}]},
    {id:"salubrity", name:"Salubrity Centre", package:"Scale", value:410_000, health:"amber",
     start:"2024-06-01", renewal:"2026-06-01", am:"Mitch", contact:"Director, Dr. N. Achieng",
     payment:"On time", communication:"Mixed", performance:"Below target", approvalSpeed:"Moderate",
     deliverables:["Full funnel mgmt","CRM integration","Service-line campaigns"], tags:[],
     ratings:[{month:"2026-05",stars:3,comment:""},{month:"2026-06",stars:2,comment:"Expected more from the campaign."}],
     history:[{m:"May",note:"Campaign underperformed target by 22%, revised targeting"}]},
    {id:"mugo", name:"Dr. Robert Mugo (Independent)", package:"Mwanga", value:70_000, health:"green",
     start:"2025-10-01", renewal:"2026-10-01", am:"Derrick", contact:"Dr. Robert Mugo",
     payment:"On time", communication:"Responsive", performance:"Steady", approvalSpeed:"Fast",
     deliverables:["Profile mgmt","Review acquisition"], tags:[],
     ratings:[{month:"2026-06",stars:4,comment:""}],
     history:[{m:"Jun",note:"Reviews grew from 12 to 28"}]},
    {id:"thika-ortho", name:"Thika Orthopaedics", package:"Momentum", value:165_000, health:"red",
     start:"2025-03-01", renewal:"2026-03-01", am:"Annabel", contact:"Dr. J. Mwangi",
     payment:"On time", communication:"Poor — missed 2 calls", performance:"Declining", approvalSpeed:"Slow",
     deliverables:["Content production","Ad management"], tags:["Churn risk"],
     ratings:[{month:"2026-06",stars:2,comment:"Not seeing the results we hoped for."}],
     history:[{m:"Jun",note:"Engagement down 15% month over month, flagged for review"}]},
  ],

  team:{
    accountManagers:[
      {name:"Derrick", clients:3, capacity:6, load:["eyecare","sofia","mugo"]},
      {name:"Annabel", clients:3, capacity:5, load:["liberty","keldine","thika-ortho"]},
      {name:"Mitch",   clients:2, capacity:5, load:["westlands","salubrity"]},
    ],
    production:[
      {name:"Grace Muthoni", role:"Senior Designer", payType:"fixed-salary", risk:"low", currentLoad:4, jibble:"compliant", clickup:"98%"},
      {name:"Brian Ochieng", role:"Video Editor", payType:"per-deliverable", risk:"watch", currentLoad:7, jibble:"gaps", clickup:"61%"},
      {name:"Faith Chebet", role:"Content Writer", payType:"fixed-salary", risk:"low", currentLoad:5, jibble:"compliant", clickup:"91%"},
      {name:"Kevin Njoroge", role:"Video Editor", payType:"per-deliverable", risk:"high", currentLoad:9, jibble:"non-compliant", clickup:"44%"},
      {name:"Sharon Wambui", role:"Designer", payType:"fixed-salary", risk:"low", currentLoad:3, jibble:"compliant", clickup:"95%"},
    ],
    hooChecklist:[
      {category:"Compliance", item:"Reviewed Jibble logs for all production staff", done:true},
      {category:"Compliance", item:"Reviewed pay-structure risk for per-deliverable staff", done:true},
      {category:"Compliance", item:"Verified all client testimonials/consent forms on file", done:false},
      {category:"Team", item:"Confirmed ClickUp task-update rate above 80% team-wide", done:false},
      {category:"Team", item:"1:1 check-in with each account manager", done:false},
      {category:"Team", item:"Flagged capacity risks to leadership", done:true},
      {category:"Client", item:"Reviewed all red/amber health clients for playbook actions", done:false},
      {category:"Client", item:"Confirmed all overdue invoices have a follow-up plan", done:true},
      {category:"Finance", item:"Reviewed pending reimbursements for recommendation", done:false},
      {category:"Finance", item:"Checked budget-vs-actual for over-limit categories", done:false},
    ],
  },

  stageProbabilities:{ "New Lead":10, "Qualified":25, "Proposal Sent":50, "Negotiation":75, "Contract Signed":95, "Onboarding":100 },
  leadSources:["Referral","Inbound Website","Outbound Cold Call","LinkedIn","Event/Conference","Client Referral","Other"],
  leads:[
    {id:"l1", company:"Nairobi Fertility Centre", contact:"Dr. S. Kariuki", decisionMaker:"Dr. Kariuki (Founder)",
     stage:"Proposal Sent", budget:"KES 350K/mo", assigned:"Derrick", painPoints:"Low visibility vs. competitors, no lead tracking",
     nextAction:"Follow up on proposal — call scheduled Thu", verified:true, source:"Referral", stageEnteredAt:"2026-07-12T09:00:00", additionalContacts:[]},
    {id:"l2", company:"Acacia Dermatology", contact:"Dr. F. Wambui", decisionMaker:"Dr. Wambui",
     stage:"Negotiation", budget:"KES 280K/mo", assigned:"Mitch", painPoints:"Inconsistent content, wants authority positioning",
     nextAction:"Send revised contract with Signature scope", verified:true, source:"LinkedIn", stageEnteredAt:"2026-07-15T09:00:00", additionalContacts:[]},
    {id:"l3", company:"Karen Medical Group", contact:"Dr. S. Kimani", decisionMaker:"Practice board",
     stage:"Qualified", budget:"KES 400K/mo", assigned:"Mitch", painPoints:"Multi-location coordination, no unified booking",
     nextAction:"Schedule discovery call with full board", verified:false, source:"Event/Conference", stageEnteredAt:"2026-07-08T09:00:00", additionalContacts:[]},
    {id:"l4", company:"Riverside Dental", contact:"Dr. A. Kiptoo", decisionMaker:"Dr. Kiptoo",
     stage:"New Lead", budget:"KES 90K/mo", assigned:"Annabel", painPoints:"No online reviews, unclear specialization",
     nextAction:"Initial outreach call", verified:false, source:"Inbound Website", stageEnteredAt:"2026-07-20T09:00:00", additionalContacts:[]},
    {id:"l5", company:"Coastal Wellness Clinic", contact:"J. Mwakio", decisionMaker:"J. Mwakio (Owner)",
     stage:"Contract Signed", budget:"KES 150K/mo", assigned:"Derrick", painPoints:"—",
     nextAction:"Kick off onboarding checklist", verified:true, source:"Client Referral", stageEnteredAt:"2026-07-05T09:00:00", additionalContacts:[]},
    {id:"l6", company:"Precision Ortho Kenya", contact:"Dr. B. Langat", decisionMaker:"Dr. Langat",
     stage:"Onboarding", budget:"KES 220K/mo", assigned:"Annabel", painPoints:"—",
     nextAction:"Confirm brand assets received", verified:true, source:"Outbound Cold Call", stageEnteredAt:"2026-07-01T09:00:00", additionalContacts:[]},
  ],
  lostDeals:[
    {id:"lost1", company:"Highland Eye Clinic", reason:"Budget mismatch", stage:"Proposal Sent"},
    {id:"lost2", company:"Valley View Maternity", reason:"Chose competitor agency", stage:"Negotiation"},
    {id:"lost3", company:"Metro Physio Group", reason:"Went in-house", stage:"Qualified"},
  ],

  invoices:[
    {id:"inv1", client:"Eyecare Consultants Kenya", amount:220_000, status:"Paid", daysOverdue:0, date:"2026-07-01", dueDate:"2026-07-08", invoiceNumber:"INV-1042", vatRate:0.16},
    {id:"inv2", client:"Liberty Arthritis Clinic", amount:95_000, status:"Overdue", daysOverdue:15, date:"2026-06-16", dueDate:"2026-06-23", invoiceNumber:"INV-1038", vatRate:0.16},
    {id:"inv3", client:"Westlands Specialist Hospital", amount:480_000, status:"Paid", daysOverdue:0, date:"2026-07-01", dueDate:"2026-07-08", invoiceNumber:"INV-1043", vatRate:0.16},
    {id:"inv4", client:"Keldine and Co. LLP", amount:80_000, status:"Overdue", daysOverdue:34, date:"2026-05-28", dueDate:"2026-06-04", invoiceNumber:"INV-1029", vatRate:0.16},
    {id:"inv5", client:"Sofia Platforms", amount:180_000, status:"Paid", daysOverdue:0, date:"2026-07-03", dueDate:"2026-07-10", invoiceNumber:"INV-1044", vatRate:0.16},
    {id:"inv6", client:"Salubrity Centre", amount:410_000, status:"Pending", daysOverdue:0, date:"2026-07-10", dueDate:"2026-07-17", invoiceNumber:"INV-1045", vatRate:0.16},
    {id:"inv7", client:"Dr. Robert Mugo", amount:70_000, status:"Paid", daysOverdue:0, date:"2026-07-02", dueDate:"2026-07-09", invoiceNumber:"INV-1046", vatRate:0.16},
    {id:"inv8", client:"Thika Orthopaedics", amount:165_000, status:"Pending", daysOverdue:0, date:"2026-07-08", dueDate:"2026-07-15", invoiceNumber:"INV-1047", vatRate:0.16},
  ],

  content:[
    {id:"c1", title:"Patient education reel — cataract myths", client:"Eyecare Consultants Kenya", owner:"Brian Ochieng", type:"Reel", stage:"Editing", priority:"high", deadline:"2026-07-24", attachments:[], comments:[], approval:null, linkedTaskId:"tsk3", revisions:0, stageEnteredAt:"2026-07-21T09:00:00.000Z", checklist:[{item:"Hook lands in first 2 seconds",done:true},{item:"Captions burned in",done:false},{item:"Brand outro/logo included",done:true},{item:"Music licensed for platform",done:true},{item:"Aspect ratio correct (9:16)",done:true}]},
    {id:"c2", title:"Instagram carousel — arthritis management tips", client:"Liberty Arthritis Clinic", owner:"Faith Chebet", type:"Carousel", stage:"Client Approval", priority:"medium", deadline:"2026-07-23", attachments:[], comments:[], approval:"pending", revisions:1, stageEnteredAt:"2026-07-19T09:00:00.000Z", checklist:[{item:"Cover slide has clear hook",done:true},{item:"Brand colours & fonts applied",done:true},{item:"Slide count within platform limit",done:true},{item:"CTA on final slide",done:true}]},
    {id:"c3", title:"YouTube long-form — fertility Q&A", client:"Nairobi Fertility Centre", owner:"Kevin Njoroge", type:"Video", stage:"Script", priority:"medium", deadline:"2026-07-28", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:"2026-07-20T09:00:00.000Z", checklist:[{item:"Script approved before shoot",done:false},{item:"Captions/subtitles added",done:false},{item:"Colour graded to brand LUT",done:false},{item:"Audio levels normalized",done:false}]},
    {id:"c4", title:"Google ad creative refresh", client:"Westlands Specialist Hospital", owner:"Grace Muthoni", type:"Ad Creative", stage:"Production", priority:"high", deadline:"2026-07-22", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:"2026-07-18T09:00:00.000Z", checklist:[{item:"Ad copy within character limits",done:true},{item:"Claims compliant with medical advertising rules",done:false},{item:"CTA button tested",done:false},{item:"Targeting brief attached",done:true}]},
    {id:"c5", title:"Blog — dermatology aesthetics trends", client:"Sofia Platforms", owner:"Faith Chebet", type:"Blog", stage:"Brief", priority:"low", deadline:"2026-08-02", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:"2026-07-22T09:00:00.000Z", checklist:[{item:"SEO title & meta description written",done:false},{item:"Internal links added",done:false},{item:"Medical accuracy reviewed",done:false},{item:"Grammar & style pass complete",done:false},{item:"Featured image sized correctly",done:false}]},
    {id:"c6", title:"Doctor profile video series", client:"Salubrity Centre", owner:"Brian Ochieng", type:"Video", stage:"Idea", priority:"low", deadline:"2026-08-05", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:"2026-07-23T09:00:00.000Z", checklist:[{item:"Script approved before shoot",done:false},{item:"Captions/subtitles added",done:false},{item:"Colour graded to brand LUT",done:false},{item:"Audio levels normalized",done:false}]},
    {id:"c7", title:"Reel — new equipment showcase", client:"Thika Orthopaedics", owner:"Kevin Njoroge", type:"Reel", stage:"Internal Review", priority:"medium", deadline:"2026-07-25", attachments:[], comments:[], approval:null, revisions:0, stageEnteredAt:"2026-07-22T09:00:00.000Z", checklist:[{item:"Hook lands in first 2 seconds",done:true},{item:"Captions burned in",done:true},{item:"Brand outro/logo included",done:false},{item:"Music licensed for platform",done:true},{item:"Aspect ratio correct (9:16)",done:true}]},
    {id:"c8", title:"Monthly report deck", client:"Eyecare Consultants Kenya", owner:"Grace Muthoni", type:"Case Study", stage:"Scheduled", priority:"low", deadline:"2026-07-31", attachments:[], comments:[], approval:"approved", revisions:0, stageEnteredAt:"2026-07-24T09:00:00.000Z", checklist:[{item:"Client sign-off on quoted results",done:true},{item:"Before/after claims verifiable",done:true},{item:"Clinical sign-off (if applicable)",done:true},{item:"Design matches brand template",done:true}]},
    {id:"c9", title:"Case study write-up", client:"Westlands Specialist Hospital", owner:"Faith Chebet", type:"Case Study", stage:"Published", priority:"low", deadline:"2026-07-15", attachments:[], comments:[], approval:"approved", revisions:0, stageEnteredAt:"2026-07-14T09:00:00.000Z", checklist:[{item:"Client sign-off on quoted results",done:true},{item:"Before/after claims verifiable",done:true},{item:"Clinical sign-off (if applicable)",done:true},{item:"Design matches brand template",done:true}]},
  ],
  contentStages:["Idea","Brief","Script","Production","Editing","Internal Review","Client Approval","Scheduled","Published"],
  contentTypes:["Blog","Reel","Carousel","Video","Email","Case Study","Ad Creative","Graphic"],
  contentApprovalChecklists:{
    Blog:["SEO title & meta description written","Internal links added","Medical accuracy reviewed","Grammar & style pass complete","Featured image sized correctly"],
    Reel:["Hook lands in first 2 seconds","Captions burned in","Brand outro/logo included","Music licensed for platform","Aspect ratio correct (9:16)"],
    Carousel:["Cover slide has clear hook","Brand colours & fonts applied","Slide count within platform limit","CTA on final slide"],
    Video:["Script approved before shoot","Captions/subtitles added","Colour graded to brand LUT","Audio levels normalized"],
    Email:["Subject line A/B options written","Links tested","Unsubscribe footer present","Mobile preview checked"],
    "Case Study":["Client sign-off on quoted results","Before/after claims verifiable","Clinical sign-off (if applicable)","Design matches brand template"],
    "Ad Creative":["Ad copy within character limits","Claims compliant with medical advertising rules","CTA button tested","Targeting brief attached"],
    Graphic:["Brand colours & fonts applied","Correct dimensions for placement","Alt text drafted","Client logo usage approved"],
  },
  contentTemplates:[
    {id:"cttpl1", title:"Monthly blog post", client:"Eyecare Consultants Kenya", owner:"Grace Muthoni", type:"Blog", brief:"Recurring SEO blog covering a patient-education topic.", recurrence:"monthly", priority:"medium", lastSpawned:null},
    {id:"cttpl2", title:"Weekly Instagram reel", client:"Westlands Specialist Hospital", owner:"Faith Chebet", type:"Reel", brief:"Short-form patient story or tip, brand outro.", recurrence:"weekly", priority:"medium", lastSpawned:null},
  ],
  clientAssets:{
    "eyecare":[{id:"ast1", name:"Eyecare Brand Guidelines.pdf", dataUrl:"", isImage:false},{id:"ast2", name:"Logo — primary.png", dataUrl:"", isImage:false}],
    "westlands":[{id:"ast3", name:"Westlands Style Guide.pdf", dataUrl:"", isImage:false}],
  },

  aiQuestions:[
    {q:"Which clients are most profitable?", a:"Westlands Specialist Hospital and Salubrity Centre generate the highest monthly value (KES 480K and 410K). Adjusted for AM time and production hours, Eyecare Consultants Kenya has the best margin per hour of effort.", link:"clients"},
    {q:"Which clients are likely to leave?", a:"Keldine and Co. LLP (31+ days overdue, unresponsive 2 weeks) and Thika Orthopaedics (declining engagement, missed calls) show the strongest churn signals. Liberty Arthritis Clinic is a secondary watch.", link:"clients"},
    {q:"Which leads need follow-up?", a:"Nairobi Fertility Centre has a proposal awaiting response — call scheduled Thursday. Riverside Dental hasn't had initial outreach yet and is aging in New Lead.", link:"pipeline"},
    {q:"What's our projected revenue next month?", a:"Based on current MRR (KES 4.18M), pipeline expected revenue (KES 1.12M at 28% conversion), and two contracts in onboarding, projected revenue next month is approximately KES 4.6M–4.9M.", link:"finance"},
  ],

  contracts:[
    {id:"ctr1", name:"Westlands Specialist Hospital — Service Agreement", renewal:"2026-11-01", status:"Active"},
    {id:"ctr2", name:"Salubrity Centre — NDA", renewal:"2026-06-01", status:"Renewal due"},
    {id:"ctr3", name:"Keldine and Co. LLP — Service Agreement", renewal:"2026-04-01", status:"Expired — escalate"},
    {id:"ctr4", name:"Standard Contractor NDA — Video Editors", renewal:"2027-01-01", status:"Active"},
  ],
  subscriptions:[
    {id:"sub1", name:"ClickUp — Business plan", renewal:"2026-09-15", cost:"KES 18,400/mo"},
    {id:"sub2", name:"Jibble — Team tracking", renewal:"2026-08-01", cost:"KES 6,200/mo"},
    {id:"sub3", name:"Canva Pro — Team", renewal:"2026-10-10", cost:"KES 4,800/mo"},
    {id:"sub4", name:"Meta Business Suite Ads", renewal:"Ongoing", cost:"Variable"},
    {id:"sub5", name:"Google Workspace", renewal:"2026-12-01", cost:"KES 9,600/mo"},
  ],
  qaChecklist:[
    {item:"Brand compliance verified against style guide", status:"pass"},
    {item:"Medical accuracy reviewed by clinical lead", status:"pending"},
    {item:"Grammar and copy edit complete", status:"pass"},
    {item:"Client approval on file before publish", status:"fail"},
  ],
  complianceNotes:[
    "Patient privacy: no identifiable patient imagery without signed consent form on file.",
    "Medical advertising: avoid guaranteed-outcome language in any paid creative.",
    "All testimonials must be verifiable and consented in writing.",
    "Before/after content requires clinical sign-off per Ministry of Health guidance.",
  ],
  incidents:[
    {id:"inc1", title:"Client PII exposed in shared drafts folder", description:"A patient's name appeared unredacted in a draft testimonial graphic shared to the general team drive.", severity:"high", owner:"Head of Operations", clientId:"eyecare", status:"Resolved", createdAt:"2026-07-10T09:00:00.000Z", resolvedAt:"2026-07-11T14:00:00.000Z", resolution:"File removed, folder permissions tightened, team reminded of consent policy.", linkedTaskId:null},
    {id:"inc2", title:"Missed content deadline escalated by client", description:"Salubrity Centre flagged a delayed blog post publicly on a call with the Director.", severity:"medium", owner:"Mitch", clientId:"salubrity", status:"Open", createdAt:"2026-07-22T09:00:00.000Z", resolvedAt:null, resolution:"", linkedTaskId:null},
  ],

  contractTemplates:[
    {id:"ctpl1", name:"Client Service Agreement / SOW", docType:"Client Service Agreement", status:"published", version:2, versionHistory:[{version:1,at:"2026-06-01T09:00:00.000Z",by:"Director",name:"Client Service Agreement / SOW"}], createdAt:"2026-05-01T09:00:00.000Z", updatedAt:"2026-06-15T09:00:00.000Z",
      variables:[{key:"var1",label:"Client Name",defaultValue:""},{key:"var2",label:"Package",defaultValue:""},{key:"var3",label:"Monthly Fee (KES)",defaultValue:""},{key:"var4",label:"Start Date",defaultValue:""}],
      sections:[
        {id:"sec1",title:"1. Scope of Services",body:"Jameela DigiFirm (\"Agency\") shall provide {{Package}} digital marketing services to {{Client Name}} as outlined in this agreement.",subsections:[{id:"sub1",title:"1.1 Deliverables",body:"As per the selected package's monthly deliverables schedule."},{id:"sub2",title:"1.2 Exclusions",body:"Services not explicitly listed are out of scope and billed separately."}]},
        {id:"sec2",title:"2. Fees & Payment Terms",body:"Client shall pay Agency a monthly retainer of KES {{Monthly Fee (KES)}}, due within 14 days of invoice date.",subsections:[{id:"sub3",title:"2.1 Late Payment",body:"Invoices unpaid after 30 days may result in service suspension."}]},
        {id:"sec3",title:"3. Term & Termination",body:"This agreement commences on {{Start Date}} and continues on a rolling monthly basis unless terminated with 30 days' written notice.",subsections:[]},
        {id:"sec4",title:"4. Confidentiality",body:"Both parties agree to keep proprietary information confidential during and after the term of this agreement.",subsections:[]},
        {id:"sec5",title:"5. Healthcare Compliance",body:"Agency shall adhere to all applicable healthcare marketing and patient-privacy regulations in the production of Client content.",subsections:[]},
      ]},
    {id:"ctpl2", name:"Client NDA", docType:"Client NDA", status:"published", version:1, versionHistory:[], createdAt:"2026-05-01T09:00:00.000Z", updatedAt:"2026-05-01T09:00:00.000Z",
      variables:[{key:"var5",label:"Client Name",defaultValue:""},{key:"var6",label:"Effective Date",defaultValue:""}],
      sections:[
        {id:"sec6",title:"1. Purpose",body:"This Non-Disclosure Agreement is entered into between Jameela DigiFirm and {{Client Name}} effective {{Effective Date}}.",subsections:[]},
        {id:"sec7",title:"2. Confidential Information",body:"Includes patient data, business strategy, financials, and any material marked confidential.",subsections:[]},
        {id:"sec8",title:"3. Obligations",body:"Both parties agree not to disclose confidential information to third parties without written consent.",subsections:[]},
      ]},
    {id:"ctpl3", name:"Employee Contract (Permanent)", docType:"Employee Contract", status:"published", version:1, versionHistory:[], createdAt:"2026-04-01T09:00:00.000Z", updatedAt:"2026-04-01T09:00:00.000Z",
      variables:[{key:"var7",label:"Employee Name",defaultValue:""},{key:"var8",label:"Job Title",defaultValue:""},{key:"var9",label:"Gross Monthly Salary (KES)",defaultValue:""},{key:"var10",label:"Start Date",defaultValue:""}],
      sections:[
        {id:"sec9",title:"1. Position & Duties",body:"{{Employee Name}} is engaged as {{Job Title}} reporting to the Head of Operations, commencing {{Start Date}}.",subsections:[]},
        {id:"sec10",title:"2. Remuneration",body:"Gross monthly salary of KES {{Gross Monthly Salary (KES)}}, subject to statutory deductions (PAYE, NSSF, SHA, Housing Levy).",subsections:[]},
        {id:"sec11",title:"3. Leave Entitlement",body:"21 working days annual leave per year, accrued monthly, per the Employment Act of Kenya.",subsections:[{id:"sub4",title:"3.1 Sick Leave",body:"Per company sick leave policy — requires medical certificate for absences beyond 2 days."}]},
        {id:"sec12",title:"4. Termination",body:"Either party may terminate this contract with 30 days' written notice, or payment in lieu thereof.",subsections:[]},
      ]},
    {id:"ctpl4", name:"Contractor / Freelancer Agreement", docType:"Contractor Agreement", status:"published", version:1, versionHistory:[], createdAt:"2026-04-10T09:00:00.000Z", updatedAt:"2026-04-10T09:00:00.000Z",
      variables:[{key:"var11",label:"Contractor Name",defaultValue:""},{key:"var12",label:"Scope of Work",defaultValue:""},{key:"var13",label:"Fee (KES)",defaultValue:""}],
      sections:[
        {id:"sec13",title:"1. Engagement",body:"{{Contractor Name}} is engaged on a contract-for-service basis to deliver: {{Scope of Work}}.",subsections:[]},
        {id:"sec14",title:"2. Payment",body:"Fee of KES {{Fee (KES)}}, subject to 5% Withholding Tax (WHT), paid upon delivery/invoice.",subsections:[]},
        {id:"sec15",title:"3. IP Ownership",body:"All work product is assigned to Jameela DigiFirm upon full payment.",subsections:[]},
      ]},
    {id:"ctpl5", name:"Standard SLA — Content Delivery", docType:"SLA", status:"published", version:1, versionHistory:[], createdAt:"2026-05-15T09:00:00.000Z", updatedAt:"2026-05-15T09:00:00.000Z",
      variables:[{key:"var14",label:"Client Name",defaultValue:""},{key:"var15",label:"Response Time (hrs)",defaultValue:"24"}],
      sections:[
        {id:"sec16",title:"1. Service Levels",body:"Agency commits to a first-response time of {{Response Time (hrs)}} hours for all {{Client Name}} requests.",subsections:[]},
        {id:"sec17",title:"2. Escalation Path",body:"Unresolved issues past SLA are escalated to the Head of Operations within 24 hours.",subsections:[]},
        {id:"sec18",title:"3. Reporting",body:"Monthly SLA performance is included in the client's monthly report.",subsections:[]},
      ]},
    {id:"ctpl6", name:"Patient Consent Form — Testimonial/Imagery", docType:"Consent Form", status:"published", version:1, versionHistory:[], createdAt:"2026-06-01T09:00:00.000Z", updatedAt:"2026-06-01T09:00:00.000Z",
      variables:[{key:"var16",label:"Patient Name",defaultValue:""},{key:"var17",label:"Clinic Name",defaultValue:""}],
      sections:[
        {id:"sec19",title:"1. Consent Granted",body:"I, {{Patient Name}}, consent to {{Clinic Name}} and its marketing agency using my likeness/testimonial for promotional purposes.",subsections:[]},
        {id:"sec20",title:"2. Right to Withdraw",body:"This consent may be withdrawn in writing at any time; content already published may remain until reasonably removed.",subsections:[]},
      ]},
  ],
  variableLibrary:[
    {id:"gv-client-name", label:"Client Name", category:"Client", source:"client.name"},
    {id:"gv-client-package", label:"Package", category:"Client", source:"client.package"},
    {id:"gv-client-fee", label:"Monthly Fee (KES)", category:"Client", source:"client.value"},
    {id:"gv-client-contact", label:"Client Contact", category:"Client", source:"client.contact"},
    {id:"gv-start-date", label:"Start Date", category:"Client", source:"client.start"},
    {id:"gv-renewal-date", label:"Renewal Date", category:"Client", source:"client.renewal"},
    {id:"gv-effective-date", label:"Effective Date", category:"General", source:null},
    {id:"gv-response-time", label:"Response Time (hrs)", category:"SLA", source:null},
    {id:"gv-employee-name", label:"Employee Name", category:"Employee", source:"employee.name"},
    {id:"gv-job-title", label:"Job Title", category:"Employee", source:"employee.role"},
    {id:"gv-gross-salary", label:"Gross Monthly Salary (KES)", category:"Employee", source:"employee.grossMonthly"},
    {id:"gv-contractor-name", label:"Contractor Name", category:"Contractor", source:null},
    {id:"gv-scope-of-work", label:"Scope of Work", category:"Contractor", source:null},
    {id:"gv-fee", label:"Fee (KES)", category:"Contractor", source:null},
    {id:"gv-patient-name", label:"Patient Name", category:"Consent", source:null},
    {id:"gv-clinic-name", label:"Clinic Name", category:"Consent", source:"client.name"},
  ],
  clauseLibrary:[
    {id:"cl1", title:"Standard Confidentiality Clause", category:"Confidentiality", tag:"standard", body:"Both parties agree to hold all confidential information in strict confidence and not disclose it to any third party without prior written consent."},
    {id:"cl2", title:"Force Majeure", category:"General", tag:"standard", body:"Neither party shall be liable for delays or failures in performance resulting from acts beyond reasonable control, including natural disasters, government action, or internet/utility outages."},
    {id:"cl3", title:"Healthcare Advertising Compliance", category:"Compliance", tag:"needs_review", body:"All marketing content shall comply with applicable healthcare advertising regulations, avoiding guaranteed-outcome language and unverified claims."},
    {id:"cl4", title:"Governing Law — Kenya", category:"General", tag:"standard", body:"This agreement shall be governed by and construed in accordance with the laws of the Republic of Kenya."},
    {id:"cl5", title:"Non-Solicitation of Staff", category:"General", tag:"needs_review", body:"Client agrees not to directly hire or engage any Agency staff member for a period of 12 months following termination of services."},
  ],
  generatedContracts:[
    {id:"gc1", templateId:"ctpl1", templateName:"Client Service Agreement / SOW", docType:"Client Service Agreement", title:"Westlands Specialist Hospital — Service Agreement", sections:[], variableValues:{}, linkedClientId:"westlands", linkedEmployeeId:null, status:"Active", approvalStatus:"approved", approvedBy:"Director", signedFile:null, expiresAt:"2026-11-01", createdBy:"Head of Operations", createdAt:"2024-11-01T09:00:00.000Z", sentAt:"2024-11-01T09:00:00.000Z", signedAt:"2024-11-03T09:00:00.000Z"},
    {id:"gc2", templateId:"ctpl2", templateName:"Client NDA", docType:"Client NDA", title:"Salubrity Centre — NDA", sections:[], variableValues:{}, linkedClientId:"salubrity", linkedEmployeeId:null, status:"Sent", approvalStatus:"approved", approvedBy:"Director", signedFile:null, expiresAt:"2026-06-01", createdBy:"Head of Operations", createdAt:"2026-05-20T09:00:00.000Z", sentAt:"2026-05-21T09:00:00.000Z", signedAt:null},
  ],

  featureRegistry:{
    clients: [{key:"renewal_pipeline",label:"Renewal Pipeline"},{key:"packages",label:"Packages Management"}],
    finance: [{key:"money",label:"Money In & Out"},{key:"statements",label:"Statements (P&L, Balance Sheet, Aging)"},{key:"planning",label:"Budgets & Decisions"},{key:"accounting",label:"Accounting (COA, Journal, Bank Recon)"},{key:"reimb",label:"Reimbursements tab"},{key:"payroll",label:"Payroll"},{key:"ask",label:"Ask Finance"},{key:"forecast",label:"Forecasting & Targets"}],
    team: [{key:"am",label:"Account Managers"},{key:"prod",label:"Production"},{key:"schedule",label:"Remote/Hybrid Schedule"},{key:"leave",label:"Leave"},{key:"goals",label:"Goals & PIP"},{key:"appraisals",label:"Appraisals"},{key:"recognition",label:"Recognition"},{key:"employees",label:"Employee Records"},{key:"assets",label:"Assets"},{key:"talent",label:"Talent Pool"},{key:"onboarding",label:"Onboarding"},{key:"payslips",label:"Payslips"},{key:"checklist",label:"HOO Checklist"}],
    reporting: [{key:"templates",label:"Report Templates"},{key:"clientRequests",label:"Client KPI Requests"},{key:"compare",label:"Compare Clients"},{key:"bi",label:"BI Analytics (in Reporting)"}],
    admin: [{key:"users",label:"Users & Roles"},{key:"templates",label:"Role Templates"},{key:"settings",label:"Company Settings"},{key:"theme",label:"Theme Studio (whitelabel)"},{key:"documents",label:"Document Vault"},{key:"integrations",label:"Integrations"},{key:"export",label:"Data Export"}],
    ops: [{key:"command",label:"Command Centre"},{key:"contracts",label:"Contracts & NDAs"},{key:"subs",label:"Subscriptions & Vendors"},{key:"qa",label:"QA & SOP Checklists"},{key:"compliance",label:"Compliance & Policy"},{key:"incidents",label:"Incidents & Escalations"}],
  },

  kpiCatalog:[
    {id:"inquiries", label:"Digital Inquiries", unit:"count", benchmark:45},
    {id:"reach", label:"Reach", unit:"count", benchmark:25000},
    {id:"engagement", label:"Engagement Rate", unit:"%", benchmark:3.2},
    {id:"contentPublished", label:"Content Published", unit:"count", benchmark:12},
    {id:"adSpend", label:"Ad Spend", unit:"KES", benchmark:60000},
    {id:"leadsGenerated", label:"Leads Generated", unit:"count", benchmark:30},
    {id:"reviews", label:"New Reviews", unit:"count", benchmark:8},
    {id:"bookingRate", label:"Inquiry-to-Booking Rate", unit:"%", benchmark:22},
    {id:"followers", label:"Followers Growth", unit:"%", benchmark:4.5},
    {id:"conversionRate", label:"Lead-to-Booking Conversion", unit:"%", benchmark:18},
    {id:"revenueAttributed", label:"Revenue Attributed", unit:"KES", benchmark:350000},
    {id:"authorityMentions", label:"Press/Authority Mentions", unit:"count", benchmark:2},
  ],

  // Keywords that signal a request is likely outside a package's paid scope
  packageOutOfScopeKeywords:{
    Mwanga:["paid ad","ad spend","ad budget","boost budget","lead gen campaign","booking system","funnel"],
    Momentum:["ad spend increase","revenue attribution","booking system overhaul"],
    Scale:[],
    Signature:[],
  },
  cannedReplies:[
    {id:"cr1", text:"Thanks for flagging this — we're on it and will have an update for you shortly."},
    {id:"cr2", text:"This has been sent over via email — let us know if anything's missing!"},
    {id:"cr3", text:"We've slotted this into next week's content calendar and will share a draft for your review."},
    {id:"cr4", text:"This falls outside your current package's scope — happy to discuss an add-on or upgrade if you'd like to proceed."},
    {id:"cr5", text:"Could you share a bit more detail so we can action this accurately?"},
  ],

  // Package journeys reused for auto-KPI defaults
  packageDefaultKPIs:{
    Mwanga:["followers","reach","contentPublished"],
    Momentum:["inquiries","engagement"],
    Scale:["conversionRate","bookingRate","revenueAttributed"],
    Signature:["authorityMentions","reach"],
    Nexus:[],
  },

  // Directional growth-journey benchmarks per package — editable later in Admin.
  // stage: milestone checkpoints in months since client start. onTrackPct: % of target that counts as "on track".
  packageJourneys:{
    Mwanga:{
      focus:"Foundation — building initial digital presence from zero.",
      primaryKPIs:["followers","reach","contentPublished"],
      milestones:[
        {month:1, expect:"Baseline set: profiles live, first content published."},
        {month:3, expect:"Followers/reach growing ~15-20%/month from baseline."},
        {month:6, expect:"Growth settling to a healthy organic pace, ~5-8%/month."},
      ],
      onTrackPct:70,
    },
    Momentum:{
      focus:"Active presence — converting awareness into inquiries.",
      primaryKPIs:["inquiries","engagement"],
      milestones:[
        {month:1, expect:"Inquiry baseline established."},
        {month:2, expect:"Funnel and response systems tightened."},
        {month:3, expect:"Inquiries trending up 20%+ vs. baseline, engagement improving."},
      ],
      onTrackPct:65,
    },
    Scale:{
      focus:"Has leads — building structure to convert them into bookings/revenue.",
      primaryKPIs:["conversionRate","bookingRate","revenueAttributed"],
      milestones:[
        {month:1, expect:"Tracking/funnel infrastructure installed."},
        {month:3, expect:"Conversion rate measurably improving quarter over quarter."},
        {month:6, expect:"Revenue-attributed clearly traceable and growing."},
      ],
      onTrackPct:60,
    },
    Signature:{
      focus:"Established audience & bookings — building category authority.",
      primaryKPIs:["authorityMentions","reach"],
      milestones:[
        {month:1, expect:"Authority content pipeline and positioning defined."},
        {month:3, expect:"First high-authority placements (press, speaking, features)."},
        {month:6, expect:"Recognized presence — increasing placements per quarter."},
      ],
      onTrackPct:60,
    },
    Nexus:{
      focus:"Bespoke/enterprise engagement — benchmarks set per-contract.",
      primaryKPIs:[],
      milestones:[{month:1, expect:"Custom scope — benchmarks defined per statement of work."}],
      onTrackPct:60,
    },
  },
  clientKPITemplates:{
    "eyecare":["inquiries","reach","reviews","contentPublished"],
    "liberty":["followers","reach","contentPublished","engagement"],
    "westlands":["conversionRate","bookingRate","revenueAttributed","inquiries","leadsGenerated","adSpend"],
    "keldine":["followers","reach","contentPublished"],
    "sofia":["inquiries","engagement","adSpend","leadsGenerated"],
    "salubrity":["conversionRate","bookingRate","revenueAttributed","leadsGenerated","adSpend","reach"],
    "mugo":["followers","reach","contentPublished","reviews"],
    "thika-ortho":["inquiries","contentPublished","engagement"],
  },
  reportConfig:{
    sections:{ "Executive Summary":true, "KPI Performance":true, "Content Delivered":true, "Next Month Plan":true, "Notes":true },
  },
  clientReportSections:{}, // clientId -> {section:bool} override; falls back to reportConfig.sections
  clientCustomKPIs:{}, // clientId -> [{id,label,unit}] free-text custom KPIs
  kpiEntries:[
    {id:"kpi1a", clientId:"eyecare", month:"2026-05", values:{inquiries:32,reach:10500,reviews:4,contentPublished:6}, notes:"Baseline for the quarter."},
    {id:"kpi1", clientId:"eyecare", month:"2026-06", values:{inquiries:39,reach:12400,reviews:6,contentPublished:8}, notes:"Strong reel performance, reviews up sharply."},
    {id:"kpi2a", clientId:"liberty", month:"2026-05", values:{inquiries:12,contentPublished:3,engagement:1.9,followers:2}, notes:"Slow start — profiles just launched."},
    {id:"kpi2", clientId:"liberty", month:"2026-06", values:{inquiries:14,contentPublished:4,engagement:2.1,followers:4}, notes:"Approval delays slowed publishing cadence."},
    {id:"kpi3a", clientId:"westlands", month:"2026-05", values:{inquiries:54,leadsGenerated:35,adSpend:170000,bookingRate:30,conversionRate:28,revenueAttributed:2400000}, notes:"Steady performance."},
    {id:"kpi3", clientId:"westlands", month:"2026-06", values:{inquiries:62,leadsGenerated:41,adSpend:180000,bookingRate:34,conversionRate:33,revenueAttributed:2950000}, notes:"Lead gen campaign outperformed target."},
    {id:"kpi4a", clientId:"sofia", month:"2026-05", values:{inquiries:22,engagement:2.8,adSpend:55000,leadsGenerated:15}, notes:"Pre-landing-page baseline."},
    {id:"kpi4", clientId:"sofia", month:"2026-06", values:{inquiries:28,engagement:3.4,adSpend:60000,leadsGenerated:19}, notes:"New landing page lifted inquiry volume."},
    {id:"kpi5a", clientId:"salubrity", month:"2026-05", values:{leadsGenerated:24,adSpend:145000,bookingRate:28,reach:9200,conversionRate:24,revenueAttributed:3100000}, notes:"Targeting still broad."},
    {id:"kpi5", clientId:"salubrity", month:"2026-06", values:{leadsGenerated:22,adSpend:150000,bookingRate:26,reach:9800,conversionRate:21,revenueAttributed:2850000}, notes:"Below target — revised audience targeting mid-month."},
    {id:"kpi6a", clientId:"keldine", month:"2026-05", values:{followers:1.5,reach:2100,contentPublished:1}, notes:"Website refresh in progress."},
    {id:"kpi6", clientId:"keldine", month:"2026-06", values:{followers:0.8,reach:1900,contentPublished:0}, notes:"No activity — client unresponsive."},
    {id:"kpi7a", clientId:"mugo", month:"2026-05", values:{followers:8,reach:3400,contentPublished:3}, notes:"Steady foundational growth."},
    {id:"kpi7", clientId:"mugo", month:"2026-06", values:{followers:11,reach:4100,contentPublished:4}, notes:"Reviews grew from 12 to 28."},
    {id:"kpi8a", clientId:"thika-ortho", month:"2026-05", values:{inquiries:19,contentPublished:5,engagement:3.1}, notes:"Consistent baseline."},
    {id:"kpi8", clientId:"thika-ortho", month:"2026-06", values:{inquiries:16,contentPublished:3,engagement:2.4}, notes:"Engagement down 15% month over month, flagged for review."},
  ],

  clientUsers:[
    {clientId:"eyecare", email:"contact@eyecareconsultants.co.ke"},
    {clientId:"liberty", email:"manager@libertyarthritis.co.ke"},
    {clientId:"westlands", email:"marketing@westlandsspecialist.co.ke"},
    {clientId:"keldine", email:"partner@keldineco.co.ke"},
    {clientId:"sofia", email:"coo@sofiaplatforms.com"},
    {clientId:"salubrity", email:"director@salubritycentre.co.ke"},
    {clientId:"mugo", email:"drmugo@gmail.com"},
    {clientId:"thika-ortho", email:"admin@thikaortho.co.ke"},
  ],
  decisionsLog:[
    {id:"dec1", date:"2026-06-02", by:"Director", decision:"Approved KES 65K/mo video editor hire", rationale:"Production load exceeded capacity across 2 editors; wage bill ratio still within band after hire."},
  ],

  roster:["Director","Head of Operations","Wanjiru Kamau","Derrick","Annabel","Mitch","Grace Muthoni","Brian Ochieng","Faith Chebet","Kevin Njoroge","Sharon Wambui"],

  chatChannels:["General","Wins & Shoutouts","Client Alerts"],
  chatMessages:[
    {id:"chat1", channel:"General", author:"Director", text:"Morning all — great numbers from Westlands this week.", at:"2026-07-20T08:15:00", reactions:{"👍":["Head of Operations","Derrick"]}, replyToId:null, attachments:[], pinned:false, edited:false, deleted:false},
    {id:"chat2", channel:"General", author:"Head of Operations", text:"@Annabel can you loop me in on the Keldine escalation before EOD?", at:"2026-07-20T09:02:00", reactions:{}, replyToId:null, attachments:[], pinned:true, edited:false, deleted:false},
    {id:"chat3", channel:"Wins & Shoutouts", author:"Derrick", text:"Sofia Platforms just approved the Q3 campaign — fastest turnaround yet", at:"2026-07-19T14:40:00", reactions:{"🎉":["Director","Mitch","Faith Chebet"],"👍":["Head of Operations"]}, replyToId:null, attachments:[], pinned:false, edited:false, deleted:false},
    {id:"chat4", channel:"Client Alerts", author:"Mitch", text:"Salubrity's lead numbers are below target again — flagging for the strategy review.", at:"2026-07-18T11:10:00", reactions:{"👀":["Director"]}, replyToId:null, attachments:[], pinned:true, edited:false, deleted:false},
    {id:"chat5", channel:"Wins & Shoutouts", author:"Brian Ochieng", text:"Cataract reel is done a day early, sending to review now.", at:"2026-07-20T10:30:00", reactions:{"✅":["Derrick"]}, replyToId:"chat4", attachments:[], pinned:false, edited:false, deleted:false},
    {id:"chat6", channel:"dm::Annabel::Head of Operations", author:"Head of Operations", text:"Hey @Annabel — any update on the Keldine invoice call?", at:"2026-07-23T09:10:00", reactions:{}, replyToId:null, attachments:[], pinned:false, edited:false, deleted:false},
    {id:"chat7", channel:"dm::Annabel::Head of Operations", author:"Annabel", text:"Yes — spoke to their finance contact, payment promised by Friday.", at:"2026-07-23T09:20:00", reactions:{}, replyToId:null, attachments:[], pinned:false, edited:false, deleted:false},
  ],

  tasks:[
    {id:"tsk1", title:"Approve Q3 content calendar for Westlands", description:"Review and sign off before it goes to the client.", assignee:"Head of Operations", assignedBy:"Director", dueDate:"2026-07-25", status:"In Progress", priority:"high", clientId:"westlands", comments:[], category:"General", subtasks:[{item:"Review draft calendar",done:true},{item:"Check against package deliverables",done:false},{item:"Send approval note to AM",done:false}], blockedBy:[], estimateHrs:3, loggedHrs:1.5, ragOverride:null},
    {id:"tsk2", title:"Chase Keldine overdue invoice", description:"31+ days overdue — escalate per policy.", assignee:"Annabel", assignedBy:"Head of Operations", dueDate:"2026-07-23", status:"Todo", priority:"high", clientId:"keldine", comments:[], category:"General", subtasks:[{item:"Send final notice email",done:false},{item:"Call finance contact",done:false}], blockedBy:[], estimateHrs:1, loggedHrs:0, ragOverride:"red"},
    {id:"tsk3", title:"Edit cataract myths reel — final pass", description:"Color grade + captions before client approval.", assignee:"Brian Ochieng", assignedBy:"Derrick", dueDate:"2026-07-24", status:"In Progress", priority:"medium", clientId:"eyecare", comments:[], category:"Content", contentType:"Reel", linkedContentId:"c1", subtasks:[{item:"Colour grade to brand LUT",done:true},{item:"Burn in captions",done:false}], blockedBy:[], estimateHrs:4, loggedHrs:2.5, ragOverride:null},
    {id:"tsk4", title:"Prep onboarding checklist — Coastal Wellness", description:"New client kickoff next week.", assignee:"Derrick", assignedBy:"Director", dueDate:"2026-07-28", status:"Todo", priority:"medium", clientId:null, comments:[], category:"General", subtasks:[], blockedBy:["tsk1"], estimateHrs:2, loggedHrs:0, ragOverride:null},
    {id:"tsk5", title:"Weekly Jibble compliance review", description:"Flag any staff with gaps for HOO follow-up.", assignee:"Head of Operations", assignedBy:"Director", dueDate:"2026-07-21", status:"Done", priority:"low", clientId:null, comments:[], category:"General", subtasks:[{item:"Export weekly timesheet",done:true},{item:"Flag gaps to HOO",done:true}], blockedBy:[], estimateHrs:1, loggedHrs:1, ragOverride:null},
    {id:"tsk6", title:"Write monthly blog — Salubrity skincare tips", description:"Draft + SEO pass for the July blog.", assignee:"Grace Muthoni", assignedBy:"Mitch", dueDate:"2026-07-30", status:"Todo", priority:"medium", clientId:"salubrity", comments:[{id:"cm-seed1",text:"@Grace please prioritise this — client asked for it early this cycle.",author:"Mitch",at:"2026-07-20T09:00:00.000Z"}], category:"Content", contentType:"Blog", linkedContentId:null, subtasks:[], blockedBy:[], estimateHrs:2, loggedHrs:0, ragOverride:null},
  ],

  taskTemplates:[
    {id:"tsktpl1", title:"New client onboarding checklist", description:"Standard kickoff steps for any new client.", priority:"high", category:"General", estimateHrs:4, subtasks:["Send welcome email & contract","Set up shared drive & brand assets folder","Schedule kickoff call","Create content calendar draft","Add KPIs to reporting template"]},
    {id:"tsktpl2", title:"Monthly client report prep", description:"Recurring monthly reporting checklist.", priority:"medium", category:"General", estimateHrs:2, subtasks:["Pull KPI data for the month","Draft executive summary","Attach content delivered","Internal review before send"]},
  ],

  serviceRequests:[
    {id:"sr1", clientId:"eyecare", type:"content", title:"Extra reel for new promotion", description:"We're launching a back-to-school eye check promo, could we get one extra reel this month?", status:"In Review", createdAt:"2026-07-18", createdAtISO:"2026-07-18T08:30:00.000Z", response:"", priority:"medium", assignee:"Derrick", attachments:[{id:"sra1",name:"Promo brief.pdf",dataUrl:"",isImage:false}], internalNotes:[{id:"nt1",text:"Checked capacity with production — can slot this in for next week.",author:"Derrick",at:"2026-07-18T10:00:00.000Z"}], messages:[{id:"m1",text:"Thanks for flagging — we can fit this in. Sending a draft brief by Friday.",author:"Derrick",at:"2026-07-18T11:00:00.000Z"}], firstResponseAt:"2026-07-18T11:00:00.000Z", resolvedAt:null, csat:null, reopenCount:0, loggedBy:"client", linkedTaskId:null},
    {id:"sr2", clientId:"salubrity", type:"meeting", title:"Strategy call re: underperforming campaign", description:"Would like to discuss the lead gen numbers this week.", status:"New", createdAt:"2026-07-19", createdAtISO:"2026-07-19T14:00:00.000Z", response:"", priority:"high", assignee:"Mitch", attachments:[], internalNotes:[], messages:[], firstResponseAt:null, resolvedAt:null, csat:null, reopenCount:0, loggedBy:"client", linkedTaskId:null},
    {id:"sr3", clientId:"westlands", type:"other", title:"Need updated brand guidelines PDF", description:"Our new intern needs the latest brand file.", status:"Resolved", createdAt:"2026-07-10", createdAtISO:"2026-07-10T09:00:00.000Z", response:"Sent via email on July 11.", priority:"low", assignee:"Faith Chebet", attachments:[], internalNotes:[{id:"nt2",text:"Sent the 2026 brand pack from the shared drive.",author:"Faith Chebet",at:"2026-07-11T09:00:00.000Z"}], messages:[{id:"m2",text:"Sent via email on July 11 — let us know if anything's missing!",author:"Faith Chebet",at:"2026-07-11T09:05:00.000Z"}], firstResponseAt:"2026-07-11T09:05:00.000Z", resolvedAt:"2026-07-11T09:10:00.000Z", csat:{stars:5,comment:"Quick turnaround, thank you!",at:"2026-07-11T12:00:00.000Z"}, reopenCount:0, loggedBy:"client", linkedTaskId:null},
  ],

  reimbursements:[
    {id:"rb1", submittedBy:"Derrick", category:"Client meeting", description:"Lunch with Eyecare Consultants during quarterly review", amount:4200, date:"2026-07-14", status:"Approved", receipt:null, approvedBy:"Director", note:""},
    {id:"rb2", submittedBy:"Annabel", category:"Transport", description:"Fuel for site visit to Liberty Arthritis Clinic", amount:2500, date:"2026-07-17", status:"Pending", receipt:null, approvedBy:"", note:""},
    {id:"rb3", submittedBy:"Mitch", category:"Client meeting", description:"Client dinner with Salubrity Centre leadership re: renewal", amount:8500, date:"2026-07-21", status:"Pending", receipt:null, approvedBy:"", note:""},
    {id:"rb4", submittedBy:"Brian Ochieng", category:"Software/Tools", description:"Annual Adobe Creative Cloud team license renewal", amount:9600, date:"2026-07-22", status:"Ops-Recommended", receipt:null, approvedBy:"", recommendedBy:"Head of Operations", note:""},
  ],
  reimbursementApprovalThreshold:5000,

  /* ── Chart of Accounts ─────────────────────────────────────── */
  chartOfAccounts:[
    {id:"coa1", code:"1000", name:"Cash & Bank", type:"Asset"},
    {id:"coa2", code:"1100", name:"Accounts Receivable", type:"Asset"},
    {id:"coa3", code:"1500", name:"Fixed Assets", type:"Asset"},
    {id:"coa4", code:"2000", name:"Accounts Payable", type:"Liability"},
    {id:"coa5", code:"2100", name:"VAT Payable", type:"Liability"},
    {id:"coa6", code:"2200", name:"PAYE/NSSF/SHA Payable", type:"Liability"},
    {id:"coa7", code:"3000", name:"Owner's Equity", type:"Equity"},
    {id:"coa8", code:"4000", name:"Service Revenue — Retainers", type:"Revenue"},
    {id:"coa9", code:"4100", name:"Service Revenue — Projects", type:"Revenue"},
    {id:"coa10", code:"5000", name:"Salaries & Wages", type:"Expense"},
    {id:"coa11", code:"5100", name:"Contractor Payments", type:"Expense"},
    {id:"coa12", code:"5200", name:"Software & Tools", type:"Expense"},
    {id:"coa13", code:"5300", name:"Operations & Admin", type:"Expense"},
  ],

  /* ── Double-entry ledger seed ──────────────────────────────── */
  journalEntries:[
    {id:"je1", date:"2026-07-01", memo:"Westlands retainer invoice raised", debitAccount:"1100", creditAccount:"4000", amount:480000},
    {id:"je2", date:"2026-07-01", memo:"Westlands payment received", debitAccount:"1000", creditAccount:"1100", amount:480000},
    {id:"je3", date:"2026-07-05", memo:"July salaries posted", debitAccount:"5000", creditAccount:"1000", amount:1620000},
  ],

  /* ── Kenyan payroll tax model ───────────────────────────────── */
  payrollTaxModel:{
    whtContractorRate: 0.05, // 5% withholding tax on contractor payments
    paye:[ // simplified monthly PAYE bands (KES)
      {upTo:24000, rate:0.10},
      {upTo:32333, rate:0.25},
      {upTo:500000, rate:0.30},
      {upTo:800000, rate:0.325},
      {upTo:Infinity, rate:0.35},
    ],
    nssfTierRate: 0.06, nssfCap: 18000, // employee 6% up to a pensionable-pay cap
    shaRate: 0.0275, shaMin: 300, // Social Health Authority ~2.75%, min contribution
    housingLevyRate: 0.015, // Affordable Housing Levy, employee side
  },

  /* ── Recurring invoice templates ───────────────────────────── */
  recurringInvoiceTemplates:[
    {id:"rt1", client:"Eyecare Consultants Kenya", amount:220000, dayOfMonth:1, active:true, lastGenerated:"2026-07-01"},
    {id:"rt2", client:"Westlands Specialist Hospital", amount:480000, dayOfMonth:1, active:true, lastGenerated:"2026-07-01"},
    {id:"rt3", client:"Sofia Platforms", amount:180000, dayOfMonth:3, active:true, lastGenerated:"2026-07-03"},
  ],

  /* ── Bank reconciliation ────────────────────────────────────── */
  bankTransactions:[
    {id:"bt1", date:"2026-07-01", description:"Westlands Specialist Hospital — payment", amount:480000, reconciled:true},
    {id:"bt2", date:"2026-07-02", description:"Sofia Platforms — payment", amount:180000, reconciled:true},
    {id:"bt3", date:"2026-07-08", description:"Office rent — Upperhill", amount:-140000, reconciled:false},
    {id:"bt4", date:"2026-07-10", description:"Unidentified deposit", amount:35000, reconciled:false},
  ],

  /* ── HR ─────────────────────────────────────────────────────── */
  leavePolicy:{ annualDays:21, accrualPerMonth:1.75, rollover:true, rolloverCap:10, sickDays:7, compassionateDays:3 },

  employees:[
    {id:"emp1", name:"Director", role:"Director", department:"Leadership", startDate:"2025-01-01", contractType:"Full-time", idNumber:"22345671", kraPin:"A001234567B", emergencyContact:"Jane Ang'ienda · +254 722 000111", manager:null, workMode:"Hybrid", location:"Nairobi, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:null, grossMonthly:350000},
    {id:"emp2", name:"Head of Operations", role:"Head of Operations", department:"Operations", startDate:"2025-01-15", contractType:"Full-time", idNumber:"22345672", kraPin:"A001234568B", emergencyContact:"Peter Otieno · +254 722 000222", manager:"Director", workMode:"Hybrid", location:"Nairobi, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:"Derrick", grossMonthly:220000},
    {id:"emp3", name:"Derrick", role:"Account Manager", department:"Client Success", startDate:"2025-02-01", contractType:"Full-time", idNumber:"22345673", kraPin:"A001234569B", emergencyContact:"Ruth Kamau · +254 722 000333", manager:"Head of Operations", workMode:"Remote", location:"Nairobi, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:"Annabel", grossMonthly:120000},
    {id:"emp4", name:"Annabel", role:"Account Manager", department:"Client Success", startDate:"2025-03-01", contractType:"Full-time", idNumber:"22345674", kraPin:"A001234570B", emergencyContact:"Sam Njeri · +254 722 000444", manager:"Head of Operations", workMode:"Hybrid", location:"Mombasa, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:"Mitch", grossMonthly:110000},
    {id:"emp5", name:"Mitch", role:"Account Manager", department:"Client Success", startDate:"2025-01-20", contractType:"Full-time", idNumber:"22345675", kraPin:"A001234571B", emergencyContact:"Liz Mwangi · +254 722 000555", manager:"Head of Operations", workMode:"Remote", location:"Kisumu, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:"Derrick", grossMonthly:110000},
    {id:"emp6", name:"Grace Muthoni", role:"Senior Designer", department:"Production", startDate:"2025-02-15", contractType:"Full-time", idNumber:"22345676", kraPin:"A001234572B", emergencyContact:"Tom Muthoni · +254 722 000666", manager:"Head of Operations", workMode:"Remote", location:"Nairobi, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:"Sharon Wambui", grossMonthly:85000},
    {id:"emp7", name:"Brian Ochieng", role:"Video Editor", department:"Production", startDate:"2025-04-01", contractType:"Contractor", idNumber:"22345677", kraPin:"A001234573B", emergencyContact:"Ann Ochieng · +254 722 000777", manager:"Head of Operations", workMode:"Remote", location:"Nakuru, KE", timezone:"EAT (UTC+3)", contractEnd:"2026-10-01", ndaStatus:"Signed", probationEnd:null, successor:null, grossMonthly:58500},
    {id:"emp8", name:"Faith Chebet", role:"Content Writer", department:"Production", startDate:"2025-03-10", contractType:"Full-time", idNumber:"22345678", kraPin:"A001234574B", emergencyContact:"Ken Chebet · +254 722 000888", manager:"Head of Operations", workMode:"Hybrid", location:"Nairobi, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:null, successor:null, grossMonthly:75000},
    {id:"emp9", name:"Kevin Njoroge", role:"Video Editor", department:"Production", startDate:"2025-05-01", contractType:"Contractor", idNumber:"22345679", kraPin:"A001234575B", emergencyContact:"Mary Njoroge · +254 722 000999", manager:"Head of Operations", workMode:"Remote", location:"Eldoret, KE", timezone:"EAT (UTC+3)", contractEnd:"2026-08-15", ndaStatus:"Expiring soon", probationEnd:null, successor:null, grossMonthly:78000},
    {id:"emp10", name:"Sharon Wambui", role:"Designer", department:"Production", startDate:"2025-06-01", contractType:"Full-time", idNumber:"22345680", kraPin:"A001234576B", emergencyContact:"Paul Wambui · +254 722 001000", manager:"Head of Operations", workMode:"Remote", location:"Nairobi, KE", timezone:"EAT (UTC+3)", contractEnd:null, ndaStatus:"Signed", probationEnd:"2026-09-01", successor:null, grossMonthly:60000},
  ],

  leaveRequests:[
    {id:"lv1", employee:"Grace Muthoni", type:"Annual", startDate:"2026-08-10", endDate:"2026-08-14", days:5, status:"Approved", reason:"Family trip", approvedBy:"Head of Operations"},
    {id:"lv2", employee:"Derrick", type:"Sick", startDate:"2026-07-15", endDate:"2026-07-16", days:2, status:"Approved", reason:"Flu", approvedBy:"Head of Operations"},
    {id:"lv3", employee:"Faith Chebet", type:"Annual", startDate:"2026-08-20", endDate:"2026-08-25", days:5, status:"Pending", reason:"Rest & travel", approvedBy:""},
  ],

  appraisals:[
    {id:"ap1", employee:"Derrick", period:"2026 H1", selfRating:4, managerRating:4, managerComments:"Strong client retention, room to grow proactive upsells.", status:"Completed", reviewer:"Head of Operations"},
    {id:"ap2", employee:"Brian Ochieng", period:"2026 H1", selfRating:3, managerRating:2, managerComments:"Turnaround times need improvement; quality remains high.", status:"Completed", reviewer:"Head of Operations"},
    {id:"ap3", employee:"Annabel", period:"2026 H2", selfRating:null, managerRating:null, managerComments:"", status:"Self-Review", reviewer:"Head of Operations"},
  ],

  onboardingItems:[
    {id:"ob1", employee:"Coastal Wellness Clinic (Client)", type:"client-onboarding", item:"Collect brand assets", done:true, assignee:"Derrick", dueDate:"2026-07-15"},
    {id:"ob2", employee:"Coastal Wellness Clinic (Client)", type:"client-onboarding", item:"Set up Google Business Profile access", done:false, assignee:"Derrick", dueDate:"2026-07-22"},
    {id:"ob3", employee:"Sharon Wambui", type:"staff-onboarding", item:"Issue laptop & Google Workspace account", done:true, assignee:"Head of Operations", dueDate:"2025-06-02"},
    {id:"ob4", employee:"Sharon Wambui", type:"staff-onboarding", item:"Complete brand & compliance training", done:false, assignee:"Head of Operations", dueDate:"2025-06-08"},
  ],
  onboardingTemplates:{
    "staff-onboarding":[
      {item:"Issue laptop & Google Workspace account", role:"IT/Ops", offsetDays:1},
      {item:"Set up Jibble & ClickUp access", role:"Head of Operations", offsetDays:1},
      {item:"Complete brand & compliance training", role:"Head of Operations", offsetDays:3},
      {item:"Introduce to account team & Slack channels", role:"Head of Operations", offsetDays:2},
      {item:"Assign first shadow task", role:"Direct Manager", offsetDays:5},
      {item:"30-day check-in scheduled", role:"Head of Operations", offsetDays:30},
    ],
    "staff-offboarding":[
      {item:"Revoke system access & accounts", role:"IT/Ops", offsetDays:0},
      {item:"Collect company equipment", role:"Head of Operations", offsetDays:1},
      {item:"Exit interview scheduled", role:"Director", offsetDays:2},
      {item:"Final payslip processed", role:"Head of Operations", offsetDays:7},
      {item:"Knowledge handover documented", role:"Direct Manager", offsetDays:5},
    ],
    "client-onboarding":[
      {item:"Collect brand assets", role:"Account Manager", offsetDays:2},
      {item:"Set up Google Business Profile access", role:"Account Manager", offsetDays:3},
      {item:"Confirm package & deliverables in writing", role:"Account Manager", offsetDays:1},
      {item:"Assign account manager & intro call", role:"Head of Operations", offsetDays:1},
      {item:"Configure KPI tracking template", role:"Head of Operations", offsetDays:5},
      {item:"First monthly report scheduled", role:"Account Manager", offsetDays:30},
    ],
  },

  payslipLog:[
    {id:"ps1", employee:"Grace Muthoni", month:"2026-06", gross:85000, deductions:12000, net:73000, status:"Paid"},
    {id:"ps2", employee:"Faith Chebet", month:"2026-06", gross:75000, deductions:10500, net:64500, status:"Paid"},
    {id:"ps3", employee:"Sharon Wambui", month:"2026-06", gross:60000, deductions:8000, net:52000, status:"Paid"},
  ],

  /* ── Admin ──────────────────────────────────────────────────── */
  documents:[
    {id:"doc1", name:"Westlands Specialist Hospital — Service Agreement.pdf", category:"Contract", uploadedBy:"Director", uploadedAt:"2025-11-02"},
    {id:"doc2", name:"Standard Contractor NDA.pdf", category:"NDA", uploadedBy:"Head of Operations", uploadedAt:"2025-06-10"},
    {id:"doc3", name:"Jameela Brand Guidelines v3.pdf", category:"Brand Asset", uploadedBy:"Director", uploadedAt:"2026-01-15"},
    {id:"doc4", name:"Leave & HR Policy.pdf", category:"Policy", uploadedBy:"Director", uploadedAt:"2025-08-01"},
  ],

  staffDirectory:[
    {id:"u0", name:"Platform Owner", email:"owner@jdnexus.co.ke", roleKey:"owner", active:true},
    {id:"u1", name:"Director", email:"director@jameeladigifirm.co.ke", roleKey:"md", active:true},
    {id:"u2", name:"Head of Operations", email:"ops@jameeladigifirm.co.ke", roleKey:"ops", active:true},
    {id:"u-strategy", name:"Wanjiru Kamau", email:"wanjiru@jameeladigifirm.co.ke", roleKey:"strategy", active:true},
    {id:"u3", name:"Derrick", email:"derrick@jameeladigifirm.co.ke", roleKey:"am-derrick", active:true},
    {id:"u4", name:"Annabel", email:"annabel@jameeladigifirm.co.ke", roleKey:"am-annabel", active:true},
    {id:"u5", name:"Mitch", email:"mitch@jameeladigifirm.co.ke", roleKey:"am-mitch", active:true},
    {id:"u6", name:"Grace Muthoni", email:"grace@jameeladigifirm.co.ke", roleKey:"cg-grace-muthoni", active:true},
    {id:"u7", name:"Brian Ochieng", email:"brian@jameeladigifirm.co.ke", roleKey:"cg-brian-ochieng", active:true},
    {id:"u8", name:"Faith Chebet", email:"faith@jameeladigifirm.co.ke", roleKey:"cg-faith-chebet", active:true},
    {id:"u9", name:"Kevin Njoroge", email:"kevin@jameeladigifirm.co.ke", roleKey:"cg-kevin-njoroge", active:true},
  ],

  roleTemplates:{
    "tpl-content-garage":{
      label:"Content Garage (Production)", deptLabel:"Content Garage", department:"Content Garage",
      kind:"staff", landing:"dashboard", isProduction:true, ownOnly:true,
      modules:["dashboard","content","tasks","calendar","chat","reimbursements"],
      canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false,
      canApproveReimbursements:false, canRecommendReimbursements:false, canSubmitReimbursements:true,
      canApproveLeave:false, canApproveSickLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false,
    },
  },
  customRoles:{
    "cg-grace-muthoni":{label:"Content Garage — Grace Muthoni", deptLabel:"Content Garage", department:"Content Garage", kind:"staff", landing:"dashboard", isProduction:true, ownOnly:true, person:"Grace Muthoni", employeeName:"Grace Muthoni", modules:["dashboard","content","tasks","calendar","chat","reimbursements"], canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, canApproveReimbursements:false, canRecommendReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canApproveSickLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false},
    "cg-brian-ochieng":{label:"Content Garage — Brian Ochieng", deptLabel:"Content Garage", department:"Content Garage", kind:"staff", landing:"dashboard", isProduction:true, ownOnly:true, person:"Brian Ochieng", employeeName:"Brian Ochieng", modules:["dashboard","content","tasks","calendar","chat","reimbursements"], canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, canApproveReimbursements:false, canRecommendReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canApproveSickLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false},
    "cg-faith-chebet":{label:"Content Garage — Faith Chebet", deptLabel:"Content Garage", department:"Content Garage", kind:"staff", landing:"dashboard", isProduction:true, ownOnly:true, person:"Faith Chebet", employeeName:"Faith Chebet", modules:["dashboard","content","tasks","calendar","chat","reimbursements"], canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, canApproveReimbursements:false, canRecommendReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canApproveSickLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false},
    "cg-kevin-njoroge":{label:"Content Garage — Kevin Njoroge", deptLabel:"Content Garage", department:"Content Garage", kind:"staff", landing:"dashboard", isProduction:true, ownOnly:true, person:"Kevin Njoroge", employeeName:"Kevin Njoroge", modules:["dashboard","content","tasks","calendar","chat","reimbursements"], canEditFinance:false, canEditTeam:false, canForecast:false, canManageReportTemplates:false, canApproveReimbursements:false, canRecommendReimbursements:false, canSubmitReimbursements:true, canApproveLeave:false, canApproveSickLeave:false, canManageHR:false, canManageAdmin:false, canViewRevenue:false},
  },

  companySettings:{
    name:"Jameela DigiFirm", currency:"KES", address:"Nairobi, Kenya", supportEmail:"hello@jameeladigifirm.co.ke",
    phone:"+254 768 525 156", website:"www.jameela.africa", logoDataUrl:"",
    reportSectionCatalog:["Executive Summary","KPI Performance","Content Delivered","Next Month Plan","Notes"],
  },

  reportRequests:[
    {id:"rr1", clientId:"westlands", kpiId:"reviews", label:"New Reviews", status:"Pending", requestedAt:"2026-07-16"},
  ],
  publicHolidaysKE:[
    {date:"2026-01-01",name:"New Year's Day"},
    {date:"2026-04-03",name:"Good Friday"},
    {date:"2026-04-06",name:"Easter Monday"},
    {date:"2026-05-01",name:"Labour Day"},
    {date:"2026-06-01",name:"Madaraka Day"},
    {date:"2026-10-10",name:"Huduma Day"},
    {date:"2026-10-20",name:"Mashujaa Day"},
    {date:"2026-12-12",name:"Jamhuri Day"},
    {date:"2026-12-25",name:"Christmas Day"},
    {date:"2026-12-26",name:"Boxing Day"},
  ],

  assets:[
    {id:"as1", employee:"Grace Muthoni", item:"MacBook Pro 14\" (SN: FVF-2201)", assignedDate:"2025-02-15", status:"Issued"},
    {id:"as2", employee:"Sharon Wambui", item:"MacBook Air M2 (SN: FVH-8842)", assignedDate:"2025-06-01", status:"Issued"},
    {id:"as3", employee:"Derrick", item:"Dell XPS 13 (SN: DLX-3390)", assignedDate:"2025-02-01", status:"Issued"},
  ],

  goals:[
    {id:"g1", employee:"Derrick", period:"2026 Q3", goal:"Grow book of business by 2 new clients", progress:60, status:"On Track"},
    {id:"g2", employee:"Brian Ochieng", period:"2026 Q3", goal:"Reduce average turnaround time to under 3 days", progress:35, status:"At Risk"},
    {id:"g3", employee:"Faith Chebet", period:"2026 Q3", goal:"Publish long-form content playbook for the team", progress:80, status:"On Track"},
  ],

  talentPool:[
    {id:"tp1", name:"Wanjiku Kamau", specialty:"Motion Graphics", rate:"KES 3,500/deliverable", contact:"wanjiku.k@gmail.com", status:"Available"},
    {id:"tp2", name:"Omondi Otieno", specialty:"Medical Copywriting", rate:"KES 8,000/article", contact:"omondi.copy@gmail.com", status:"Available"},
    {id:"tp3", name:"Amina Hassan", specialty:"Paid Media Strategy", rate:"KES 25,000/mo retainer", contact:"amina.h.ads@gmail.com", status:"On hold"},
  ],

  recognitionLog:[
    {id:"rg1", employee:"Brian Ochieng", note:"Delivered the cataract reel a full day early — consistently reliable this quarter.", by:"Derrick", date:"2026-07-20"},
    {id:"rg2", employee:"Sofia Platforms team", note:"Fastest campaign approval turnaround yet.", by:"Derrick", date:"2026-07-19"},
  ],

  contractorPayables:[
    {id:"cp1", contractor:"Brian Ochieng", period:"2026-06", deliverables:9, rate:6500, total:58500, status:"Paid"},
    {id:"cp2", contractor:"Kevin Njoroge", period:"2026-06", deliverables:12, rate:6500, total:78000, status:"Pending"},
  ],

  policyAcknowledgments:{
    "Leave & HR Policy.pdf": ["Director","Head of Operations","Derrick","Annabel"],
  },
};
window.JDOS_DATA = D;
})();
