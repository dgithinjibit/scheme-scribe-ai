import { useEffect, useMemo, useState } from "react";
import { BookOpen, Download, FileDown, FileText, Loader2, Pencil, Search, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { SchemeRow } from "@/data/curriculum/types";
import { columnHeaders, kiswahiliSubjects } from "@/data/curriculum";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { createTextElement } from "@/utils/safePrint";
import { RESOURCE_ATTRIBUTION } from "@/utils/resourceLicense";
import { exportSchemeToDocx } from "@/utils/exportDocx";
import { matchesSavedSchemeIdentity, parseSchemeRows, type SavedResourceRecord } from "@/utils/schemeResources";

type ResourceKind = "scheme" | "lesson_plan";
type SchemeTextField = Exclude<keyof SchemeRow, "week" | "lesson">;

const schemeFields: { key: SchemeTextField; label: string }[] = [
  { key: "strand", label: "Strand" },
  { key: "subStrand", label: "Sub-strand" },
  { key: "specificLearningOutcome", label: "Lesson Learning Outcomes" },
  { key: "learningExperiences", label: "Lesson Learning Experiences" },
  { key: "keyInquiryQuestion", label: "Key Inquiry Question" },
  { key: "learningResources", label: "Learning Resources" },
  { key: "assessmentMethods", label: "Assessment Methods" },
  { key: "reflection", label: "Reflection" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function getPlanSection(content: Record<string, unknown>, key: string) {
  const section = content[key];
  if (!isRecord(section)) return { duration: "", activities: [] as string[] };
  return { duration: readText(section.duration), activities: readTextList(section.activities) };
}

interface SavedResourcesTabProps {
  resources: SavedResourceRecord[];
  kind: ResourceKind;
  onResourceUpdated: (resource: SavedResourceRecord) => void;
}

export function SavedResourcesTab({ resources, kind, onResourceUpdated }: SavedResourcesTabProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedResource, setSelectedResource] = useState<SavedResourceRecord | null>(null);
  const filteredResources = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return resources
      .filter((resource) => resource.resource_type === kind)
      .filter((resource) => {
        if (!normalizedQuery) return true;
        return [resource.grade, resource.subject, resource.term, resource.strand]
          .some((value) => value?.toLowerCase().includes(normalizedQuery));
      });
  }, [kind, query, resources]);

  const isScheme = kind === "scheme";
  const title = isScheme ? "Schemes of Work" : "Lesson Plans";

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {filteredResources.length} saved {isScheme ? "scheme" : "lesson plan"}{filteredResources.length === 1 ? "" : "s"}
          </p>
        </div>
        {resources.some((resource) => resource.resource_type === kind) && (
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search grade, subject, or term"
              aria-label={`Search saved ${title.toLowerCase()}`}
              className="pl-9"
            />
          </div>
        )}
      </div>

      {filteredResources.length === 0 ? (
        <div className="border-y py-12 text-center">
          <BookOpen className="mx-auto mb-4 h-8 w-8 text-muted-foreground" />
          <h3 className="font-semibold">{query ? "No matching resources" : `No saved ${isScheme ? "schemes" : "lesson plans"} yet`}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {query ? "Try a different search." : `New ${isScheme ? "schemes" : "lesson plans"} will be saved here automatically.`}
          </p>
          {!query && (
            <Button className="mt-5 gap-2" onClick={() => navigate("/")}>
              <Sparkles className="h-4 w-4" /> Create a {isScheme ? "scheme" : "lesson plan"}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredResources.map((resource) => {
            const rows = isScheme ? parseSchemeRows(resource.content) : null;
            const planContent = isRecord(resource.content) ? resource.content : {};
            const planTitle = readText(planContent.title);
            return (
              <Card key={resource.id} className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase text-muted-foreground">{resource.grade}</p>
                    <h3 className="mt-1 break-words text-lg font-semibold">
                      {isScheme ? resource.subject : planTitle || `${resource.subject} lesson`}
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {resource.subject}{resource.term ? ` · ${resource.term}` : ""}
                      {resource.strand && resource.strand !== "Weekly Plan" ? ` · ${resource.strand}` : ""}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0">
                    {isScheme ? `${rows?.length ?? 0} lessons` : "Lesson plan"}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <p className="text-xs text-muted-foreground">
                    Saved {new Date(resource.created_at).toLocaleDateString()}
                  </p>
                  <Button size="sm" variant="outline" className="gap-2" onClick={() => setSelectedResource(resource)}>
                    {isScheme ? <Pencil className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                    {isScheme ? "Open and edit" : "Open"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">{RESOURCE_ATTRIBUTION}</p>
              </Card>
            );
          })}
        </div>
      )}

      <SavedResourceDialog
        resource={selectedResource}
        open={selectedResource !== null}
        onOpenChange={(open) => { if (!open) setSelectedResource(null); }}
        onSaved={(resource) => {
          onResourceUpdated(resource);
          setSelectedResource(resource);
        }}
      />
    </section>
  );
}

interface SavedResourceDialogProps {
  resource: SavedResourceRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (resource: SavedResourceRecord) => void;
}

function SavedResourceDialog({ resource, open, onOpenChange, onSaved }: SavedResourceDialogProps) {
  const [rows, setRows] = useState<SchemeRow[]>([]);
  const [saving, setSaving] = useState(false);
  const originalRows = useMemo(() => parseSchemeRows(resource?.content), [resource]);
  const isScheme = resource?.resource_type === "scheme";
  const planContent = resource && isRecord(resource.content) ? resource.content : {};

  useEffect(() => {
    if (open && isScheme) setRows(originalRows ?? []);
  }, [isScheme, open, originalRows]);

  const updateText = (index: number, field: SchemeTextField, value: string) => {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row));
  };

  const updateNumber = (index: number, field: "week" | "lesson", value: string) => {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 1) return;
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: numericValue } : row));
  };

  const handleSave = async () => {
    if (!resource || !isScheme) return;
    setSaving(true);
    const { error } = await supabase
      .from("generated_resources" as any)
      .update({ content: rows as any })
      .eq("id", resource.id)
      .eq("user_id", resource.user_id);
    setSaving(false);
    if (error) {
      toast.error("Could not save your changes. Please try again.");
      return;
    }
    onSaved({ ...resource, content: rows });
    toast.success("Scheme changes saved.");
  };

  const printResource = () => {
    if (!resource) return;
    const printArea = document.getElementById("saved-resource-print-area");
    if (!printArea) return;

    const wrapper = document.createElement("article");
    wrapper.style.fontFamily = "serif";
    const heading = createTextElement("h1", isScheme ? "Scheme of Work" : readText(planContent.title) || "Lesson Plan");
    heading.style.textAlign = "center";
    wrapper.append(heading);
    const details = createTextElement("p", `${resource.grade} — ${resource.subject}${resource.term ? ` — ${resource.term}` : ""}`);
    details.style.textAlign = "center";
    wrapper.append(details);
    const attribution = createTextElement("p", RESOURCE_ATTRIBUTION);
    attribution.style.textAlign = "center";
    attribution.style.fontSize = "12px";
    wrapper.append(attribution);

    if (isScheme) {
      const schemeRows = rows;
      const headers = kiswahiliSubjects.includes(resource.subject) ? columnHeaders.sw : columnHeaders.en;
      const table = document.createElement("table");
      table.style.width = "100%";
      table.style.borderCollapse = "collapse";
      const head = document.createElement("thead");
      const headRow = document.createElement("tr");
      headers.forEach((value) => {
        const cell = createTextElement("th", value);
        cell.style.border = "1px solid #999";
        cell.style.padding = "5px";
        headRow.append(cell);
      });
      head.append(headRow);
      table.append(head);
      const body = document.createElement("tbody");
      schemeRows.forEach((row) => {
        const tableRow = document.createElement("tr");
        [row.week, row.lesson, row.strand, row.subStrand, row.specificLearningOutcome, row.learningExperiences, row.keyInquiryQuestion, row.learningResources, row.assessmentMethods, row.reflection].forEach((value) => {
          const cell = createTextElement("td", String(value ?? ""));
          cell.style.border = "1px solid #999";
          cell.style.padding = "5px";
          cell.style.whiteSpace = "pre-wrap";
          tableRow.append(cell);
        });
        body.append(tableRow);
      });
      table.append(body);
      wrapper.append(table);
    } else {
      const appendList = (label: string, values: string[]) => {
        wrapper.append(createTextElement("h2", label));
        const list = document.createElement("ul");
        values.forEach((value) => list.append(createTextElement("li", value)));
        wrapper.append(list);
      };
      wrapper.append(createTextElement("p", `Strand: ${readText(planContent.strand)} · Sub-strand: ${readText(planContent.subStrand)}`));
      wrapper.append(createTextElement("p", `Key Inquiry Question: ${readText(planContent.keyInquiryQuestion)}`));
      appendList("Learning Objectives", readTextList(planContent.objectives));
      for (const [key, label] of [["introduction", "Introduction"], ["development", "Lesson Development"], ["conclusion", "Conclusion"]] as const) {
        const section = getPlanSection(planContent, key);
        appendList(`${label}${section.duration ? ` (${section.duration})` : ""}`, section.activities);
      }
      appendList("Assessment", readTextList(planContent.assessment));
      const differentiation = isRecord(planContent.differentiation) ? planContent.differentiation : {};
      wrapper.append(createTextElement("h2", "Differentiation"));
      wrapper.append(createTextElement("p", `Advanced learners: ${readText(differentiation.advanced)}`));
      wrapper.append(createTextElement("p", `Learners needing support: ${readText(differentiation.struggling)}`));
      appendList("Resources", readTextList(planContent.resources));
      wrapper.append(createTextElement("h2", "Teacher Reflection"));
      wrapper.append(createTextElement("p", readText(planContent.teacherReflection)));
    }

    printArea.replaceChildren(wrapper);
    window.print();
  };

  const exportWord = async () => {
    if (!resource || !isScheme) return;
    try {
      await exportSchemeToDocx(rows, resource.grade, resource.subject, resource.term || resource.strand || "Scheme");
    } catch {
      toast.error("Could not export this scheme as a Word document.");
    }
  };

  return (
    <>
      <div id="saved-resource-print-area" className="hidden print:block" />
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[92vh] max-w-5xl flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>{isScheme ? "Edit Scheme of Work" : "Saved Lesson Plan"}</DialogTitle>
          </DialogHeader>
          {resource && (
            <div className="min-h-0 flex-1">
              <ScrollArea className="h-full max-h-[70vh] pr-3">
                {isScheme ? (
                  originalRows ? (
                    <div className="space-y-3 pb-3">
                      <p className="text-sm text-muted-foreground">
                        {resource.grade} · {resource.subject}{resource.term ? ` · ${resource.term}` : ""} · {rows.length} lessons
                      </p>
                      {rows.map((row, index) => (
                        <Card key={`${row.week}-${row.lesson}-${index}`} className="p-3 sm:p-4">
                          <details>
                            <summary className="cursor-pointer list-none font-medium">
                              Week {row.week} · Lesson {row.lesson} — {row.strand || "Lesson details"}
                            </summary>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              <label className="space-y-1 text-sm font-medium">
                                Week
                                <Input type="number" min="1" value={row.week} onChange={(event) => updateNumber(index, "week", event.target.value)} />
                              </label>
                              <label className="space-y-1 text-sm font-medium">
                                Lesson
                                <Input type="number" min="1" value={row.lesson} onChange={(event) => updateNumber(index, "lesson", event.target.value)} />
                              </label>
                              {schemeFields.map(({ key, label }) => (
                                <label key={key} className="space-y-1 text-sm font-medium sm:col-span-2">
                                  {label}
                                  <Textarea value={row[key]} onChange={(event) => updateText(index, key, event.target.value)} rows={key === "specificLearningOutcome" || key === "learningExperiences" ? 4 : 2} />
                                </label>
                              ))}
                            </div>
                          </details>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="py-8 text-sm text-destructive">This saved scheme could not be opened because its lesson data is incomplete.</p>
                  )
                ) : (
                  <div className="space-y-5 pb-3">
                    <div>
                      <h2 className="font-serif text-xl font-semibold">{readText(planContent.title) || "Lesson Plan"}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{resource.grade} · {resource.subject} · {readText(planContent.duration)}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {["strand", "subStrand", "keyInquiryQuestion"].map((key) => (
                        <div key={key} className="border-l-2 pl-3">
                          <p className="text-xs text-muted-foreground">{key === "subStrand" ? "Sub-strand" : key === "keyInquiryQuestion" ? "Key Inquiry Question" : "Strand"}</p>
                          <p className="mt-1 text-sm">{readText(planContent[key])}</p>
                        </div>
                      ))}
                    </div>
                    <PlanList label="Learning Objectives" values={readTextList(planContent.objectives)} />
                    {([["introduction", "Introduction"], ["development", "Lesson Development"], ["conclusion", "Conclusion"]] as const).map(([key, label]) => {
                      const section = getPlanSection(planContent, key);
                      return <PlanList key={key} label={`${label}${section.duration ? ` (${section.duration})` : ""}`} values={section.activities} />;
                    })}
                    <PlanList label="Assessment" values={readTextList(planContent.assessment)} />
                    <div className="space-y-2">
                      <h3 className="font-semibold">Differentiation</h3>
                      <p className="text-sm"><span className="font-medium">Advanced learners:</span> {readText(isRecord(planContent.differentiation) ? planContent.differentiation.advanced : "")}</p>
                      <p className="text-sm"><span className="font-medium">Learners needing support:</span> {readText(isRecord(planContent.differentiation) ? planContent.differentiation.struggling : "")}</p>
                    </div>
                    <PlanList label="Resources" values={readTextList(planContent.resources)} />
                    <div className="space-y-1"><h3 className="font-semibold">Teacher Reflection</h3><p className="text-sm">{readText(planContent.teacherReflection)}</p></div>
                  </div>
                )}
              </ScrollArea>
            </div>
          )}
          <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-left text-xs text-muted-foreground">{RESOURCE_ATTRIBUTION}</p>
            <div className="flex flex-wrap gap-2">
              {isScheme && (
                <Button variant="outline" onClick={() => void exportWord()} className="gap-2">
                  <FileDown className="h-4 w-4" /> Word
                </Button>
              )}
              <Button variant="outline" onClick={printResource} className="gap-2">
                <Download className="h-4 w-4" /> PDF / Print
              </Button>
              {isScheme && (
                <Button onClick={handleSave} disabled={saving || !originalRows} className="gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                  Save changes
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PlanList({ label, values }: { label: string; values: string[] }) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{label}</h3>
      {values.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm">{values.map((value, index) => <li key={`${index}-${value}`}>{value}</li>)}</ul>
      ) : <p className="text-sm text-muted-foreground">—</p>}
    </section>
  );
}