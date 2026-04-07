/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import type { ContentBlock } from "@/types";

/**
 * Tests for the mergeQuizzesIntoContent logic.
 * 
 * We re-implement the function here to test in isolation since it's not
 * exported from content-service (it's a module-private helper). The logic
 * is the same as in content-service.ts.
 */
function mergeQuizzesIntoContent(
  content: ContentBlock[],
  quizzes: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>
): ContentBlock[] {
  const hasQuizBlocks = content.some((b) => b.type === "quiz");
  if (hasQuizBlocks || quizzes.length === 0) {
    return content;
  }

  const quizBlocks: ContentBlock[] = quizzes.map((q) => ({
    type: "quiz" as const,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));

  return [...content, ...quizBlocks];
}

describe("mergeQuizzesIntoContent", () => {
  it("appends quizzes when content has no quiz blocks", () => {
    const content: ContentBlock[] = [
      { type: "heading", text: "Test Lesson", level: 2 },
      { type: "paragraph", text: "Some content here." },
      { type: "code", language: "bash", code: "echo hello" },
      { type: "callout", calloutType: "tip", text: "A tip!" },
    ];

    const quizzes = [
      {
        question: "What is 1+1?",
        options: ["1", "2", "3"],
        correctIndex: 1,
        explanation: "Basic math.",
      },
    ];

    const result = mergeQuizzesIntoContent(content, quizzes);

    expect(result).toHaveLength(5);
    expect(result[4].type).toBe("quiz");
    expect(result[4].question).toBe("What is 1+1?");
    expect(result[4].options).toEqual(["1", "2", "3"]);
    expect(result[4].correctIndex).toBe(1);
    expect(result[4].explanation).toBe("Basic math.");
  });

  it("does not modify content when quiz blocks already exist", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "Intro text." },
      {
        type: "quiz",
        question: "Inline quiz?",
        options: ["A", "B"],
        correctIndex: 0,
        explanation: "Already here.",
      },
    ];

    const quizzes = [
      {
        question: "Inline quiz?",
        options: ["A", "B"],
        correctIndex: 0,
        explanation: "Already here.",
      },
    ];

    const result = mergeQuizzesIntoContent(content, quizzes);

    expect(result).toHaveLength(2);
    expect(result).toBe(content); // returns same reference
  });

  it("returns content unchanged when no quizzes to merge", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "No quizzes." },
    ];

    const result = mergeQuizzesIntoContent(content, []);

    expect(result).toHaveLength(1);
    expect(result).toBe(content);
  });

  it("handles multiple quizzes", () => {
    const content: ContentBlock[] = [
      { type: "paragraph", text: "Content" },
    ];

    const quizzes = [
      {
        question: "Q1?",
        options: ["A", "B"],
        correctIndex: 0,
        explanation: "E1",
      },
      {
        question: "Q2?",
        options: ["C", "D", "E"],
        correctIndex: 2,
        explanation: "E2",
      },
    ];

    const result = mergeQuizzesIntoContent(content, quizzes);

    expect(result).toHaveLength(3);
    expect(result[1].type).toBe("quiz");
    expect(result[1].question).toBe("Q1?");
    expect(result[2].type).toBe("quiz");
    expect(result[2].question).toBe("Q2?");
    expect(result[2].correctIndex).toBe(2);
  });

  it("handles empty content with quizzes", () => {
    const content: ContentBlock[] = [];

    const quizzes = [
      {
        question: "Only quiz?",
        options: ["Yes", "No"],
        correctIndex: 0,
        explanation: "It's the only one.",
      },
    ];

    const result = mergeQuizzesIntoContent(content, quizzes);

    expect(result).toHaveLength(1);
    expect(result[0].type).toBe("quiz");
    expect(result[0].question).toBe("Only quiz?");
  });
});
