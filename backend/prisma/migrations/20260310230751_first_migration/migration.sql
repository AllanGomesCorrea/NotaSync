/*
  Warnings:

  - A unique constraint covering the columns `[user_id,note_number,trade_date]` on the table `brokerage_notes` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "brokerage_notes_user_id_note_number_trade_date_key" ON "brokerage_notes"("user_id", "note_number", "trade_date");
