-- AlterEnum
ALTER TYPE "NoteVisibility" ADD VALUE 'SELECTED_GROUPS';

-- CreateTable
CREATE TABLE "ReviewShare" (
    "userId" TEXT NOT NULL,
    "movieId" INTEGER NOT NULL,
    "groupId" TEXT NOT NULL,

    CONSTRAINT "ReviewShare_pkey" PRIMARY KEY ("userId","movieId","groupId")
);

-- CreateIndex
CREATE INDEX "ReviewShare_groupId_idx" ON "ReviewShare"("groupId");

-- AddForeignKey
ALTER TABLE "ReviewShare" ADD CONSTRAINT "ReviewShare_userId_movieId_fkey" FOREIGN KEY ("userId", "movieId") REFERENCES "Review"("userId", "movieId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewShare" ADD CONSTRAINT "ReviewShare_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group"("id") ON DELETE CASCADE ON UPDATE CASCADE;
