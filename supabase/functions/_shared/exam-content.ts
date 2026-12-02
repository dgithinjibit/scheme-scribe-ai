export function questionsWithoutAnswerKeys(questions: unknown): Record<string, unknown>[] {
  if (!Array.isArray(questions)) return [];

  return questions.map((value) => {
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    const {
      answerIndex,
      expectedAnswer,
      acceptableKeywords,
      rubric,
      ...visibleQuestion
    } = value as Record<string, unknown>;
    return visibleQuestion;
  });
}