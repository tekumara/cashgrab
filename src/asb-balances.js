/**
 * ASB Account Balances
 *
 * Connects to a running Chrome instance (CDP on localhost:9222),
 * navigates to the ASB balances page, then prints all visible accounts and
 * their balances from the Everyday Banking Hub iframe.
 *
 * Prerequisites:
 *   - Chrome running with --remote-debugging-port=9222
 *   - Logged in to ASB FastNet Classic
 */
import { connectToChrome } from "./connect-browser.js";

const BALANCES_URL = "https://online.asb.co.nz/fnc/1/goto/balances?referrer=fnc";
const LOGIN_URL = "https://online.asb.co.nz/auth/";
const APP_URL_PATTERN = /online\.asb\.co\.nz\/fnc\//i;
const AUTH_URL_PATTERN = /online\.asb\.co\.nz\/auth\//i;
const HUB_FRAME_ID = "everyday-banking-hub";
const ACCOUNT_CARD_SELECTOR = "#account-list button[id^='account-']";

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

function formatCurrency(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return "-";

  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
  }).format(value);
}

export function formatAsbAccountNumber(value) {
  const normalized = normalizeText(value).replace(/^account-/, "");
  if (!normalized) return "";

  const depositMatch = normalized.match(/^(\d{2})(\d{4})(\d{7})(\d{2})$/);
  if (depositMatch) {
    const [, bank, branch, account, suffix] = depositMatch;
    return `${bank}-${branch}-${account}-${suffix}`;
  }

  const loanMatch = normalized.match(/^(\d{2})(\d{4})(\d{7})(\d{2})(\d{3})$/);
  if (loanMatch) {
    const [, bank, branch, account, suffix, facility] = loanMatch;
    return `${bank}-${branch}-${account}-${suffix} ${Number(facility)}`;
  }

  const cardMatch = normalized.match(/^(\d{4})(\d{4})(\d{4})(\d{4})$/);
  if (cardMatch) {
    const [, g1, g2, g3, g4] = cardMatch;
    return `${g1}-${g2}-${g3}-${g4}`;
  }

  return normalized;
}

export function formatAsbBalancesReport(rawAccounts = []) {
  const rows = rawAccounts.map((raw) => {
    const accountNumber = formatAsbAccountNumber(
      raw.testId ?? raw.accountNumber
    );
    const name = normalizeText(raw.name) || accountNumber || "-";
    const currentBalanceValue = parseCurrency(raw.currentBalance);
    const availableBalanceValue = parseCurrency(raw.availableBalance);
    const note = normalizeText(raw.note);

    return {
      name,
      accountNumber: accountNumber || "-",
      currentBalance: formatCurrency(currentBalanceValue),
      detail:
        typeof availableBalanceValue === "number"
          ? formatCurrency(availableBalanceValue)
          : note || "-",
    };
  });

  const columns = [
    { key: "name", header: "Account", minWidth: 28 },
    { key: "accountNumber", header: "Account Number", minWidth: 22 },
    { key: "currentBalance", header: "Current Balance", minWidth: 18 },
    { key: "detail", header: "Available / Detail", minWidth: 0 },
  ];

  const widths = columns.map((column, index) => {
    if (index === columns.length - 1) return 0;
    const maxValueLength = Math.max(
      column.header.length,
      ...rows.map((row) => row[column.key].length)
    );
    return Math.max(column.minWidth, maxValueLength + 3);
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

  return [
    "",
    "ASB Account Balances",
    "",
    headerLine,
    "─".repeat(maxLineLength),
    ...rows.map(formatRow),
    "",
  ].join("\n");
}

function printNotLoggedIn({ currentUrl, pageTitle }) {
  console.error("✗ Not logged in. Expected an ASB FastNet balances page.");
  console.error(`  Current URL: ${currentUrl}`);
  console.error(`  Expected:    ${BALANCES_URL}`);
  if (pageTitle) {
    console.error(`  Page title:  ${pageTitle}`);
  }
  console.error(`  Opened:      ${LOGIN_URL}`);
  console.error("  Log in to ASB FastNet Classic and run the command again.");
  process.exit(1);
}

function printNoAccounts(data) {
  console.error("✗ Could not find any account balances on the ASB page.");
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

export async function asbBalances() {
  const browser = await connectToChrome().catch((error) => {
    console.error("✗ Could not connect to Chrome:", error.message);
    console.error("  Make sure Chrome is running. Try: cashgrab browser");
    process.exit(1);
  });

  const page = (await browser.pages()).at(-1) ?? (await browser.newPage());

  await page.goto(BALANCES_URL, {
    waitUntil: "domcontentloaded",
    timeout: 15000,
  });

  await page
    .waitForFunction(() => document.readyState === "complete", {
      timeout: 10000,
    })
    .catch(() => {});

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

  await page
    .waitForFunction(
      ({ frameId, cardSelector }) => {
        const hubDoc = document.getElementById(frameId)?.contentDocument;
        return (hubDoc?.querySelectorAll(cardSelector).length ?? 0) > 0;
      },
      { timeout: 10000 },
      { frameId: HUB_FRAME_ID, cardSelector: ACCOUNT_CARD_SELECTOR }
    )
    .catch(() => {});

  const data = await page.evaluate(({ frameId, cardSelector }) => {
    const normalize = (value) => value?.replace(/\s+/g, " ").trim() ?? "";
    const text = (node) => normalize(node?.innerText ?? node?.textContent ?? "");
    const hubDoc = document.getElementById(frameId)?.contentDocument ?? null;

    const accounts = hubDoc
      ? Array.from(hubDoc.querySelectorAll(cardSelector)).map((button) => ({
          testId: button.getAttribute("data-testid") ?? "",
          name: text(button.querySelector("[class*='overline']")),
          currentBalance: text(
            button.querySelector(
              ".primary-balance, [class*='primaryBalance'], [class*='balanceWrapper']"
            )
          ),
          availableBalance: text(
            button.querySelector(".secondary-balance, [class*='secondaryBalance']")
          ),
          note: text(button.querySelector("[class*='supportingText']")),
        }))
      : [];

    return {
      currentUrl: location.href,
      title: document.title,
      bodyText: text(document.body).slice(0, 500),
      iframeTitle: hubDoc?.title ?? "",
      accounts,
    };
  }, { frameId: HUB_FRAME_ID, cardSelector: ACCOUNT_CARD_SELECTOR });

  await browser.disconnect();

  if (data.accounts.length === 0) {
    printNoAccounts(data);
  }

  console.log(formatAsbBalancesReport(data.accounts));
}
