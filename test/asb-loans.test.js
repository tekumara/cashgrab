import assert from "node:assert/strict";
import test from "node:test";
import { formatAsbLoansReport, normalizeLoan } from "../src/asb-loans.js";

test("normalizeLoan excludes Next repayment date and extracts known fields", () => {
  const loan = normalizeLoan({
    accountNumber: "12-3000-0000001-91 1",
    name: "Prime Housing Lending",
    balance: "-$150,000.00",
    interestRate: "4.49% p.a.",
    fields: [
      { label: "Next repayment", value: "Interest Only" },
      { label: "Next repayment date", value: "31 December 2026" },
      { label: "Interest type", value: "Fixed Rate 2 Years" },
      { label: "Rate expiry date", value: "01 January 2028" },
    ],
  });

  assert.equal(loan.accountNumber, "12-3000-0000001-91 1");
  assert.equal(loan.name, "Prime Housing Lending");
  assert.equal(loan.balanceValue, -150000);
  assert.equal(loan.interestRate, "4.49% p.a.");
  assert.equal(loan.interestType, "Fixed Rate 2 Years");
  assert.equal(loan.rateExpiryDate, "01 January 2028");
  assert.deepEqual(loan.extraFields, [
    { label: "Next repayment", value: "Interest Only" },
  ]);
  assert.equal(
    loan.fields.some((field) => /next repayment date/i.test(field.label)),
    false
  );
});

test("normalizeLoan ignores Next repayment date regardless of casing or spacing", () => {
  const loan = normalizeLoan({
    accountNumber: "12-3000-0000001-91 2",
    name: "Prime Housing Lending",
    balance: "-$90,000.00",
    interestRate: "6.54% p.a.",
    fields: [
      { label: "  NEXT   REPAYMENT DATE ", value: "15 January 2027" },
      { label: "Interest type", value: "variable" },
    ],
  });

  assert.equal(loan.interestType, "variable");
  assert.equal(loan.rateExpiryDate, "");
  assert.deepEqual(loan.extraFields, []);
});

test("formatAsbLoansReport renders summary, groups, and loan details without Next repayment date", () => {
  const report = formatAsbLoansReport({
    totalBalance: "-$250,000.00",
    disclaimer: "For illustration purposes as at 18 December 2026",
    groups: [
      {
        holder: "MR J CITIZEN",
        loans: [
          {
            accountNumber: "12-3000-0000001-00",
            name: "ORBIT Home Loan",
            balance: "-$50,000.00",
            interestRate: "5.84% p.a.",
            fields: [
              { label: "Available", value: "$40,000.00" },
              { label: "Limit", value: "$90,000.00" },
              { label: "Interest type", value: "variable" },
            ],
          },
          {
            accountNumber: "12-3000-0000001-91 1",
            name: "Prime Housing Lending",
            balance: "-$200,000.00",
            interestRate: "4.49% p.a.",
            fields: [
              { label: "Next repayment", value: "Interest Only" },
              { label: "Next repayment date", value: "31 December 2026" },
              { label: "Interest type", value: "Fixed Rate 1 Year" },
              { label: "Rate expiry date", value: "14 March 2027" },
            ],
          },
          {
            accountNumber: "12-3000-0000001-91 2",
            name: "Prime Housing Lending",
            balance: "-$120,000.00",
            interestRate: "4.63% p.a.",
            fields: [
              { label: "Next repayment", value: "$1,100.00" },
              { label: "Next repayment date", value: "31 December 2026" },
              { label: "Interest type", value: "Fixed Rate 18 Months" },
              { label: "Rate expiry date", value: "29 July 2027" },
            ],
          },
        ],
      },
    ],
  });

  assert.match(report, /ASB Home Loans/);
  assert.match(report, /As at: 18 December 2026/);
  assert.match(report, /Total loan balance: -\$250,000\.00/);
  assert.match(report, /MR J CITIZEN/);
  assert.match(report, /ORBIT Home Loan\s+12-3000-0000001-00\s+-\$50,000\.00\s+5\.84% p\.a\.\s+variable\s+-\s+Available: \$40,000\.00, Limit: \$90,000\.00/);
  assert.match(report, /Prime Housing Lending\s+12-3000-0000001-91 1\s+-\$200,000\.00\s+4\.49% p\.a\.\s+Fixed Rate 1 Year\s+14 March 2027\s+Interest Only$/m);
  assert.match(report, /Prime Housing Lending\s+12-3000-0000001-91 2\s+-\$120,000\.00\s+4\.63% p\.a\.\s+Fixed Rate 18 Months\s+29 July 2027\s+Next repayment: \$1,100\.00$/m);
  assert.doesNotMatch(report, /Next repayment: Interest Only/);
  assert.doesNotMatch(report, /Next repayment date/i);
  assert.doesNotMatch(report, /31 December 2026/);
});
