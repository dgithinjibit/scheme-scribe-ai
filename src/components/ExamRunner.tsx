import { useCallback, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useExamAutosave } from "@/hooks/useExamAutosave";
import { useExamTimer, formatDuration } from "@/hooks/useExamTimer";
import {
  useExamKeyboardNav,
  focusQuestionCard,
} from "@/hooks/useExamKeyboardNav";
import ResultsSummary from "./exam/ResultsSummary";
import QuestionCard from "./exam/QuestionCard";
import SectionHeader from "./exam/SectionHeader";
import ExamProgressBar from "./exam/ExamProgressBar";
import UnansweredWarning from "./exam/UnansweredWarning";
import ResultsActions from "./exam/ResultsActions";
import ExamPaperPrint from "./exam/ExamPaperPrint";

export interface ExamQuestion {
  type: "mcq" | "short" | "long";
  strand: string;
  subStrand: string;
  question: string;
  options?: string[];
  marks: number;
}

interface MarkResult {
  awarded: number;
  max: number;
  correct: boolean;
  feedback?: string;
  correctAnswer?: string;
  expectedAnswer?: string;
}

interface ExamRunnerProps {
  questions: ExamQuestion[];
  grade: string;
  subject: string;
  term: string;
  pupilName?: string;
  examId?: string | null;
  onRetake?: () => void;
  onPracticeWeak?: (weakStrands: string[]) => void;
}

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────
const detectExpectedCount = (question: string): number => {
  const wm: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
    moja: 1, mbili: 2, tatu: 3, nne: 4, tano: 5, sita: 6,
  };
  const verbs =
    "(?:name|list|give|state|mention|identify|write|provide|taja|andika|orodhesha|toa)";
  const re = new RegExp(
    `\\b${verbs}\\b[^.?!]*?\\b(\\d+|${Object.keys(wm).join("|")})\\b`,
    "i",
  );
  const m = question.match(re);
  if (!m) return 1;
  const t = m[1].toLowerCase();
  const n = /^\d+$/.test(t) ? parseInt(t, 10) : wm[t];
  return n >= 2 && n <= 6 ? n : 1;
};

const isAnswered = (q: ExamQuestion, raw: string | undefined): boolean => {
  if (raw === undefined) return false;
  const v = String(raw).trim();
  if (v.length === 0) return false;
  if (q.type === "short") {
    const slots = detectExpectedCount(q.question);
    if (slots > 1) {
      const parts = raw.split("\n").map((p) => p.trim()).filter(Boolean);
      return parts.length >= slots;
    }
  }
  return true;
};

// ──────────────────────────────────────────────────────────────────────────────
const ExamRunner = ({
  questions,
  grade,
  subject,
  term,
  pupilName,
  examId,
  onRetake,
  onPracticeWeak,
}: ExamRunnerProps) => {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [results, setResults] = useState<Record<number, MarkResult> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showUnansweredWarning, setShowUnansweredWarning] = useState(false);
  const [highlightUnanswered, setHighlightUnanswered] = useState(false);
  const elapsed = useExamTimer(!!results);
  const finalElapsedRef = useRef<number>(0);

  // Auto-save & restore
  const autosaveKey = useMemo(() => {
    if (examId) return `${examId}:${(pupilName || "anon").trim().toLowerCase()}`;
    return `local:${grade}:${subject}:${term}:${(pupilName || "anon").trim().toLowerCase()}`;
  }, [examId, pupilName, grade, subject, term]);

  const { restored, dismissRestored, clearSaved } = useExamAutosave(
    autosaveKey,
    answers,
    !!results,
  );

  const setAns = useCallback(
    (i: number, v: string) => setAnswers((p) => ({ ...p, [i]: v })),
    [],
  );

  const setAnsAt = useCallback(
    (i: number, slot: number, v: string, total: number) => {
      setAnswers((prev) => {
        const current = (prev[i] ?? "").split("\n");
        const arr = Array.from({ length: total }, (_, k) => current[k] ?? "");
        arr[slot] = v;
        return { ...prev, [i]: arr.join("\n") };
      });
    },
    [],
  );

  const handleResume = () => {
    if (restored?.answers) setAnswers(restored.answers);
    dismissRestored();
  };

  const answeredFlags = useMemo(
    () => questions.map((q, i) => isAnswered(q, answers[i])),
    [questions, answers],
  );
  const answeredCount = answeredFlags.filter(Boolean).length;
  const unansweredCount = questions.length - answeredCount;

  // Keyboard navigation
  useExamKeyboardNav({
    enabled: !results,
    questionsCount: questions.length,
    onPickOption: (qIndex, optionIndex) => {
      const q = questions[qIndex];
      if (!q || q.type !== "mcq" || !q.options) return false;
      if (optionIndex >= q.options.length) return false;
      setAns(qIndex, String(optionIndex));
      return true;
    },
    onNext: () => {
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("[data-question-index]"),
      );
      const active = document.activeElement as HTMLElement | null;
      const current = active?.closest<HTMLElement>("[data-question-index]");
      const idx = current ? cards.indexOf(current) : -1;
      const next = cards[Math.min(cards.length - 1, idx + 1)];
      if (next) focusQuestionCard(parseInt(next.dataset.questionIndex || "0", 10));
    },
    onPrev: () => {
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("[data-question-index]"),
      );
      const active = document.activeElement as HTMLElement | null;
      const current = active?.closest<HTMLElement>("[data-question-index]");
      const idx = current ? cards.indexOf(current) : 0;
      const prev = cards[Math.max(0, idx - 1)];
      if (prev) focusQuestionCard(parseInt(prev.dataset.questionIndex || "0", 10));
    },
  });

  const performSubmit = async () => {
    finalElapsedRef.current = elapsed;
    setSubmitting(true);
    setHighlightUnanswered(false);
    try {
      if (!examId) throw new Error("This exam is not saved yet. Generate it again before submitting.");
      if (!pupilName?.trim()) throw new Error("Enter the pupil's name before submitting.");

      const { data, error } = await supabase.functions.invoke("submit-exam-attempt", {
        body: {
          examId,
          pupilName: pupilName.trim(),
          answers: questions.map((_, index) => answers[index] ?? ""),
          durationSeconds: elapsed,
        },
      });
      if (error) throw error;
      if (!data || typeof data.results !== "object" || data.results === null) {
        throw new Error("The exam could not be marked. Please try again.");
      }

      const scoredResults: Record<number, MarkResult> = {};
      Object.entries(data.results as Record<string, unknown>).forEach(([rawIndex, value]) => {
        const index = Number(rawIndex);
        const question = questions[index];
        if (!question || typeof value !== "object" || value === null) return;
        const result = value as Record<string, unknown>;
        const awarded = Math.max(0, Math.min(question.marks, Math.round(Number(result.awarded))));
        scoredResults[index] = {
          awarded,
          max: question.marks,
          correct: Boolean(result.correct),
          ...(typeof result.feedback === "string" ? { feedback: result.feedback } : {}),
          ...(typeof result.correctAnswer === "string" ? { correctAnswer: result.correctAnswer } : {}),
          ...(typeof result.expectedAnswer === "string" ? { expectedAnswer: result.expectedAnswer } : {}),
        };
      });
      if (Object.keys(scoredResults).length !== questions.length) {
        throw new Error("The exam result was incomplete. Please submit again.");
      }

      setResults(scoredResults);
      clearSaved();
      toast.success(`Saved ${pupilName.trim()}'s score to dashboard`);
    } catch (error) {
      console.error("Exam submission failed:", error);
      toast.error(error instanceof Error ? error.message : "The exam could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    if (unansweredCount > 0) {
      setShowUnansweredWarning(true);
      return;
    }
    performSubmit();
  };

  const jumpToFirstUnanswered = () => {
    const idx = answeredFlags.findIndex((a) => !a);
    if (idx >= 0) {
      setHighlightUnanswered(true);
      focusQuestionCard(idx);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setResults(null);
    setShowUnansweredWarning(false);
    setHighlightUnanswered(false);
    finalElapsedRef.current = 0;
    clearSaved();
    onRetake?.();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  let lastSection: ExamQuestion["type"] | null = null;

  return (
    <div className="space-y-6">
      {restored && !results && (
        <Card className="p-4 bg-accent/10 border-accent/40 flex items-center gap-3 animate-fade-in">
          <RotateCcw className="w-5 h-5 text-accent shrink-0" />
          <div className="flex-1 text-sm">
            <p className="font-medium">Welcome back!</p>
            <p className="text-muted-foreground">
              We saved your answers from{" "}
              {new Date(restored.savedAt).toLocaleString()}. Continue where you left off?
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={clearSaved}>
            Start fresh
          </Button>
          <Button size="sm" onClick={handleResume}>
            Resume
          </Button>
        </Card>
      )}

      {!results && questions.length > 0 && (
        <ExamProgressBar
          answered={answeredCount}
          total={questions.length}
          seconds={elapsed}
        />
      )}

      {results && (
        <>
          <ResultsSummary questions={questions} results={results} />
          <div className="text-xs text-muted-foreground">
            Time taken:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {formatDuration(finalElapsedRef.current)}
            </span>
          </div>
          <ResultsActions
            questions={questions}
            results={results}
            examId={examId}
            onRetake={handleRetake}
            onPracticeWeak={(weak) => onPracticeWeak?.(weak)}
          />
        </>
      )}

      {questions.map((q, i) => {
        const showHeader = q.type !== lastSection;
        lastSection = q.type;
        const flagged =
          highlightUnanswered && !results && !answeredFlags[i];
        return (
          <div key={i}>
            {showHeader && <SectionHeader type={q.type} />}
            <QuestionCard
              index={i}
              question={q}
              answer={answers[i] ?? ""}
              result={results?.[i]}
              expectedSlots={
                q.type === "short" ? detectExpectedCount(q.question) : 1
              }
              onChange={(v) => setAns(i, v)}
              onChangeSlot={(slot, v, total) => setAnsAt(i, slot, v, total)}
              flagged={flagged}
            />
          </div>
        );
      })}

      {!results && (
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          size="lg"
          className="w-full"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Marking...
            </>
          ) : (
            "Submit Exam"
          )}
        </Button>
      )}

      {/* Photocopy-ready paper, hidden on screen */}
      <ExamPaperPrint
        questions={questions}
        grade={grade}
        subject={subject}
        term={term}
      />

      <UnansweredWarning
        open={showUnansweredWarning}
        unansweredCount={unansweredCount}
        onOpenChange={setShowUnansweredWarning}
        onConfirm={() => {
          setShowUnansweredWarning(false);
          performSubmit();
        }}
        onJumpToFirst={() => {
          setShowUnansweredWarning(false);
          jumpToFirstUnanswered();
        }}
      />
    </div>
  );
};

export default ExamRunner;
