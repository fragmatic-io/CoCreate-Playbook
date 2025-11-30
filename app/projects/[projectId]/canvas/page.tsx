import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ensureDefaultSections } from "@/lib/sections";
import { ProjectCanvas } from "@/components/projects/project-canvas";

type Params =
  | { projectId: string }
  | Promise<{
      projectId: string;
    }>;

export default async function ProjectCanvasPage({ params }: { params: Params }) {
  // Next.js 16+ may pass params as a Promise; awaiting handles both sync/async.
  const { projectId } = await params;
  if (!projectId) return notFound();

  await ensureDefaultSections(projectId);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      sections: {
        include: { notes: true },
        orderBy: { orderIndex: "asc" },
      },
    },
  });

  if (!project) return notFound();

  const templates = await prisma.promptTemplate.findMany({
    where: { OR: [{ projectId: null }, { projectId }] },
    orderBy: { name: "asc" },
  });

  const models = await prisma.modelConfig.findMany({
    orderBy: { createdAt: "asc" },
  });

  const favorites = await prisma.favoriteAnswer.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ProjectCanvas
      project={JSON.parse(JSON.stringify({ ...project, favorites }))}
      templates={JSON.parse(JSON.stringify(templates))}
      models={JSON.parse(JSON.stringify(models))}
    />
  );
}
