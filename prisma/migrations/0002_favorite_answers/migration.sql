-- CreateTable
CREATE TABLE "FavoriteAnswer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "promptRunId" TEXT,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FavoriteAnswer_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FavoriteAnswer_promptRunId_fkey" FOREIGN KEY ("promptRunId") REFERENCES "PromptRun" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
