import { describe, expect, it } from "vitest";
import { withProviderFallback } from "../../supabase/functions/_shared/provider-fallback.ts";

describe("scheme-generation provider fallback", () => {
  it("uses Gemini first and falls back to Groq when Gemini fails", async () => {
    const calls: string[] = [];
    const rows = [{ week: 1, lesson: 1 }];

    const result = await withProviderFallback([
      {
        name: "Gemini",
        configured: true,
        run: async () => {
          calls.push("Gemini");
          throw new Error("Gemini unavailable");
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

    expect(calls).toEqual(["Gemini", "Groq"]);
    expect(result).toBe(rows);
  });

  it("does not call Groq when Gemini succeeds", async () => {
    const calls: string[] = [];
    const result = await withProviderFallback([
      {
        name: "Gemini",
        configured: true,
        run: async () => {
          calls.push("Gemini");
          return "generated rows";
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

    expect(calls).toEqual(["Gemini"]);
    expect(result).toBe("generated rows");
  });

  it("skips providers without configured keys", async () => {
    const calls: string[] = [];
    const result = await withProviderFallback([
      {
        name: "Gemini",
        configured: false,
        run: async () => {
          calls.push("Gemini");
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