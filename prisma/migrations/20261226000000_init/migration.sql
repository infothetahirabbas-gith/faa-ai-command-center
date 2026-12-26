-- FAA AI Command Center initial migration.
-- Status: pending DATABASE_URL. Review against prisma/schema.prisma before
-- applying. Apply with: npx prisma migrate deploy
-- No real customer, employee or finance data is seeded by this migration.

CREATE TYPE "Role" AS ENUM ('CEO','ADMIN','BRANCH_MANAGER','DEPARTMENT_HEAD','SALES','CALLING','MARKETING','FINANCE','HR','VIEWER');

CREATE TABLE "Branch" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL, "city" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "Department" ("id" TEXT PRIMARY KEY, "name" TEXT NOT NULL UNIQUE);
CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY, "email" TEXT NOT NULL UNIQUE, "name" TEXT NOT NULL,
  "passwordHash" TEXT, "role" "Role" NOT NULL DEFAULT 'VIEWER',
  "mfaEnabled" BOOLEAN NOT NULL DEFAULT false, "branchId" TEXT REFERENCES "Branch"("id"),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "Employee" (
  "id" TEXT PRIMARY KEY, "userId" TEXT UNIQUE REFERENCES "User"("id"),
  "fullName" TEXT NOT NULL, "jobTitle" TEXT,
  "branchId" TEXT REFERENCES "Branch"("id"), "departmentId" TEXT REFERENCES "Department"("id"),
  "managerId" TEXT REFERENCES "Employee"("id"), "targetMonthly" DECIMAL(65,30),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "Integration" (
  "id" TEXT PRIMARY KEY, "provider" TEXT NOT NULL UNIQUE,
  "status" TEXT NOT NULL DEFAULT 'not_connected', "lastSyncAt" TIMESTAMP(3),
  "lastError" TEXT, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "Campaign" (
  "id" TEXT PRIMARY KEY, "platform" TEXT NOT NULL, "externalId" TEXT NOT NULL,
  "name" TEXT NOT NULL, "spend" DECIMAL(65,30) NOT NULL DEFAULT 0,
  "impressions" INTEGER NOT NULL DEFAULT 0, "clicks" INTEGER NOT NULL DEFAULT 0,
  "leadsCount" INTEGER NOT NULL DEFAULT 0, "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL, "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("platform", "externalId", "periodStart")
);
CREATE TABLE "Customer" (
  "id" TEXT PRIMARY KEY, "fullName" TEXT NOT NULL, "phone" TEXT, "email" TEXT,
  "consentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Customer_phone_idx" ON "Customer"("phone");
CREATE INDEX "Customer_email_idx" ON "Customer"("email");
CREATE TABLE "Lead" (
  "id" TEXT PRIMARY KEY, "customerId" TEXT REFERENCES "Customer"("id"),
  "campaignId" TEXT REFERENCES "Campaign"("id"), "branchId" TEXT REFERENCES "Branch"("id"),
  "assigneeId" TEXT REFERENCES "Employee"("id"), "source" TEXT NOT NULL, "service" TEXT,
  "status" TEXT NOT NULL DEFAULT 'generated', "lostReason" TEXT,
  "handedOverAt" TIMESTAMP(3), "acceptedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Lead_status_idx" ON "Lead"("status");
CREATE INDEX "Lead_source_idx" ON "Lead"("source");
CREATE TABLE "Call" (
  "id" TEXT PRIMARY KEY, "employeeId" TEXT REFERENCES "Employee"("id"), "leadId" TEXT,
  "outcome" TEXT NOT NULL, "durationSec" INTEGER, "recordingUrl" TEXT, "transcript" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "WhatsAppConversation" (
  "id" TEXT PRIMARY KEY, "customerId" TEXT REFERENCES "Customer"("id"),
  "phoneNumberId" TEXT NOT NULL, "assigneeId" TEXT,
  "priority" TEXT NOT NULL DEFAULT 'normal', "status" TEXT NOT NULL DEFAULT 'open',
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "lastMessageAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "WhatsAppMessage" (
  "id" TEXT PRIMARY KEY,
  "conversationId" TEXT NOT NULL REFERENCES "WhatsAppConversation"("id"),
  "direction" TEXT NOT NULL, "body" TEXT, "mediaUrl" TEXT, "deliveryStatus" TEXT,
  "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Quotation" (
  "id" TEXT PRIMARY KEY, "customerId" TEXT, "leadId" TEXT, "service" TEXT NOT NULL,
  "amount" DECIMAL(65,30) NOT NULL, "currency" TEXT NOT NULL DEFAULT 'PKR',
  "status" TEXT NOT NULL DEFAULT 'sent', "validUntil" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Booking" (
  "id" TEXT PRIMARY KEY, "customerId" TEXT REFERENCES "Customer"("id"),
  "branchId" TEXT REFERENCES "Branch"("id"), "service" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'new', "revenue" DECIMAL(65,30),
  "supplierCost" DECIMAL(65,30), "collected" DECIMAL(65,30), "travelDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Booking_status_idx" ON "Booking"("status");
CREATE INDEX "Booking_service_idx" ON "Booking"("service");
CREATE TABLE "Payment" (
  "id" TEXT PRIMARY KEY, "bookingId" TEXT REFERENCES "Booking"("id"),
  "kind" TEXT NOT NULL, "amount" DECIMAL(65,30) NOT NULL, "method" TEXT,
  "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Expense" (
  "id" TEXT PRIMARY KEY, "category" TEXT NOT NULL, "amount" DECIMAL(65,30) NOT NULL,
  "branchId" TEXT, "spentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "note" TEXT
);
CREATE TABLE "Task" (
  "id" TEXT PRIMARY KEY, "title" TEXT NOT NULL, "ownerId" TEXT REFERENCES "User"("id"),
  "priority" TEXT NOT NULL DEFAULT 'normal', "status" TEXT NOT NULL DEFAULT 'open',
  "dueAt" TIMESTAMP(3), "sourceRef" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Notification" (
  "id" TEXT PRIMARY KEY, "userId" TEXT, "kind" TEXT NOT NULL, "title" TEXT NOT NULL,
  "body" TEXT, "readAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Automation" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL, "trigger" TEXT NOT NULL,
  "definition" JSONB NOT NULL, "isActive" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "AutomationRun" (
  "id" TEXT PRIMARY KEY, "automationId" TEXT NOT NULL REFERENCES "Automation"("id"),
  "status" TEXT NOT NULL, "error" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "finishedAt" TIMESTAMP(3)
);
CREATE TABLE "ReportSchedule" (
  "id" TEXT PRIMARY KEY, "reportType" TEXT NOT NULL, "cron" TEXT NOT NULL,
  "recipients" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], "isActive" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "AuditLog" (
  "id" TEXT PRIMARY KEY, "userId" TEXT REFERENCES "User"("id"), "action" TEXT NOT NULL,
  "entity" TEXT, "entityId" TEXT, "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE TABLE "Attendance" (
  "id" TEXT PRIMARY KEY, "employeeId" TEXT NOT NULL REFERENCES "Employee"("id"),
  "date" TIMESTAMP(3) NOT NULL, "status" TEXT NOT NULL,
  "checkInAt" TIMESTAMP(3), "checkOutAt" TIMESTAMP(3), "note" TEXT,
  UNIQUE ("employeeId", "date")
);
CREATE INDEX "Attendance_date_idx" ON "Attendance"("date");
CREATE TABLE "LeadActivity" (
  "id" TEXT PRIMARY KEY, "leadId" TEXT NOT NULL REFERENCES "Lead"("id"),
  "kind" TEXT NOT NULL, "note" TEXT, "actorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "LeadActivity_leadId_createdAt_idx" ON "LeadActivity"("leadId", "createdAt");
CREATE TABLE "FollowUp" (
  "id" TEXT PRIMARY KEY, "leadId" TEXT, "customerId" TEXT, "assigneeId" TEXT,
  "title" TEXT NOT NULL, "dueAt" TIMESTAMP(3) NOT NULL, "completedAt" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'open', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "FollowUp_status_dueAt_idx" ON "FollowUp"("status", "dueAt");
CREATE TABLE "Supplier" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL UNIQUE, "category" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Commission" (
  "id" TEXT PRIMARY KEY, "employeeId" TEXT, "bookingId" TEXT,
  "amount" DECIMAL(65,30) NOT NULL, "status" TEXT NOT NULL DEFAULT 'accrued',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "KnowledgeDocument" (
  "id" TEXT PRIMARY KEY, "title" TEXT NOT NULL, "category" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1, "storageKey" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft', "ownerId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "KnowledgeDocument_category_status_idx" ON "KnowledgeDocument"("category", "status");
CREATE TABLE "InternalMessage" (
  "id" TEXT PRIMARY KEY, "channel" TEXT NOT NULL, "title" TEXT NOT NULL,
  "body" TEXT NOT NULL, "authorId" TEXT, "branchId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "InternalMessage_channel_createdAt_idx" ON "InternalMessage"("channel", "createdAt");
CREATE TABLE "AiConversation" (
  "id" TEXT PRIMARY KEY, "userId" TEXT, "title" TEXT, "context" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "AiActionApproval" (
  "id" TEXT PRIMARY KEY, "conversationId" TEXT, "action" TEXT NOT NULL,
  "approvalLevel" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'proposed',
  "requestedById" TEXT, "approvedById" TEXT, "result" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "decidedAt" TIMESTAMP(3)
);
CREATE INDEX "AiActionApproval_status_createdAt_idx" ON "AiActionApproval"("status", "createdAt");
CREATE TABLE "IntegrationSyncLog" (
  "id" TEXT PRIMARY KEY, "provider" TEXT NOT NULL, "status" TEXT NOT NULL,
  "recordsRead" INTEGER, "recordsWritten" INTEGER, "duplicatesSkipped" INTEGER,
  "error" TEXT, "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "finishedAt" TIMESTAMP(3)
);
CREATE INDEX "IntegrationSyncLog_provider_startedAt_idx" ON "IntegrationSyncLog"("provider", "startedAt");
CREATE TABLE "SlaPolicy" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL UNIQUE, "module" TEXT NOT NULL,
  "targetMinutes" INTEGER NOT NULL, "isActive" BOOLEAN NOT NULL DEFAULT true
);
