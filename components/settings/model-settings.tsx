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
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

type ModelConfig = {
  id: string;
  label: string;
  modelId: string;
  role: string;
  isActive: boolean;
};

export function ModelSettings({ models: initialModels }: { models: ModelConfig[] }) {
  const [models, setModels] = useState<ModelConfig[]>(initialModels);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ label: "", modelId: "", role: "SECONDARY", isActive: true });

  const saveModel = async () => {
    try {
      const res = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      await refreshModels();
      setDialogOpen(false);
      setForm({ label: "", modelId: "", role: "SECONDARY", isActive: true });
      toast.success("Model created.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save model";
      toast.error(message);
    }
  };

  const refreshModels = async () => {
    const response = await fetch("/api/models");
    if (!response.ok) return;
    const data = await response.json();
    setModels(data.models);
  };

  const updateModel = async (id: string, payload: Partial<ModelConfig>) => {
    const res = await fetch(`/api/models/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Update failed");
    await refreshModels();
  };

  const toggleActive = async (model: ModelConfig) => {
    try {
      await updateModel(model.id, { ...model, isActive: !model.isActive });
      toast.success("Updated");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Update failed";
      toast.error(message);
    }
  };

  const changeRole = async (model: ModelConfig, role: string) => {
    try {
      await updateModel(model.id, { ...model, role });
      toast.success("Role updated");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not update role";
      toast.error(message);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Models</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">Add model</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New model</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Label</Label>
                <Input value={form.label} onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label>Model ID (OpenRouter)</Label>
                <Input
                  value={form.modelId}
                  onChange={(e) => setForm((prev) => ({ ...prev, modelId: e.target.value }))}
                  placeholder="openai/o4-mini"
                />
              </div>
              <div className="space-y-1">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(value) => setForm((prev) => ({ ...prev, role: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PRIMARY">Primary</SelectItem>
                    <SelectItem value="SECONDARY">Secondary</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm((prev) => ({ ...prev, isActive: !!checked }))}
                />
                <Label>Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveModel}>Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Model ID</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Test</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {models.map((model) => (
              <TableRow key={model.id}>
                <TableCell>
                  <div className="font-semibold">{model.label}</div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{model.modelId}</TableCell>
                <TableCell>
                  <Select value={model.role} onValueChange={(value) => changeRole(model, value)}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PRIMARY">Primary</SelectItem>
                      <SelectItem value="SECONDARY">Secondary</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch checked={model.isActive} onCheckedChange={() => toggleActive(model)} />
                    <Badge variant="secondary">{model.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <TestModelDialog model={model} />
                </TableCell>
              </TableRow>
            ))}
            {models.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  No models configured yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function TestModelDialog({ model }: { model: ModelConfig }) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("Say hello from the Playbook Canvas tester.");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const runTest = async () => {
    setLoading(true);
    setErrorMessage("");
    setResponse("");
    try {
      const res = await fetch("/api/models/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelId: model.modelId, prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Test failed");
      setResponse(data.content ?? "");
      toast.success("Model responded.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to test model";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Test
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Test model connection</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground">
            Model: <span className="font-medium">{model.label}</span> ({model.modelId})
          </div>
          <div className="space-y-1">
            <Label>Prompt</Label>
            <Textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </div>
          <Button onClick={runTest} disabled={loading || !prompt.trim()}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Testing..." : "Send test"}
          </Button>
          {response && (
            <div className="rounded-md border p-2 text-sm">
              <div className="mb-1 font-semibold">Response</div>
              <pre className="whitespace-pre-wrap">{response}</pre>
            </div>
          )}
          {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
