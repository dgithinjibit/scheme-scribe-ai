import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Sparkles, Download, FileDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createTextElement } from "@/utils/safePrint";
import type { SchemeRow } from "@/data/curriculum";
import { kiswahiliSubjects } from "@/data/curriculum";
import { RESOURCE_ATTRIBUTION } from "@/utils/resourceLicense";

interface LessonPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: SchemeRow;
  grade: string;
  subject: string;
  term?: string;
}

interface LessonPlan {
  title: string;
  grade: string;
  subject: string;
  strand: string;
  subStrand: string;
  duration: string;
  objectives: string[];
  keyInquiryQuestion: string;
  introduction: { duration: string; activities: string[] };
  development: { duration: string; activities: string[] };
  conclusion: { duration: string; activities: string[] };
  assessment: string[];
  differentiation: { advanced: string; struggling: string };
  resources: string[];
  teacherReflection: string;
}

const LessonPlanDialog = ({ open, onOpenChange, row, grade, subject, term }: LessonPlanDialogProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [step, setStep] = useState<"input" | "preview">("input");
  const isSw = kiswahiliSubjects.includes(subject);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-lesson-plan", {
        body: {
          grade,
          subject,
          strand: row.strand,
          subStrand: row.subStrand,
          slo: row.specificLearningOutcome,
          learningExperiences: row.learningExperiences,
          keyInquiryQuestion: row.keyInquiryQuestion,
          learningResources: row.learningResources,
          term,
          additionalNotes,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setPlan(data.plan);
      setStep("preview");

      // Save to database if authenticated
      if (user) {
        const { error: saveError } = await supabase.from("generated_resources" as any).insert({
          user_id: user.id,
          resource_type: "lesson_plan",
          grade,
          subject,
          strand: row.strand,
          sub_strand: row.subStrand,
          term,
          content: data.plan,
          input_params: { row, additionalNotes, weekNumber: row.week },
        } as any);
        if (saveError) {
          toast({ title: "Lesson plan created but not saved", description: "Please try again from your dashboard later.", variant: "destructive" });
          return;
        }
      } else {
        toast({ title: "Lesson plan created but not saved", description: "Sign in to keep this plan in your account.", variant: "destructive" });
        return;
      }

      toast({ title: "Lesson Plan Generated!" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate lesson plan.";
      toast({ title: "Generation Failed", description: message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!plan) return;
    const printArea = document.getElementById("lesson-plan-print");
    if (!printArea) return;

    const wrapper = document.createElement("div");
    wrapper.style.fontFamily = "serif";
    wrapper.style.maxWidth = "800px";
    wrapper.style.margin = "0 auto";
    wrapper.style.padding = "20px";

    const title = createTextElement("h1", plan.title);
    title.style.textAlign = "center";
    title.style.marginBottom = "4px";
    wrapper.append(title);

    const details = createTextElement("p", `${grade} — ${subject} — ${plan.duration}`);
    details.style.textAlign = "center";
    details.style.marginBottom = "16px";
    wrapper.append(details);

    const attribution = createTextElement("p", RESOURCE_ATTRIBUTION);
    attribution.style.textAlign = "center";
    attribution.style.fontSize = "12px";
    wrapper.append(attribution);

    const addInfoRow = (label: string, value: string) => {
      const row = document.createElement("tr");
      const labelCell = createTextElement("td", label);
      labelCell.style.fontWeight = "bold";
      const valueCell = createTextElement("td", value);
      [labelCell, valueCell].forEach((cell) => {
        cell.style.border = "1px solid #ccc";
        cell.style.padding = "6px";
      });
      row.append(labelCell, valueCell);
      return row;
    };

    const infoTable = document.createElement("table");
    infoTable.style.width = "100%";
    infoTable.style.borderCollapse = "collapse";
    infoTable.style.marginBottom = "16px";
    infoTable.append(
      addInfoRow("Strand", plan.strand),
      addInfoRow("Sub-Strand", plan.subStrand),
      addInfoRow("Key Inquiry Question", plan.keyInquiryQuestion),
    );
    wrapper.append(infoTable);

    const appendListSection = (heading: string, entries: string[]) => {
      wrapper.append(createTextElement("h3", heading));
      const list = document.createElement("ul");
      list.style.paddingLeft = "20px";
      entries.forEach((entry) => list.append(createTextElement("li", entry)));
      wrapper.append(list);
    };

    appendListSection("Learning Objectives", plan.objectives);
    appendListSection(`Introduction (${plan.introduction.duration})`, plan.introduction.activities);
    appendListSection(`Lesson Development (${plan.development.duration})`, plan.development.activities);
    appendListSection(`Conclusion (${plan.conclusion.duration})`, plan.conclusion.activities);
    appendListSection("Assessment", plan.assessment);
    wrapper.append(createTextElement("h3", "Differentiation"));
    wrapper.append(createTextElement("p", `Advanced learners: ${plan.differentiation.advanced}`));
    wrapper.append(createTextElement("p", `Struggling learners: ${plan.differentiation.struggling}`));
    appendListSection("Resources", plan.resources);
    wrapper.append(createTextElement("h3", "Teacher's Reflection"));
    wrapper.append(createTextElement("p", plan.teacherReflection));

    printArea.replaceChildren(wrapper);
    window.print();
  };

  const resetDialog = () => {
    setPlan(null);
    setStep("input");
    setAdditionalNotes("");
  };

  return (
    <>
      <div id="lesson-plan-print" className="hidden print:block" />
      <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) resetDialog(); }}>
        <DialogContent className="max-w-3xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              {step === "input" ? (isSw ? "Tengeneza Mpango wa Somo" : "Generate Lesson Plan") : (isSw ? "Mpango wa Somo" : "Lesson Plan")}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh] pr-2">
            {step === "input" && (
              <div className="space-y-4 py-2">
                <div className="rounded-lg bg-muted p-3 text-sm space-y-1">
                  <p><span className="font-medium">Grade:</span> {grade}</p>
                  <p><span className="font-medium">Subject:</span> {subject}</p>
                  <p><span className="font-medium">Strand:</span> {row.strand}</p>
                  <p><span className="font-medium">Sub-Strand:</span> {row.subStrand}</p>
                  <p><span className="font-medium">Lesson {row.lesson}:</span> Week {row.week}</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">
                    {isSw ? "Maelezo ya ziada (si lazima)" : "Additional notes for this lesson (optional)"}
                  </label>
                  <Textarea
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder={isSw
                      ? "k.m., mahitaji maalum, muda wa somo, muktadha wa darasa..."
                      : "e.g., specific needs, lesson duration, class context, available materials..."}
                    rows={3}
                  />
                </div>

                <Button onClick={handleGenerate} disabled={loading} className="w-full gap-2">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {loading ? (isSw ? "Inatengeneza..." : "Generating...") : (isSw ? "Tengeneza Mpango wa Somo" : "Generate Lesson Plan")}
                </Button>
              </div>
            )}

            {step === "preview" && plan && (
              <div className="space-y-4 py-2">
                <div className="text-center space-y-1">
                  <h3 className="font-serif text-lg font-bold">{plan.title}</h3>
                  <p className="text-sm text-muted-foreground">{grade} — {subject} — {plan.duration}</p>
                  <p className="text-xs text-muted-foreground">{RESOURCE_ATTRIBUTION}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-lg border p-3">
                    <p className="text-xs font-medium text-muted-foreground">Strand</p>
                    <p className="text-sm">{plan.strand}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs font-medium text-muted-foreground">Sub-Strand</p>
                    <p className="text-sm">{plan.subStrand}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs font-medium text-muted-foreground">Key Inquiry Question</p>
                    <p className="text-sm">{plan.keyInquiryQuestion}</p>
                  </div>
                </div>

                <div className="rounded-lg border p-3 space-y-2">
                  <h4 className="text-sm font-semibold">Learning Objectives</h4>
                  <ul className="text-sm space-y-1 list-disc pl-5">
                    {plan.objectives.map((o, i) => <li key={i}>{o}</li>)}
                  </ul>
                </div>

                {[
                  { label: "Introduction", data: plan.introduction, color: "bg-primary/5" },
                  { label: "Lesson Development", data: plan.development, color: "bg-secondary/50" },
                  { label: "Conclusion", data: plan.conclusion, color: "bg-muted/50" },
                ].map(({ label, data, color }) => (
                  <div key={label} className={`rounded-lg border p-3 space-y-2 ${color}`}>
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold">{label}</h4>
                      <span className="text-xs text-muted-foreground">{data.duration}</span>
                    </div>
                    <ul className="text-sm space-y-1 list-disc pl-5">
                      {data.activities.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                ))}

                <div className="rounded-lg border p-3 space-y-2">
                  <h4 className="text-sm font-semibold">Assessment</h4>
                  <ul className="text-sm space-y-1 list-disc pl-5">
                    {plan.assessment.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>

                <div className="rounded-lg border p-3 space-y-2">
                  <h4 className="text-sm font-semibold">Differentiation</h4>
                  <p className="text-sm"><span className="font-medium">Advanced learners:</span> {plan.differentiation.advanced}</p>
                  <p className="text-sm"><span className="font-medium">Struggling learners:</span> {plan.differentiation.struggling}</p>
                </div>

                <div className="rounded-lg border p-3 space-y-2">
                  <h4 className="text-sm font-semibold">Resources</h4>
                  <ul className="text-sm space-y-1 list-disc pl-5">
                    {plan.resources.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>

                <div className="rounded-lg border border-dashed p-3 space-y-2">
                  <h4 className="text-sm font-semibold">Teacher's Reflection</h4>
                  <p className="text-sm text-muted-foreground italic">{plan.teacherReflection}</p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button variant="outline" onClick={() => { setPlan(null); setStep("input"); }} className="gap-2">
                    <Sparkles className="w-4 h-4" /> Regenerate
                  </Button>
                  <Button onClick={handlePrint} className="gap-2 ml-auto">
                    <Download className="w-4 h-4" /> Export PDF
                  </Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default LessonPlanDialog;
