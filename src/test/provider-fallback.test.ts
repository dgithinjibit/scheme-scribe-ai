import { describe, expect, it } from "vitest";
import { withProviderFallback } from "../../supabase/functions/_shared/provider-fallback.ts";

describe("scheme-generation provider fallback", () => {
  it("tries Gemini primary, Gemini backup, then Groq when earlier providers fail", async () => {
    const calls: string[] = [];
    const rows = [{ week: 1, lesson: 1 }];

    const result = await withProviderFallback([
      {
        name: "Gemini primary key",
        configured: true,
        run: async () => {
          calls.push("Gemini primary key");
          throw new Error("Gemini quota exhausted");
        },
      },
      {
        name: "Gemini backup key",
        configured: true,
        run: async () => {
          calls.push("Gemini backup key");
          throw new Error("Gemini backup unavailable");
        },
      },
      {
        name: "Groq",
        configured: true,
        run: async () => {
          calls.push("Groq");
          return rows;
        },
      },
    ]);

    expect(calls).toEqual(["Gemini primary key", "Gemini backup key", "Groq"]);
    expect(result).toBe(rows);
  });

  it("uses the backup Gemini key before Groq and stops when it succeeds", async () => {
    const calls: string[] = [];
    const result = await withProviderFallback([
      {
        name: "Gemini primary key",
        configured: true,
        run: async () => {
          calls.push("Gemini primary key");
          throw new Error("Gemini quota exhausted");
        },
      },
      {
        name: "Gemini backup key",
        configured: true,
        run: async () => {
          calls.push("Gemini backup key");
          return "generated rows from backup";
        },
      },
      {
        name: "Groq",
        configured: true,
        run: async () => {
          calls.push("Groq");
          return "fallback rows";
        },
      },
    ]);

    expect(calls).toEqual(["Gemini primary key", "Gemini backup key"]);
    expect(result).toBe("generated rows from backup");
  });

  it("skips providers without configured keys", async () => {
    const calls: string[] = [];
    const result = await withProviderFallback([
      {
        name: "Gemini primary key",
        configured: false,
        run: async () => {
          calls.push("Gemini");
          return "unused";
        },
      },
      {
        name: "Gemini backup key",
        configured: false,
        run: async () => {
          calls.push("Gemini backup key");
          return "unused";
        },
      },
      {
        name: "Groq",
        configured: true,
        run: async () => {
          calls.push("Groq");
          return "Groq rows";
        },
      },
    ]);

    expect(calls).toEqual(["Groq"]);
    expect(result).toBe("Groq rows");
  });
});