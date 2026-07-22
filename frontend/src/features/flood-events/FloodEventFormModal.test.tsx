import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FloodEventFormModal } from "@/features/flood-events/FloodEventFormModal";

describe("FloodEventFormModal", () => {
  it("renders nothing when closed", () => {
    const { container } = render(<FloodEventFormModal open={false} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("blocks submission and shows errors when required fields are empty", async () => {
    const onSubmit = vi.fn();
    render(<FloodEventFormModal open onSubmit={onSubmit} onClose={vi.fn()} />);

    fireEvent.click(screen.getByText("บันทึก"));

    expect(await screen.findByText("กรุณากรอกรหัสเหตุการณ์")).toBeInTheDocument();
    expect(screen.getByText("กรุณากรอกชื่อเหตุการณ์")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the entered values", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<FloodEventFormModal open onSubmit={onSubmit} onClose={vi.fn()} />);

    fireEvent.input(screen.getByLabelText("รหัสเหตุการณ์"), { target: { value: "FL-TEST-100" } });
    fireEvent.input(screen.getByLabelText("ชื่อเหตุการณ์"), { target: { value: "เหตุการณ์ทดสอบ" } });
    fireEvent.input(screen.getByLabelText("วันที่เริ่มต้น"), { target: { value: "2026-01-01" } });
    fireEvent.click(screen.getByText("บันทึก"));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ event_code: "FL-TEST-100", event_name: "เหตุการณ์ทดสอบ", start_date: "2026-01-01" }),
      ),
    );
  });
});
