import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { getAuthenticatedUserId } from "../_shared/auth.ts";
import { scoreExamAnswers, type ScoringQuestion, type SubjectiveMark } from "../_shared/exam-score.ts";

interface StoredQuestion extends ScoringQuestion {
  strand: string;
  subStrand: string;
  question: string;
  options?: string[];
  expectedAnswer?: string;
  acceptableKeywords?: string[];
  rubric?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStoredQuestion(value: unknown): value is StoredQuestion {
  if (!isRecord(value)) return false;
  if (
    (value.type !== "mcq" && value.type !== "short" && value.type !== "long") ||
    typeof value.marks !== "number" || !Number.isFinite(value.marks) || value.marks <= 0 || value.marks > 100 ||
    typeof value.question !== "string" || value.question.length === 0 || value.question.length > 2000
  ) {
    return false;
  }

  if (value.type === "mcq") {
    return Number.isInteger(value.answerIndex) &&
      Array.isArray(value.options) && value.options.length === 4 &&
      value.options.every((option) => typeof option === "string" && option.length <= 500);
  }

  if (value.type === "short") {
    return typeof value.expectedAnswer === "string" && value.expectedAnswer.length <= 2000 &&
      (value.acceptableKeywords === undefined || (
        Array.isArray(value.acceptableKeywords) && value.acceptableKeywords.length <= 30 &&
        value.acceptableKeywords.every((word) => typeof word === "string" && word.length <= 100)
      ));
  }

  return typeof value.rubric === "string" && value.rubric.length <= 3000;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ownerId = await getAuthenticatedUserId(req);
  if (!ownerId) return json({ error: "Sign in to submit an exam." }, 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  if (!isRecord(body)) return json({ error: "Invalid request." }, 400);
  const examId = body.examId;
  const pupilName = typeof body.pupilName === "string" ? body.pupilName.trim() : "";
  const answers = body.answers;
  const durationSeconds = body.durationSeconds;
  if (
    typeof examId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(examId) ||
    pupilName.length === 0 || pupilName.length > 60 ||
    !Array.isArray(answers) || answers.length > 100 ||
    !answers.every((answer) => typeof answer === "string" && answer.length <= 4000) ||
    typeof durationSeconds !== "number" || !Number.isInteger(durationSeconds) || durationSeconds < 0 || durationSeconds > 86400
  ) {
    return json({ error: "Invalid exam submission." }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Exam marking is unavailable." }, 500);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: exam, error: examError } = await admin
    .from("exams")
    .select("id, created_by, grade, subject, term, questions")
    .eq("id", examId)
    .maybeSingle();
  if (examError || !exam || !Array.isArray(exam.questions) || exam.questions.length === 0 || exam.questions.length > 100) {
    return json({ error: "Exam not found or unavailable." }, 404);
  }
  if (!exam.questions.every(isStoredQuestion) || answers.length !== exam.questions.length) {
    return json({ error: "The saved exam cannot be marked." }, 422);
  }

  const questions = exam.questions as StoredQuestion[];
  const items = questions.flatMap((question, index) => {
    if (question.type === "mcq") return [];
    return [{
      index,
      type: question.type,
      question: question.question,
      expectedAnswer: question.expectedAnswer || "",
      acceptableKeywords: question.acceptableKeywords || [],
      rubric: question.rubric || "",
      marks: question.marks,
      studentAnswer: answers[index] as string,
    }];
  });

  let subjectiveMarks: SubjectiveMark[] = [];
  if (items.length > 0) {
    const authorization = req.headers.get("Authorization");
    if (!authorization) return json({ error: "Sign in to submit an exam." }, 401);
    try {
      const markResponse = await fetch(`${supabaseUrl}/functions/v1/mark-exam`, {
        method: "POST",
        headers: {
          Authorization: authorization,
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ items, grade: exam.grade, subject: exam.subject }),
      });
      if (!markResponse.ok) return json({ error: "Answers could not be marked. Please try again." }, 502);
      const markingBody: unknown = await markResponse.json();
      const returned = isRecord(markingBody) && Array.isArray(markingBody.results) ? markingBody.results : [];
      subjectiveMarks = returned.filter((result): result is SubjectiveMark =>
        isRecord(result) && Number.isInteger(result.index) && typeof result.awarded === "number" &&
        Number.isFinite(result.awarded) && (result.feedback === undefined || typeof result.feedback === "string")
      );
    } catch (error) {
      console.error("Subjective marking request failed:", error);
      return json({ error: "Answers could not be marked. Please try again." }, 502);
    }
  }

  const score = scoreExamAnswers(questions, answers as string[], subjectiveMarks);
  const reviewResults: Record<number, Record<string, unknown>> = {};
  questions.forEach((question, index) => {
    const result = score.results[index];
    if (!result) return;
    reviewResults[index] = {
      ...result,
      ...(question.type === "mcq"
        ? { correctAnswer: question.options?.[question.answerIndex ?? -1] }
        : question.type === "short"
          ? { expectedAnswer: question.expectedAnswer }
          : {}),
    };
  });
  const { error: saveError } = await admin.from("exam_attempts").insert({
    exam_id: exam.id,
    owner_id: ownerId,
    pupil_name: pupilName,
    grade: exam.grade,
    subject: exam.subject,
    term: exam.term,
    awarded: score.awarded,
    total: score.total,
    percent: score.percent,
    details: { results: reviewResults, durationSeconds },
  });

  if (saveError) {
    console.error("Exam attempt save failed:", saveError);
    return json({ error: "The exam result could not be saved. Please try again." }, 500);
  }

  return json({
    results: reviewResults,
    awarded: score.awarded,
    total: score.total,
    percent: score.percent,
    durationSeconds,
  });
});