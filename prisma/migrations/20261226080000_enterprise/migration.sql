-- v0.8 enterprise tables. Apply only to a real PostgreSQL database with DATABASE_URL.
CREATE TABLE IF NOT EXISTS "Permission" ("id" TEXT PRIMARY KEY, "role" TEXT NOT NULL, "module" TEXT NOT NULL, "action" TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS "Approval" ("id" TEXT PRIMARY KEY, "action" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'pending');
CREATE TABLE IF NOT EXISTS "LedgerEntry" ("id" TEXT PRIMARY KEY, "account" TEXT NOT NULL, "debit" DECIMAL NOT NULL DEFAULT 0, "credit" DECIMAL NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS "EmergencyCase" ("id" TEXT PRIMARY KEY, "title" TEXT NOT NULL, "severity" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'open');
