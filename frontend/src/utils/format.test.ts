import { describe, expect, it } from "vitest";
import { formatCurrency, formatNumber, formatThaiDate, sqKmToRai, translateStatus } from "@/utils/format";

describe("formatThaiDate", () => {
  it("converts an ISO date to a Buddhist-era Thai date string", () => {
    expect(formatThaiDate("2026-07-22")).toBe("22 ก.ค. 2569");
  });

  it("returns a dash for missing input", () => {
    expect(formatThaiDate(null)).toBe("-");
    expect(formatThaiDate(undefined)).toBe("-");
  });
});

describe("formatNumber", () => {
  it("formats with thousands separators", () => {
    expect(formatNumber(1234567)).toBe("1,234,567");
  });

  it("respects the requested decimal digits", () => {
    expect(formatNumber(12.345, 2)).toBe("12.35");
  });

  it("returns a dash for null/undefined", () => {
    expect(formatNumber(null)).toBe("-");
  });
});

describe("formatCurrency", () => {
  it("appends the Thai baht unit", () => {
    expect(formatCurrency(1000)).toBe("1,000 บาท");
  });
});

describe("sqKmToRai", () => {
  it("converts square kilometres to rai using the 625 rai/sq km factor", () => {
    expect(sqKmToRai(1)).toBe(625);
    expect(sqKmToRai(2)).toBe(1250);
  });
});

describe("translateStatus", () => {
  it("translates known status codes to Thai", () => {
    expect(translateStatus("critical")).toBe("วิกฤต");
    expect(translateStatus("active")).toBe("กำลังเกิดเหตุ");
  });

  it("falls back to the raw value for unknown codes", () => {
    expect(translateStatus("unknown_code")).toBe("unknown_code");
  });
});
