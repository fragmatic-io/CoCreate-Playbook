"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { SECTION_DEFINITIONS, type SectionType, type NoteStatus } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

type Note = {
  id: string;
  text: string;
  status: NoteStatus;
  tag?: string | null;
  createdAt: string;
  sectionId: string;
};

type Section = {
  id: string;
  type: SectionType;
  orderIndex: number;
  notes: Note[];
};

type Template = {
  id: string;
  name: string;
  category: string;
  body: string;
  isDefaultForCategory: boolean;
  projectId: string | null;
};

type ModelConfig = {
  id: string;
  label: string;
  modelId: string;
  role: string;
  isActive: boolean;
};

type ExtraSuggestion = {
  id: string;
  key: string;
  category: string;
  title: string;
  description: string;
  sourceModelId: string;
  addedManually: boolean;
  selectedByUser: boolean;
};

type Favorite = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  promptRunId?: string | null;
};

type RunResult = {
  runId: string;
  generatedPrompt: string;
  responses: {
    primary: { model: ModelConfig; content: string };
    secondary: { model: ModelConfig; content: string }[];
  };
  extras: ExtraSuggestion[];
  enhancedContent?: string;
  statuses?: {
    modelId: string;
    label: string;
    role: string;
    status: "success" | "error";
    durationMs: number;
    message?: string;
  }[];
  enhanceMeta?: { durationMs: number };
};

const statusColor: Record<NoteStatus, string> = {
  OPEN: "bg-amber-100 text-amber-900",
  DECIDED: "bg-emerald-100 text-emerald-900",
  INFO: "bg-sky-100 text-sky-900",
  OUT_OF_SCOPE: "bg-slate-200 text-slate-900",
};
const statusOptions: NoteStatus[] = ["OPEN", "DECIDED", "INFO", "OUT_OF_SCOPE"];

const extraCategories = [
  "TEST_CASE",
  "EXAMPLE",
  "CONSTRAINT",
  "EXPLANATION",
  "RISK",
  "OTHER",
] as const;

const templateTabs = [
  { key: "PLAN", label: "Plan" },
  { key: "ARCHITECTURE", label: "Architecture" },
  { key: "TESTS", label: "Tests" },
  { key: "CRITIQUE", label: "Critique" },
  { key: "GENERAL", label: "Custom" },
];

export function ProjectCanvas({
  project,
  templates,
  models,
}: {
  project: {
    id: string;
    name: string;
    description: string;
    primaryModelId: string | null;
    sections: Section[];
    favorites?: Favorite[];
  };
  templates: Template[];
  models: ModelConfig[];
}) {
  const templatesList = useMemo(() => templates ?? [], [templates]);
  const router = useRouter();
  const [sections, setSections] = useState<Section[]>(project.sections);
  const [activeTab, setActiveTab] = useState("whiteboard");
  const [promptTab, setPromptTab] = useState("PLAN");
  const [userPrompt, setUserPrompt] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string | undefined>(
    templatesList.find((t) => t.category === promptTab)?.id,
  );
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [outputTab, setOutputTab] = useState<"markdown">("markdown");
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runStatuses, setRunStatuses] = useState<RunResult["statuses"]>([]);
  const [selectedExtras, setSelectedExtras] = useState<Record<string, boolean>>({});
  const [manualSuggestions, setManualSuggestions] = useState<
    { category: string; title: string; description: string }[]
  >([]);
  const [manualForm, setManualForm] = useState({ category: "OTHER", title: "", description: "" });
  const [loadingPrompt, setLoadingPrompt] = useState(false);
  const [runningModels, setRunningModels] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [favorites, setFavorites] = useState<Favorite[]>(project.favorites ?? []);
  const [primaryModelId, setPrimaryModelId] = useState(
    project.primaryModelId ?? models.find((m) => m.role === "PRIMARY")?.id ?? "",
  );
  const [secondaryModelIds, setSecondaryModelIds] = useState<string[]>(
    models.filter((m) => m.role === "SECONDARY" && m.isActive).map((m) => m.id),
  );

  const activeModels = models.filter((m) => m.isActive);

  const templatesForTab = useMemo(
    () => templatesList.filter((template) => template.category === promptTab),
    [templatesList, promptTab],
  );

  const progressCount = useMemo(() => {
    const sectionWithNotes = sections.filter((section) => section.notes.length > 0).length;
    const totalNotes = sections.reduce((sum, section) => sum + section.notes.length, 0);
    return { sectionWithNotes, totalNotes };
  }, [sections]);

  useEffect(() => {
    const firstTemplateForTab = templatesList.find((t) => t.category === promptTab);
    setSelectedTemplate(firstTemplateForTab?.id);
  }, [promptTab, templatesList]);

  const handleAddNote = async (
    sectionId: string,
    payload: { text: string; status: NoteStatus; tag?: string },
  ) => {
    try {
      const res = await fetch(`/api/sections/${sectionId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Could not create note.");
      const data = await res.json();
      const note: Note = data.note;
      setSections((prev) =>
        prev.map((section) =>
          section.id === sectionId ? { ...section, notes: [note, ...section.notes] } : section,
        ),
      );
      toast.success("Note added.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to add note.";
      toast.error(message);
    }
  };

  const handleDeleteNote = async (noteId: string, sectionId: string) => {
    try {
      const res = await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete note.");
      setSections((prev) =>
        prev.map((section) =>
          section.id === sectionId
            ? { ...section, notes: section.notes.filter((n) => n.id !== noteId) }
            : section,
        ),
      );
      toast.success("Note removed.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete note.";
      toast.error(message);
    }
  };

  const handleUpdateNote = async (
    noteId: string,
    sectionId: string,
    payload: { text: string; status: NoteStatus; tag?: string },
  ) => {
    try {
      const res = await fetch(`/api/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Could not update note.");
      const data = await res.json();
      const updated: Note = data.note;
      setSections((prev) =>
        prev.map((section) =>
          section.id === sectionId
            ? {
                ...section,
                notes: section.notes.map((note) => (note.id === noteId ? updated : note)),
              }
            : section,
        ),
      );
      toast.success("Note updated.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update note.";
      toast.error(message);
    }
  };

  const handleGeneratePrompt = async () => {
    if (!selectedTemplate) {
      toast.error("Select a template first.");
      return;
    }
    setLoadingPrompt(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/generate-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: selectedTemplate, category: promptTab, userPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to generate prompt.");
      setGeneratedPrompt(data.generatedPrompt);
      setOutputTab("markdown");
      toast.success("Prompt ready.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate prompt.";
      toast.error(message);
    } finally {
      setLoadingPrompt(false);
    }
  };

  const handleRunModels = async () => {
    if (!generatedPrompt || !primaryModelId) {
      toast.error("Generate a prompt and choose a primary model.");
      return;
    }
    // Show pending statuses while requests are in-flight.
    const pendingStatuses: RunResult["statuses"] = [
      { modelId: primaryModelId, label: "Primary", role: "PRIMARY", status: "success", durationMs: 0 },
      ...secondaryModelIds.map((id) => ({
        modelId: id,
        label: "Secondary",
        role: "SECONDARY",
        status: "success",
        durationMs: 0,
      })),
    ];
    setRunStatuses(pendingStatuses);

    setRunningModels(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/runs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selectedTemplate,
          category: promptTab,
          userPrompt,
          generatedPrompt,
          primaryModelId,
          secondaryModelIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Model run failed.");
      const run: RunResult = {
        runId: data.runId,
        generatedPrompt: data.generatedPrompt,
        responses: data.responses,
        extras: data.extras ?? [],
        statuses: data.statuses ?? [],
      };
      setRunStatuses(data.statuses ?? []);
      setRunResult(run);
      setSelectedExtras(
        (data.extras ?? []).reduce(
          (acc: Record<string, boolean>, extra: ExtraSuggestion) => ({ ...acc, [extra.id]: true }),
          {},
        ),
      );
      setActiveTab("responses");
      toast.success("Models responded.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to run models.";
      setRunStatuses([{ modelId: "run", label: "Run", role: "PRIMARY", status: "error", durationMs: 0, message }]);
      toast.error(message);
    } finally {
      setRunningModels(false);
    }
  };

  const handleEnhance = async () => {
    if (!runResult) return;
    setEnhancing(true);
    try {
      const selectedIds = Object.entries(selectedExtras)
        .filter(([, checked]) => checked)
        .map(([id]) => id);
      const res = await fetch(`/api/runs/${runResult.runId}/enhance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedExtraIds: selectedIds,
          manualItems: manualSuggestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Enhancement failed.");
      setRunResult((prev) =>
        prev
          ? {
              ...prev,
              enhancedContent: data.enhancedContent,
              enhanceMeta: { durationMs: data.durationMs },
            }
          : prev,
      );
      setActiveTab("enhanced");
      toast.success("Enhanced answer ready.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to enhance answer.";
      toast.error(message);
    } finally {
      setEnhancing(false);
    }
  };

  const savePrimary = async () => {
    if (!primaryModelId) {
      toast.error("Select a primary model first.");
      return;
    }
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryModelId }),
      });
      if (!res.ok) throw new Error("Could not update project.");
      toast.success("Primary model updated for this project.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save primary model.";
      toast.error(message);
    }
  };

  const toggleSecondary = (id: string) => {
    setSecondaryModelIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const secondaryModels = activeModels.filter((model) => model.role === "SECONDARY");
  const primaryModels = activeModels.filter((model) => model.role === "PRIMARY");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <p className="text-muted-foreground">{project.description}</p>
        </div>
        <Button variant="outline" onClick={() => router.refresh()}>
          Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="whiteboard">Whiteboard</TabsTrigger>
          <TabsTrigger value="summary">Summary &amp; Prompts</TabsTrigger>
          <TabsTrigger value="responses">Model Responses</TabsTrigger>
          <TabsTrigger value="extras">Extra Suggestions</TabsTrigger>
          <TabsTrigger value="enhanced">Enhanced Output</TabsTrigger>
          <TabsTrigger value="settings">Project Settings</TabsTrigger>
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
        </TabsList>
        <TabsContent value="whiteboard">
          <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
            <div className="space-y-4">
              {SECTION_DEFINITIONS.map((definition) => {
                const section = sections.find((s) => s.type === definition.type);
                if (!section) return null;
                return (
                  <Card key={section.id}>
                    <CardHeader className="pb-2">
                      <CardTitle>{definition.title}</CardTitle>
                      <CardDescription>{definition.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2">
                        {section.notes.map((note) => (
                          <div
                            key={note.id}
                            className="flex items-start justify-between rounded-md border px-3 py-2"
                          >
                            <div className="space-y-1 pr-3">
                              <Badge className={cn("text-xs", statusColor[note.status])}>
                                {note.status}
                              </Badge>
                              <p className="text-sm">{note.text}</p>
                              {note.tag ? (
                                <span className="text-xs text-muted-foreground">#{note.tag}</span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <EditNoteDialog
                                note={note}
                                onSubmit={(payload) => handleUpdateNote(note.id, section.id, payload)}
                              />
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteNote(note.id, section.id)}
                              >
                                🗑
                              </Button>
                            </div>
                          </div>
                        ))}
                        {section.notes.length === 0 && (
                          <p className="text-sm text-muted-foreground">No notes yet.</p>
                        )}
                      </div>
                      <AddNoteDialog sectionId={section.id} onSubmit={handleAddNote} />
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Playbook Progress</CardTitle>
                <CardDescription>Quick completion view.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  {sections.map((section) => {
                    const meta = SECTION_DEFINITIONS.find((item) => item.type === section.type);
                    return (
                      <div
                        key={section.id}
                        className="flex items-center justify-between rounded-md border px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">{meta?.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {section.notes.length} note(s)
                          </p>
                        </div>
                        <Checkbox checked={section.notes.length > 0} />
                      </div>
                    );
                  })}
                </div>
                <div className="rounded-md bg-muted px-3 py-2 text-sm">
                  {progressCount.totalNotes} notes across {progressCount.sectionWithNotes}/
                  {SECTION_DEFINITIONS.length} sections
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="summary">
          <div className="grid gap-4 lg:grid-cols-[1.4fr,1fr]">
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>LLM Prompt Generator</CardTitle>
                  <CardDescription>Choose a template and combine it with the canvas.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Tabs value={promptTab} onValueChange={(value) => setPromptTab(value)}>
                    <TabsList>
                      {templateTabs.map((tab) => (
                        <TabsTrigger key={tab.key} value={tab.key}>
                          {tab.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                  <div className="space-y-2">
                    <Label>Template</Label>
                    <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent>
                        {templatesForTab.map((template) => (
                          <SelectItem key={template.id} value={template.id}>
                            {template.name} {template.projectId ? "(project)" : "(global)"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {templatesForTab.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        No templates for this category yet.
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Additional instructions / user prompt</Label>
                    <Textarea
                      rows={4}
                      value={userPrompt}
                      onChange={(e) => setUserPrompt(e.target.value)}
                    />
                  </div>
                  <Button onClick={handleGeneratePrompt} disabled={loadingPrompt || !selectedTemplate}>
                    {loadingPrompt && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {loadingPrompt ? "Generating..." : "Generate Prompt"}
                  </Button>
                  {generatedPrompt && (
                    <Tabs value={outputTab} onValueChange={(value) => setOutputTab(value as "markdown")}>
                      <TabsList className="mt-2">
                        <TabsTrigger value="markdown">Markdown</TabsTrigger>
                      </TabsList>
                      <TabsContent value="markdown" className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label>Prompt (Markdown)</Label>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(generatedPrompt);
                              toast.success("Markdown prompt copied");
                            }}
                          >
                            Copy
                          </Button>
                        </div>
                        <Textarea readOnly rows={10} value={generatedPrompt} />
                      </TabsContent>
                    </Tabs>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Run on Models</CardTitle>
                  <CardDescription>Pick the agents for this run.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Primary agent</Label>
                    <RadioGroup value={primaryModelId} onValueChange={setPrimaryModelId}>
                      {primaryModels.map((model) => (
                        <div key={model.id} className="flex items-center space-x-2">
                          <RadioGroupItem value={model.id} id={model.id} />
                          <Label htmlFor={model.id}>{model.label}</Label>
                        </div>
                      ))}
                      {primaryModels.length === 0 && (
                        <p className="text-xs text-muted-foreground">No active primary configured.</p>
                      )}
                    </RadioGroup>
                  </div>
                  <div className="space-y-2">
                    <Label>Secondary agents</Label>
                    <div className="space-y-2">
                      {secondaryModels.map((model) => (
                        <div key={model.id} className="flex items-center space-x-2">
                          <Checkbox
                            checked={secondaryModelIds.includes(model.id)}
                            onCheckedChange={() => toggleSecondary(model.id)}
                          />
                          <span>{model.label}</span>
                        </div>
                      ))}
                      {secondaryModels.length === 0 && (
                        <p className="text-xs text-muted-foreground">No secondary models configured.</p>
                      )}
                    </div>
                  </div>
                  <Button onClick={handleRunModels} disabled={runningModels || !generatedPrompt}>
                    {runningModels && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {runningModels ? "Running..." : "Run on models"}
                  </Button>
                  <div className="rounded-md border p-3">
                    <div className="mb-2 text-sm font-semibold">LLM call status</div>
                    <div className="space-y-2">
                      {(runStatuses ?? []).length > 0 ? (
                        runStatuses.map((st, idx) => (
                          <div
                            key={`${st.modelId}-${st.role}-${idx}`}
                            className={cn(
                              "flex items-center justify-between rounded border px-2 py-1 text-sm",
                              st.status === "error" ? "border-red-300 bg-red-50" : "border-emerald-200 bg-emerald-50",
                            )}
                          >
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {st.label} ({st.role})
                              </span>
                              <span className="text-xs text-muted-foreground">{st.durationMs} ms</span>
                            </div>
                            <div className="text-xs text-red-700">{st.message}</div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground">Run models to see per-model status.</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Playbook Progress</CardTitle>
                  <CardDescription>Quick completion view.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2">
                    {sections.map((section) => {
                      const meta = SECTION_DEFINITIONS.find((item) => item.type === section.type);
                      return (
                        <div
                          key={section.id}
                          className="flex items-center justify-between rounded-md border px-3 py-2"
                        >
                          <div>
                            <p className="text-sm font-medium">{meta?.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {section.notes.length} note(s)
                            </p>
                          </div>
                          <Checkbox checked={section.notes.length > 0} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-md bg-muted px-3 py-2 text-sm">
                    {progressCount.totalNotes} notes across {progressCount.sectionWithNotes}/
                    {SECTION_DEFINITIONS.length} sections
                  </div>
                  {runResult && (
                    <div className="rounded-md border px-3 py-2 text-sm">
                      Last run: prompt length {runResult.generatedPrompt.length} chars · Models{" "}
                      {1 + runResult.responses.secondary.length}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="responses">
          <Card>
            <CardHeader>
              <CardTitle>Model responses</CardTitle>
              <CardDescription>Full-width tabs per model for the latest run.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-md border p-3">
                <div className="mb-2 text-sm font-semibold">LLM call status</div>
                {runStatuses && runStatuses.length > 0 ? (
                  <div className="space-y-2">
                    {runStatuses.map((st, idx) => (
                      <div
                        key={`${st.modelId}-${st.role}-${idx}`}
                        className={cn(
                          "flex items-center justify-between rounded border px-2 py-1 text-sm",
                          st.status === "error" ? "border-red-300 bg-red-50" : "border-emerald-200 bg-emerald-50",
                        )}
                      >
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {st.label} ({st.role})
                          </span>
                          <span className="text-xs text-muted-foreground">{st.durationMs} ms</span>
                        </div>
                        <div className="text-xs text-red-700">{st.message}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Run models to view status timeline.</p>
                )}
              </div>
              {runResult ? (
                <Tabs defaultValue="primary" className="w-full">
                  <TabsList className="mb-2 flex flex-wrap">
                    <TabsTrigger value="primary">Primary · {runResult.responses.primary.model.label}</TabsTrigger>
                    {runResult.responses.secondary.map((resp) => (
                      <TabsTrigger key={resp.model.id} value={resp.model.id}>
                        Secondary · {resp.model.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                  <TabsContent value="primary">
                    <ResponseCard
                      title={`Primary · ${runResult.responses.primary.model.label}`}
                      content={runResult.responses.primary.content}
                      highlight
                    />
                  </TabsContent>
                  {runResult.responses.secondary.map((resp) => (
                    <TabsContent key={resp.model.id} value={resp.model.id}>
                      <ResponseCard title={`Secondary · ${resp.model.label}`} content={resp.content} />
                    </TabsContent>
                  ))}
                </Tabs>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Run a prompt first to view responses.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="extras">
          <Card>
            <CardHeader>
              <CardTitle>Extra suggestions</CardTitle>
              <CardDescription>Select items to feed into the enhancement pass.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {runResult ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead />
                        <TableHead>Title</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Source</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {runResult.extras.map((extra) => {
                        const sourceModel = models.find((m) => m.id === extra.sourceModelId);
                        return (
                          <TableRow key={extra.id}>
                            <TableCell className="w-8">
                              <Checkbox
                                checked={selectedExtras[extra.id] ?? false}
                                onCheckedChange={(checked) =>
                                  setSelectedExtras((prev) => ({ ...prev, [extra.id]: !!checked }))
                                }
                              />
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{extra.title}</div>
                              <div className="text-xs text-muted-foreground">{extra.description}</div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{extra.category}</Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {sourceModel?.label ?? "Secondary"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {runResult.extras.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="text-sm text-muted-foreground">
                            No extra suggestions returned.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>

                  <div className="space-y-2 rounded-md border p-3">
                    <h4 className="text-sm font-semibold">Add custom suggestion</h4>
                    <div className="grid gap-2 md:grid-cols-3">
                      <Select
                        value={manualForm.category}
                        onValueChange={(value) => setManualForm((prev) => ({ ...prev, category: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {extraCategories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        placeholder="Title"
                        value={manualForm.title}
                        onChange={(e) => setManualForm((prev) => ({ ...prev, title: e.target.value }))}
                      />
                      <Input
                        placeholder="Short description"
                        value={manualForm.description}
                        onChange={(e) => setManualForm((prev) => ({ ...prev, description: e.target.value }))}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (!manualForm.title || !manualForm.description) {
                          toast.error("Fill in title and description");
                          return;
                        }
                        setManualSuggestions((prev) => [...prev, manualForm]);
                        setManualForm({ category: "OTHER", title: "", description: "" });
                      }}
                    >
                      Add
                    </Button>
                    {manualSuggestions.length > 0 && (
                      <div className="space-y-1">
                        {manualSuggestions.map((item, idx) => (
                          <div key={idx} className="rounded-md border px-3 py-2 text-sm">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary">{item.category}</Badge>
                                <span className="font-medium">{item.title}</span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setManualSuggestions((prev) => prev.filter((_, i) => i !== idx))}
                              >
                                Remove
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground">{item.description}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Button onClick={handleEnhance} disabled={enhancing}>
                    {enhancing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {enhancing ? "Enhancing..." : "Enhance answer"}
                  </Button>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Run models first to view suggestions.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="enhanced">
          <Card>
            <CardHeader>
              <CardTitle>Enhanced answer</CardTitle>
              <CardDescription>Includes selected extras and manual additions.</CardDescription>
            </CardHeader>
            <CardContent>
              {runResult?.enhancedContent ? (
                <div className="space-y-4">
                  <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                    {runResult.enhancedContent}
                  </pre>
                  <SaveFavoriteDialog
                    defaultTitle={`Enhanced - ${new Date().toLocaleString()}`}
                    content={runResult.enhancedContent}
                    projectId={project.id}
                    promptRunId={runResult.runId}
                    onSaved={(favorite) => setFavorites((prev) => [favorite, ...prev])}
                  />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Select extras and click “Enhance answer” in the Extras tab.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <div className="grid gap-4 lg:grid-cols-[1fr,1fr]">
            <Card>
              <CardHeader>
                <CardTitle>Project metadata</CardTitle>
                <CardDescription>Adjust description or primary model.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label>Name</Label>
                  <Input value={project.name} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Description</Label>
                  <Textarea value={project.description} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Primary model</Label>
                  <RadioGroup value={primaryModelId} onValueChange={setPrimaryModelId}>
                    {primaryModels.map((model) => (
                      <div key={model.id} className="flex items-center gap-2">
                        <RadioGroupItem value={model.id} id={`${model.id}-settings`} />
                        <Label htmlFor={`${model.id}-settings`}>{model.label}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
                <Button onClick={savePrimary} disabled={!primaryModelId}>
                  Save primary model
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Run summary</CardTitle>
                <CardDescription>Latest run snapshot.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                {runResult ? (
                  <>
                    <div>Prompt length: {runResult.generatedPrompt.length} chars</div>
                    <div>Models used: {1 + runResult.responses.secondary.length}</div>
                    <div>Extras returned: {runResult.extras.length}</div>
                  </>
                ) : (
                  <div>No runs yet.</div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="favorites">
          <Card>
            <CardHeader>
              <CardTitle>Favorite enhanced outputs</CardTitle>
              <CardDescription>Saved copies with timestamps.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {favorites.length === 0 && (
                <p className="text-sm text-muted-foreground">No favorites yet.</p>
              )}
              {favorites.map((fav) => (
                <div key={fav.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">{fav.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(fav.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <pre className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{fav.content}</pre>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AddNoteDialog({
  sectionId,
  onSubmit,
}: {
  sectionId: string;
  onSubmit: (sectionId: string, payload: { text: string; status: NoteStatus; tag?: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<NoteStatus>("OPEN");
  const [tag, setTag] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setSubmitting(true);
    await onSubmit(sectionId, { text, status, tag });
    setSubmitting(false);
    setOpen(false);
    setText("");
    setTag("");
    setStatus("OPEN");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Add note
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a note</DialogTitle>
          <DialogDescription>Drop quick context for this section.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Status</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as NoteStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Note</Label>
            <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Tag (optional)</Label>
            <Input value={tag} onChange={(e) => setTag(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={submitting || !text}>
            {submitting ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ResponseCard({ title, content, highlight }: { title: string; content: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-md border p-4", highlight && "border-primary bg-primary/5")}>
      <div className="mb-2 text-sm font-semibold">{title}</div>
      <pre className="whitespace-pre-wrap text-sm leading-relaxed">{content}</pre>
    </div>
  );
}

function EditNoteDialog({
  note,
  onSubmit,
}: {
  note: Note;
  onSubmit: (payload: { text: string; status: NoteStatus; tag?: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(note.text);
  const [status, setStatus] = useState<NoteStatus>(note.status);
  const [tag, setTag] = useState(note.tag ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    await onSubmit({ text, status, tag });
    setSaving(false);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          ✏️
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit note</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Status</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as NoteStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Note</Label>
            <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Tag (optional)</Label>
            <Input value={tag} onChange={(e) => setTag(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving || !text}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SaveFavoriteDialog({
  defaultTitle,
  content,
  projectId,
  promptRunId,
  onSaved,
}: {
  defaultTitle: string;
  content: string;
  projectId: string;
  promptRunId?: string;
  onSaved: (favorite: Favorite) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(defaultTitle);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/favorites`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, promptRunId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save favorite");
      onSaved(data.favorite);
      setOpen(false);
      toast.success("Saved to favorites");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save favorite";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          Save as favorite
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save enhanced output</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving || !title}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
