import { prisma } from "@/lib/db";
import { TemplateManager } from "@/components/templates/template-manager";

export default async function TemplatesPage() {
  const templates = await prisma.promptTemplate.findMany({
    include: { project: { select: { id: true, name: true } } },
    orderBy: { name: "asc" },
  });
  const projects = await prisma.project.findMany({ select: { id: true, name: true } });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Prompt templates</h1>
        <p className="text-muted-foreground">
          Reusable baselines for the prompt generator. Scope templates globally or per project.
        </p>
      </div>
      <TemplateManager templates={JSON.parse(JSON.stringify(templates))} projects={projects} />
    </div>
  );
}
