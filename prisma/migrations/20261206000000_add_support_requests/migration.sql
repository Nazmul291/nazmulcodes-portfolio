-- CreateTable
CREATE TABLE "support_requests" (
    "id" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "store_url" TEXT NOT NULL,
    "theme_version" TEXT,
    "topic" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "screenshot_url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "support_requests_status_created_at_idx" ON "support_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "support_requests_email_created_at_idx" ON "support_requests"("email", "created_at");

