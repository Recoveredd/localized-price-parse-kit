export type PriceParseIssueCode =
  | "empty_input"
  | "no_digits"
  | "negative_not_allowed"
  | "ambiguous_separators"
  | "invalid_grouping"
  | "too_many_fraction_digits";

export type PriceParseIssue = {
  code: PriceParseIssueCode;
  message: string;
};

export type CurrencyInfo = {
  symbol?: string;
  code?: string;
};

export type PriceAmountParts = {
  sign: 1 | -1;
  integer: string;
  fraction: string;
  scale: number;
};

export type PriceSeparators = {
  decimal?: "." | ",";
  group?: "." | "," | "space" | "apostrophe";
};

export type ParseLocalizedPriceOptions = {
  decimalSeparator?: "." | "," | "auto";
  allowNegative?: boolean;
  allowCurrencyCode?: boolean;
  maxFractionDigits?: number;
};

type ResolvedParseLocalizedPriceOptions = {
  decimalSeparator: "." | "," | "auto";
  allowNegative: boolean;
  allowCurrencyCode: boolean;
  maxFractionDigits: number;
};

export type ParseLocalizedPriceSuccess = {
  ok: true;
  input: string;
  value: number;
  decimal: string;
  amount: PriceAmountParts;
  currency: CurrencyInfo;
  separators: PriceSeparators;
  issues: [];
};

export type ParseLocalizedPriceFailure = {
  ok: false;
  input: string;
  value: null;
  decimal: null;
  amount: null;
  currency: CurrencyInfo;
  separators: PriceSeparators;
  issues: PriceParseIssue[];
};

export type ParseLocalizedPriceResult =
  | ParseLocalizedPriceSuccess
  | ParseLocalizedPriceFailure;

const DEFAULT_OPTIONS = {
  decimalSeparator: "auto",
  allowNegative: true,
  allowCurrencyCode: true,
  maxFractionDigits: 2
} as const;

const CURRENCY_SYMBOLS: Record<string, string> = {
  "$": "USD",
  "US$": "USD",
  "€": "EUR",
  "£": "GBP",
  "¥": "JPY",
  "₪": "ILS",
  "₹": "INR",
  "₩": "KRW",
  "₽": "RUB",
  "руб": "RUB",
  "R$": "BRL",
  "A$": "AUD",
  "C$": "CAD",
  "CHF": "CHF",
  "DKK": "DKK",
  "NOK": "NOK",
  "SEK": "SEK",
  "USD": "USD",
  "EUR": "EUR",
  "GBP": "GBP",
  "BRL": "BRL",
  "CAD": "CAD",
  "AUD": "AUD",
  "ILS": "ILS",
  "RUB": "RUB"
};

const CURRENCY_PATTERN =
  /(US\$|R\$|A\$|C\$|CHF|DKK|NOK|SEK|USD|EUR|GBP|BRL|CAD|AUD|ILS|RUB|руб|[$€£¥₪₹₩₽])/iu;

export function parseLocalizedPrice(
  input: unknown,
  options: ParseLocalizedPriceOptions = {}
): ParseLocalizedPriceResult {
  const normalizedInput = typeof input === "string" ? input : String(input ?? "");
  const settings = resolveOptions(options);
  const issues: PriceParseIssue[] = [];
  const currency = detectCurrency(normalizedInput, settings.allowCurrencyCode);
  const separators: PriceSeparators = {};
  const trimmed = normalizedInput.trim();

  if (trimmed.length === 0) {
    return failure(normalizedInput, currency, separators, issue("empty_input", "Input is empty."));
  }

  const sign = detectSign(trimmed);
  if (sign === -1 && !settings.allowNegative) {
    issues.push(issue("negative_not_allowed", "Negative prices are not allowed."));
  }

  const numericText = stripToNumberText(trimmed);
  const digits = numericText.replace(/\D/g, "");
  if (digits.length === 0) {
    issues.push(issue("no_digits", "Input does not contain digits."));
    return failure(normalizedInput, currency, separators, ...issues);
  }

  const resolvedSeparator = resolveDecimalSeparator(numericText, settings.decimalSeparator);
  if (resolvedSeparator.issue) {
    issues.push(resolvedSeparator.issue);
  }
  if (resolvedSeparator.decimal) {
    separators.decimal = resolvedSeparator.decimal;
  }

  const groupSeparator = detectGroupSeparator(numericText, resolvedSeparator.decimal);
  if (groupSeparator) {
    separators.group = groupSeparator;
  }

  const parts = splitNumber(numericText, resolvedSeparator.decimal);
  if (!isGroupingValid(parts.integerRaw, resolvedSeparator.decimal)) {
    issues.push(issue("invalid_grouping", "Thousands separators are not grouped consistently."));
  }
  if (parts.fraction.length > settings.maxFractionDigits) {
    issues.push(
      issue("too_many_fraction_digits", "Fraction has more digits than the configured maximum.")
    );
  }

  if (issues.length > 0) {
    return failure(normalizedInput, currency, separators, ...issues);
  }

  const integer = trimLeadingZeroes(parts.integerDigits);
  const fraction = parts.fraction;
  const decimal = fraction.length > 0 ? `${sign === -1 ? "-" : ""}${integer}.${fraction}` : `${sign === -1 ? "-" : ""}${integer}`;
  const value = Number(decimal);

  return {
    ok: true,
    input: normalizedInput,
    value,
    decimal,
    amount: {
      sign,
      integer,
      fraction,
      scale: fraction.length
    },
    currency,
    separators,
    issues: []
  };
}

export function parseLocalizedPriceParts(
  input: unknown,
  options: ParseLocalizedPriceOptions = {}
): PriceAmountParts | null {
  const result = parseLocalizedPrice(input, options);
  return result.ok ? result.amount : null;
}

export function isLocalizedPrice(
  input: unknown,
  options: ParseLocalizedPriceOptions = {}
): boolean {
  return parseLocalizedPrice(input, options).ok;
}

function resolveOptions(
  options: ParseLocalizedPriceOptions
): ResolvedParseLocalizedPriceOptions {
  return {
    decimalSeparator: options.decimalSeparator ?? DEFAULT_OPTIONS.decimalSeparator,
    allowNegative: options.allowNegative ?? DEFAULT_OPTIONS.allowNegative,
    allowCurrencyCode: options.allowCurrencyCode ?? DEFAULT_OPTIONS.allowCurrencyCode,
    maxFractionDigits: options.maxFractionDigits ?? DEFAULT_OPTIONS.maxFractionDigits
  };
}

function detectCurrency(input: string, allowCurrencyCode: boolean | undefined): CurrencyInfo {
  const match = input.match(CURRENCY_PATTERN);
  if (!match?.[0]) {
    return {};
  }

  const symbol = match[0];
  const upper = symbol.toUpperCase();
  const code = CURRENCY_SYMBOLS[symbol] ?? CURRENCY_SYMBOLS[upper];
  const isCode = /^[A-Z]{3}$/.test(upper);

  if (isCode && !allowCurrencyCode) {
    return {};
  }

  return code ? { symbol, code } : { symbol };
}

function detectSign(input: string): 1 | -1 {
  return /^\s*[-−]/u.test(input) || /[-−]\s*$/u.test(input) ? -1 : 1;
}

function stripToNumberText(input: string): string {
  return input
    .replace(/[−-]/gu, "")
    .replace(/[\u00a0\u202f]/gu, " ")
    .replace(/[^\d.,'’ʼ ]/gu, "")
    .trim();
}

function resolveDecimalSeparator(
  text: string,
  preferred: ParseLocalizedPriceOptions["decimalSeparator"]
): { decimal?: "." | ","; issue?: PriceParseIssue } {
  if (preferred === "." || preferred === ",") {
    return { decimal: preferred };
  }

  const lastDot = text.lastIndexOf(".");
  const lastComma = text.lastIndexOf(",");

  if (lastDot !== -1 && lastComma !== -1) {
    return { decimal: lastDot > lastComma ? "." : "," };
  }

  const separator = lastDot !== -1 ? "." : lastComma !== -1 ? "," : undefined;
  if (!separator) {
    return {};
  }

  const occurrences = [...text].filter((char) => char === separator).length;
  const lastIndex = text.lastIndexOf(separator);
  const trailingDigits = text.slice(lastIndex + 1).replace(/\D/g, "").length;

  if (occurrences === 1 && trailingDigits > 0 && trailingDigits <= 2) {
    return { decimal: separator };
  }

  if (occurrences === 1 && trailingDigits === 3) {
    return {};
  }

  if (occurrences > 1 && trailingDigits !== 3) {
    return {
      issue: issue("ambiguous_separators", "Repeated separators do not look like thousands groups.")
    };
  }

  return {};
}

function detectGroupSeparator(
  text: string,
  decimal: "." | "," | undefined
): PriceSeparators["group"] | undefined {
  const withoutFraction = decimal ? text.slice(0, text.lastIndexOf(decimal)) : text;
  if (withoutFraction.includes(" ")) return "space";
  if (hasApostropheGroupSeparator(withoutFraction)) return "apostrophe";
  if (withoutFraction.includes(".") && decimal !== ".") return ".";
  if (withoutFraction.includes(",") && decimal !== ",") return ",";
  return undefined;
}

function splitNumber(
  text: string,
  decimal: "." | "," | undefined
): { integerRaw: string; integerDigits: string; fraction: string } {
  if (!decimal) {
    const integerDigits = text.replace(/\D/g, "");
    return { integerRaw: text, integerDigits, fraction: "" };
  }

  const decimalIndex = text.lastIndexOf(decimal);
  const integerRaw = text.slice(0, decimalIndex);
  const fractionRaw = text.slice(decimalIndex + 1);
  return {
    integerRaw,
    integerDigits: integerRaw.replace(/\D/g, ""),
    fraction: fractionRaw.replace(/\D/g, "")
  };
}

function isGroupingValid(integerRaw: string, decimal: "." | "," | undefined): boolean {
  const groupChars = [",", ".", " ", "'", "’", "ʼ"].filter((char) => char !== decimal);
  const used = groupChars.filter((char) => integerRaw.includes(char));
  if (used.length === 0) {
    return true;
  }
  const normalizedUsed = new Set(used.map((char) => (isApostrophe(char) ? "apostrophe" : char)));
  if (normalizedUsed.size > 1) {
    return false;
  }

  const group = used[0];
  if (!group) {
    return true;
  }

  const chunks = integerRaw.split(group);
  if (chunks.some((chunk) => !/^\d+$/.test(chunk))) {
    return false;
  }
  if (chunks[0] && (chunks[0].length < 1 || chunks[0].length > 3)) {
    return false;
  }

  return chunks.slice(1).every((chunk) => chunk.length === 3);
}

function hasApostropheGroupSeparator(value: string): boolean {
  return [...value].some(isApostrophe);
}

function isApostrophe(value: string): boolean {
  return value === "'" || value === "’" || value === "ʼ";
}

function trimLeadingZeroes(value: string): string {
  const trimmed = value.replace(/^0+(?=\d)/, "");
  return trimmed.length === 0 ? "0" : trimmed;
}

function issue(code: PriceParseIssueCode, message: string): PriceParseIssue {
  return { code, message };
}

function failure(
  input: string,
  currency: CurrencyInfo,
  separators: PriceSeparators,
  ...issues: PriceParseIssue[]
): ParseLocalizedPriceFailure {
  return {
    ok: false,
    input,
    value: null,
    decimal: null,
    amount: null,
    currency,
    separators,
    issues
  };
}
