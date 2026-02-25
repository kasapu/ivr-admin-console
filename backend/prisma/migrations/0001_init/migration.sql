-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('BROADCAST', 'STATE_LOCAL');
CREATE TYPE "MessageStatus" AS ENUM ('DRAFT', 'TEST', 'PROD');
CREATE TYPE "Language" AS ENUM ('EN', 'ES', 'FR', 'OTHER');
CREATE TYPE "Channel" AS ENUM ('IVR', 'WEB', 'MOBILE', 'ALL');
CREATE TYPE "HooType" AS ENUM ('REGULAR', 'HOLIDAY', 'SPECIAL');
CREATE TYPE "DayOfWeek" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');
CREATE TYPE "PhoneCategory" AS ENUM ('ENERGY_ASSISTANCE', 'HOME_SOLUTIONS', 'GENERAL', 'EMERGENCY', 'BILLING', 'OUTAGE', 'CUSTOMER_SERVICE');
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "MessageType" NOT NULL,
    "state" TEXT,
    "language" "Language" NOT NULL DEFAULT 'EN',
    "channel" "Channel" NOT NULL DEFAULT 'IVR',
    "content" TEXT NOT NULL,
    "audioFile" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "status" "MessageStatus" NOT NULL DEFAULT 'DRAFT',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "hoursStart" TEXT,
    "hoursEnd" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MessageVersion" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    CONSTRAINT "MessageVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Queue" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "state" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    CONSTRAINT "Queue_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HoursOfOperation" (
    "id" TEXT NOT NULL,
    "queueId" TEXT NOT NULL,
    "state" TEXT,
    "dayOfWeek" "DayOfWeek",
    "openTime" TEXT,
    "closeTime" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "type" "HooType" NOT NULL DEFAULT 'REGULAR',
    "effectiveDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "label" TEXT,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    CONSTRAINT "HoursOfOperation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HoursOfOperationVersion" (
    "id" TEXT NOT NULL,
    "hooId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,
    CONSTRAINT "HoursOfOperationVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PhoneNumber" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" "PhoneCategory" NOT NULL,
    "state" TEXT,
    "description" TEXT,
    "activeFrom" TIMESTAMP(3),
    "activeTo" TIMESTAMP(3),
    "isReadToCustomer" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedBy" TEXT,
    CONSTRAINT "PhoneNumber_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApprovalRequest" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "fromStatus" TEXT NOT NULL,
    "toStatus" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "approvedBy" TEXT,
    "notes" TEXT,
    "rejectReason" TEXT,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ApprovalRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "diff" JSONB,
    "actor" TEXT NOT NULL,
    "actorIp" TEXT,
    "actorEmail" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'production',
    "changeNote" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "State" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "State_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MessageVersion_messageId_version_key" ON "MessageVersion"("messageId", "version");
CREATE UNIQUE INDEX "Queue_name_state_key" ON "Queue"("name", "state");
CREATE UNIQUE INDEX "HoursOfOperationVersion_hooId_version_key" ON "HoursOfOperationVersion"("hooId", "version");
CREATE UNIQUE INDEX "State_code_key" ON "State"("code");

-- AddForeignKey
ALTER TABLE "MessageVersion" ADD CONSTRAINT "MessageVersion_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HoursOfOperation" ADD CONSTRAINT "HoursOfOperation_queueId_fkey" FOREIGN KEY ("queueId") REFERENCES "Queue"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "HoursOfOperationVersion" ADD CONSTRAINT "HoursOfOperationVersion_hooId_fkey" FOREIGN KEY ("hooId") REFERENCES "HoursOfOperation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ApprovalRequest" ADD CONSTRAINT "ApprovalRequest_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Message"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateIndexes
CREATE INDEX "Message_state_status_idx" ON "Message"("state", "status");
CREATE INDEX "Message_type_status_idx" ON "Message"("type", "status");
CREATE INDEX "Message_priority_idx" ON "Message"("priority");
CREATE INDEX "Message_startDate_endDate_idx" ON "Message"("startDate", "endDate");
CREATE INDEX "MessageVersion_messageId_idx" ON "MessageVersion"("messageId");
CREATE INDEX "Queue_state_isActive_idx" ON "Queue"("state", "isActive");
CREATE INDEX "HoursOfOperation_queueId_state_type_idx" ON "HoursOfOperation"("queueId", "state", "type");
CREATE INDEX "HoursOfOperation_dayOfWeek_type_idx" ON "HoursOfOperation"("dayOfWeek", "type");
CREATE INDEX "HoursOfOperationVersion_hooId_idx" ON "HoursOfOperationVersion"("hooId");
CREATE INDEX "PhoneNumber_category_state_idx" ON "PhoneNumber"("category", "state");
CREATE INDEX "PhoneNumber_isActive_idx" ON "PhoneNumber"("isActive");
CREATE INDEX "PhoneNumber_isReadToCustomer_isActive_idx" ON "PhoneNumber"("isReadToCustomer", "isActive");
CREATE INDEX "ApprovalRequest_entityType_entityId_status_idx" ON "ApprovalRequest"("entityType", "entityId", "status");
CREATE INDEX "ApprovalRequest_requestedBy_status_idx" ON "ApprovalRequest"("requestedBy", "status");
CREATE INDEX "ApprovalRequest_status_idx" ON "ApprovalRequest"("status");
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
CREATE INDEX "AuditLog_actor_timestamp_idx" ON "AuditLog"("actor", "timestamp");
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");
CREATE INDEX "AuditLog_entityType_timestamp_idx" ON "AuditLog"("entityType", "timestamp");
