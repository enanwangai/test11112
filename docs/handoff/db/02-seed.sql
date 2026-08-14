-- ═══════════════════════════════════════════════════════════════
--  JD OS — SEED DATA (demo/starting content)
--  MySQL / MariaDB · generated from jdos/data.js
--  Import via phpMyAdmin: select your database, Import tab, choose file.
--  Column names deliberately match the frontend's field names exactly,
--  so PHP can return rows as JSON with no remapping.
-- ═══════════════════════════════════════════════════════════════
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;
SET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';

INSERT INTO `accountManagers` (`id`,`name`,`clients`,`capacity`,`load`) VALUES
('am-derrick','Derrick',3,6,'["eyecare","sofia","mugo"]'),
('am-annabel','Annabel',3,5,'["liberty","keldine","thika-ortho"]'),
('am-mitch','Mitch',2,5,'["westlands","salubrity"]');

INSERT INTO `production` (`id`,`name`,`role`,`payType`,`risk`,`currentLoad`,`jibble`,`clickup`) VALUES
('prod-grace','Grace Muthoni','Senior Designer','fixed-salary','low',4,'compliant','98%'),
('prod-brian','Brian Ochieng','Video Editor','per-deliverable','watch',7,'gaps','61%'),
('prod-faith','Faith Chebet','Content Writer','fixed-salary','low',5,'compliant','91%'),
('prod-kevin','Kevin Njoroge','Video Editor','per-deliverable','high',9,'non-compliant','44%'),
('prod-sharon','Sharon Wambui','Designer','fixed-salary','low',3,'compliant','95%');

INSERT INTO `budgets` (`id`,`category`,`department`,`budgeted`,`type`) VALUES
('bud1','Salaries','Production',1700000,'Expense'),
('bud2','Contractors','Production',400000,'Expense'),
('bud3','Software','Ops',100000,'Expense'),
('bud4','Ops & admin','Ops',150000,'Expense'),
('bud5','Marketing & Ads','Growth',120000,'Expense'),
('bud6','Retainers','Client Success',3000000,'Revenue'),
('bud7','Projects','Client Success',800000,'Revenue');

INSERT INTO `tasks` (`id`,`title`,`description`,`assignee`,`assignedBy`,`dueDate`,`status`,`priority`,`clientId`,`comments`,`category`,`subtasks`,`blockedBy`,`estimateHrs`,`loggedHrs`,`ragOverride`,`contentType`,`linkedContentId`) VALUES
('tsk1','Approve Q3 content calendar for Westlands','Review and sign off before it goes to the client.','Head of Operations','Director','2026-07-25','In Progress','high','westlands','[]','General','[{"item":"Review draft calendar","done":true},{"item":"Check against package deliverables","done":false},{"item":"Send approval note to AM","done":false}]','[]',3,1.5,NULL,NULL,NULL),
('tsk2','Chase Keldine overdue invoice','31+ days overdue — escalate per policy.','Annabel','Head of Operations','2026-07-23','Todo','high','keldine','[]','General','[{"item":"Send final notice email","done":false},{"item":"Call finance contact","done":false}]','[]',1,0,'red',NULL,NULL),
('tsk3','Edit cataract myths reel — final pass','Color grade + captions before client approval.','Brian Ochieng','Derrick','2026-07-24','In Progress','medium','eyecare','[]','Content','[{"item":"Colour grade to brand LUT","done":true},{"item":"Burn in captions","done":false}]','[]',4,2.5,NULL,'Reel','c1'),
('tsk4','Prep onboarding checklist — Coastal Wellness','New client kickoff next week.','Derrick','Director','2026-07-28','Todo','medium',NULL,'[]','General','[]','["tsk1"]',2,0,NULL,NULL,NULL),
('tsk5','Weekly Jibble compliance review','Flag any staff with gaps for HOO follow-up.','Head of Operations','Director','2026-07-21','Done','low',NULL,'[]','General','[{"item":"Export weekly timesheet","done":true},{"item":"Flag gaps to HOO","done":true}]','[]',1,1,NULL,NULL,NULL),
('tsk6','Write monthly blog — Salubrity skincare tips','Draft + SEO pass for the July blog.','Grace Muthoni','Mitch','2026-07-30','Todo','medium','salubrity','[{"id":"cm-seed1","text":"@Grace please prioritise this — client asked for it early this cycle.","author":"Mitch","at":"2026-07-20T09:00:00.000Z"}]','Content','[]','[]',2,0,NULL,'Blog',NULL);

INSERT INTO `clients` (`id`,`name`,`package`,`value`,`health`,`start`,`renewal`,`am`,`contact`,`payment`,`communication`,`performance`,`approvalSpeed`,`deliverables`,`tags`,`ratings`,`history`) VALUES
('eyecare','Eyecare Consultants Kenya','Momentum',220000,'green','2025-02-01','2026-08-01','Derrick','Dr. Robert Mugo','On time','Responsive','Strong','Fast','["8 reels/mo","Google Business mgmt","Monthly report"]','["Referral source","Expansion candidate"]','[{"month":"2026-05","stars":5,"comment":"Really happy with the reel quality."},{"month":"2026-06","stars":5,"comment":""}]','[{"m":"May","note":"Launched patient-education reel series, +18% profile views"},{"m":"Jun","note":"Review count crossed 40"}]'),
('liberty','Liberty Arthritis Clinic','Mwanga',95000,'amber','2025-09-01','2026-09-01','Annabel','Practice Manager, F. Otieno','15 days late (twice)','Slow to approve','Moderate','Slow','["Foundational SEO","Content calendar","Profile optimization"]','["Slow approver"]','[{"month":"2026-06","stars":3,"comment":"Wish things moved a bit faster."}]','[{"m":"Jun","note":"Approval delay pushed content calendar back 9 days"}]'),
('westlands','Westlands Specialist Hospital','Scale',480000,'green','2024-11-01','2026-11-01','Mitch','Marketing Lead, S. Wanjiru','On time','Excellent','Strong','Fast','["Full funnel mgmt","Paid ads","Lead gen campaigns","Quarterly strategy"]','["Flagship account","Expansion candidate"]','[{"month":"2026-05","stars":5,"comment":""},{"month":"2026-06","stars":5,"comment":"Best agency partner we''ve had."}]','[{"m":"May","note":"Lead gen campaign delivered 62 qualified inquiries"},{"m":"Jun","note":"Renewed early, expanded to 2nd service line"}]'),
('keldine','Keldine and Co. LLP','Mwanga',80000,'red','2025-04-01','2026-04-01','Annabel','Partner, K. Keldine','31+ days overdue','Unresponsive 2 weeks','Stalled','None','["Website refresh","Local SEO"]','["Churn risk"]','[]','[{"m":"Jun","note":"No response to 3 outreach attempts. Escalated to HOO."}]'),
('sofia','Sofia Platforms','Momentum',180000,'green','2025-01-15','2026-07-15','Derrick','COO, J. Sofia','On time','Responsive','Strong','Fast','["Content production","Paid social","Analytics review"]','["Expansion candidate"]','[{"month":"2026-06","stars":4,"comment":"Good progress on inquiries."}]','[{"m":"Jun","note":"Inquiry volume +24% after new landing page"}]'),
('salubrity','Salubrity Centre','Scale',410000,'amber','2024-06-01','2026-06-01','Mitch','Director, Dr. N. Achieng','On time','Mixed','Below target','Moderate','["Full funnel mgmt","CRM integration","Service-line campaigns"]','[]','[{"month":"2026-05","stars":3,"comment":""},{"month":"2026-06","stars":2,"comment":"Expected more from the campaign."}]','[{"m":"May","note":"Campaign underperformed target by 22%, revised targeting"}]'),
('mugo','Dr. Robert Mugo (Independent)','Mwanga',70000,'green','2025-10-01','2026-10-01','Derrick','Dr. Robert Mugo','On time','Responsive','Steady','Fast','["Profile mgmt","Review acquisition"]','[]','[{"month":"2026-06","stars":4,"comment":""}]','[{"m":"Jun","note":"Reviews grew from 12 to 28"}]'),
('thika-ortho','Thika Orthopaedics','Momentum',165000,'red','2025-03-01','2026-03-01','Annabel','Dr. J. Mwangi','On time','Poor — missed 2 calls','Declining','Slow','["Content production","Ad management"]','["Churn risk"]','[{"month":"2026-06","stars":2,"comment":"Not seeing the results we hoped for."}]','[{"m":"Jun","note":"Engagement down 15% month over month, flagged for review"}]');

INSERT INTO `leads` (`id`,`company`,`contact`,`decisionMaker`,`stage`,`budget`,`assigned`,`painPoints`,`nextAction`,`verified`,`source`,`stageEnteredAt`,`additionalContacts`) VALUES
('l1','Nairobi Fertility Centre','Dr. S. Kariuki','Dr. Kariuki (Founder)','Proposal Sent','KES 350K/mo','Derrick','Low visibility vs. competitors, no lead tracking','Follow up on proposal — call scheduled Thu',1,'Referral','2026-07-12 09:00:00','[]'),
('l2','Acacia Dermatology','Dr. F. Wambui','Dr. Wambui','Negotiation','KES 280K/mo','Mitch','Inconsistent content, wants authority positioning','Send revised contract with Signature scope',1,'LinkedIn','2026-07-15 09:00:00','[]'),
('l3','Karen Medical Group','Dr. S. Kimani','Practice board','Qualified','KES 400K/mo','Mitch','Multi-location coordination, no unified booking','Schedule discovery call with full board',0,'Event/Conference','2026-07-08 09:00:00','[]'),
('l4','Riverside Dental','Dr. A. Kiptoo','Dr. Kiptoo','New Lead','KES 90K/mo','Annabel','No online reviews, unclear specialization','Initial outreach call',0,'Inbound Website','2026-07-20 09:00:00','[]'),
('l5','Coastal Wellness Clinic','J. Mwakio','J. Mwakio (Owner)','Contract Signed','KES 150K/mo','Derrick','—','Kick off onboarding checklist',1,'Client Referral','2026-07-05 09:00:00','[]'),
('l6','Precision Ortho Kenya','Dr. B. Langat','Dr. Langat','Onboarding','KES 220K/mo','Annabel','—','Confirm brand assets received',1,'Outbound Cold Call','2026-07-01 09:00:00','[]');

INSERT INTO `lostDeals` (`id`,`company`,`reason`,`stage`) VALUES
('lost1','Highland Eye Clinic','Budget mismatch','Proposal Sent'),
('lost2','Valley View Maternity','Chose competitor agency','Negotiation'),
('lost3','Metro Physio Group','Went in-house','Qualified');

INSERT INTO `invoices` (`id`,`client`,`amount`,`status`,`daysOverdue`,`date`,`dueDate`,`invoiceNumber`,`vatRate`) VALUES
('inv1','Eyecare Consultants Kenya',220000,'Paid',0,'2026-07-01','2026-07-08','INV-1042',0.16),
('inv2','Liberty Arthritis Clinic',95000,'Overdue',15,'2026-06-16','2026-06-23','INV-1038',0.16),
('inv3','Westlands Specialist Hospital',480000,'Paid',0,'2026-07-01','2026-07-08','INV-1043',0.16),
('inv4','Keldine and Co. LLP',80000,'Overdue',34,'2026-05-28','2026-06-04','INV-1029',0.16),
('inv5','Sofia Platforms',180000,'Paid',0,'2026-07-03','2026-07-10','INV-1044',0.16),
('inv6','Salubrity Centre',410000,'Pending',0,'2026-07-10','2026-07-17','INV-1045',0.16),
('inv7','Dr. Robert Mugo',70000,'Paid',0,'2026-07-02','2026-07-09','INV-1046',0.16),
('inv8','Thika Orthopaedics',165000,'Pending',0,'2026-07-08','2026-07-15','INV-1047',0.16);

INSERT INTO `content` (`id`,`title`,`client`,`owner`,`type`,`stage`,`priority`,`deadline`,`attachments`,`comments`,`approval`,`linkedTaskId`,`revisions`,`stageEnteredAt`,`checklist`) VALUES
('c1','Patient education reel — cataract myths','Eyecare Consultants Kenya','Brian Ochieng','Reel','Editing','high','2026-07-24','[]','[]',NULL,'tsk3',0,'2026-07-21 09:00:00','[{"item":"Hook lands in first 2 seconds","done":true},{"item":"Captions burned in","done":false},{"item":"Brand outro/logo included","done":true},{"item":"Music licensed for platform","done":true},{"item":"Aspect ratio correct (9:16)","done":true}]'),
('c2','Instagram carousel — arthritis management tips','Liberty Arthritis Clinic','Faith Chebet','Carousel','Client Approval','medium','2026-07-23','[]','[]','pending',NULL,1,'2026-07-19 09:00:00','[{"item":"Cover slide has clear hook","done":true},{"item":"Brand colours & fonts applied","done":true},{"item":"Slide count within platform limit","done":true},{"item":"CTA on final slide","done":true}]'),
('c3','YouTube long-form — fertility Q&A','Nairobi Fertility Centre','Kevin Njoroge','Video','Script','medium','2026-07-28','[]','[]',NULL,NULL,0,'2026-07-20 09:00:00','[{"item":"Script approved before shoot","done":false},{"item":"Captions/subtitles added","done":false},{"item":"Colour graded to brand LUT","done":false},{"item":"Audio levels normalized","done":false}]'),
('c4','Google ad creative refresh','Westlands Specialist Hospital','Grace Muthoni','Ad Creative','Production','high','2026-07-22','[]','[]',NULL,NULL,0,'2026-07-18 09:00:00','[{"item":"Ad copy within character limits","done":true},{"item":"Claims compliant with medical advertising rules","done":false},{"item":"CTA button tested","done":false},{"item":"Targeting brief attached","done":true}]'),
('c5','Blog — dermatology aesthetics trends','Sofia Platforms','Faith Chebet','Blog','Brief','low','2026-08-02','[]','[]',NULL,NULL,0,'2026-07-22 09:00:00','[{"item":"SEO title & meta description written","done":false},{"item":"Internal links added","done":false},{"item":"Medical accuracy reviewed","done":false},{"item":"Grammar & style pass complete","done":false},{"item":"Featured image sized correctly","done":false}]'),
('c6','Doctor profile video series','Salubrity Centre','Brian Ochieng','Video','Idea','low','2026-08-05','[]','[]',NULL,NULL,0,'2026-07-23 09:00:00','[{"item":"Script approved before shoot","done":false},{"item":"Captions/subtitles added","done":false},{"item":"Colour graded to brand LUT","done":false},{"item":"Audio levels normalized","done":false}]'),
('c7','Reel — new equipment showcase','Thika Orthopaedics','Kevin Njoroge','Reel','Internal Review','medium','2026-07-25','[]','[]',NULL,NULL,0,'2026-07-22 09:00:00','[{"item":"Hook lands in first 2 seconds","done":true},{"item":"Captions burned in","done":true},{"item":"Brand outro/logo included","done":false},{"item":"Music licensed for platform","done":true},{"item":"Aspect ratio correct (9:16)","done":true}]'),
('c8','Monthly report deck','Eyecare Consultants Kenya','Grace Muthoni','Case Study','Scheduled','low','2026-07-31','[]','[]','approved',NULL,0,'2026-07-24 09:00:00','[{"item":"Client sign-off on quoted results","done":true},{"item":"Before/after claims verifiable","done":true},{"item":"Clinical sign-off (if applicable)","done":true},{"item":"Design matches brand template","done":true}]'),
('c9','Case study write-up','Westlands Specialist Hospital','Faith Chebet','Case Study','Published','low','2026-07-15','[]','[]','approved',NULL,0,'2026-07-14 09:00:00','[{"item":"Client sign-off on quoted results","done":true},{"item":"Before/after claims verifiable","done":true},{"item":"Clinical sign-off (if applicable)","done":true},{"item":"Design matches brand template","done":true}]');

INSERT INTO `contentApprovalChecklists` (`ownerKey`,`data`) VALUES
('Blog','["SEO title & meta description written","Internal links added","Medical accuracy reviewed","Grammar & style pass complete","Featured image sized correctly"]'),
('Reel','["Hook lands in first 2 seconds","Captions burned in","Brand outro/logo included","Music licensed for platform","Aspect ratio correct (9:16)"]'),
('Carousel','["Cover slide has clear hook","Brand colours & fonts applied","Slide count within platform limit","CTA on final slide"]'),
('Video','["Script approved before shoot","Captions/subtitles added","Colour graded to brand LUT","Audio levels normalized"]'),
('Email','["Subject line A/B options written","Links tested","Unsubscribe footer present","Mobile preview checked"]'),
('Case Study','["Client sign-off on quoted results","Before/after claims verifiable","Clinical sign-off (if applicable)","Design matches brand template"]'),
('Ad Creative','["Ad copy within character limits","Claims compliant with medical advertising rules","CTA button tested","Targeting brief attached"]'),
('Graphic','["Brand colours & fonts applied","Correct dimensions for placement","Alt text drafted","Client logo usage approved"]');

INSERT INTO `contentTemplates` (`id`,`title`,`client`,`owner`,`type`,`brief`,`recurrence`,`priority`,`lastSpawned`) VALUES
('cttpl1','Monthly blog post','Eyecare Consultants Kenya','Grace Muthoni','Blog','Recurring SEO blog covering a patient-education topic.','monthly','medium',NULL),
('cttpl2','Weekly Instagram reel','Westlands Specialist Hospital','Faith Chebet','Reel','Short-form patient story or tip, brand outro.','weekly','medium',NULL);

INSERT INTO `clientAssets` (`ownerKey`,`data`) VALUES
('eyecare','[{"id":"ast1","name":"Eyecare Brand Guidelines.pdf","dataUrl":"","isImage":false},{"id":"ast2","name":"Logo — primary.png","dataUrl":"","isImage":false}]'),
('westlands','[{"id":"ast3","name":"Westlands Style Guide.pdf","dataUrl":"","isImage":false}]');

INSERT INTO `aiQuestions` (`q`,`a`,`link`) VALUES
('Which clients are most profitable?','Westlands Specialist Hospital and Salubrity Centre generate the highest monthly value (KES 480K and 410K). Adjusted for AM time and production hours, Eyecare Consultants Kenya has the best margin per hour of effort.','clients'),
('Which clients are likely to leave?','Keldine and Co. LLP (31+ days overdue, unresponsive 2 weeks) and Thika Orthopaedics (declining engagement, missed calls) show the strongest churn signals. Liberty Arthritis Clinic is a secondary watch.','clients'),
('Which leads need follow-up?','Nairobi Fertility Centre has a proposal awaiting response — call scheduled Thursday. Riverside Dental hasn''t had initial outreach yet and is aging in New Lead.','pipeline'),
('What''s our projected revenue next month?','Based on current MRR (KES 4.18M), pipeline expected revenue (KES 1.12M at 28% conversion), and two contracts in onboarding, projected revenue next month is approximately KES 4.6M–4.9M.','finance');

INSERT INTO `contracts` (`id`,`name`,`renewal`,`status`) VALUES
('ctr1','Westlands Specialist Hospital — Service Agreement','2026-11-01','Active'),
('ctr2','Salubrity Centre — NDA','2026-06-01','Renewal due'),
('ctr3','Keldine and Co. LLP — Service Agreement','2026-04-01','Expired — escalate'),
('ctr4','Standard Contractor NDA — Video Editors','2027-01-01','Active');

INSERT INTO `subscriptions` (`id`,`name`,`renewal`,`cost`) VALUES
('sub1','ClickUp — Business plan','2026-09-15','KES 18,400/mo'),
('sub2','Jibble — Team tracking','2026-08-01','KES 6,200/mo'),
('sub3','Canva Pro — Team','2026-10-10','KES 4,800/mo'),
('sub4','Meta Business Suite Ads','Ongoing','Variable'),
('sub5','Google Workspace','2026-12-01','KES 9,600/mo');

INSERT INTO `qaChecklist` (`item`,`status`) VALUES
('Brand compliance verified against style guide','pass'),
('Medical accuracy reviewed by clinical lead','pending'),
('Grammar and copy edit complete','pass'),
('Client approval on file before publish','fail');

INSERT INTO `incidents` (`id`,`title`,`description`,`severity`,`owner`,`clientId`,`status`,`createdAt`,`resolvedAt`,`resolution`,`linkedTaskId`) VALUES
('inc1','Client PII exposed in shared drafts folder','A patient''s name appeared unredacted in a draft testimonial graphic shared to the general team drive.','high','Head of Operations','eyecare','Resolved','2026-07-10 09:00:00','2026-07-11 14:00:00','File removed, folder permissions tightened, team reminded of consent policy.',NULL),
('inc2','Missed content deadline escalated by client','Salubrity Centre flagged a delayed blog post publicly on a call with the Director.','medium','Mitch','salubrity','Open','2026-07-22 09:00:00',NULL,'',NULL);

INSERT INTO `contractTemplates` (`id`,`name`,`docType`,`status`,`version`,`versionHistory`,`createdAt`,`updatedAt`,`variables`,`sections`) VALUES
('ctpl1','Client Service Agreement / SOW','Client Service Agreement','published',2,'[{"version":1,"at":"2026-06-01T09:00:00.000Z","by":"Director","name":"Client Service Agreement / SOW"}]','2026-05-01 09:00:00','2026-06-15 09:00:00','[{"key":"var1","label":"Client Name","defaultValue":""},{"key":"var2","label":"Package","defaultValue":""},{"key":"var3","label":"Monthly Fee (KES)","defaultValue":""},{"key":"var4","label":"Start Date","defaultValue":""}]','[{"id":"sec1","title":"1. Scope of Services","body":"Jameela DigiFirm (\\"Agency\\") shall provide {{Package}} digital marketing services to {{Client Name}} as outlined in this agreement.","subsections":[{"id":"sub1","title":"1.1 Deliverables","body":"As per the selected package''s monthly deliverables schedule."},{"id":"sub2","title":"1.2 Exclusions","body":"Services not explicitly listed are out of scope and billed separately."}]},{"id":"sec2","title":"2. Fees & Payment Terms","body":"Client shall pay Agency a monthly retainer of KES {{Monthly Fee (KES)}}, due within 14 days of invoice date.","subsections":[{"id":"sub3","title":"2.1 Late Payment","body":"Invoices unpaid after 30 days may result in service suspension."}]},{"id":"sec3","title":"3. Term & Termination","body":"This agreement commences on {{Start Date}} and continues on a rolling monthly basis unless terminated with 30 days'' written notice.","subsections":[]},{"id":"sec4","title":"4. Confidentiality","body":"Both parties agree to keep proprietary information confidential during and after the term of this agreement.","subsections":[]},{"id":"sec5","title":"5. Healthcare Compliance","body":"Agency shall adhere to all applicable healthcare marketing and patient-privacy regulations in the production of Client content.","subsections":[]}]'),
('ctpl2','Client NDA','Client NDA','published',1,'[]','2026-05-01 09:00:00','2026-05-01 09:00:00','[{"key":"var5","label":"Client Name","defaultValue":""},{"key":"var6","label":"Effective Date","defaultValue":""}]','[{"id":"sec6","title":"1. Purpose","body":"This Non-Disclosure Agreement is entered into between Jameela DigiFirm and {{Client Name}} effective {{Effective Date}}.","subsections":[]},{"id":"sec7","title":"2. Confidential Information","body":"Includes patient data, business strategy, financials, and any material marked confidential.","subsections":[]},{"id":"sec8","title":"3. Obligations","body":"Both parties agree not to disclose confidential information to third parties without written consent.","subsections":[]}]'),
('ctpl3','Employee Contract (Permanent)','Employee Contract','published',1,'[]','2026-04-01 09:00:00','2026-04-01 09:00:00','[{"key":"var7","label":"Employee Name","defaultValue":""},{"key":"var8","label":"Job Title","defaultValue":""},{"key":"var9","label":"Gross Monthly Salary (KES)","defaultValue":""},{"key":"var10","label":"Start Date","defaultValue":""}]','[{"id":"sec9","title":"1. Position & Duties","body":"{{Employee Name}} is engaged as {{Job Title}} reporting to the Head of Operations, commencing {{Start Date}}.","subsections":[]},{"id":"sec10","title":"2. Remuneration","body":"Gross monthly salary of KES {{Gross Monthly Salary (KES)}}, subject to statutory deductions (PAYE, NSSF, SHA, Housing Levy).","subsections":[]},{"id":"sec11","title":"3. Leave Entitlement","body":"21 working days annual leave per year, accrued monthly, per the Employment Act of Kenya.","subsections":[{"id":"sub4","title":"3.1 Sick Leave","body":"Per company sick leave policy — requires medical certificate for absences beyond 2 days."}]},{"id":"sec12","title":"4. Termination","body":"Either party may terminate this contract with 30 days'' written notice, or payment in lieu thereof.","subsections":[]}]'),
('ctpl4','Contractor / Freelancer Agreement','Contractor Agreement','published',1,'[]','2026-04-10 09:00:00','2026-04-10 09:00:00','[{"key":"var11","label":"Contractor Name","defaultValue":""},{"key":"var12","label":"Scope of Work","defaultValue":""},{"key":"var13","label":"Fee (KES)","defaultValue":""}]','[{"id":"sec13","title":"1. Engagement","body":"{{Contractor Name}} is engaged on a contract-for-service basis to deliver: {{Scope of Work}}.","subsections":[]},{"id":"sec14","title":"2. Payment","body":"Fee of KES {{Fee (KES)}}, subject to 5% Withholding Tax (WHT), paid upon delivery/invoice.","subsections":[]},{"id":"sec15","title":"3. IP Ownership","body":"All work product is assigned to Jameela DigiFirm upon full payment.","subsections":[]}]'),
('ctpl5','Standard SLA — Content Delivery','SLA','published',1,'[]','2026-05-15 09:00:00','2026-05-15 09:00:00','[{"key":"var14","label":"Client Name","defaultValue":""},{"key":"var15","label":"Response Time (hrs)","defaultValue":"24"}]','[{"id":"sec16","title":"1. Service Levels","body":"Agency commits to a first-response time of {{Response Time (hrs)}} hours for all {{Client Name}} requests.","subsections":[]},{"id":"sec17","title":"2. Escalation Path","body":"Unresolved issues past SLA are escalated to the Head of Operations within 24 hours.","subsections":[]},{"id":"sec18","title":"3. Reporting","body":"Monthly SLA performance is included in the client''s monthly report.","subsections":[]}]'),
('ctpl6','Patient Consent Form — Testimonial/Imagery','Consent Form','published',1,'[]','2026-06-01 09:00:00','2026-06-01 09:00:00','[{"key":"var16","label":"Patient Name","defaultValue":""},{"key":"var17","label":"Clinic Name","defaultValue":""}]','[{"id":"sec19","title":"1. Consent Granted","body":"I, {{Patient Name}}, consent to {{Clinic Name}} and its marketing agency using my likeness/testimonial for promotional purposes.","subsections":[]},{"id":"sec20","title":"2. Right to Withdraw","body":"This consent may be withdrawn in writing at any time; content already published may remain until reasonably removed.","subsections":[]}]');

INSERT INTO `variableLibrary` (`id`,`label`,`category`,`source`) VALUES
('gv-client-name','Client Name','Client','client.name'),
('gv-client-package','Package','Client','client.package'),
('gv-client-fee','Monthly Fee (KES)','Client','client.value'),
('gv-client-contact','Client Contact','Client','client.contact'),
('gv-start-date','Start Date','Client','client.start'),
('gv-renewal-date','Renewal Date','Client','client.renewal'),
('gv-effective-date','Effective Date','General',NULL),
('gv-response-time','Response Time (hrs)','SLA',NULL),
('gv-employee-name','Employee Name','Employee','employee.name'),
('gv-job-title','Job Title','Employee','employee.role'),
('gv-gross-salary','Gross Monthly Salary (KES)','Employee','employee.grossMonthly'),
('gv-contractor-name','Contractor Name','Contractor',NULL),
('gv-scope-of-work','Scope of Work','Contractor',NULL),
('gv-fee','Fee (KES)','Contractor',NULL),
('gv-patient-name','Patient Name','Consent',NULL),
('gv-clinic-name','Clinic Name','Consent','client.name');

INSERT INTO `clauseLibrary` (`id`,`title`,`category`,`tag`,`body`) VALUES
('cl1','Standard Confidentiality Clause','Confidentiality','standard','Both parties agree to hold all confidential information in strict confidence and not disclose it to any third party without prior written consent.'),
('cl2','Force Majeure','General','standard','Neither party shall be liable for delays or failures in performance resulting from acts beyond reasonable control, including natural disasters, government action, or internet/utility outages.'),
('cl3','Healthcare Advertising Compliance','Compliance','needs_review','All marketing content shall comply with applicable healthcare advertising regulations, avoiding guaranteed-outcome language and unverified claims.'),
('cl4','Governing Law — Kenya','General','standard','This agreement shall be governed by and construed in accordance with the laws of the Republic of Kenya.'),
('cl5','Non-Solicitation of Staff','General','needs_review','Client agrees not to directly hire or engage any Agency staff member for a period of 12 months following termination of services.');

INSERT INTO `generatedContracts` (`id`,`templateId`,`templateName`,`docType`,`title`,`sections`,`variableValues`,`linkedClientId`,`linkedEmployeeId`,`status`,`approvalStatus`,`approvedBy`,`signedFile`,`expiresAt`,`createdBy`,`createdAt`,`sentAt`,`signedAt`) VALUES
('gc1','ctpl1','Client Service Agreement / SOW','Client Service Agreement','Westlands Specialist Hospital — Service Agreement','[]','{}','westlands',NULL,'Active','approved','Director',NULL,'2026-11-01','Head of Operations','2024-11-01 09:00:00','2024-11-01 09:00:00','2024-11-03 09:00:00'),
('gc2','ctpl2','Client NDA','Client NDA','Salubrity Centre — NDA','[]','{}','salubrity',NULL,'Sent','approved','Director',NULL,'2026-06-01','Head of Operations','2026-05-20 09:00:00','2026-05-21 09:00:00',NULL);

INSERT INTO `featureRegistry` (`ownerKey`,`data`) VALUES
('clients','[{"key":"renewal_pipeline","label":"Renewal Pipeline"},{"key":"packages","label":"Packages Management"}]'),
('finance','[{"key":"money","label":"Money In & Out"},{"key":"statements","label":"Statements (P&L, Balance Sheet, Aging)"},{"key":"planning","label":"Budgets & Decisions"},{"key":"accounting","label":"Accounting (COA, Journal, Bank Recon)"},{"key":"reimb","label":"Reimbursements tab"},{"key":"payroll","label":"Payroll"},{"key":"ask","label":"Ask Finance"},{"key":"forecast","label":"Forecasting & Targets"}]'),
('team','[{"key":"am","label":"Account Managers"},{"key":"prod","label":"Production"},{"key":"schedule","label":"Remote/Hybrid Schedule"},{"key":"leave","label":"Leave"},{"key":"goals","label":"Goals & PIP"},{"key":"appraisals","label":"Appraisals"},{"key":"recognition","label":"Recognition"},{"key":"employees","label":"Employee Records"},{"key":"assets","label":"Assets"},{"key":"talent","label":"Talent Pool"},{"key":"onboarding","label":"Onboarding"},{"key":"payslips","label":"Payslips"},{"key":"checklist","label":"HOO Checklist"}]'),
('reporting','[{"key":"templates","label":"Report Templates"},{"key":"clientRequests","label":"Client KPI Requests"},{"key":"compare","label":"Compare Clients"},{"key":"bi","label":"BI Analytics (in Reporting)"}]'),
('admin','[{"key":"users","label":"Users & Roles"},{"key":"templates","label":"Role Templates"},{"key":"settings","label":"Company Settings"},{"key":"theme","label":"Theme Studio (whitelabel)"},{"key":"documents","label":"Document Vault"},{"key":"integrations","label":"Integrations"},{"key":"export","label":"Data Export"}]'),
('ops','[{"key":"command","label":"Command Centre"},{"key":"contracts","label":"Contracts & NDAs"},{"key":"subs","label":"Subscriptions & Vendors"},{"key":"qa","label":"QA & SOP Checklists"},{"key":"compliance","label":"Compliance & Policy"},{"key":"incidents","label":"Incidents & Escalations"}]');

INSERT INTO `kpiCatalog` (`id`,`label`,`unit`,`benchmark`) VALUES
('inquiries','Digital Inquiries','count',45),
('reach','Reach','count',25000),
('engagement','Engagement Rate','%',3.2),
('contentPublished','Content Published','count',12),
('adSpend','Ad Spend','KES',60000),
('leadsGenerated','Leads Generated','count',30),
('reviews','New Reviews','count',8),
('bookingRate','Inquiry-to-Booking Rate','%',22),
('followers','Followers Growth','%',4.5),
('conversionRate','Lead-to-Booking Conversion','%',18),
('revenueAttributed','Revenue Attributed','KES',350000),
('authorityMentions','Press/Authority Mentions','count',2);

INSERT INTO `packageOutOfScopeKeywords` (`ownerKey`,`data`) VALUES
('Mwanga','["paid ad","ad spend","ad budget","boost budget","lead gen campaign","booking system","funnel"]'),
('Momentum','["ad spend increase","revenue attribution","booking system overhaul"]'),
('Scale','[]'),
('Signature','[]');

INSERT INTO `cannedReplies` (`id`,`text`) VALUES
('cr1','Thanks for flagging this — we''re on it and will have an update for you shortly.'),
('cr2','This has been sent over via email — let us know if anything''s missing!'),
('cr3','We''ve slotted this into next week''s content calendar and will share a draft for your review.'),
('cr4','This falls outside your current package''s scope — happy to discuss an add-on or upgrade if you''d like to proceed.'),
('cr5','Could you share a bit more detail so we can action this accurately?');

INSERT INTO `packageDefaultKPIs` (`ownerKey`,`data`) VALUES
('Mwanga','["followers","reach","contentPublished"]'),
('Momentum','["inquiries","engagement"]'),
('Scale','["conversionRate","bookingRate","revenueAttributed"]'),
('Signature','["authorityMentions","reach"]'),
('Nexus','[]');

INSERT INTO `packageJourneys` (`ownerKey`,`data`) VALUES
('Mwanga','{"focus":"Foundation — building initial digital presence from zero.","primaryKPIs":["followers","reach","contentPublished"],"milestones":[{"month":1,"expect":"Baseline set: profiles live, first content published."},{"month":3,"expect":"Followers/reach growing ~15-20%/month from baseline."},{"month":6,"expect":"Growth settling to a healthy organic pace, ~5-8%/month."}],"onTrackPct":70}'),
('Momentum','{"focus":"Active presence — converting awareness into inquiries.","primaryKPIs":["inquiries","engagement"],"milestones":[{"month":1,"expect":"Inquiry baseline established."},{"month":2,"expect":"Funnel and response systems tightened."},{"month":3,"expect":"Inquiries trending up 20%+ vs. baseline, engagement improving."}],"onTrackPct":65}'),
('Scale','{"focus":"Has leads — building structure to convert them into bookings/revenue.","primaryKPIs":["conversionRate","bookingRate","revenueAttributed"],"milestones":[{"month":1,"expect":"Tracking/funnel infrastructure installed."},{"month":3,"expect":"Conversion rate measurably improving quarter over quarter."},{"month":6,"expect":"Revenue-attributed clearly traceable and growing."}],"onTrackPct":60}'),
('Signature','{"focus":"Established audience & bookings — building category authority.","primaryKPIs":["authorityMentions","reach"],"milestones":[{"month":1,"expect":"Authority content pipeline and positioning defined."},{"month":3,"expect":"First high-authority placements (press, speaking, features)."},{"month":6,"expect":"Recognized presence — increasing placements per quarter."}],"onTrackPct":60}'),
('Nexus','{"focus":"Bespoke/enterprise engagement — benchmarks set per-contract.","primaryKPIs":[],"milestones":[{"month":1,"expect":"Custom scope — benchmarks defined per statement of work."}],"onTrackPct":60}');

INSERT INTO `clientKPITemplates` (`ownerKey`,`data`) VALUES
('eyecare','["inquiries","reach","reviews","contentPublished"]'),
('liberty','["followers","reach","contentPublished","engagement"]'),
('westlands','["conversionRate","bookingRate","revenueAttributed","inquiries","leadsGenerated","adSpend"]'),
('keldine','["followers","reach","contentPublished"]'),
('sofia','["inquiries","engagement","adSpend","leadsGenerated"]'),
('salubrity','["conversionRate","bookingRate","revenueAttributed","leadsGenerated","adSpend","reach"]'),
('mugo','["followers","reach","contentPublished","reviews"]'),
('thika-ortho','["inquiries","contentPublished","engagement"]');

INSERT INTO `reportConfig` (`ownerKey`,`data`) VALUES
('sections','{"Executive Summary":true,"KPI Performance":true,"Content Delivered":true,"Next Month Plan":true,"Notes":true}');

INSERT INTO `kpiEntries` (`id`,`clientId`,`month`,`values`,`notes`) VALUES
('kpi1a','eyecare','2026-05','{"inquiries":32,"reach":10500,"reviews":4,"contentPublished":6}','Baseline for the quarter.'),
('kpi1','eyecare','2026-06','{"inquiries":39,"reach":12400,"reviews":6,"contentPublished":8}','Strong reel performance, reviews up sharply.'),
('kpi2a','liberty','2026-05','{"inquiries":12,"contentPublished":3,"engagement":1.9,"followers":2}','Slow start — profiles just launched.'),
('kpi2','liberty','2026-06','{"inquiries":14,"contentPublished":4,"engagement":2.1,"followers":4}','Approval delays slowed publishing cadence.'),
('kpi3a','westlands','2026-05','{"inquiries":54,"leadsGenerated":35,"adSpend":170000,"bookingRate":30,"conversionRate":28,"revenueAttributed":2400000}','Steady performance.'),
('kpi3','westlands','2026-06','{"inquiries":62,"leadsGenerated":41,"adSpend":180000,"bookingRate":34,"conversionRate":33,"revenueAttributed":2950000}','Lead gen campaign outperformed target.'),
('kpi4a','sofia','2026-05','{"inquiries":22,"engagement":2.8,"adSpend":55000,"leadsGenerated":15}','Pre-landing-page baseline.'),
('kpi4','sofia','2026-06','{"inquiries":28,"engagement":3.4,"adSpend":60000,"leadsGenerated":19}','New landing page lifted inquiry volume.'),
('kpi5a','salubrity','2026-05','{"leadsGenerated":24,"adSpend":145000,"bookingRate":28,"reach":9200,"conversionRate":24,"revenueAttributed":3100000}','Targeting still broad.'),
('kpi5','salubrity','2026-06','{"leadsGenerated":22,"adSpend":150000,"bookingRate":26,"reach":9800,"conversionRate":21,"revenueAttributed":2850000}','Below target — revised audience targeting mid-month.'),
('kpi6a','keldine','2026-05','{"followers":1.5,"reach":2100,"contentPublished":1}','Website refresh in progress.'),
('kpi6','keldine','2026-06','{"followers":0.8,"reach":1900,"contentPublished":0}','No activity — client unresponsive.'),
('kpi7a','mugo','2026-05','{"followers":8,"reach":3400,"contentPublished":3}','Steady foundational growth.'),
('kpi7','mugo','2026-06','{"followers":11,"reach":4100,"contentPublished":4}','Reviews grew from 12 to 28.'),
('kpi8a','thika-ortho','2026-05','{"inquiries":19,"contentPublished":5,"engagement":3.1}','Consistent baseline.'),
('kpi8','thika-ortho','2026-06','{"inquiries":16,"contentPublished":3,"engagement":2.4}','Engagement down 15% month over month, flagged for review.');

INSERT INTO `clientUsers` (`clientId`,`email`) VALUES
('eyecare','contact@eyecareconsultants.co.ke'),
('liberty','manager@libertyarthritis.co.ke'),
('westlands','marketing@westlandsspecialist.co.ke'),
('keldine','partner@keldineco.co.ke'),
('sofia','coo@sofiaplatforms.com'),
('salubrity','director@salubritycentre.co.ke'),
('mugo','drmugo@gmail.com'),
('thika-ortho','admin@thikaortho.co.ke');

INSERT INTO `decisionsLog` (`id`,`date`,`by`,`decision`,`rationale`) VALUES
('dec1','2026-06-02','Director','Approved KES 65K/mo video editor hire','Production load exceeded capacity across 2 editors; wage bill ratio still within band after hire.');

INSERT INTO `chatMessages` (`id`,`channel`,`author`,`text`,`at`,`reactions`,`replyToId`,`attachments`,`pinned`,`edited`,`deleted`) VALUES
('chat1','General','Director','Morning all — great numbers from Westlands this week.','2026-07-20 08:15:00','{"👍":["Head of Operations","Derrick"]}',NULL,'[]',0,0,0),
('chat2','General','Head of Operations','@Annabel can you loop me in on the Keldine escalation before EOD?','2026-07-20 09:02:00','{}',NULL,'[]',1,0,0),
('chat3','Wins & Shoutouts','Derrick','Sofia Platforms just approved the Q3 campaign — fastest turnaround yet','2026-07-19 14:40:00','{"🎉":["Director","Mitch","Faith Chebet"],"👍":["Head of Operations"]}',NULL,'[]',0,0,0),
('chat4','Client Alerts','Mitch','Salubrity''s lead numbers are below target again — flagging for the strategy review.','2026-07-18 11:10:00','{"👀":["Director"]}',NULL,'[]',1,0,0),
('chat5','Wins & Shoutouts','Brian Ochieng','Cataract reel is done a day early, sending to review now.','2026-07-20 10:30:00','{"✅":["Derrick"]}','chat4','[]',0,0,0),
('chat6','dm::Annabel::Head of Operations','Head of Operations','Hey @Annabel — any update on the Keldine invoice call?','2026-07-23 09:10:00','{}',NULL,'[]',0,0,0),
('chat7','dm::Annabel::Head of Operations','Annabel','Yes — spoke to their finance contact, payment promised by Friday.','2026-07-23 09:20:00','{}',NULL,'[]',0,0,0);

INSERT INTO `taskTemplates` (`id`,`title`,`description`,`priority`,`category`,`estimateHrs`,`subtasks`) VALUES
('tsktpl1','New client onboarding checklist','Standard kickoff steps for any new client.','high','General',4,'["Send welcome email & contract","Set up shared drive & brand assets folder","Schedule kickoff call","Create content calendar draft","Add KPIs to reporting template"]'),
('tsktpl2','Monthly client report prep','Recurring monthly reporting checklist.','medium','General',2,'["Pull KPI data for the month","Draft executive summary","Attach content delivered","Internal review before send"]');

INSERT INTO `serviceRequests` (`id`,`clientId`,`type`,`title`,`description`,`status`,`createdAt`,`createdAtISO`,`response`,`priority`,`assignee`,`attachments`,`internalNotes`,`messages`,`firstResponseAt`,`resolvedAt`,`csat`,`reopenCount`,`loggedBy`,`linkedTaskId`) VALUES
('sr1','eyecare','content','Extra reel for new promotion','We''re launching a back-to-school eye check promo, could we get one extra reel this month?','In Review','2026-07-18','2026-07-18 08:30:00','','medium','Derrick','[{"id":"sra1","name":"Promo brief.pdf","dataUrl":"","isImage":false}]','[{"id":"nt1","text":"Checked capacity with production — can slot this in for next week.","author":"Derrick","at":"2026-07-18T10:00:00.000Z"}]','[{"id":"m1","text":"Thanks for flagging — we can fit this in. Sending a draft brief by Friday.","author":"Derrick","at":"2026-07-18T11:00:00.000Z"}]','2026-07-18 11:00:00',NULL,NULL,0,'client',NULL),
('sr2','salubrity','meeting','Strategy call re: underperforming campaign','Would like to discuss the lead gen numbers this week.','New','2026-07-19','2026-07-19 14:00:00','','high','Mitch','[]','[]','[]',NULL,NULL,NULL,0,'client',NULL),
('sr3','westlands','other','Need updated brand guidelines PDF','Our new intern needs the latest brand file.','Resolved','2026-07-10','2026-07-10 09:00:00','Sent via email on July 11.','low','Faith Chebet','[]','[{"id":"nt2","text":"Sent the 2026 brand pack from the shared drive.","author":"Faith Chebet","at":"2026-07-11T09:00:00.000Z"}]','[{"id":"m2","text":"Sent via email on July 11 — let us know if anything''s missing!","author":"Faith Chebet","at":"2026-07-11T09:05:00.000Z"}]','2026-07-11 09:05:00','2026-07-11 09:10:00','{"stars":5,"comment":"Quick turnaround, thank you!","at":"2026-07-11T12:00:00.000Z"}',0,'client',NULL);

INSERT INTO `reimbursements` (`id`,`submittedBy`,`category`,`description`,`amount`,`date`,`status`,`receipt`,`approvedBy`,`note`,`recommendedBy`) VALUES
('rb1','Derrick','Client meeting','Lunch with Eyecare Consultants during quarterly review',4200,'2026-07-14','Approved',NULL,'Director','',NULL),
('rb2','Annabel','Transport','Fuel for site visit to Liberty Arthritis Clinic',2500,'2026-07-17','Pending',NULL,'','',NULL),
('rb3','Mitch','Client meeting','Client dinner with Salubrity Centre leadership re: renewal',8500,'2026-07-21','Pending',NULL,'','',NULL),
('rb4','Brian Ochieng','Software/Tools','Annual Adobe Creative Cloud team license renewal',9600,'2026-07-22','Ops-Recommended',NULL,'','','Head of Operations');

INSERT INTO `chartOfAccounts` (`id`,`code`,`name`,`type`) VALUES
('coa1','1000','Cash & Bank','Asset'),
('coa2','1100','Accounts Receivable','Asset'),
('coa3','1500','Fixed Assets','Asset'),
('coa4','2000','Accounts Payable','Liability'),
('coa5','2100','VAT Payable','Liability'),
('coa6','2200','PAYE/NSSF/SHA Payable','Liability'),
('coa7','3000','Owner''s Equity','Equity'),
('coa8','4000','Service Revenue — Retainers','Revenue'),
('coa9','4100','Service Revenue — Projects','Revenue'),
('coa10','5000','Salaries & Wages','Expense'),
('coa11','5100','Contractor Payments','Expense'),
('coa12','5200','Software & Tools','Expense'),
('coa13','5300','Operations & Admin','Expense');

INSERT INTO `journalEntries` (`id`,`date`,`memo`,`debitAccount`,`creditAccount`,`amount`) VALUES
('je1','2026-07-01','Westlands retainer invoice raised','1100','4000',480000),
('je2','2026-07-01','Westlands payment received','1000','1100',480000),
('je3','2026-07-05','July salaries posted','5000','1000',1620000);

INSERT INTO `recurringInvoiceTemplates` (`id`,`client`,`amount`,`dayOfMonth`,`active`,`lastGenerated`) VALUES
('rt1','Eyecare Consultants Kenya',220000,1,1,'2026-07-01'),
('rt2','Westlands Specialist Hospital',480000,1,1,'2026-07-01'),
('rt3','Sofia Platforms',180000,3,1,'2026-07-03');

INSERT INTO `bankTransactions` (`id`,`date`,`description`,`amount`,`reconciled`) VALUES
('bt1','2026-07-01','Westlands Specialist Hospital — payment',480000,1),
('bt2','2026-07-02','Sofia Platforms — payment',180000,1),
('bt3','2026-07-08','Office rent — Upperhill',-140000,0),
('bt4','2026-07-10','Unidentified deposit',35000,0);

INSERT INTO `employees` (`id`,`name`,`role`,`department`,`startDate`,`contractType`,`idNumber`,`kraPin`,`emergencyContact`,`manager`,`workMode`,`location`,`timezone`,`contractEnd`,`ndaStatus`,`probationEnd`,`successor`,`grossMonthly`) VALUES
('emp1','Director','Director','Leadership','2025-01-01','Full-time','22345671','A001234567B','Jane Ang''ienda · +254 722 000111',NULL,'Hybrid','Nairobi, KE','EAT (UTC+3)',NULL,'Signed',NULL,NULL,350000),
('emp2','Head of Operations','Head of Operations','Operations','2025-01-15','Full-time','22345672','A001234568B','Peter Otieno · +254 722 000222','Director','Hybrid','Nairobi, KE','EAT (UTC+3)',NULL,'Signed',NULL,'Derrick',220000),
('emp3','Derrick','Account Manager','Client Success','2025-02-01','Full-time','22345673','A001234569B','Ruth Kamau · +254 722 000333','Head of Operations','Remote','Nairobi, KE','EAT (UTC+3)',NULL,'Signed',NULL,'Annabel',120000),
('emp4','Annabel','Account Manager','Client Success','2025-03-01','Full-time','22345674','A001234570B','Sam Njeri · +254 722 000444','Head of Operations','Hybrid','Mombasa, KE','EAT (UTC+3)',NULL,'Signed',NULL,'Mitch',110000),
('emp5','Mitch','Account Manager','Client Success','2025-01-20','Full-time','22345675','A001234571B','Liz Mwangi · +254 722 000555','Head of Operations','Remote','Kisumu, KE','EAT (UTC+3)',NULL,'Signed',NULL,'Derrick',110000),
('emp6','Grace Muthoni','Senior Designer','Production','2025-02-15','Full-time','22345676','A001234572B','Tom Muthoni · +254 722 000666','Head of Operations','Remote','Nairobi, KE','EAT (UTC+3)',NULL,'Signed',NULL,'Sharon Wambui',85000),
('emp7','Brian Ochieng','Video Editor','Production','2025-04-01','Contractor','22345677','A001234573B','Ann Ochieng · +254 722 000777','Head of Operations','Remote','Nakuru, KE','EAT (UTC+3)','2026-10-01','Signed',NULL,NULL,58500),
('emp8','Faith Chebet','Content Writer','Production','2025-03-10','Full-time','22345678','A001234574B','Ken Chebet · +254 722 000888','Head of Operations','Hybrid','Nairobi, KE','EAT (UTC+3)',NULL,'Signed',NULL,NULL,75000),
('emp9','Kevin Njoroge','Video Editor','Production','2025-05-01','Contractor','22345679','A001234575B','Mary Njoroge · +254 722 000999','Head of Operations','Remote','Eldoret, KE','EAT (UTC+3)','2026-08-15','Expiring soon',NULL,NULL,78000),
('emp10','Sharon Wambui','Designer','Production','2025-06-01','Full-time','22345680','A001234576B','Paul Wambui · +254 722 001000','Head of Operations','Remote','Nairobi, KE','EAT (UTC+3)',NULL,'Signed','2026-09-01',NULL,60000);

INSERT INTO `leaveRequests` (`id`,`employee`,`type`,`startDate`,`endDate`,`days`,`status`,`reason`,`approvedBy`) VALUES
('lv1','Grace Muthoni','Annual','2026-08-10','2026-08-14',5,'Approved','Family trip','Head of Operations'),
('lv2','Derrick','Sick','2026-07-15','2026-07-16',2,'Approved','Flu','Head of Operations'),
('lv3','Faith Chebet','Annual','2026-08-20','2026-08-25',5,'Pending','Rest & travel','');

INSERT INTO `appraisals` (`id`,`employee`,`period`,`selfRating`,`managerRating`,`managerComments`,`status`,`reviewer`) VALUES
('ap1','Derrick','2026 H1',4,4,'Strong client retention, room to grow proactive upsells.','Completed','Head of Operations'),
('ap2','Brian Ochieng','2026 H1',3,2,'Turnaround times need improvement; quality remains high.','Completed','Head of Operations'),
('ap3','Annabel','2026 H2',NULL,NULL,'','Self-Review','Head of Operations');

INSERT INTO `onboardingItems` (`id`,`employee`,`type`,`item`,`done`,`assignee`,`dueDate`) VALUES
('ob1','Coastal Wellness Clinic (Client)','client-onboarding','Collect brand assets',1,'Derrick','2026-07-15'),
('ob2','Coastal Wellness Clinic (Client)','client-onboarding','Set up Google Business Profile access',0,'Derrick','2026-07-22'),
('ob3','Sharon Wambui','staff-onboarding','Issue laptop & Google Workspace account',1,'Head of Operations','2025-06-02'),
('ob4','Sharon Wambui','staff-onboarding','Complete brand & compliance training',0,'Head of Operations','2025-06-08');

INSERT INTO `onboardingTemplates` (`ownerKey`,`data`) VALUES
('staff-onboarding','[{"item":"Issue laptop & Google Workspace account","role":"IT/Ops","offsetDays":1},{"item":"Set up Jibble & ClickUp access","role":"Head of Operations","offsetDays":1},{"item":"Complete brand & compliance training","role":"Head of Operations","offsetDays":3},{"item":"Introduce to account team & Slack channels","role":"Head of Operations","offsetDays":2},{"item":"Assign first shadow task","role":"Direct Manager","offsetDays":5},{"item":"30-day check-in scheduled","role":"Head of Operations","offsetDays":30}]'),
('staff-offboarding','[{"item":"Revoke system access & accounts","role":"IT/Ops","offsetDays":0},{"item":"Collect company equipment","role":"Head of Operations","offsetDays":1},{"item":"Exit interview scheduled","role":"Director","offsetDays":2},{"item":"Final payslip processed","role":"Head of Operations","offsetDays":7},{"item":"Knowledge handover documented","role":"Direct Manager","offsetDays":5}]'),
('client-onboarding','[{"item":"Collect brand assets","role":"Account Manager","offsetDays":2},{"item":"Set up Google Business Profile access","role":"Account Manager","offsetDays":3},{"item":"Confirm package & deliverables in writing","role":"Account Manager","offsetDays":1},{"item":"Assign account manager & intro call","role":"Head of Operations","offsetDays":1},{"item":"Configure KPI tracking template","role":"Head of Operations","offsetDays":5},{"item":"First monthly report scheduled","role":"Account Manager","offsetDays":30}]');

INSERT INTO `payslipLog` (`id`,`employee`,`month`,`gross`,`deductions`,`net`,`status`) VALUES
('ps1','Grace Muthoni','2026-06',85000,12000,73000,'Paid'),
('ps2','Faith Chebet','2026-06',75000,10500,64500,'Paid'),
('ps3','Sharon Wambui','2026-06',60000,8000,52000,'Paid');

INSERT INTO `documents` (`id`,`name`,`category`,`uploadedBy`,`uploadedAt`) VALUES
('doc1','Westlands Specialist Hospital — Service Agreement.pdf','Contract','Director','2025-11-02'),
('doc2','Standard Contractor NDA.pdf','NDA','Head of Operations','2025-06-10'),
('doc3','Jameela Brand Guidelines v3.pdf','Brand Asset','Director','2026-01-15'),
('doc4','Leave & HR Policy.pdf','Policy','Director','2025-08-01');

INSERT INTO `staffDirectory` (`id`,`name`,`email`,`roleKey`,`active`) VALUES
('u0','Platform Owner','owner@jdnexus.co.ke','owner',1),
('u1','Director','director@jameeladigifirm.co.ke','md',1),
('u2','Head of Operations','ops@jameeladigifirm.co.ke','ops',1),
('u-strategy','Wanjiru Kamau','wanjiru@jameeladigifirm.co.ke','strategy',1),
('u3','Derrick','derrick@jameeladigifirm.co.ke','am-derrick',1),
('u4','Annabel','annabel@jameeladigifirm.co.ke','am-annabel',1),
('u5','Mitch','mitch@jameeladigifirm.co.ke','am-mitch',1),
('u6','Grace Muthoni','grace@jameeladigifirm.co.ke','cg-grace-muthoni',1),
('u7','Brian Ochieng','brian@jameeladigifirm.co.ke','cg-brian-ochieng',1),
('u8','Faith Chebet','faith@jameeladigifirm.co.ke','cg-faith-chebet',1),
('u9','Kevin Njoroge','kevin@jameeladigifirm.co.ke','cg-kevin-njoroge',1);

INSERT INTO `roleTemplates` (`ownerKey`,`data`) VALUES
('tpl-content-garage','{"label":"Content Garage (Production)","deptLabel":"Content Garage","department":"Content Garage","kind":"staff","landing":"dashboard","isProduction":true,"ownOnly":true,"modules":["dashboard","content","tasks","calendar","chat","reimbursements"],"canEditFinance":false,"canEditTeam":false,"canForecast":false,"canManageReportTemplates":false,"canApproveReimbursements":false,"canRecommendReimbursements":false,"canSubmitReimbursements":true,"canApproveLeave":false,"canApproveSickLeave":false,"canManageHR":false,"canManageAdmin":false,"canViewRevenue":false}');

INSERT INTO `customRoles` (`ownerKey`,`data`) VALUES
('cg-grace-muthoni','{"label":"Content Garage — Grace Muthoni","deptLabel":"Content Garage","department":"Content Garage","kind":"staff","landing":"dashboard","isProduction":true,"ownOnly":true,"person":"Grace Muthoni","employeeName":"Grace Muthoni","modules":["dashboard","content","tasks","calendar","chat","reimbursements"],"canEditFinance":false,"canEditTeam":false,"canForecast":false,"canManageReportTemplates":false,"canApproveReimbursements":false,"canRecommendReimbursements":false,"canSubmitReimbursements":true,"canApproveLeave":false,"canApproveSickLeave":false,"canManageHR":false,"canManageAdmin":false,"canViewRevenue":false}'),
('cg-brian-ochieng','{"label":"Content Garage — Brian Ochieng","deptLabel":"Content Garage","department":"Content Garage","kind":"staff","landing":"dashboard","isProduction":true,"ownOnly":true,"person":"Brian Ochieng","employeeName":"Brian Ochieng","modules":["dashboard","content","tasks","calendar","chat","reimbursements"],"canEditFinance":false,"canEditTeam":false,"canForecast":false,"canManageReportTemplates":false,"canApproveReimbursements":false,"canRecommendReimbursements":false,"canSubmitReimbursements":true,"canApproveLeave":false,"canApproveSickLeave":false,"canManageHR":false,"canManageAdmin":false,"canViewRevenue":false}'),
('cg-faith-chebet','{"label":"Content Garage — Faith Chebet","deptLabel":"Content Garage","department":"Content Garage","kind":"staff","landing":"dashboard","isProduction":true,"ownOnly":true,"person":"Faith Chebet","employeeName":"Faith Chebet","modules":["dashboard","content","tasks","calendar","chat","reimbursements"],"canEditFinance":false,"canEditTeam":false,"canForecast":false,"canManageReportTemplates":false,"canApproveReimbursements":false,"canRecommendReimbursements":false,"canSubmitReimbursements":true,"canApproveLeave":false,"canApproveSickLeave":false,"canManageHR":false,"canManageAdmin":false,"canViewRevenue":false}'),
('cg-kevin-njoroge','{"label":"Content Garage — Kevin Njoroge","deptLabel":"Content Garage","department":"Content Garage","kind":"staff","landing":"dashboard","isProduction":true,"ownOnly":true,"person":"Kevin Njoroge","employeeName":"Kevin Njoroge","modules":["dashboard","content","tasks","calendar","chat","reimbursements"],"canEditFinance":false,"canEditTeam":false,"canForecast":false,"canManageReportTemplates":false,"canApproveReimbursements":false,"canRecommendReimbursements":false,"canSubmitReimbursements":true,"canApproveLeave":false,"canApproveSickLeave":false,"canManageHR":false,"canManageAdmin":false,"canViewRevenue":false}');

INSERT INTO `reportRequests` (`id`,`clientId`,`kpiId`,`label`,`status`,`requestedAt`) VALUES
('rr1','westlands','reviews','New Reviews','Pending','2026-07-16');

INSERT INTO `publicHolidaysKE` (`date`,`name`) VALUES
('2026-01-01','New Year''s Day'),
('2026-04-03','Good Friday'),
('2026-04-06','Easter Monday'),
('2026-05-01','Labour Day'),
('2026-06-01','Madaraka Day'),
('2026-10-10','Huduma Day'),
('2026-10-20','Mashujaa Day'),
('2026-12-12','Jamhuri Day'),
('2026-12-25','Christmas Day'),
('2026-12-26','Boxing Day');

INSERT INTO `assets` (`id`,`employee`,`item`,`assignedDate`,`status`) VALUES
('as1','Grace Muthoni','MacBook Pro 14" (SN: FVF-2201)','2025-02-15','Issued'),
('as2','Sharon Wambui','MacBook Air M2 (SN: FVH-8842)','2025-06-01','Issued'),
('as3','Derrick','Dell XPS 13 (SN: DLX-3390)','2025-02-01','Issued');

INSERT INTO `goals` (`id`,`employee`,`period`,`goal`,`progress`,`status`) VALUES
('g1','Derrick','2026 Q3','Grow book of business by 2 new clients',60,'On Track'),
('g2','Brian Ochieng','2026 Q3','Reduce average turnaround time to under 3 days',35,'At Risk'),
('g3','Faith Chebet','2026 Q3','Publish long-form content playbook for the team',80,'On Track');

INSERT INTO `talentPool` (`id`,`name`,`specialty`,`rate`,`contact`,`status`) VALUES
('tp1','Wanjiku Kamau','Motion Graphics','KES 3,500/deliverable','wanjiku.k@gmail.com','Available'),
('tp2','Omondi Otieno','Medical Copywriting','KES 8,000/article','omondi.copy@gmail.com','Available'),
('tp3','Amina Hassan','Paid Media Strategy','KES 25,000/mo retainer','amina.h.ads@gmail.com','On hold');

INSERT INTO `recognitionLog` (`id`,`employee`,`note`,`by`,`date`) VALUES
('rg1','Brian Ochieng','Delivered the cataract reel a full day early — consistently reliable this quarter.','Derrick','2026-07-20'),
('rg2','Sofia Platforms team','Fastest campaign approval turnaround yet.','Derrick','2026-07-19');

INSERT INTO `contractorPayables` (`id`,`contractor`,`period`,`deliverables`,`rate`,`total`,`status`) VALUES
('cp1','Brian Ochieng','2026-06',9,6500,58500,'Paid'),
('cp2','Kevin Njoroge','2026-06',12,6500,78000,'Pending');

INSERT INTO `policyAcknowledgments` (`ownerKey`,`data`) VALUES
('Leave & HR Policy.pdf','["Director","Head of Operations","Derrick","Annabel"]');

INSERT INTO `settings` (`name`,`data`) VALUES
('org','{"name":"Jameela DigiFirm","product":"JD OS","user":{"name":"Alvin Ang''ienda","role":"Director"}}'),
('finance','{"mrr":4180000,"mrrDelta":6.2,"arr":50160000,"profitMargin":27.4,"profitMarginDelta":1.8,"cashPosition":3920000,"outstanding":612000,"outstandingOverdue":218000,"wageBillRatio":41.2,"wageBillTarget":[35,45],"annualRevenueTarget":55000000,"revenueBreakdown":[{"label":"Retainers","value":3260000},{"label":"Projects","value":520000},{"label":"Consulting","value":240000},{"label":"Ad management fees","value":160000}],"expenseBreakdown":[{"label":"Salaries","value":1620000,"recurring":true,"fixed":true,"frequency":"monthly"},{"label":"Contractors","value":420000,"recurring":true,"fixed":false,"frequency":"monthly"},{"label":"Software","value":96000,"recurring":true,"fixed":true,"frequency":"monthly"},{"label":"Paid ads (client-funded excl.)","value":0,"recurring":false,"fixed":false,"frequency":"monthly"},{"label":"Ops & admin","value":140000,"recurring":true,"fixed":true,"frequency":"monthly"}],"monthlyTrend":[2.9,3.1,3.3,3.4,3.6,3.8,3.9,4,3.95,4.05,4.12,4.18]}'),
('clientsSummary','{"active":21,"atRisk":3,"revenuePerClient":199000}'),
('pipeline','{"value":2840000,"proposalsPending":5,"expectedRevenue":1120000,"avgSalesCycleDays":34,"conversionRate":28}'),
('stageProbabilities','{"New Lead":10,"Qualified":25,"Proposal Sent":50,"Negotiation":75,"Contract Signed":95,"Onboarding":100}'),
('leadSources','["Referral","Inbound Website","Outbound Cold Call","LinkedIn","Event/Conference","Client Referral","Other"]'),
('contentStages','["Idea","Brief","Script","Production","Editing","Internal Review","Client Approval","Scheduled","Published"]'),
('contentTypes','["Blog","Reel","Carousel","Video","Email","Case Study","Ad Creative","Graphic"]'),
('complianceNotes','["Patient privacy: no identifiable patient imagery without signed consent form on file.","Medical advertising: avoid guaranteed-outcome language in any paid creative.","All testimonials must be verifiable and consented in writing.","Before/after content requires clinical sign-off per Ministry of Health guidance."]'),
('clientReportSections','{}'),
('clientCustomKPIs','{}'),
('roster','["Director","Head of Operations","Wanjiru Kamau","Derrick","Annabel","Mitch","Grace Muthoni","Brian Ochieng","Faith Chebet","Kevin Njoroge","Sharon Wambui"]'),
('chatChannels','["General","Wins & Shoutouts","Client Alerts"]'),
('reimbursementApprovalThreshold','5000'),
('payrollTaxModel','{"whtContractorRate":0.05,"paye":[{"upTo":24000,"rate":0.1},{"upTo":32333,"rate":0.25},{"upTo":500000,"rate":0.3},{"upTo":800000,"rate":0.325},{"upTo":null,"rate":0.35}],"nssfTierRate":0.06,"nssfCap":18000,"shaRate":0.0275,"shaMin":300,"housingLevyRate":0.015}'),
('leavePolicy','{"annualDays":21,"accrualPerMonth":1.75,"rollover":true,"rolloverCap":10,"sickDays":7,"compassionateDays":3}'),
('companySettings','{"name":"Jameela DigiFirm","currency":"KES","address":"Nairobi, Kenya","supportEmail":"hello@jameeladigifirm.co.ke","phone":"+254 768 525 156","website":"www.jameela.africa","logoDataUrl":"","reportSectionCatalog":["Executive Summary","KPI Performance","Content Delivered","Next Month Plan","Notes"]}'),
('teamMeta','{"hooChecklist":[{"category":"Compliance","item":"Reviewed Jibble logs for all production staff","done":true},{"category":"Compliance","item":"Reviewed pay-structure risk for per-deliverable staff","done":true},{"category":"Compliance","item":"Verified all client testimonials/consent forms on file","done":false},{"category":"Team","item":"Confirmed ClickUp task-update rate above 80% team-wide","done":false},{"category":"Team","item":"1:1 check-in with each account manager","done":false},{"category":"Team","item":"Flagged capacity risks to leadership","done":true},{"category":"Client","item":"Reviewed all red/amber health clients for playbook actions","done":false},{"category":"Client","item":"Confirmed all overdue invoices have a follow-up plan","done":true},{"category":"Finance","item":"Reviewed pending reimbursements for recommendation","done":false},{"category":"Finance","item":"Checked budget-vs-actual for over-limit categories","done":false}]}');

SET FOREIGN_KEY_CHECKS=1;
