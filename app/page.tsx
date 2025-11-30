import Link from "next/link";
import { prisma } from "@/lib/db";
import { NewProjectDialog } from "@/components/projects/new-project-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SECTION_DEFINITIONS } from "@/lib/sections";

export default async function Home() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      sections: { include: { notes: true } },
      primaryModel: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            Capture context on the canvas, then orchestrate prompts across multiple models.
          </p>
        </div>
        <NewProjectDialog />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((project) => {
          const totalNotes = project.sections.reduce((sum, section) => sum + (section.notes?.length ?? 0), 0);
          const filledSections = project.sections.filter((section) => section.notes?.length).length;
          return (
            <Card key={project.id} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{project.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {filledSections}/{SECTION_DEFINITIONS.length} sections
                  </span>
                </CardTitle>
                <CardDescription>{project.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {totalNotes} notes · Primary: {project.primaryModel?.label ?? "Unassigned"}
                </div>
                <Button size="sm" asChild>
                  <Link href={`/projects/${project.id}/canvas`}>Open</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}

        {projects.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>No projects yet</CardTitle>
              <CardDescription>Create one to start a playbook canvas.</CardDescription>
            </CardHeader>
            <CardContent>
              <NewProjectDialog />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
