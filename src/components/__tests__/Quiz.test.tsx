import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";
import { Quiz } from "../Quiz";

const defaultProps = {
  question: "What is Factory?",
  options: ["A build tool", "An AI coding platform", "A CI/CD service", "A text editor"],
  correctIndex: 1,
  explanation: "Factory is an AI coding platform that helps developers write better code.",
};

describe("Quiz", () => {
  // --- Rendering ---
  it("renders the question text", () => {
    render(<Quiz {...defaultProps} />);
    expect(screen.getByText("What is Factory?")).toBeInTheDocument();
  });

  it("renders all answer options", () => {
    render(<Quiz {...defaultProps} />);
    for (const option of defaultProps.options) {
      expect(screen.getByText(option)).toBeInTheDocument();
    }
  });

  it("renders a Check Answer button", () => {
    render(<Quiz {...defaultProps} />);
    expect(screen.getByRole("button", { name: /check answer/i })).toBeInTheDocument();
  });

  it("does not render Reset button initially", () => {
    render(<Quiz {...defaultProps} />);
    expect(screen.queryByRole("button", { name: /reset/i })).not.toBeInTheDocument();
  });

  it("renders options with radio role", () => {
    render(<Quiz {...defaultProps} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(4);
  });

  it("renders options inside a radiogroup", () => {
    render(<Quiz {...defaultProps} />);
    const group = screen.getByRole("radiogroup");
    expect(group).toBeInTheDocument();
  });

  it("renders option labels with A/B/C/D prefixes", () => {
    render(<Quiz {...defaultProps} />);
    expect(screen.getByText("A.")).toBeInTheDocument();
    expect(screen.getByText("B.")).toBeInTheDocument();
    expect(screen.getByText("C.")).toBeInTheDocument();
    expect(screen.getByText("D.")).toBeInTheDocument();
  });

  // --- Single-select behavior ---
  it("selects an option on click", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    const option = screen.getByText("An AI coding platform");
    await user.click(option);

    const radio = option.closest("[role='radio']");
    expect(radio).toHaveAttribute("aria-checked", "true");
  });

  it("only one option can be selected at a time (single-select)", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByText("A CI/CD service"));

    const radios = screen.getAllByRole("radio");
    const checked = radios.filter((r) => r.getAttribute("aria-checked") === "true");
    expect(checked).toHaveLength(1);
    expect(within(checked[0]).getByText("A CI/CD service")).toBeInTheDocument();
  });

  // --- Correct answer feedback ---
  it("shows success feedback when correct answer is checked", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("An AI coding platform"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));

    expect(screen.getByText(/correct/i)).toBeInTheDocument();
    expect(screen.getByText(defaultProps.explanation)).toBeInTheDocument();
  });

  it("disables options after correct answer", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("An AI coding platform"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));

    const radios = screen.getAllByRole("radio");
    for (const radio of radios) {
      expect(radio).toBeDisabled();
    }
  });

  it("disables Check Answer button after correct answer", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("An AI coding platform"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));

    expect(screen.getByRole("button", { name: /check answer/i })).toBeDisabled();
  });

  // --- Incorrect answer feedback ---
  it("shows error feedback when incorrect answer is checked", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));

    expect(screen.getByText(/incorrect/i)).toBeInTheDocument();
  });

  it("does not show explanation on incorrect answer", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));

    expect(screen.queryByText(defaultProps.explanation)).not.toBeInTheDocument();
  });

  // --- No-selection prompt ---
  it("shows prompt when Check is clicked without selection", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByRole("button", { name: /check answer/i }));

    expect(screen.getByText(/please select an answer/i)).toBeInTheDocument();
  });

  // --- Reset behavior ---
  it("shows Reset button after checking", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));

    expect(screen.getByRole("button", { name: /reset/i })).toBeInTheDocument();
  });

  it("clears selection and feedback on Reset", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    await user.click(screen.getByRole("button", { name: /reset/i }));

    // Feedback gone
    expect(screen.queryByText(/incorrect/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/correct/i)).not.toBeInTheDocument();

    // No option selected
    const radios = screen.getAllByRole("radio");
    for (const radio of radios) {
      expect(radio).toHaveAttribute("aria-checked", "false");
    }

    // Reset button gone
    expect(screen.queryByRole("button", { name: /reset/i })).not.toBeInTheDocument();
  });

  // --- Keyboard accessibility ---
  it("options are focusable via Tab", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    await user.tab();
    const radios = screen.getAllByRole("radio");
    expect(radios[0]).toHaveFocus();
  });

  it("selects option on Enter key", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    const radios = screen.getAllByRole("radio");
    radios[1].focus();
    await user.keyboard("{Enter}");

    expect(radios[1]).toHaveAttribute("aria-checked", "true");
  });

  it("selects option on Space key", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    const radios = screen.getAllByRole("radio");
    radios[2].focus();
    await user.keyboard(" ");

    expect(radios[2]).toHaveAttribute("aria-checked", "true");
  });

  it("can complete full keyboard flow: Tab → Space → Tab to Check → Enter", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    // Tab to first option
    await user.tab();
    // Tab to correct option (index 1)
    await user.tab();
    // Select with Space
    await user.keyboard(" ");

    // Tab through remaining options to Check Answer button
    await user.tab(); // option 2
    await user.tab(); // option 3
    await user.tab(); // Check Answer button

    const checkBtn = screen.getByRole("button", { name: /check answer/i });
    expect(checkBtn).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(screen.getByText(/correct/i)).toBeInTheDocument();
  });

  // --- Repeated wrong attempts ---
  it("handles 3+ consecutive wrong attempts without stacking messages", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    // First wrong attempt
    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    expect(screen.getAllByText(/incorrect/i)).toHaveLength(1);

    // Second wrong attempt — select different wrong option
    await user.click(screen.getByText("A CI/CD service"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    // Should still have only 1 incorrect message (not stacked)
    expect(screen.getAllByText(/incorrect/i)).toHaveLength(1);

    // Third wrong attempt
    await user.click(screen.getByText("A text editor"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    expect(screen.getAllByText(/incorrect/i)).toHaveLength(1);

    // Now select correct answer — should work
    await user.click(screen.getByText("An AI coding platform"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    expect(screen.getByText(/correct/i)).toBeInTheDocument();
    expect(screen.queryByText(/incorrect/i)).not.toBeInTheDocument();
  });

  it("handles reset after wrong attempt then re-attempt", async () => {
    const user = userEvent.setup();
    render(<Quiz {...defaultProps} />);

    // Wrong attempt
    await user.click(screen.getByText("A build tool"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    expect(screen.getByText(/incorrect/i)).toBeInTheDocument();

    // Reset
    await user.click(screen.getByRole("button", { name: /reset/i }));
    expect(screen.queryByText(/incorrect/i)).not.toBeInTheDocument();

    // Correct attempt
    await user.click(screen.getByText("An AI coding platform"));
    await user.click(screen.getByRole("button", { name: /check answer/i }));
    expect(screen.getByText(/correct/i)).toBeInTheDocument();
  });

  // --- 3-option quiz ---
  it("works with 3 options", () => {
    render(
      <Quiz
        question="How many?"
        options={["One", "Two", "Three"]}
        correctIndex={2}
        explanation="Three is correct."
      />
    );
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByText("C.")).toBeInTheDocument();
    expect(screen.queryByText("D.")).not.toBeInTheDocument();
  });

  // --- aria-live for feedback ---
  it("has an aria-live region for feedback", () => {
    const { container } = render(<Quiz {...defaultProps} />);
    const liveRegion = container.querySelector("[aria-live='polite']");
    expect(liveRegion).toBeInTheDocument();
  });
});
