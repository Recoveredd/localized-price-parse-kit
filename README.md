# localized-price-parse-kit

Parse localized price strings into structured decimal and currency parts.

```ts
import { parseLocalizedPrice } from "localized-price-parse-kit";

parseLocalizedPrice("€1.234,56");
// {
//   ok: true,
//   value: 1234.56,
//   decimal: "1234.56",
//   amount: { sign: 1, integer: "1234", fraction: "56", scale: 2 },
//   currency: { symbol: "€", code: "EUR" },
//   separators: { decimal: ",", group: "." }
// }
```

## Why

Localized prices often arrive as display text: `€1.234,56`, `US$ 1,234.56`, `1 234,56 руб`, or `-$8,202.97`.

This package returns a small structured result instead of only returning a JavaScript `number` or `NaN`:

- decimal string for safe storage;
- optional numeric value for convenience;
- currency symbol and common ISO code when recognizable;
- diagnostics for empty, ambiguous, or malformed input;
- browser-friendly core with no runtime dependencies.

## Install

```bash
npm install localized-price-parse-kit
```

## API

```ts
parseLocalizedPrice(input, options?)
parseLocalizedPriceParts(input, options?)
```

### Options

```ts
type ParseLocalizedPriceOptions = {
  decimalSeparator?: "." | "," | "auto";
  allowNegative?: boolean;
  allowCurrencyCode?: boolean;
  maxFractionDigits?: number;
};
```

`decimalSeparator` defaults to `auto`, which chooses the rightmost `.` or `,` as the decimal separator when both appear. If only one separator appears, a final group of one or two digits is treated as decimals; groups of three digits are treated as thousands.

## Examples

```ts
parseLocalizedPrice("£1,234.56").decimal;
// "1234.56"

parseLocalizedPrice("1 234,56 руб").currency;
// { symbol: "руб", code: "RUB" }

parseLocalizedPrice("12,34,56").ok;
// false
```

## Notes

This is a small parser for common product, invoice, and ecommerce display prices. It is not a full CLDR implementation and does not infer locale-specific currency minor units.
