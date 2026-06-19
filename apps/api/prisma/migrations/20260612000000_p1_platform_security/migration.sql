-- Migration: HU-P1-001 to HU-P1-014 (Persona 1 - Platform, Security, Administration)

-- CreateEnum: TenantStatus
CREATE TYPE "TenantStatus" AS ENUM ('active', 'suspended', 'inactive');

-- CreateEnum: ChannelType
CREATE TYPE "ChannelType" AS ENUM ('webchat', 'whatsapp', 'instagram');

-- CreateEnum: ChannelStatus
CREATE TYPE "ChannelStatus" AS ENUM ('active', 'inactive', 'degraded');

-- AddValue to UserStatus enum
ALTER TYPE "UserStatus" ADD VALUE IF NOT EXISTS 'INVITED';

-- HU-P1-001: Alter Tenant table to use TenantStatus enum and add new fields
ALTER TABLE "Tenant"
  ADD COLUMN IF NOT EXISTS "country" TEXT NOT NULL DEFAULT 'PY',
  ADD COLUMN IF NOT EXISTS "plan" TEXT NOT NULL DEFAULT 'starter';

-- Convert existing status TEXT to TenantStatus enum
ALTER TABLE "Tenant" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Tenant" ALTER COLUMN "status" TYPE "TenantStatus" USING "status"::"TenantStatus";
ALTER TABLE "Tenant" ALTER COLUMN "status" SET DEFAULT 'active';

-- Update Tenant name to be unique
ALTER TABLE "Tenant" ADD CONSTRAINT "Tenant_name_key" UNIQUE ("name");

-- Update Tenant timezone default to America/Asuncion
ALTER TABLE "Tenant" ALTER COLUMN "timezone" SET DEFAULT 'America/Asuncion';

-- Add index on Tenant status
CREATE INDEX IF NOT EXISTS "Tenant_status_idx" ON "Tenant"("status");

-- HU-P1-002/003: Alter User table for multi-tenant JWT support and CRUD improvements
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "mfaSecret" TEXT,
  ADD COLUMN IF NOT EXISTS "passwordHistory" JSONB NOT NULL DEFAULT '[]';

-- Add index on User status per tenant
CREATE INDEX IF NOT EXISTS "User_tenantId_status_idx" ON "User"("tenantId", "status");

-- HU-P1-009: Alter Role table for better CRUD
ALTER TABLE "Role"
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3);

-- Set updatedAt default for existing rows
UPDATE "Role" SET "updatedAt" = "createdAt" WHERE "updatedAt" IS NULL;
ALTER TABLE "Role" ALTER COLUMN "updatedAt" SET NOT NULL;

-- Add index on Role active per tenant
CREATE INDEX IF NOT EXISTS "Role_tenantId_isActive_idx" ON "Role"("tenantId", "isActive");

-- HU-P1-005: RefreshToken table for rotative token management
CREATE TABLE IF NOT EXISTS "RefreshToken" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");
CREATE INDEX IF NOT EXISTS "RefreshToken_userId_familyId_idx" ON "RefreshToken"("userId", "familyId");
CREATE INDEX IF NOT EXISTS "RefreshToken_tokenHash_idx" ON "RefreshToken"("tokenHash");

ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- HU-P1-004: UserInvitation table
CREATE TABLE IF NOT EXISTS "UserInvitation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "roleIds" JSONB NOT NULL DEFAULT '[]',
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserInvitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserInvitation_tokenHash_key" ON "UserInvitation"("tokenHash");
CREATE INDEX IF NOT EXISTS "UserInvitation_tenantId_email_idx" ON "UserInvitation"("tenantId", "email");
CREATE INDEX IF NOT EXISTS "UserInvitation_tokenHash_idx" ON "UserInvitation"("tokenHash");

ALTER TABLE "UserInvitation" ADD CONSTRAINT "UserInvitation_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "UserInvitation" ADD CONSTRAINT "UserInvitation_invitedById_fkey"
  FOREIGN KEY ("invitedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- HU-P1-006: PasswordReset table
CREATE TABLE IF NOT EXISTS "PasswordReset" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");
CREATE INDEX IF NOT EXISTS "PasswordReset_userId_idx" ON "PasswordReset"("userId");
CREATE INDEX IF NOT EXISTS "PasswordReset_tokenHash_idx" ON "PasswordReset"("tokenHash");

ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- HU-P1-013: TenantConfig table
CREATE TABLE IF NOT EXISTS "TenantConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "products" JSONB NOT NULL DEFAULT '{"megaloto":{"enabled":true},"quiniela":{"enabled":true},"deportivas":{"enabled":false,"phase":2}}',
    "slaBaseMinutes" INTEGER NOT NULL DEFAULT 240,
    "activeChannels" JSONB NOT NULL DEFAULT '["webchat"]',
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "TenantConfig_tenantId_key" ON "TenantConfig"("tenantId");

ALTER TABLE "TenantConfig" ADD CONSTRAINT "TenantConfig_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- HU-P1-014: ChannelConfig table
CREATE TABLE IF NOT EXISTS "ChannelConfig" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "type" "ChannelType" NOT NULL,
    "status" "ChannelStatus" NOT NULL DEFAULT 'inactive',
    "credentialRef" TEXT,
    "healthCheckedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChannelConfig_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ChannelConfig_tenantId_type_key" ON "ChannelConfig"("tenantId", "type");
CREATE INDEX IF NOT EXISTS "ChannelConfig_tenantId_status_idx" ON "ChannelConfig"("tenantId", "status");

ALTER TABLE "ChannelConfig" ADD CONSTRAINT "ChannelConfig_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
