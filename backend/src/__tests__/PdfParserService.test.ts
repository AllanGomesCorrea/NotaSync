import { describe, it, expect } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { PdfParserService } from "../application/services/PdfParserService";

const parser = new PdfParserService();
const extractValues = (parser as unknown as Record<string, (line: string) => string[]>)["extractValues"].bind(parser);
const parseMoney = (parser as unknown as Record<string, (value: string | undefined) => number | null>)["parseMoney"].bind(parser);
const asExpense = (parser as unknown as Record<string, (value: number | null) => number | null>)["asExpense"].bind(parser);

describe("PdfParserService — extractValues", () => {
  it("should associate C/D with preceding number", () => {
    expect(extractValues("2,00 0,00   C 0,00 0,00 0,00")).toEqual([
      "2,00", "0,00 C", "0,00", "0,00", "0,00",
    ]);
  });

  it("should associate D with preceding number", () => {
    expect(extractValues("0,00   0,01   D 0,00   0,64   0,36")).toEqual([
      "0,00", "0,01 D", "0,00", "0,64", "0,36",
    ]);
  });

  it("should skip standalone C/D tokens not preceded by a number", () => {
    expect(extractValues("0,00 0,00   2,00 C C   D 1,00 0,00")).toEqual([
      "0,00", "0,00", "2,00 C", "1,00", "0,00",
    ]);
  });

  it("should handle multiple C/D interspersed", () => {
    expect(extractValues("0,00   0,00   C 0,00   C 0,99   C   C 1,00   0,99")).toEqual([
      "0,00", "0,00 C", "0,00 C", "0,99 C", "1,00", "0,99",
    ]);
  });

  it("should handle line with no C/D", () => {
    expect(extractValues("1,00 2,00 3,00")).toEqual(["1,00", "2,00", "3,00"]);
  });

  it("should return empty for empty line", () => {
    expect(extractValues("")).toEqual([]);
  });
});

describe("PdfParserService — parseMoney (C/D sign)", () => {
  it("should return positive for C suffix", () => {
    expect(parseMoney("2,00 C")).toBe(2.0);
  });

  it("should return negative for D suffix", () => {
    expect(parseMoney("0,01 D")).toBe(-0.01);
  });

  it("should return positive when no suffix", () => {
    expect(parseMoney("1.234,56")).toBe(1234.56);
  });

  it("should return null for undefined", () => {
    expect(parseMoney(undefined)).toBeNull();
  });

  it("should return null for non-numeric", () => {
    expect(parseMoney("abc")).toBeNull();
  });

  it("should handle zero with D suffix as negative zero", () => {
    const result = parseMoney("0,00 D");
    expect(result).toBe(-0);
  });
});

describe("PdfParserService — asExpense", () => {
  it("should make positive values negative", () => {
    expect(asExpense(0.64)).toBe(-0.64);
  });

  it("should keep negative values negative", () => {
    expect(asExpense(-0.01)).toBe(-0.01);
  });

  it("should keep null as null", () => {
    expect(asExpense(null)).toBeNull();
  });

  it("should keep zero as zero", () => {
    expect(asExpense(0)).toBe(0);
  });
});
