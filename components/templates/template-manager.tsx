"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

type Template = {
  id: string;
  name: string;
  category: string;
  body: string;
  isDefaultForCategory: boolean;
  projectId: string | null;
  project?: { id: string; name: string } | null;
};

type Project = { id: string; name: string };

export function TemplateManager({ templates: initialTemplates, projects }: { templates: Template[]; projects: Project[] }) {
  const [templates, setTemplates] = useState<Template[]>(initialTemplates);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "PLAN",
    body: "",
    projectId: "global",
    isDefaultForCategory: false,
  });

  const openForEdit = (template?: Template) => {
    if (template) {
      setEditing(template);
      setForm({
        name: template.name,
        category: template.category,
        body: template.body,
        projectId: template.projectId ?? "global",
        isDefaultForCategory: template.isDefaultForCategory,
      });
    } else {
      setEditing(null);
      setForm({
        name: "",
        category: "PLAN",
        body: "",
        projectId: "global",
        isDefaultForCategory: false,
      });
    }
    setDialogOpen(true);
  };

  const saveTemplate = async () => {
    try {
      const payload = {
        name: form.name,
        category: form.category,
        body: form.body,
        projectId: form.projectId === "global" ? null : form.projectId,
        isDefaultForCategory: form.isDefaultForCategory,
      };
      if (editing) {
        const res = await fetch(`/api/templates/${editing.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Update failed");
        setTemplates((prev) => prev.map((tpl) => (tpl.id === editing.id ? data.template : tpl)));
        toast.success("Template updated.");
      } else {
        const res = await fetch("/api/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Create failed");
        setTemplates((prev) => [...prev, data.template]);
        toast.success("Template created.");
      }
      setDialogOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Template save failed";
      toast.error(message);
    }
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm("Delete this template?")) return;
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setTemplates((prev) => prev.filter((tpl) => tpl.id !== id));
      toast.success("Deleted");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not delete template";
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Templates</CardTitle>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={() => openForEdit(undefined)}>
              New template
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit template" : "New template"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(value) => setForm((prev) => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PLAN">Plan</SelectItem>
                      <SelectItem value="ARCHITECTURE">Architecture</SelectItem>
                      <SelectItem value="TESTS">Tests</SelectItem>
                      <SelectItem value="CRITIQUE">Critique</SelectItem>
                      <SelectItem value="GENERAL">General</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Scope</Label>
                  <Select
                    value={form.projectId}
                    onValueChange={(value) => setForm((prev) => ({ ...prev, projectId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="global">Global</SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Template body</Label>
                <Textarea
                  rows={6}
                  value={form.body}
                  onChange={(e) => setForm((prev) => ({ ...prev, body: e.target.value }))}
                  placeholder="Use placeholders like {{problem}} or {{user_prompt}}"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={form.isDefaultForCategory}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({ ...prev, isDefaultForCategory: Boolean(checked) }))
                  }
                />
                <Label>Set as default for this category</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveTemplate}>{editing ? "Update" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Scope</TableHead>
              <TableHead>Default</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {templates.map((template) => (
              <TableRow key={template.id}>
                <TableCell>
                  <div className="font-semibold">{template.name}</div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{template.category}</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {template.project ? template.project.name : "Global"}
                </TableCell>
                <TableCell>{template.isDefaultForCategory ? "Yes" : "No"}</TableCell>
                <TableCell className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => openForEdit(template)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditing(null);
                      setForm({
                        name: `${template.name} copy`,
                        category: template.category,
                        body: template.body,
                        projectId: template.projectId ?? "global",
                        isDefaultForCategory: false,
                      });
                      setDialogOpen(true);
                    }}
                  >
                    Duplicate
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => deleteTemplate(template.id)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {templates.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground">
                  No templates yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
