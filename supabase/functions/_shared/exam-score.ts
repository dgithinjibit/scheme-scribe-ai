export interface ScoringQuestion {
  type: "mcq" | "short" | "long";
  marks: number;
  answerIndex?: number;
}

export interface SubjectiveMark {
  index: number;
  awarded: number;
  feedback?: string;
}

export interface ScoredAnswer {
  awarded: number;
  max: number;
  correct: boolean;
  feedback?: string;
}

export interface ExamScore {
  results: Record<number, ScoredAnswer>;
  awarded: number;
  total: number;
  percent: number;
}

export function scoreExamAnswers(
  questions: ScoringQuestion[],
  answers: string[],
  subjectiveMarks: SubjectiveMark[] = [],
): ExamScore {
  const marksByIndex = new Map(subjectiveMarks.map((mark) => [mark.index, mark]));
  const results: Record<number, ScoredAnswer> = {};

  questions.forEach((question, index) => {
    const max = Number.isFinite(question.marks) && question.marks > 0
      ? Math.floor(question.marks)
      : 0;
    let awarded = 0;
    let feedback: string | undefined;

    if (question.type === "mcq") {
      awarded = answers[index] === String(question.answerIndex) ? max : 0;
    } else {
      const markerResult = marksByIndex.get(index);
      if (markerResult && Number.isFinite(markerResult.awarded)) {
        awarded = Math.max(0, Math.min(max, Math.round(markerResult.awarded)));
        feedback = markerResult.feedback;
      }
    }

    results[index] = {
      awarded,
      max,
      correct: awarded >= max * 0.7,
      ...(feedback ? { feedback } : {}),
    };
  });

  const total = Object.values(results).reduce((sum, result) => sum + result.max, 0);
  const awarded = Object.values(results).reduce((sum, result) => sum + result.awarded, 0);

  return {
    results,
    awarded,
    total,
    percent: total > 0 ? Math.round((awarded / total) * 100) : 0,
  };
}