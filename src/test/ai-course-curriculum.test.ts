import { describe, expect, it } from "vitest";
import { getHardcodedStrands, getLessonsPerWeek, getSubjectsForGrade } from "@/data/curriculum";

const aiGrades = [
  { grade: "Grade 6", weeklyLessons: 2, termLessons: 66 },
  { grade: "Grade 7", weeklyLessons: 3, termLessons: 99 },
  { grade: "Grade 8", weeklyLessons: 3, termLessons: 99 },
  { grade: "Grade 9", weeklyLessons: 3, termLessons: 99 },
  { grade: "Grade 10", weeklyLessons: 4, termLessons: 132 },
  { grade: "Grade 11", weeklyLessons: 4, termLessons: 132 },
  { grade: "Grade 12", weeklyLessons: 4, termLessons: 132 },
];

const emergingTechGrades = [
  "Grade 6", "Grade 7", "Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12",
];

function getSubStrand(grade: string, targetName: string) {
  const strands = getHardcodedStrands(grade, "AI");
  if (!strands) return undefined;
  return strands.flatMap((strand) => strand.subStrands).find((subStrand) => subStrand.name === targetName);
}

describe("AI engineering course mapping", () => {
  it("offers AI and Blockchain with registered curriculum from Grade 6 through Grade 12", () => {
    for (const grade of emergingTechGrades) {
      const subjects = getSubjectsForGrade(grade);

      expect(subjects).toContain("AI");
      expect(subjects).toContain("Blockchain");
      expect(getHardcodedStrands(grade, "AI")).not.toBeNull();
      expect(getHardcodedStrands(grade, "Blockchain")).not.toBeNull();
    }
  });

  it("keeps AI and Blockchain off subject menus before Grade 6", () => {
    for (const grade of ["Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5"]) {
      const subjects = getSubjectsForGrade(grade);

      expect(subjects).not.toContain("AI");
      expect(subjects).not.toContain("Blockchain");
    }
  });

  it("preserves the existing weekly and per-term lesson allocations", () => {
    for (const { grade, weeklyLessons, termLessons } of aiGrades) {
      const strands = getHardcodedStrands(grade, "AI");
      expect(getLessonsPerWeek(grade, "AI")).toBe(weeklyLessons);
      expect(strands).not.toBeNull();
      expect(strands?.flatMap((strand) => strand.subStrands).reduce((sum, item) => sum + item.lessons, 0)).toBe(termLessons);
    }
  });

  it("keeps exactly three learning outcomes for every AI sub-strand", () => {
    for (const { grade } of aiGrades) {
      const strands = getHardcodedStrands(grade, "AI");
      expect(strands).not.toBeNull();
      for (const subStrand of strands?.flatMap((strand) => strand.subStrands) ?? []) {
        expect(subStrand.learningOutcomes).toHaveLength(3);
      }
    }
  });

  it("places advanced engineering topics in the senior grades", () => {
    expect(getSubStrand("Grade 10", "4.2 Retrieval-Grounded AI Applications")).toBeDefined();
    expect(getSubStrand("Grade 11", "3.3 Neural Networks, Attention and Transformer Models")).toBeDefined();
    expect(getSubStrand("Grade 11", "4.3 AI Evaluation and Reliability Engineering")).toBeDefined();
    expect(getSubStrand("Grade 12", "3.3 Multi-Agent Systems and Tool Protocols")).toBeDefined();
    expect(getSubStrand("Grade 12", "4.2 AI Deployment, Serving and MLOps")).toBeDefined();
    expect(getSubStrand("Grade 6", "4.2 Retrieval-Grounded AI Applications")).toBeUndefined();
  });

  it("includes reproducible Python virtual-environment practice in Grade 10", () => {
    const programming = getSubStrand("Grade 10", "3.1 Programming Fundamentals for AI");

    expect(programming?.lessons).toBe(8);
    expect(programming?.learningOutcomes?.[1]).toContain("virtual environment");
    expect(programming?.suggestedExperiences?.some((experience) => experience.includes("requirements.txt"))).toBe(true);
  });

  it("adds six lessons on Extropic and thermodynamic computing within Grade 12 Strand 3", () => {
    const strands = getHardcodedStrands("Grade 12", "AI");
    const techniques = strands?.find((strand) => strand.name === "3.0 AI Techniques and Programming");
    const thermodynamic = techniques?.subStrands.find(
      (subStrand) => subStrand.name === "3.4 Thermodynamic Computing and Probabilistic Hardware",
    );

    expect(thermodynamic?.lessons).toBe(6);
    expect(thermodynamic?.suggestedExperiences?.some((experience) => experience.includes("Extropic"))).toBe(true);
    expect(techniques?.subStrands.reduce((total, subStrand) => total + subStrand.lessons, 0)).toBe(24);
  });
});