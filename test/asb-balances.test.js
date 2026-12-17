import assert from "node:assert/strict";
import test from "node:test";
import {
  formatAsbAccountNumber,
  formatAsbBalancesReport,
} from "../src/asb-balances.js";

test("formatAsbAccountNumber formats deposit, loan, card, and managed fund numbers", () => {
  assert.equal(
    formatAsbAccountNumber("account-123000000000100"),
    "12-3000-0000001-00"
  );
  assert.equal(
    formatAsbAccountNumber("account-123000000000191001"),
    "12-3000-0000001-91 1"
  );
  assert.equal(
    formatAsbAccountNumber("account-123000000000191012"),
    "12-3000-0000001-91 12"
  );
  assert.equal(
    formatAsbAccountNumber("account-4548609960353190"),
    "4548-6099-6035-3190"
  );
  assert.equal(
    formatAsbAccountNumber("account-XXXX-XXXX-XXXX-1234"),
    "XXXX-XXXX-XXXX-1234"
  );
  assert.equal(formatAsbAccountNumber("account-ASBKS123456"), "ASBKS123456");
  assert.equal(formatAsbAccountNumber(""), "");
  assert.equal(formatAsbAccountNumber(null), "");
});

test("formatAsbBalancesReport shows Account Number column instead of Account ID", () => {
  const report = formatAsbBalancesReport([
    {
      testId: "account-123000000000100",
      name: "ORBIT Home Loan",
      currentBalance: "OD $50,000.00",
      availableBalance: "$40,000.00",
      note: "",
    },
    {
      testId: "account-123000000000191001",
      name: "Prime Housing Lending",
      currentBalance: "OD $200,000.00",
      availableBalance: "$0.00",
      note: "",
    },
    {
      testId: "account-XXXX-XXXX-XXXX-1234",
      name: "Visa Light",
      currentBalance: "$0.00",
      availableBalance: "$5,000.00",
      note: "",
    },
    {
      testId: "account-ASBKS123456",
      name: "ASB KiwiSaver Scheme",
      currentBalance: "$120,000.00",
      availableBalance: "",
      note: "As at 18 Dec 2026",
    },
    {
      testId: "",
      name: "Mystery Account",
      currentBalance: "$10.00",
      availableBalance: "$10.00",
      note: "",
    },
  ]);

  assert.match(report, /ASB Account Balances/);
  assert.match(
    report,
    /^Account\s+Account Number\s+Current Balance\s+Available \/ Detail$/m
  );
  assert.doesNotMatch(report, /Account ID/);
  assert.match(
    report,
    /^ORBIT Home Loan\s+12-3000-0000001-00\s+-\$50,000\.00\s+\$40,000\.00$/m
  );
  assert.match(
    report,
    /^Prime Housing Lending\s+12-3000-0000001-91 1\s+-\$200,000\.00\s+\$0\.00$/m
  );
  assert.match(
    report,
    /^Visa Light\s+XXXX-XXXX-XXXX-1234\s+\$0\.00\s+\$5,000\.00$/m
  );
  assert.match(
    report,
    /^ASB KiwiSaver Scheme\s+ASBKS123456\s+\$120,000\.00\s+As at 18 Dec 2026$/m
  );
  assert.match(
    report,
    /^Mystery Account\s+-\s+\$10\.00\s+\$10\.00$/m
  );
});
