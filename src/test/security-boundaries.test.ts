import { describe, expect, it } from "vitest";
import { questionsWithoutAnswerKeys } from "../../supabase/functions/_shared/exam-content.ts";
import { scoreExamAnswers, type ScoringQuestion } from "../../supabase/functions/_shared/exam-score.ts";
import { createTextElement } from "../utils/safePrint";

describe("security-sensitive exam and print handling", () => {
  it("calculates marks from the saved answer key instead of caller-supplied scores", () => {
    const forgedQuestion = {
      type: "mcq",
      marks: 3,
      answerIndex: 0,
      awarded: 3,
      percent: 100,
    } as unknown as ScoringQuestion;

    const score = scoreExamAnswers([forgedQuestion], ["1"]);

    expect(score.awarded).toBe(0);
    expect(score.total).toBe(3);
    expect(score.percent).toBe(0);
  });

  it("clamps examiner marks to the stored question maximum", () => {
    const questions: ScoringQuestion[] = [
      { type: "mcq", marks: 2, answerIndex: 1 },
      { type: "short", marks: 2 },
    ];

    const score = scoreExamAnswers(questions, ["1", "answer"], [
      { index: 1, awarded: 9, feedback: "Correct" },
    ]);

    expect(score.awarded).toBe(4);
    expect(score.total).toBe(4);
    expect(score.percent).toBe(100);
  });

  it("does not return answer keys with exam questions", () => {
    const visibleQuestions = questionsWithoutAnswerKeys([
      {
        type: "mcq",
        question: "Which option is correct?",
        options: ["A", "B", "C", "D"],
        answerIndex: 2,
        marks: 1,
      },
      {
        type: "short",
        question: "Name one example.",
        expectedAnswer: "A saved example",
        acceptableKeywords: ["saved"],
        marks: 2,
      },
    ]);

    expect(visibleQuestions[0]?.answerIndex).toBeUndefined();
    expect(visibleQuestions[1]?.expectedAnswer).toBeUndefined();
    expect(visibleQuestions[1]?.acceptableKeywords).toBeUndefined();
  });

  it("keeps hostile print content as text instead of creating active elements", () => {
    const content = '<img src=x onerror="window.compromised=true">';
    const container = document.createElement("div");
    container.append(createTextElement("div", content));

    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe(content);
  });
});