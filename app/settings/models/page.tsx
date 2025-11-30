import { prisma } from "@/lib/db";
import { ModelSettings } from "@/components/settings/model-settings";

export default async function ModelsSettingsPage() {
  const models = await prisma.modelConfig.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Model configurations</h1>
        <p className="text-muted-foreground">
          Manage OpenRouter models, choose the primary agent, and toggle active secondaries.
        </p>
      </div>
      <ModelSettings models={JSON.parse(JSON.stringify(models))} />
    </div>
  );
}
