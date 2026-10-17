import { describe, expect, it } from "vitest";
import { runDemoTrace } from "@/lib/rag-studio-data";

describe("RAG demo trace", () => {
  it("returns cited evidence for a question covered by the sample corpus", () => {
    const result = runDemoTrace("How long do you retain customer data after a contract ends?");

    expect(result.answerable).toBe(true);
    expect(result.answer).toContain("30 days");
    expect(result.sources.length).toBeGreaterThan(0);
    expect(result.stages.map((stage) => stage.id)).toEqual([
      "rewrite",
      "bm25",
      "vector",
      "fusion",
      "rerank",
      "gate",
      "generate",
    ]);
  });

  it("abstains and stops generation when the sample corpus has no answer", () => {
    const result = runDemoTrace("What is the weather on the moon?");

    expect(result.answerable).toBe(false);
    expect(result.answer).toContain("couldn’t find enough evidence");
    expect(result.stages.find((stage) => stage.id === "gate")?.state).toBe("attention");
    expect(result.stages.find((stage) => stage.id === "generate")?.state).toBe("idle");
    expect(result.stages.at(-1)?.latency).toBe(0);
  });
});
