-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brokerage_notes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "note_number" TEXT NOT NULL,
    "trade_date" TIMESTAMP(3) NOT NULL,
    "sheet" TEXT,
    "broker_name" TEXT,
    "broker_cnpj" TEXT,
    "broker_number" TEXT,
    "client_name" TEXT,
    "client_cpf" TEXT,
    "client_code" TEXT,
    "advisor_code" TEXT,
    "sell_available" DECIMAL(18,2),
    "buy_available" DECIMAL(18,2),
    "sell_options" DECIMAL(18,2),
    "buy_options" DECIMAL(18,2),
    "trade_value" DECIMAL(18,2),
    "irrf" DECIMAL(18,2),
    "irrf_day_trade" DECIMAL(18,2),
    "operational_fee" DECIMAL(18,2),
    "bmf_fees" DECIMAL(18,2),
    "bmf_registration_fee" DECIMAL(18,2),
    "other_costs" DECIMAL(18,2),
    "iss" DECIMAL(18,2),
    "day_trade_adjustment" DECIMAL(18,2),
    "total_expenses" DECIMAL(18,2),
    "position_adjustment" DECIMAL(18,2),
    "others" DECIMAL(18,2),
    "irrf_brokerage" DECIMAL(18,2),
    "brokerage" DECIMAL(18,2),
    "investment_account_total" DECIMAL(18,2),
    "normal_account_total" DECIMAL(18,2),
    "net_total" DECIMAL(18,2),
    "net_total_note" DECIMAL(18,2),
    "import_job_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "brokerage_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "note_operations" (
    "id" TEXT NOT NULL,
    "brokerage_note_id" TEXT NOT NULL,
    "operation_type" TEXT NOT NULL,
    "commodity" TEXT NOT NULL,
    "expiration" TIMESTAMP(3),
    "quantity" INTEGER NOT NULL,
    "price" DECIMAL(18,4) NOT NULL,
    "trade_type" TEXT,
    "operation_value" DECIMAL(18,2) NOT NULL,
    "debit_credit" TEXT NOT NULL,
    "operational_fee" DECIMAL(18,2),

    CONSTRAINT "note_operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_jobs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "total_notes" INTEGER NOT NULL DEFAULT 0,
    "processed_notes" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "finished_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "brokerage_notes_user_id_idx" ON "brokerage_notes"("user_id");

-- CreateIndex
CREATE INDEX "brokerage_notes_trade_date_idx" ON "brokerage_notes"("trade_date");

-- CreateIndex
CREATE INDEX "brokerage_notes_note_number_idx" ON "brokerage_notes"("note_number");

-- CreateIndex
CREATE INDEX "note_operations_brokerage_note_id_idx" ON "note_operations"("brokerage_note_id");

-- CreateIndex
CREATE INDEX "import_jobs_user_id_idx" ON "import_jobs"("user_id");

-- AddForeignKey
ALTER TABLE "brokerage_notes" ADD CONSTRAINT "brokerage_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brokerage_notes" ADD CONSTRAINT "brokerage_notes_import_job_id_fkey" FOREIGN KEY ("import_job_id") REFERENCES "import_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "note_operations" ADD CONSTRAINT "note_operations_brokerage_note_id_fkey" FOREIGN KEY ("brokerage_note_id") REFERENCES "brokerage_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_jobs" ADD CONSTRAINT "import_jobs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
