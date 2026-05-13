import { describe, expect, it } from "vitest";
import {
  isLocalizedPrice,
  parseLocalizedPrice,
  parseLocalizedPriceParts
} from "../src/index.js";
import type { ParseLocalizedPriceOptions } from "../src/index.js";

describe("parseLocalizedPrice", () => {
  it("parses European prices with symbol, grouping, and comma decimals", () => {
    const result = parseLocalizedPrice("€1.234,56");

    expect(result).toMatchObject({
      ok: true,
      value: 1234.56,
      decimal: "1234.56",
      currency: { symbol: "€", code: "EUR" },
      separators: { decimal: ",", group: "." }
    });
  });

  it("parses US-style prices with code-like symbol and dot decimals", () => {
    const result = parseLocalizedPrice("US$ 1,234.56");

    expect(result).toMatchObject({
      ok: true,
      decimal: "1234.56",
      currency: { symbol: "US$", code: "USD" },
      separators: { decimal: ".", group: "," }
    });
  });

  it("parses negative prices with trailing sign", () => {
    const result = parseLocalizedPrice("$8,202.97-");

    expect(result).toMatchObject({
      ok: true,
      decimal: "-8202.97",
      amount: { sign: -1, integer: "8202", fraction: "97", scale: 2 }
    });
  });

  it("supports spaces, non-breaking spaces, and non-Latin currency text", () => {
    const result = parseLocalizedPrice("1\u202f234,56 руб");

    expect(result).toMatchObject({
      ok: true,
      decimal: "1234.56",
      currency: { symbol: "руб", code: "RUB" },
      separators: { decimal: ",", group: "space" }
    });
  });

  it("recognizes Swiss-style typographic apostrophe grouping", () => {
    const result = parseLocalizedPrice("CHF 1’234.50");

    expect(result).toMatchObject({
      ok: true,
      decimal: "1234.50",
      currency: { symbol: "CHF", code: "CHF" },
      separators: { decimal: ".", group: "apostrophe" }
    });
  });

  it("returns null parts for invalid input", () => {
    expect(parseLocalizedPriceParts("EUR")).toBeNull();
  });

  it("reports empty input", () => {
    const result = parseLocalizedPrice("   ");

    expect(result.ok).toBe(false);
    expect(result.issues[0]?.code).toBe("empty_input");
  });

  it("reports ambiguous repeated separators", () => {
    const result = parseLocalizedPrice("12,34,56");

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain("ambiguous_separators");
  });

  it("reports invalid grouping", () => {
    const result = parseLocalizedPrice("1,23,456.78");

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain("invalid_grouping");
  });

  it("honors explicit decimal separators", () => {
    const result = parseLocalizedPrice("1.234", { decimalSeparator: "." });

    expect(result).toMatchObject({
      ok: false
    });
    expect(result.issues.map((issue) => issue.code)).toContain("too_many_fraction_digits");
  });

  it("can reject negative prices", () => {
    const result = parseLocalizedPrice("-12,50 €", { allowNegative: false });

    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain("negative_not_allowed");
  });

  it("uses defaults when optional settings are explicitly undefined", () => {
    const options = {
      decimalSeparator: undefined,
      allowNegative: undefined,
      allowCurrencyCode: undefined,
      maxFractionDigits: undefined
    } as unknown as ParseLocalizedPriceOptions;
    const result = parseLocalizedPrice("€1.234,56", options);

    expect(result).toMatchObject({
      ok: true,
      decimal: "1234.56"
    });
  });

  it("offers a boolean validation helper", () => {
    expect(isLocalizedPrice("CHF 19.90")).toBe(true);
    expect(isLocalizedPrice("free")).toBe(false);
  });
});
