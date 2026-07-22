import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginPage } from "@/pages/LoginPage";
import { useAuthStore } from "@/stores/authStore";

vi.mock("@/api/auth", () => ({
  login: vi.fn(),
  fetchCurrentUser: vi.fn(),
}));

import { fetchCurrentUser, login } from "@/api/auth";

function renderLoginPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ accessToken: null, refreshToken: null, user: null });
  });

  it("shows validation errors when submitted empty", async () => {
    renderLoginPage();
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    expect(await screen.findByText("กรุณากรอกอีเมล")).toBeInTheDocument();
    expect(screen.getByText("กรุณากรอกรหัสผ่าน")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("logs in successfully and stores the session", async () => {
    vi.mocked(login).mockResolvedValue({
      access_token: "access-token",
      refresh_token: "refresh-token",
      token_type: "bearer",
    });
    vi.mocked(fetchCurrentUser).mockResolvedValue({
      id: "1",
      email: "admin@flood.go.th",
      full_name: "ผู้ดูแลระบบ",
      role: "administrator",
      organization: null,
      is_active: true,
    });

    renderLoginPage();
    fireEvent.change(screen.getByPlaceholderText("admin@flood.go.th"), {
      target: { value: "admin@flood.go.th" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), { target: { value: "Admin@12345" } });
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    await waitFor(() => expect(login).toHaveBeenCalledWith({ email: "admin@flood.go.th", password: "Admin@12345" }));
    await waitFor(() => expect(useAuthStore.getState().accessToken).toBe("access-token"));
  });

  it("shows a server error message when login fails", async () => {
    vi.mocked(login).mockRejectedValue(new Error("network error"));
    renderLoginPage();

    fireEvent.change(screen.getByPlaceholderText("admin@flood.go.th"), {
      target: { value: "wrong@flood.go.th" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), { target: { value: "wrong-password" } });
    fireEvent.click(screen.getByRole("button", { name: "เข้าสู่ระบบ" }));

    expect(await screen.findByText("เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")).toBeInTheDocument();
  });
});
