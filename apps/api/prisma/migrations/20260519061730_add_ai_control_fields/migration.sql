-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "aiEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "currentHandlerType" TEXT NOT NULL DEFAULT 'ai';
