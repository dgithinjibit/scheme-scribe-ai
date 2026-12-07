import type { SchemeRow } from "@/data/curriculum/types";

export interface SavedSchemeCandidate {
  id: string;
  user_id: string;
  resource_type: string;
  grade: string;
  subject: string;
  term: string | null;
  strand: string | null;
  content: unknown;
  input_params: unknown;
}

export interface SavedResourceRecord extends SavedSchemeCandidate {
  sub_strand: string | null;
  additional_info: string | null;
  created_at: string;
}

export interface SchemeResourceIdentity {
  userId: string;
  grade: string;
  subject: string;
  term: string;
  weekNumber: number | null;
}

const textFields = [
  "strand",
  "subStrand",
  "specificLearningOutcome",
  "keyInquiryQuestion",
  "learningExperiences",
  "learningResources",
  "assessmentMethods",
  "reflection",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toText(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}

export function parseSchemeRows(value: unknown): SchemeRow[] | null {
  if (!Array.isArray(value)) return null;

  const rows: SchemeRow[] = [];
  for (const candidate of value) {
    if (!isRecord(candidate)) return null;
    const week = Number(candidate.week);
    const lesson = Number(candidate.lesson);
    if (!Number.isFinite(week) || week < 1 || !Number.isFinite(lesson) || lesson < 1) {
      return null;
    }

    const row: Record<string, string | number> = { week, lesson };
    for (const field of textFields) {
      const text = toText(candidate[field]);
      if (text === null) return null;
      row[field] = text;
    }
    rows.push(row as unknown as SchemeRow);
  }

  return rows;
}

function storedWeekNumber(inputParams: unknown): number | null {
  if (!isRecord(inputParams)) return null;
  const value = Number(inputParams.weekNumber);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function matchesSavedSchemeIdentity(
  resource: SavedSchemeCandidate,
  identity: SchemeResourceIdentity,
): boolean {
  if (
    resource.resource_type !== "scheme" ||
    resource.user_id !== identity.userId ||
    resource.grade !== identity.grade ||
    resource.subject !== identity.subject ||
    resource.term !== identity.term
  ) {
    return false;
  }

  if (identity.weekNumber === null) return resource.strand !== "Weekly Plan";
  if (resource.strand !== "Weekly Plan") return false;

  if (storedWeekNumber(resource.input_params) === identity.weekNumber) return true;
  return parseSchemeRows(resource.content)?.some((row) => row.week === identity.weekNumber) ?? false;
}
