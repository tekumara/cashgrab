/**
 * ASB Home Loans
 *
 * Connects to a running Chrome instance (CDP on localhost:9222),
 * navigates to ASB Home Central, then prints all visible home loans and
 * their details from the Home Central iframe (excluding Next repayment date).
 *
 * Prerequisites:
 *   - Chrome running with --remote-debugging-port=9222
 *   - Logged in to ASB FastNet Classic
 */
import { connectToChrome } from "./connect-browser.js";

const HOME_CENTRAL_URL = "https://online.asb.co.nz/service/HomeCentral";
const LOGIN_URL = "https://online.asb.co.nz/auth/";
const APP_URL_PATTERN = /online\.asb\.co\.nz\/service\/HomeCentral/i;
const AUTH_URL_PATTERN = /online\.asb\.co\.nz\/auth\//i;
const HOME_LOAN_FRAME_SELECTOR = "iframe[src*='home.loan.control']";
const LOAN_HEADER_SELECTOR = "[data-testid='accountInfoSection']";
const IGNORED_FIELD_LABELS = new Set(["next repayment date"]);

function normalizeText(value) {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function parseCurrency(value) {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  const negative =
    (trimmed.includes("(") && trimmed.includes(")")) ||
    /\bOD\b/i.test(trimmed) ||
    /^-/.test(trimmed);
  const normalized = trimmed.replace(/[^0-9.-]/g, "");

  if (!normalized || normalized === "-" || normalized === ".") return null;

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;

  return negative ? -Math.abs(parsed) : parsed;
}

function formatCurrency(value, fallback = "-") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return fallback || "-";
  }

  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
  }).format(value);
}

function extractAsAt(disclaimer) {
  const normalized = normalizeText(disclaimer);
  if (!normalized) return "";
  const match = normalized.match(/\bas at\s+(.+)$/i);
  return match ? normalizeText(match[1]) : normalized;
}

export function normalizeLoan(rawLoan) {
  const fields = (rawLoan.fields ?? [])
    .map((field) => ({
      label: normalizeText(field.label),
      value: normalizeText(field.value),
    }))
    .filter(
      (field) =>
        field.label && !IGNORED_FIELD_LABELS.has(field.label.toLowerCase())
    );

  let interestType = "";
  let rateExpiryDate = "";
  const extraFields = [];

  for (const field of fields) {
    const key = field.label.toLowerCase();
    if (key === "interest type") {
      interestType = field.value;
    } else if (key === "rate expiry date") {
      rateExpiryDate = field.value;
    } else {
      extraFields.push(field);
    }
  }

  const balanceText = normalizeText(rawLoan.balance);
  const balanceValue = parseCurrency(balanceText);

  return {
    accountNumber: normalizeText(rawLoan.accountNumber),
    name: normalizeText(rawLoan.name),
    balance: balanceText,
    balanceValue,
    interestRate: normalizeText(rawLoan.interestRate),
    interestType,
    rateExpiryDate,
    fields,
    extraFields,
  };
}

function formatDetailField(field) {
  if (
    field.label.toLowerCase() === "next repayment" &&
    /^interest only$/i.test(field.value)
  ) {
    return field.value;
  }

  return `${field.label}: ${field.value || "-"}`;
}

export function formatAsbLoansReport(data) {
  const lines = ["", "ASB Home Loans"];

  const asAt = extractAsAt(data.disclaimer);
  if (asAt) {
    lines.push(`As at: ${asAt}`);
  }

  const totalBalanceText = normalizeText(data.totalBalance);
  const totalBalanceValue = parseCurrency(totalBalanceText);
  if (totalBalanceText) {
    lines.push(
      `Total loan balance: ${formatCurrency(totalBalanceValue, totalBalanceText)}`
    );
  }

  lines.push("");

  const groups = (data.groups ?? [])
    .map((group) => ({
      holder: normalizeText(group.holder),
      loans: (group.loans ?? []).map(normalizeLoan),
    }))
    .filter((group) => group.loans.length > 0);

  for (const group of groups) {
    const rows = group.loans.map((loan) => ({
      name: loan.name || "-",
      accountNumber: loan.accountNumber || "-",
      balance: formatCurrency(loan.balanceValue, loan.balance),
      interestRate: loan.interestRate || "-",
      interestType: loan.interestType || "-",
      rateExpiryDate: loan.rateExpiryDate || "-",
      details:
        loan.extraFields.length > 0
          ? loan.extraFields.map(formatDetailField).join(", ")
          : "-",
    }));

    const columns = [
      { key: "name", header: "Account" },
      { key: "accountNumber", header: "Account Number" },
      { key: "balance", header: "Balance" },
      { key: "interestRate", header: "Rate" },
      { key: "interestType", header: "Interest Type" },
      { key: "rateExpiryDate", header: "Rate Expiry" },
      { key: "details", header: "Details" },
    ];

    const widths = columns.map((column, index) => {
      if (index === columns.length - 1) return 0;
      const maxValueLength = Math.max(
        column.header.length,
        ...rows.map((row) => row[column.key].length)
      );
      return maxValueLength + 3;
    });

    const formatRow = (row) =>
      columns
        .map((column, index) => {
          const value = row[column.key];
          return index === columns.length - 1
            ? value
            : value.padEnd(widths[index]);
        })
        .join("");

    const headerLine = formatRow(
      Object.fromEntries(columns.map((column) => [column.key, column.header]))
    );
    const maxLineLength = Math.max(
      headerLine.length,
      ...rows.map((row) => formatRow(row).length)
    );
    const separator = "─".repeat(maxLineLength);

    if (group.holder) {
      lines.push(group.holder);
      lines.push(separator);
    }

    lines.push(headerLine);
    lines.push(separator);

    for (const row of rows) {
      lines.push(formatRow(row));
    }

    lines.push("");
  }

  return lines.join("\n");
}

function printNotLoggedIn({ currentUrl, pageTitle }) {
  console.error("✗ Not logged in. Expected the ASB Home Central page.");
  console.error(`  Current URL: ${currentUrl}`);
  console.error(`  Expected:    ${HOME_CENTRAL_URL}`);
  if (pageTitle) {
    console.error(`  Page title:  ${pageTitle}`);
  }
  console.error(`  Opened:      ${LOGIN_URL}`);
  console.error("  Log in to ASB FastNet Classic and run the command again.");
  process.exit(1);
}

function printNoLoans(data) {
  console.error("✗ Could not find any home loans on the ASB Home Central page.");
  console.error(`  Current URL: ${data.currentUrl}`);
  if (data.title) {
    console.error(`  Page title:  ${data.title}`);
  }
  if (data.iframeTitle) {
    console.error(`  Iframe:      ${data.iframeTitle}`);
  }
  if (data.bodyText) {
    console.error(`  Page says:   ${data.bodyText}`);
  }
  process.exit(1);
}

export async function asbLoans() {
  const browser = await connectToChrome().catch((error) => {
    console.error("✗ Could not connect to Chrome:", error.message);
    console.error("  Make sure Chrome is running. Try: cashgrab browser");
    process.exit(1);
  });

  const pages = await browser.pages();
  const page =
    pages.find((candidate) => /online\.asb\.co\.nz/i.test(candidate.url())) ??
    pages.at(-1) ??
    (await browser.newPage());

  await page.goto(HOME_CENTRAL_URL, {
    waitUntil: "domcontentloaded",
    timeout: 15000,
  });

  await page
    .waitForFunction(() => document.readyState === "complete", {
      timeout: 10000,
    })
    .catch(() => {});

  const checkAuthRedirect = async () => {
    const currentUrl = page.url();
    const pageTitle = await page.title().catch(() => "");

    if (AUTH_URL_PATTERN.test(currentUrl) || !APP_URL_PATTERN.test(currentUrl)) {
      await page
        .goto(LOGIN_URL, {
          waitUntil: "domcontentloaded",
          timeout: 15000,
        })
        .catch(() => {});
      await browser.disconnect();
      printNotLoggedIn({ currentUrl, pageTitle });
    }
  };

  await checkAuthRedirect();

  await page
    .waitForFunction(
      ({ frameSelector, loanHeaderSelector, authPattern }) => {
        if (new RegExp(authPattern, "i").test(location.href)) {
          return true;
        }

        const preferred = document.querySelector(frameSelector);
        const candidates = preferred
          ? [preferred]
          : Array.from(document.querySelectorAll("iframe"));

        return candidates.some((frame) => {
          try {
            return (
              (frame.contentDocument?.querySelectorAll(loanHeaderSelector)
                .length ?? 0) > 0
            );
          } catch {
            return false;
          }
        });
      },
      { timeout: 15000 },
      {
        frameSelector: HOME_LOAN_FRAME_SELECTOR,
        loanHeaderSelector: LOAN_HEADER_SELECTOR,
        authPattern: AUTH_URL_PATTERN.source,
      }
    )
    .catch(() => {});

  await checkAuthRedirect();

  const data = await page.evaluate(
    ({ frameSelector, loanHeaderSelector }) => {
      const normalize = (value) => value?.replace(/\s+/g, " ").trim() ?? "";

      const findFrameDoc = () => {
        const preferred = document.querySelector(frameSelector);
        if (preferred) {
          try {
            if (preferred.contentDocument) return preferred.contentDocument;
          } catch {
            // Fall through to scanning remaining iframes.
          }
        }

        for (const frame of document.querySelectorAll("iframe")) {
          try {
            if (frame.contentDocument?.querySelector(loanHeaderSelector)) {
              return frame.contentDocument;
            }
          } catch {
            // Ignore cross-origin iframes.
          }
        }

        return null;
      };

      const frameDoc = findFrameDoc();
      if (!frameDoc) {
        return {
          currentUrl: location.href,
          title: document.title,
          iframeTitle: "",
          bodyText: normalize(document.body?.innerText).slice(0, 500),
          totalBalance: "",
          disclaimer: "",
          groups: [],
        };
      }

      const graphHeader = frameDoc.querySelector("[data-testid='graphHeader']");
      const totalBalance = normalize(
        graphHeader?.querySelector("[class*='balanceValue']")?.textContent
      );
      const disclaimer = normalize(
        graphHeader?.parentElement?.querySelector("[class*='disclaimerSection']")
          ?.textContent
      );

      // Prefer the single-column mobile container because it preserves ASB's
      // natural sequential loan order instead of the 2-column desktop masonry split.
      const mobileContainer = frameDoc.querySelector(
        "[class*='groupHolderContainerOnMobile']"
      );
      const webContainer = frameDoc.querySelector(
        "[class*='groupHolderContainerOnWeb']"
      );
      const loansRoot =
        (mobileContainer?.querySelector(loanHeaderSelector)
          ? mobileContainer
          : null) ??
        (webContainer?.querySelector(loanHeaderSelector)
          ? webContainer
          : null) ??
        frameDoc;

      const groupNodes = Array.from(
        loansRoot.querySelectorAll("[class*='groupHolderNameItem']")
      );
      const containers = groupNodes.length > 0 ? groupNodes : [loansRoot];
      const seenAccountNumbers = new Set();

      const groups = containers.map((container) => {
        const holder =
          groupNodes.length > 0
            ? normalize(
                container.querySelector("[class*='holderNameText'], h3")
                  ?.textContent
              )
            : "";

        const loans = Array.from(
          container.querySelectorAll(loanHeaderSelector)
        )
          .map((header) => {
            const card =
              header.closest("[class*='cardContainer']") ?? header.parentElement;
            const accountNumber = normalize(
              card?.parentElement?.getAttribute("data-testid") ?? ""
            );

            if (accountNumber && seenAccountNumbers.has(accountNumber)) {
              return null;
            }
            if (accountNumber) {
              seenAccountNumbers.add(accountNumber);
            }

            const nameEl = header.querySelector("[class*='accountName']");
            const nameClone = nameEl?.cloneNode(true);
            nameClone
              ?.querySelectorAll("button")
              .forEach((button) => button.remove());
            const name = normalize(nameClone?.textContent);

            const balanceLines = Array.from(
              header.querySelectorAll("[class*='accountBalances'] p")
            ).map((node) => normalize(node.textContent));
            const [balance = "", interestRate = ""] = balanceLines;

            const fields = Array.from(
              card?.querySelectorAll(
                "[data-testid='fieldSections'] [class*='loanItem']"
              ) ?? []
            )
              .map((item) => ({
                label: normalize(
                  item.querySelector("[class*='label']")?.textContent
                ),
                value: normalize(
                  item.querySelector("[class*='value']")?.textContent
                ),
              }))
              .filter((field) => field.label);

            return {
              accountNumber,
              name,
              balance,
              interestRate,
              fields,
            };
          })
          .filter(Boolean);

        return { holder, loans };
      });

      return {
        currentUrl: location.href,
        title: document.title,
        iframeTitle: frameDoc.title ?? "",
        bodyText: normalize(frameDoc.body?.innerText).slice(0, 500),
        totalBalance,
        disclaimer,
        groups,
      };
    },
    {
      frameSelector: HOME_LOAN_FRAME_SELECTOR,
      loanHeaderSelector: LOAN_HEADER_SELECTOR,
    }
  );

  await browser.disconnect();

  const totalLoans = data.groups.reduce(
    (sum, group) => sum + group.loans.length,
    0
  );
  if (totalLoans === 0) {
    printNoLoans(data);
  }

  console.log(formatAsbLoansReport(data));
}
