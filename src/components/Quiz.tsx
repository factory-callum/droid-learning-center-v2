"use client";

import { useState, useCallback, useId } from "react";

type QuizState = "initial" | "selected" | "correct" | "incorrect" | "no-selection";

interface QuizProps {
  /** The question text to display. */
  question: string;
  /** Array of answer option strings (3–4 options). */
  options: string[];
  /** Zero-based index of the correct answer. */
  correctIndex: number;
  /** Explanation shown after checking the answer. */
  explanation: string;
}

/**
 * Quiz — An interactive multiple-choice quiz component for MDX content.
 *
 * Client component. Supports single-select, check/reset, keyboard accessible.
 * Uses Factory brand colors: orange accent, green success, red error.
 *
 * @example
 * <Quiz
 *   question="What command starts a Droid session?"
 *   options={["droid start", "droid init", "droid run", "droid begin"]}
 *   correctIndex={0}
 *   explanation="The `droid start` command initializes a new interactive session."
 * />
 */
export function Quiz({ question, options, correctIndex, explanation }: QuizProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [quizState, setQuizState] = useState<QuizState>("initial");
  const instanceId = useId();

  const handleSelect = useCallback(
    (index: number) => {
      // Allow selection only in initial, selected, no-selection, or incorrect states
      if (quizState === "correct") return;
      setSelectedIndex(index);
      setQuizState("selected");
    },
    [quizState]
  );

  const handleCheck = useCallback(() => {
    if (selectedIndex === null) {
      setQuizState("no-selection");
      return;
    }
    if (selectedIndex === correctIndex) {
      setQuizState("correct");
    } else {
      setQuizState("incorrect");
    }
  }, [selectedIndex, correctIndex]);

  const handleReset = useCallback(() => {
    setSelectedIndex(null);
    setQuizState("initial");
  }, []);

  const handleOptionKeyDown = useCallback(
    (event: React.KeyboardEvent, index: number) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleSelect(index);
      }
    },
    [handleSelect]
  );

  const feedbackId = `quiz-feedback-${instanceId}`;
  const isChecked = quizState === "correct" || quizState === "incorrect";

  return (
    <div className="my-8 rounded-md border border-dashed border-neutral-700 bg-dark-base-secondary p-6">
      {/* Question */}
      <h4 className="mb-4 font-mono text-base font-semibold text-light-base-primary">
        {question}
      </h4>

      {/* Options */}
      <div className="mb-4 flex flex-col gap-2" role="radiogroup" aria-label={question}>
        {options.map((option, index) => {
          const isSelected = selectedIndex === index;
          const isCorrectOption = index === correctIndex;

          let optionClasses =
            "w-full min-h-[44px] cursor-pointer rounded-md border px-4 py-3 text-left text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-accent-100 focus:ring-offset-1 focus:ring-offset-dark-base-primary";

          if (quizState === "correct" && isCorrectOption) {
            optionClasses +=
              " border-[var(--color-success)] bg-[rgba(34,197,94,0.12)] text-[var(--color-success)]";
          } else if (quizState === "incorrect" && isSelected) {
            optionClasses +=
              " border-[var(--color-error)] bg-[rgba(239,68,68,0.12)] text-[var(--color-error)]";
          } else if (quizState === "incorrect" && isCorrectOption) {
            // Subtly indicate the correct answer on incorrect check
            optionClasses +=
              " border-neutral-700 bg-dark-base-secondary text-neutral-300";
          } else if (isSelected) {
            optionClasses +=
              " border-accent-100 bg-[rgba(239,111,46,0.12)] text-accent-100";
          } else {
            optionClasses +=
              " border-neutral-800 bg-dark-base-primary text-neutral-200 hover:border-neutral-600 hover:text-neutral-100";
          }

          return (
            <button
              key={index}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={0}
              className={optionClasses}
              onClick={() => handleSelect(index)}
              onKeyDown={(e) => handleOptionKeyDown(e, index)}
              disabled={quizState === "correct"}
            >
              <span className="mr-2 inline-block font-mono text-xs font-bold opacity-60">
                {String.fromCharCode(65 + index)}.
              </span>
              {option}
            </button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleCheck}
          disabled={quizState === "correct"}
          className="min-h-[44px] rounded-sm bg-accent-100 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wide text-dark-base-primary transition-colors duration-150 hover:bg-accent-200 focus:outline-none focus:ring-2 focus:ring-accent-100 focus:ring-offset-1 focus:ring-offset-dark-base-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Check Answer
        </button>
        {isChecked && (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] rounded-sm border border-neutral-700 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wide text-neutral-300 transition-colors duration-150 hover:border-neutral-500 hover:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-accent-100 focus:ring-offset-1 focus:ring-offset-dark-base-primary"
          >
            Reset
          </button>
        )}
      </div>

      {/* Feedback */}
      <div id={feedbackId} aria-live="polite" className="mt-4 min-h-[1.5rem]">
        {quizState === "no-selection" && (
          <p className="text-sm text-[var(--color-warning)]">
            Please select an answer before checking.
          </p>
        )}
        {quizState === "correct" && (
          <div className="rounded-md border border-[var(--color-success)] bg-[rgba(34,197,94,0.08)] p-3">
            <p className="mb-1 font-mono text-sm font-semibold text-[var(--color-success)]">
              ✓ Correct!
            </p>
            <p className="text-sm text-neutral-200">{explanation}</p>
          </div>
        )}
        {quizState === "incorrect" && (
          <div className="rounded-md border border-[var(--color-error)] bg-[rgba(239,68,68,0.08)] p-3">
            <p className="font-mono text-sm font-semibold text-[var(--color-error)]">
              ✗ Incorrect. Try again!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
