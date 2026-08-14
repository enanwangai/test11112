-- ═══════════════════════════════════════════════════════════════
--  JD OS — OPTIONAL: multi-tenant column
--  Run this ONCE, AFTER 01-schema.sql and BEFORE 02-seed.sql.
--
--  Only needed if JD OS may one day host more than one company
--  (i.e. if the ERP-builder direction is real). Costs you one column
--  and one WHERE clause now; skipping it and changing your mind later
--  is a migration project across 63 tables with live data in them.
--
--  Everything defaults to 'jameela', so you can add this and then
--  ignore it completely until the day you need it.
-- ═══════════════════════════════════════════════════════════════
SET NAMES utf8mb4;

ALTER TABLE `accountManagers` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_accountManagers_tenant` (`tenantId`);
ALTER TABLE `production` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_production_tenant` (`tenantId`);
ALTER TABLE `budgets` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_budgets_tenant` (`tenantId`);
ALTER TABLE `tasks` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_tasks_tenant` (`tenantId`);
ALTER TABLE `clients` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_clients_tenant` (`tenantId`);
ALTER TABLE `leads` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_leads_tenant` (`tenantId`);
ALTER TABLE `lostDeals` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_lostDeals_tenant` (`tenantId`);
ALTER TABLE `invoices` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_invoices_tenant` (`tenantId`);
ALTER TABLE `content` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_content_tenant` (`tenantId`);
ALTER TABLE `contentApprovalChecklists` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_contentApprovalChecklists_tenant` (`tenantId`);
ALTER TABLE `contentTemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_contentTemplates_tenant` (`tenantId`);
ALTER TABLE `clientAssets` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_clientAssets_tenant` (`tenantId`);
ALTER TABLE `aiQuestions` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_aiQuestions_tenant` (`tenantId`);
ALTER TABLE `contracts` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_contracts_tenant` (`tenantId`);
ALTER TABLE `subscriptions` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_subscriptions_tenant` (`tenantId`);
ALTER TABLE `qaChecklist` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_qaChecklist_tenant` (`tenantId`);
ALTER TABLE `incidents` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_incidents_tenant` (`tenantId`);
ALTER TABLE `contractTemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_contractTemplates_tenant` (`tenantId`);
ALTER TABLE `variableLibrary` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_variableLibrary_tenant` (`tenantId`);
ALTER TABLE `clauseLibrary` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_clauseLibrary_tenant` (`tenantId`);
ALTER TABLE `generatedContracts` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_generatedContracts_tenant` (`tenantId`);
ALTER TABLE `featureRegistry` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_featureRegistry_tenant` (`tenantId`);
ALTER TABLE `kpiCatalog` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_kpiCatalog_tenant` (`tenantId`);
ALTER TABLE `packageOutOfScopeKeywords` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_packageOutOfScopeKeywords_tenant` (`tenantId`);
ALTER TABLE `cannedReplies` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_cannedReplies_tenant` (`tenantId`);
ALTER TABLE `packageDefaultKPIs` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_packageDefaultKPIs_tenant` (`tenantId`);
ALTER TABLE `packageJourneys` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_packageJourneys_tenant` (`tenantId`);
ALTER TABLE `clientKPITemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_clientKPITemplates_tenant` (`tenantId`);
ALTER TABLE `reportConfig` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_reportConfig_tenant` (`tenantId`);
ALTER TABLE `kpiEntries` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_kpiEntries_tenant` (`tenantId`);
ALTER TABLE `clientUsers` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_clientUsers_tenant` (`tenantId`);
ALTER TABLE `decisionsLog` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_decisionsLog_tenant` (`tenantId`);
ALTER TABLE `chatMessages` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_chatMessages_tenant` (`tenantId`);
ALTER TABLE `taskTemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_taskTemplates_tenant` (`tenantId`);
ALTER TABLE `serviceRequests` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_serviceRequests_tenant` (`tenantId`);
ALTER TABLE `reimbursements` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_reimbursements_tenant` (`tenantId`);
ALTER TABLE `chartOfAccounts` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_chartOfAccounts_tenant` (`tenantId`);
ALTER TABLE `journalEntries` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_journalEntries_tenant` (`tenantId`);
ALTER TABLE `recurringInvoiceTemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_recurringInvoiceTemplates_tenant` (`tenantId`);
ALTER TABLE `bankTransactions` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_bankTransactions_tenant` (`tenantId`);
ALTER TABLE `employees` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_employees_tenant` (`tenantId`);
ALTER TABLE `leaveRequests` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_leaveRequests_tenant` (`tenantId`);
ALTER TABLE `appraisals` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_appraisals_tenant` (`tenantId`);
ALTER TABLE `onboardingItems` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_onboardingItems_tenant` (`tenantId`);
ALTER TABLE `onboardingTemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_onboardingTemplates_tenant` (`tenantId`);
ALTER TABLE `payslipLog` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_payslipLog_tenant` (`tenantId`);
ALTER TABLE `documents` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_documents_tenant` (`tenantId`);
ALTER TABLE `staffDirectory` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_staffDirectory_tenant` (`tenantId`);
ALTER TABLE `roleTemplates` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_roleTemplates_tenant` (`tenantId`);
ALTER TABLE `customRoles` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_customRoles_tenant` (`tenantId`);
ALTER TABLE `reportRequests` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_reportRequests_tenant` (`tenantId`);
ALTER TABLE `publicHolidaysKE` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_publicHolidaysKE_tenant` (`tenantId`);
ALTER TABLE `assets` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_assets_tenant` (`tenantId`);
ALTER TABLE `goals` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_goals_tenant` (`tenantId`);
ALTER TABLE `talentPool` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_talentPool_tenant` (`tenantId`);
ALTER TABLE `recognitionLog` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_recognitionLog_tenant` (`tenantId`);
ALTER TABLE `contractorPayables` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_contractorPayables_tenant` (`tenantId`);
ALTER TABLE `policyAcknowledgments` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_policyAcknowledgments_tenant` (`tenantId`);
ALTER TABLE `users` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_users_tenant` (`tenantId`);
ALTER TABLE `auditLog` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_auditLog_tenant` (`tenantId`);
ALTER TABLE `attachments` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_attachments_tenant` (`tenantId`);
ALTER TABLE `roleFeatureFlags` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_roleFeatureFlags_tenant` (`tenantId`);
ALTER TABLE `payrollTaxModelVersions` ADD COLUMN `tenantId` VARCHAR(48) NOT NULL DEFAULT 'jameela', ADD KEY `ix_payrollTaxModelVersions_tenant` (`tenantId`);
