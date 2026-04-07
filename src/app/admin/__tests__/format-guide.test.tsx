/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import FormatGuidePage from "../format-guide/page";

// Mock next/link
vi.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("FormatGuidePage", () => {
  it("renders the format guide page title", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Document Format Guide" })
    ).toBeInTheDocument();
  });

  it("has a back link to upload page", () => {
    render(<FormatGuidePage />);
    const backLinks = screen.getAllByRole("link", { name: /Back to Upload/ });
    expect(backLinks.length).toBeGreaterThanOrEqual(1);
    expect(backLinks[0]).toHaveAttribute("href", "/admin/upload");
  });

  it("shows headings section with examples", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Headings" })
    ).toBeInTheDocument();
    expect(screen.getByText(/# Lesson Title/)).toBeInTheDocument();
  });

  it("shows quiz syntax section", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Quiz Blocks" })
    ).toBeInTheDocument();
    // Multiple elements contain [quiz], verify at least one exists
    expect(screen.getAllByText(/\[quiz\]/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/\*A:/).length).toBeGreaterThanOrEqual(1);
  });

  it("shows callout syntax section", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Callout Boxes" })
    ).toBeInTheDocument();
    expect(screen.getByText(/\[tip\]/)).toBeInTheDocument();
    expect(screen.getByText(/\[warning\]/)).toBeInTheDocument();
    expect(screen.getByText(/\[info\]/)).toBeInTheDocument();
  });

  it("shows code block syntax section", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Code Blocks" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/typescript, javascript, bash/)
    ).toBeInTheDocument();
  });

  it("shows lists and tables section", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: /Lists.*Tables/ })
    ).toBeInTheDocument();
  });

  it("shows inline formatting section", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Inline Formatting" })
    ).toBeInTheDocument();
  });

  it("shows tips for best results section", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getByRole("heading", { name: "Tips for Best Results" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/first paragraph after the title/)
    ).toBeInTheDocument();
  });

  it("mentions .docx heading style support", () => {
    render(<FormatGuidePage />);
    expect(
      screen.getAllByText(/Word heading styles/).length
    ).toBeGreaterThanOrEqual(1);
  });
});
