import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <ConfirmDialog open={false} title="ลบข้อมูล" onCancel={() => {}} onConfirm={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("calls onConfirm and onCancel from the respective buttons", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="ยืนยันการลบเหตุการณ์" onCancel={onCancel} onConfirm={onConfirm} />);

    expect(screen.getByText("ยืนยันการลบเหตุการณ์")).toBeInTheDocument();
    fireEvent.click(screen.getByText("ยืนยัน"));
    expect(onConfirm).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText("ยกเลิก"));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
