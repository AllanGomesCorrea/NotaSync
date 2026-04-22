-- AlterTable: password_hash nullable (para usuários Google-only)
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;

-- AlterTable: adicionar google_id
ALTER TABLE "users" ADD COLUMN "google_id" TEXT;

-- CreateIndex: unique constraint no google_id
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");
