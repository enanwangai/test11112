-- ═══════════════════════════════════════════════════════════════
--  JD OS — SCHEMA (structure only)
--  MySQL / MariaDB · generated from jdos/data.js
--  Import via phpMyAdmin: select your database, Import tab, choose file.
--  Column names deliberately match the frontend's field names exactly,
--  so PHP can return rows as JSON with no remapping.
-- ═══════════════════════════════════════════════════════════════
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;
SET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';

DROP TABLE IF EXISTS `accountManagers`;
CREATE TABLE `accountManagers` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `clients` INT NULL,
  `capacity` INT NULL,
  `load` JSON NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `production`;
CREATE TABLE `production` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `role` VARCHAR(255) NULL,
  `payType` VARCHAR(255) NULL,
  `risk` VARCHAR(255) NULL,
  `currentLoad` INT NULL,
  `jibble` VARCHAR(255) NULL,
  `clickup` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `budgets`;
CREATE TABLE `budgets` (
  `id` VARCHAR(64) NOT NULL,
  `category` VARCHAR(255) NULL,
  `department` VARCHAR(255) NULL,
  `budgeted` INT NULL,
  `type` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `tasks`;
CREATE TABLE `tasks` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `description` VARCHAR(255) NULL,
  `assignee` VARCHAR(255) NULL,
  `assignedBy` VARCHAR(255) NULL,
  `dueDate` DATE NULL,
  `status` VARCHAR(255) NULL,
  `priority` VARCHAR(255) NULL,
  `clientId` VARCHAR(255) NULL,
  `comments` JSON NULL,
  `category` VARCHAR(255) NULL,
  `subtasks` JSON NULL,
  `blockedBy` JSON NULL,
  `estimateHrs` INT NULL,
  `loggedHrs` DECIMAL(14,2) NULL,
  `ragOverride` VARCHAR(255) NULL,
  `contentType` VARCHAR(255) NULL,
  `linkedContentId` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_tasks_assignee` (`assignee`),
  KEY `ix_tasks_status` (`status`),
  KEY `ix_tasks_dueDate` (`dueDate`),
  KEY `ix_tasks_clientId` (`clientId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `clients`;
CREATE TABLE `clients` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `package` VARCHAR(255) NULL,
  `value` INT NULL,
  `health` VARCHAR(255) NULL,
  `start` DATE NULL,
  `renewal` DATE NULL,
  `am` VARCHAR(255) NULL,
  `contact` VARCHAR(255) NULL,
  `payment` VARCHAR(255) NULL,
  `communication` VARCHAR(255) NULL,
  `performance` VARCHAR(255) NULL,
  `approvalSpeed` VARCHAR(255) NULL,
  `deliverables` JSON NULL,
  `tags` JSON NULL,
  `ratings` JSON NULL,
  `history` JSON NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_clients_am` (`am`),
  KEY `ix_clients_health` (`health`),
  KEY `ix_clients_package` (`package`),
  KEY `ix_clients_renewal` (`renewal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `leads`;
CREATE TABLE `leads` (
  `id` VARCHAR(64) NOT NULL,
  `company` VARCHAR(255) NULL,
  `contact` VARCHAR(255) NULL,
  `decisionMaker` VARCHAR(255) NULL,
  `stage` VARCHAR(255) NULL,
  `budget` VARCHAR(255) NULL,
  `assigned` VARCHAR(255) NULL,
  `painPoints` VARCHAR(255) NULL,
  `nextAction` VARCHAR(255) NULL,
  `verified` TINYINT(1) NULL,
  `source` VARCHAR(255) NULL,
  `stageEnteredAt` DATETIME NULL,
  `additionalContacts` JSON NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_leads_stage` (`stage`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `lostDeals`;
CREATE TABLE `lostDeals` (
  `id` VARCHAR(64) NOT NULL,
  `company` VARCHAR(255) NULL,
  `reason` VARCHAR(255) NULL,
  `stage` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `invoices`;
CREATE TABLE `invoices` (
  `id` VARCHAR(64) NOT NULL,
  `client` VARCHAR(255) NULL,
  `amount` INT NULL,
  `status` VARCHAR(255) NULL,
  `daysOverdue` INT NULL,
  `date` DATE NULL,
  `dueDate` DATE NULL,
  `invoiceNumber` VARCHAR(255) NULL,
  `vatRate` DECIMAL(14,2) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_invoices_status` (`status`),
  KEY `ix_invoices_dueDate` (`dueDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `content`;
CREATE TABLE `content` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `client` VARCHAR(255) NULL,
  `owner` VARCHAR(255) NULL,
  `type` VARCHAR(255) NULL,
  `stage` VARCHAR(255) NULL,
  `priority` VARCHAR(255) NULL,
  `deadline` DATE NULL,
  `attachments` JSON NULL,
  `comments` JSON NULL,
  `approval` VARCHAR(255) NULL,
  `linkedTaskId` VARCHAR(255) NULL,
  `revisions` INT NULL,
  `stageEnteredAt` DATETIME NULL,
  `checklist` JSON NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_content_client` (`client`),
  KEY `ix_content_owner` (`owner`),
  KEY `ix_content_stage` (`stage`),
  KEY `ix_content_deadline` (`deadline`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contentApprovalChecklists`;
CREATE TABLE `contentApprovalChecklists` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contentTemplates`;
CREATE TABLE `contentTemplates` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `client` VARCHAR(255) NULL,
  `owner` VARCHAR(255) NULL,
  `type` VARCHAR(255) NULL,
  `brief` VARCHAR(255) NULL,
  `recurrence` VARCHAR(255) NULL,
  `priority` VARCHAR(255) NULL,
  `lastSpawned` TEXT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `clientAssets`;
CREATE TABLE `clientAssets` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `aiQuestions`;
CREATE TABLE `aiQuestions` (
  `rowId` INT NOT NULL AUTO_INCREMENT,
  `q` VARCHAR(255) NULL,
  `a` VARCHAR(255) NULL,
  `link` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`rowId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contracts`;
CREATE TABLE `contracts` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `renewal` DATE NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `subscriptions`;
CREATE TABLE `subscriptions` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `renewal` VARCHAR(255) NULL,
  `cost` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `qaChecklist`;
CREATE TABLE `qaChecklist` (
  `rowId` INT NOT NULL AUTO_INCREMENT,
  `item` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`rowId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `incidents`;
CREATE TABLE `incidents` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `description` VARCHAR(255) NULL,
  `severity` VARCHAR(255) NULL,
  `owner` VARCHAR(255) NULL,
  `clientId` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `resolvedAt` DATETIME NULL,
  `resolution` VARCHAR(255) NULL,
  `linkedTaskId` TEXT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contractTemplates`;
CREATE TABLE `contractTemplates` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `docType` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `version` INT NULL,
  `versionHistory` JSON NULL,
  `variables` JSON NULL,
  `sections` JSON NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `variableLibrary`;
CREATE TABLE `variableLibrary` (
  `id` VARCHAR(64) NOT NULL,
  `label` VARCHAR(255) NULL,
  `category` VARCHAR(255) NULL,
  `source` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `clauseLibrary`;
CREATE TABLE `clauseLibrary` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `category` VARCHAR(255) NULL,
  `tag` VARCHAR(255) NULL,
  `body` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `generatedContracts`;
CREATE TABLE `generatedContracts` (
  `id` VARCHAR(64) NOT NULL,
  `templateId` VARCHAR(255) NULL,
  `templateName` VARCHAR(255) NULL,
  `docType` VARCHAR(255) NULL,
  `title` VARCHAR(255) NULL,
  `sections` JSON NULL,
  `variableValues` JSON NULL,
  `linkedClientId` VARCHAR(255) NULL,
  `linkedEmployeeId` TEXT NULL,
  `status` VARCHAR(255) NULL,
  `approvalStatus` VARCHAR(255) NULL,
  `approvedBy` VARCHAR(255) NULL,
  `signedFile` TEXT NULL,
  `expiresAt` DATE NULL,
  `createdBy` VARCHAR(255) NULL,
  `sentAt` DATETIME NULL,
  `signedAt` DATETIME NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_generatedContracts_status` (`status`),
  KEY `ix_generatedContracts_linkedClientId` (`linkedClientId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `featureRegistry`;
CREATE TABLE `featureRegistry` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `kpiCatalog`;
CREATE TABLE `kpiCatalog` (
  `id` VARCHAR(64) NOT NULL,
  `label` VARCHAR(255) NULL,
  `unit` VARCHAR(255) NULL,
  `benchmark` DECIMAL(14,2) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `packageOutOfScopeKeywords`;
CREATE TABLE `packageOutOfScopeKeywords` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `cannedReplies`;
CREATE TABLE `cannedReplies` (
  `id` VARCHAR(64) NOT NULL,
  `text` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `packageDefaultKPIs`;
CREATE TABLE `packageDefaultKPIs` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `packageJourneys`;
CREATE TABLE `packageJourneys` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `clientKPITemplates`;
CREATE TABLE `clientKPITemplates` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `reportConfig`;
CREATE TABLE `reportConfig` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `kpiEntries`;
CREATE TABLE `kpiEntries` (
  `id` VARCHAR(64) NOT NULL,
  `clientId` VARCHAR(255) NULL,
  `month` VARCHAR(255) NULL,
  `values` JSON NULL,
  `notes` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_kpiEntries_clientId` (`clientId`),
  KEY `ix_kpiEntries_month` (`month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `clientUsers`;
CREATE TABLE `clientUsers` (
  `rowId` INT NOT NULL AUTO_INCREMENT,
  `clientId` VARCHAR(255) NULL,
  `email` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`rowId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `decisionsLog`;
CREATE TABLE `decisionsLog` (
  `id` VARCHAR(64) NOT NULL,
  `date` DATE NULL,
  `by` VARCHAR(255) NULL,
  `decision` VARCHAR(255) NULL,
  `rationale` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `chatMessages`;
CREATE TABLE `chatMessages` (
  `id` VARCHAR(64) NOT NULL,
  `channel` VARCHAR(255) NULL,
  `author` VARCHAR(255) NULL,
  `text` VARCHAR(255) NULL,
  `at` DATETIME NULL,
  `reactions` JSON NULL,
  `replyToId` VARCHAR(255) NULL,
  `attachments` JSON NULL,
  `pinned` TINYINT(1) NULL,
  `edited` TINYINT(1) NULL,
  `deleted` TINYINT(1) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_chatMessages_channel` (`channel`),
  KEY `ix_chatMessages_author` (`author`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `taskTemplates`;
CREATE TABLE `taskTemplates` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `description` VARCHAR(255) NULL,
  `priority` VARCHAR(255) NULL,
  `category` VARCHAR(255) NULL,
  `estimateHrs` INT NULL,
  `subtasks` JSON NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `serviceRequests`;
CREATE TABLE `serviceRequests` (
  `id` VARCHAR(64) NOT NULL,
  `clientId` VARCHAR(255) NULL,
  `type` VARCHAR(255) NULL,
  `title` VARCHAR(255) NULL,
  `description` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATE NULL,
  `createdAtISO` DATETIME NULL,
  `response` VARCHAR(255) NULL,
  `priority` VARCHAR(255) NULL,
  `assignee` VARCHAR(255) NULL,
  `attachments` JSON NULL,
  `internalNotes` JSON NULL,
  `messages` JSON NULL,
  `firstResponseAt` DATETIME NULL,
  `resolvedAt` DATETIME NULL,
  `lastActivityAt` DATETIME NULL,
  `csat` JSON NULL,
  `reopenCount` INT NULL,
  `loggedBy` VARCHAR(255) NULL,
  `linkedTaskId` TEXT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_serviceRequests_clientId` (`clientId`),
  KEY `ix_serviceRequests_assignee` (`assignee`),
  KEY `ix_serviceRequests_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `reimbursements`;
CREATE TABLE `reimbursements` (
  `id` VARCHAR(64) NOT NULL,
  `submittedBy` VARCHAR(255) NULL,
  `category` VARCHAR(255) NULL,
  `description` VARCHAR(255) NULL,
  `amount` INT NULL,
  `date` DATE NULL,
  `status` VARCHAR(255) NULL,
  `receipt` TEXT NULL,
  `approvedBy` VARCHAR(255) NULL,
  `note` VARCHAR(255) NULL,
  `recommendedBy` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_reimbursements_submittedBy` (`submittedBy`),
  KEY `ix_reimbursements_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `chartOfAccounts`;
CREATE TABLE `chartOfAccounts` (
  `id` VARCHAR(64) NOT NULL,
  `code` VARCHAR(255) NULL,
  `name` VARCHAR(255) NULL,
  `type` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `journalEntries`;
CREATE TABLE `journalEntries` (
  `id` VARCHAR(64) NOT NULL,
  `date` DATE NULL,
  `memo` VARCHAR(255) NULL,
  `debitAccount` VARCHAR(255) NULL,
  `creditAccount` VARCHAR(255) NULL,
  `amount` INT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_journalEntries_date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `recurringInvoiceTemplates`;
CREATE TABLE `recurringInvoiceTemplates` (
  `id` VARCHAR(64) NOT NULL,
  `client` VARCHAR(255) NULL,
  `amount` INT NULL,
  `dayOfMonth` INT NULL,
  `active` TINYINT(1) NULL,
  `lastGenerated` DATE NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `bankTransactions`;
CREATE TABLE `bankTransactions` (
  `id` VARCHAR(64) NOT NULL,
  `date` DATE NULL,
  `description` VARCHAR(255) NULL,
  `amount` INT NULL,
  `reconciled` TINYINT(1) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `employees`;
CREATE TABLE `employees` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `role` VARCHAR(255) NULL,
  `department` VARCHAR(255) NULL,
  `startDate` DATE NULL,
  `contractType` VARCHAR(255) NULL,
  `idNumber` VARCHAR(255) NULL,
  `kraPin` VARCHAR(255) NULL,
  `emergencyContact` VARCHAR(255) NULL,
  `manager` VARCHAR(255) NULL,
  `workMode` VARCHAR(255) NULL,
  `location` VARCHAR(255) NULL,
  `timezone` VARCHAR(255) NULL,
  `contractEnd` DATE NULL,
  `ndaStatus` VARCHAR(255) NULL,
  `probationEnd` DATE NULL,
  `successor` VARCHAR(255) NULL,
  `grossMonthly` INT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_employees_name` (`name`),
  KEY `ix_employees_department` (`department`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `leaveRequests`;
CREATE TABLE `leaveRequests` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `type` VARCHAR(255) NULL,
  `startDate` DATE NULL,
  `endDate` DATE NULL,
  `days` INT NULL,
  `status` VARCHAR(255) NULL,
  `reason` VARCHAR(255) NULL,
  `approvedBy` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_leaveRequests_employee` (`employee`),
  KEY `ix_leaveRequests_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `appraisals`;
CREATE TABLE `appraisals` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `period` VARCHAR(255) NULL,
  `selfRating` INT NULL,
  `managerRating` INT NULL,
  `managerComments` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `reviewer` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `onboardingItems`;
CREATE TABLE `onboardingItems` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `type` VARCHAR(255) NULL,
  `item` VARCHAR(255) NULL,
  `done` TINYINT(1) NULL,
  `assignee` VARCHAR(255) NULL,
  `dueDate` DATE NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `onboardingTemplates`;
CREATE TABLE `onboardingTemplates` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `payslipLog`;
CREATE TABLE `payslipLog` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `month` VARCHAR(255) NULL,
  `gross` INT NULL,
  `deductions` INT NULL,
  `net` INT NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `documents`;
CREATE TABLE `documents` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `category` VARCHAR(255) NULL,
  `uploadedBy` VARCHAR(255) NULL,
  `uploadedAt` DATE NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_documents_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `staffDirectory`;
CREATE TABLE `staffDirectory` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `email` VARCHAR(255) NULL,
  `roleKey` VARCHAR(255) NULL,
  `active` TINYINT(1) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_staffDirectory_roleKey` (`roleKey`),
  KEY `ix_staffDirectory_active` (`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `roleTemplates`;
CREATE TABLE `roleTemplates` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `customRoles`;
CREATE TABLE `customRoles` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Patches applied on top of ANY role (base or custom) - e.g. updateAnyRole()
-- patching md/ops's permissions. Distinct from customRoles, which defines
-- whole new roles. ownerKey = the roleKey being patched; data = the patch.
DROP TABLE IF EXISTS `roleOverrides`;
CREATE TABLE `roleOverrides` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `reportRequests`;
CREATE TABLE `reportRequests` (
  `id` VARCHAR(64) NOT NULL,
  `clientId` VARCHAR(255) NULL,
  `kpiId` VARCHAR(255) NULL,
  `label` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `requestedAt` DATE NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `publicHolidaysKE`;
CREATE TABLE `publicHolidaysKE` (
  `rowId` INT NOT NULL AUTO_INCREMENT,
  `date` DATE NULL,
  `name` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`rowId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `assets`;
CREATE TABLE `assets` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `item` VARCHAR(255) NULL,
  `assignedDate` DATE NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `goals`;
CREATE TABLE `goals` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `period` VARCHAR(255) NULL,
  `goal` VARCHAR(255) NULL,
  `progress` INT NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `talentPool`;
CREATE TABLE `talentPool` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NULL,
  `specialty` VARCHAR(255) NULL,
  `rate` VARCHAR(255) NULL,
  `contact` VARCHAR(255) NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `recognitionLog`;
CREATE TABLE `recognitionLog` (
  `id` VARCHAR(64) NOT NULL,
  `employee` VARCHAR(255) NULL,
  `note` VARCHAR(255) NULL,
  `by` VARCHAR(255) NULL,
  `date` DATE NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `contractorPayables`;
CREATE TABLE `contractorPayables` (
  `id` VARCHAR(64) NOT NULL,
  `contractor` VARCHAR(255) NULL,
  `period` VARCHAR(255) NULL,
  `deliverables` INT NULL,
  `rate` INT NULL,
  `total` INT NULL,
  `status` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `policyAcknowledgments`;
CREATE TABLE `policyAcknowledgments` (
  `ownerKey` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ownerKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `settings`;
CREATE TABLE `settings` (
  `name` VARCHAR(96) NOT NULL,
  `data` JSON NOT NULL,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ═══ PLATFORM TABLES (no prototype equivalent — new for the backend) ═══

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `passwordHash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(190) NOT NULL,
  `roleKey` VARCHAR(64) NOT NULL,            -- FK-ish -> staffDirectory.roleKey / customRoles
  `personName` VARCHAR(190) NULL,            -- matches roster name used across tasks/chat/content
  `clientId` VARCHAR(64) NULL,               -- set for client-portal users only
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `mustChangePassword` TINYINT(1) NOT NULL DEFAULT 1,
  `lastLoginAt` DATETIME NULL,
  `failedAttempts` INT NOT NULL DEFAULT 0,
  `lockedUntil` DATETIME NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `ix_users_role` (`roleKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `sessions`;
CREATE TABLE `sessions` (
  `token` CHAR(64) NOT NULL,
  `userId` VARCHAR(64) NOT NULL,
  `expiresAt` DATETIME NOT NULL,
  `ip` VARCHAR(64) NULL,
  `userAgent` VARCHAR(255) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token`),
  KEY `ix_sessions_user` (`userId`),
  KEY `ix_sessions_exp` (`expiresAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Append-only. Grant the app user INSERT + SELECT only (see README §6).
DROP TABLE IF EXISTS `auditLog`;
CREATE TABLE `auditLog` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actorUserId` VARCHAR(64) NULL,
  `actorLabel` VARCHAR(190) NULL,
  `action` VARCHAR(190) NOT NULL,
  `detail` TEXT NULL,
  `entityType` VARCHAR(64) NULL,
  `entityId` VARCHAR(64) NULL,
  `ip` VARCHAR(64) NULL,
  PRIMARY KEY (`id`),
  KEY `ix_audit_at` (`at`),
  KEY `ix_audit_entity` (`entityType`,`entityId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uploaded files live on disk outside webroot; only metadata is stored here.
DROP TABLE IF EXISTS `attachments`;
CREATE TABLE `attachments` (
  `id` VARCHAR(64) NOT NULL,
  `entityType` VARCHAR(64) NOT NULL,        -- 'receipt' | 'contract' | 'contentItem' | 'clientAsset' | 'leaveDoc' | ...
  `entityId` VARCHAR(64) NOT NULL,
  `fileName` VARCHAR(255) NOT NULL,
  `mimeType` VARCHAR(128) NOT NULL,
  `byteSize` INT NOT NULL,
  `storagePath` VARCHAR(500) NOT NULL,      -- e.g. ../jdos_uploads/2026/04/ab12cd.pdf
  `sha256` CHAR(64) NULL,
  `uploadedBy` VARCHAR(64) NULL,
  `uploadedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_att_entity` (`entityType`,`entityId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sub-module feature gates (Admin -> Role Permissions). Overlays role defaults.
DROP TABLE IF EXISTS `roleFeatureFlags`;
CREATE TABLE `roleFeatureFlags` (
  `roleKey` VARCHAR(64) NOT NULL,
  `moduleId` VARCHAR(48) NOT NULL,
  `featureId` VARCHAR(48) NOT NULL,
  `enabled` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`roleKey`,`moduleId`,`featureId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Statutory rates are user-editable, so payslips must reproduce with the
-- rates in force when generated. Never mutate a row — insert a new version.
DROP TABLE IF EXISTS `payrollTaxModelVersions`;
CREATE TABLE `payrollTaxModelVersions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `effectiveFrom` DATE NOT NULL,
  `model` JSON NOT NULL,
  `createdBy` VARCHAR(64) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ix_ptm_eff` (`effectiveFrom`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS=1;
