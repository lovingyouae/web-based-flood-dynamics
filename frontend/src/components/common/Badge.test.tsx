import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "@/components/common/Badge";

describe("Badge", () => {
  it("renders the given label", () => {
    render(<Badge label="วิกฤต" tone="rose" />);
    expect(screen.getByText("วิกฤต")).toBeInTheDocument();
  });

  it("defaults to the slate tone when none is given", () => {
    render(<Badge label="ปกติ" />);
    expect(screen.getByText("ปกติ")).toHaveClass("bg-slate-100");
  });
});
