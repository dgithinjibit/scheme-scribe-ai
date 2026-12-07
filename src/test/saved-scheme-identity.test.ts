import { describe, expect, it } from "vitest";
import { matchesSavedSchemeIdentity, type SavedSchemeCandidate } from "../utils/schemeResources";

const scheme: SavedSchemeCandidate = {
  id: "scheme-1",
  user_id: "teacher-1",
  resource_type: "scheme",
  grade: "Grade 3",
  subject: "English Activities",
  term: "Term 2",
  strand: "Term 2",
  content: [{ week: 1, lesson: 1 }],
  input_params: {},
};

describe("saved scheme identity", () => {
  it("reuses a saved term scheme only for its owner and exact grade, subject, and term", () => {
    const identity = {
      userId: "teacher-1",
      grade: "Grade 3",
      subject: "English Activities",
      term: "Term 2",
      weekNumber: null,
    };

    expect(matchesSavedSchemeIdentity(scheme, identity)).toBe(true);
    expect(matchesSavedSchemeIdentity(scheme, { ...identity, userId: "teacher-2" })).toBe(false);
    expect(matchesSavedSchemeIdentity(scheme, { ...identity, grade: "Grade 2" })).toBe(false);
    expect(matchesSavedSchemeIdentity(scheme, { ...identity, subject: "Mathematics" })).toBe(false);
    expect(matchesSavedSchemeIdentity(scheme, { ...identity, term: "Term 1" })).toBe(false);
  });

  it("keeps weekly language schemes distinct by week", () => {
    const weeklyScheme: SavedSchemeCandidate = {
      ...scheme,
      strand: "Weekly Plan",
      content: [{ week: 4, lesson: 1 }],
      input_params: { weekNumber: 4 },
    };
    const identity = {
      userId: "teacher-1",
      grade: "Grade 3",
      subject: "English Activities",
      term: "Term 2",
      weekNumber: 4,
    };

    expect(matchesSavedSchemeIdentity(weeklyScheme, identity)).toBe(true);
    expect(matchesSavedSchemeIdentity(weeklyScheme, { ...identity, weekNumber: 3 })).toBe(false);
    expect(matchesSavedSchemeIdentity(scheme, identity)).toBe(false);
  });
});