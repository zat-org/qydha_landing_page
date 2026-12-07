/**
 * Resolve phones → unique user IDs, then create promo codes.
 *
 * Edit CONFIG below, then run:
 *   npm run promo:bulk
 *
 * Writes scripts/out/promo-bulk-*.json
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── edit these ─────────────────────────────────────────────────────────────
const CONFIG = {
  apiBase: "https://qydha-api.sam-baloot-admin.online",
  /** App HMAC secret (same as QydhaToken in the dashboard app). */
  appToken: "eyJhbGciOiJodHRwOi8vd3d3LnczLm9yZy8yMDAxLzA0L3htbGRzaWctbW9yZSNobWFjLXNoYTI1NiIsInR5cCI6IkpXVCJ9.eyJhdWQiOiJxeWRoYUFwaV9hdWRpZW5jZSIsImlzcyI6InF5ZGhhQXBpIiwiZXhwIjoxNzY0NjAwNjg1LCJpYXQiOjE3NjQ1OTM0ODUsImh0dHA6Ly9zY2hlbWFzLnhtbHNvYXAub3JnL3dzLzIwMDUvMDUvaWRlbnRpdHkvY2xhaW1zL25hbWVpZGVudGlmaWVyIjoiYWU5ZDZhODctZDlkNS00MTg4LTljYTMtYjJlMTM0ZDIxYjFiIiwiaHR0cDovL3NjaGVtYXMueG1sc29hcC5vcmcvd3MvMjAwNS8wNS9pZGVudGl0eS9jbGFpbXMvbmFtZSI6ItmI2YrYqCDYs9in2YrYqiDZgtmK2K_Zh9inIiwiVG9rZW5UeXBlIjoiU2VydmljZUFjY291bnRUb2tlbiIsIm5iZiI6MTc2NDU5MzQ4NX0.1d_d2-nSY6fadPfnCxuR2HbHLjkYcbeuumTnbyKKFrA",
  /** Admin login used to call GET /users */
  adminUsername: "admin",
  adminPassword: "123kods",
  /** Role filter on /users — set "" to omit */
  role: "User",
  concurrency: 3,
  staggerMs: 150,
  /** Promo assigned to each resolved user (ignored when createPromo=false) */
  promoCode: "survey 10",
  promoDays: 10,
  /** false = only resolve phone → userId (no promo create) */
  createPromo: true,
  /** Append-only human log: phone - userId - username - sent - date */
  sendLogFile: path.join(__dirname, "out", "promo-send-log.txt"),
  /** Phone list (spaces/+/00 ok; duplicates removed at runtime) */
  phones: [
    "+966558277800",
    "+966554105506",
    "966550887766",
    "966 0570576422",
    "0555872887",
    "966551553611",
    "0583388399",
    "+965 94749911",
    "966546178180",
    "0500437523",
    "0557817029",
    "+966534764593",
    "966509139221",
    "552813491",
    "966566720136",
    "966537701840",
    "+966594143170",
    "+965 67750893",
    "966549328084",
    "00966562387346",
    "+966540448989",
    "+966502148008",
    "00966566399255",
    "0536890284",
    "+966502590376",
    "+9660533756054",
    "966569131356",
    "00966543508393",
    "966538334921",
    "00966531485967",
    "971505204535",
    "966557488445",
    "+966532741991",
    "+96653117319",
    "+966531173197",
    "966555758880",
    "+966552517996",
    "966535074523",
    "0565596865",
    "50076873",
  ],
};
// ────────────────────────────────────────────────────────────────────────────

const LOGIN_MAX_RETRIES = 6;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryAfterMs(res) {
  const header = res.headers.get("retry-after");
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
  }
  return null;
}

function hmacHeaders() {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const xInfo = JSON.stringify({});
  const secret = CONFIG.appToken || "default-secret";
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}:${xInfo}`)
    .digest("hex");
  return {
    "x-info": xInfo,
    "x-timestamp": timestamp,
    "x-signature": signature,
  };
}

async function api(pathName, { method = "GET", token, body, query } = {}) {
  const headers = {
    Accept: "application/json",
    ...hmacHeaders(),
    Authorization: `Bearer ${token || CONFIG.appToken}`,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const url = new URL(`${CONFIG.apiBase}${pathName}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return {
    ok: res.ok,
    status: res.status,
    json,
    retryAfterMs: retryAfterMs(res),
  };
}

function extractJwt(payload) {
  return (
    payload?.data?.jwtToken ||
    payload?.jwtToken ||
    payload?.data?.data?.jwtToken ||
    null
  );
}

async function loginWithPassword(username, password) {
  let lastError = "";
  for (let attempt = 1; attempt <= LOGIN_MAX_RETRIES; attempt += 1) {
    const { ok, status, json, retryAfterMs: waitHeader } = await api(
      "/auth/login",
      {
        method: "POST",
        token: CONFIG.appToken,
        body: { username, password },
      },
    );
    if (ok) {
      const jwt = extractJwt(json);
      if (!jwt) {
        throw new Error(`no jwtToken in login response for ${username}`);
      }
      return jwt;
    }
    lastError = `login failed for ${username} (${status}): ${JSON.stringify(json)}`;
    const isRateLimit = status === 429 || json?.code === "RateLimitError";
    if (!isRateLimit || attempt === LOGIN_MAX_RETRIES) {
      throw new Error(lastError);
    }
    const waitMs = waitHeader ?? Math.min(30_000, 1000 * 2 ** (attempt - 1));
    console.warn(
      `rate limited on login; retry ${attempt}/${LOGIN_MAX_RETRIES} in ${waitMs}ms`,
    );
    await sleep(waitMs);
  }
  throw new Error(lastError);
}

function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

/** Strip intl dial prefix 00… → country code digits. */
function stripIntlPrefix(digits) {
  let n = digits;
  while (n.startsWith("00")) n = n.slice(2);
  return n;
}

function normalizeNational(digits) {
  let n = stripIntlPrefix(digits);

  // 9660XXXXXXXXX → national 5XXXXXXXX
  if (n.startsWith("9660") && n.length >= 13) return n.slice(4);
  if (n.startsWith("966") && n.length >= 12) return n.slice(3);

  // 965… Kuwait local 8 digits
  if (n.startsWith("965") && n.length >= 11) return n.slice(3);

  // 971… UAE
  if (n.startsWith("971") && n.length >= 12) return n.slice(3);

  // local trunk 0 (05XXXXXXXX)
  if (n.startsWith("0") && n.length >= 10) return n.slice(1);

  return n;
}

/** SA-style phone search variants. */
function phoneVariants(raw) {
  const original = String(raw || "").trim();
  if (!original) return [];

  const digits = stripIntlPrefix(digitsOnly(original));
  const variants = new Set();
  const push = (v) => {
    if (v) variants.add(v);
  };

  push(original.replace(/\s+/g, ""));
  push(digits);
  push(`+${digits}`);

  const national = normalizeNational(digits);

  // SA mobile 5XXXXXXXX
  if (/^5\d{8}$/.test(national)) {
    push(`+966${national}`);
    push(`966${national}`);
    push(`0${national}`);
    push(national);
  }

  // KW mobile 8 digits (often 5/6/9…)
  if (/^[569]\d{7}$/.test(national) && !digits.startsWith("966")) {
    push(`+965${national}`);
    push(`965${national}`);
    push(national);
  }

  // UAE mobile 5XXXXXXXX
  if (/^5\d{8}$/.test(national) && digits.startsWith("971")) {
    push(`+971${national}`);
    push(`971${national}`);
  }

  return [...variants];
}

function phonesEqual(a, b) {
  const da = stripIntlPrefix(digitsOnly(a));
  const db = stripIntlPrefix(digitsOnly(b));
  if (!da || !db) return false;
  if (da === db) return true;

  const norm = (d) => {
    let n = normalizeNational(d);
    if (n.startsWith("0") && n.length === 10) n = n.slice(1);
    return n;
  };
  return norm(da) === norm(db);
}

/** Prefer normalized key so 00966… / 05… / +966… collapse. */
function phoneDedupeKey(phone) {
  const digits = stripIntlPrefix(digitsOnly(phone));
  const national = normalizeNational(digits);
  if (/^5\d{8}$/.test(national)) return `966${national}`;
  if (/^[569]\d{7}$/.test(national) && !digits.startsWith("966")) {
    return `965${national}`;
  }
  return digits;
}

function unwrapItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
}

async function findUserByPhone(adminJwt, phone) {
  const tried = [];
  for (const token of phoneVariants(phone)) {
    tried.push(token);

    const runSearch = () =>
      api("/users", {
        token: adminJwt,
        query: {
          SearchToken: token,
          Matching: "Exact",
          pageNumber: 1,
          ...(CONFIG.role ? { Role: CONFIG.role } : {}),
        },
      });

    let { ok, status, json, retryAfterMs: waitHeader } = await runSearch();

    if (status === 429) {
      await sleep(waitHeader ?? 2000);
      ({ ok, status, json } = await runSearch());
    }

    if (!ok) continue;

    const items = unwrapItems(json);
    const match = items.find((u) => phonesEqual(u.phone, phone));
    if (match) return { user: match, tried };
  }
  return { user: null, tried };
}

function promoExpireAt(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(23, 59, 59, 0);
  return d.toISOString();
}

async function createPromo(adminJwt, { code, userId, numberOfDays, expireAt }) {
  return api("/promo-codes", {
    method: "POST",
    token: adminJwt,
    body: { code, userId, numberOfDays, expireAt },
  });
}

function dedupePhones(phones) {
  const seen = new Set();
  const unique = [];
  const skipped = [];
  for (const phone of phones) {
    const key = phoneDedupeKey(phone);
    if (!key) continue;
    if (seen.has(key)) {
      skipped.push(phone);
      continue;
    }
    seen.add(key);
    unique.push(phone);
  }
  return { unique, skipped };
}

async function runWithConcurrency(items, concurrency, staggerMs, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runner() {
    while (true) {
      const i = nextIndex;
      nextIndex += 1;
      if (i >= items.length) return;
      if (staggerMs > 0 && i > 0) await sleep(staggerMs);
      results[i] = await worker(items[i], i);
    }
  }

  const n = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: n }, () => runner()));
  return results;
}

function ensureOutDir() {
  const outDir = path.join(__dirname, "out");
  fs.mkdirSync(outDir, { recursive: true });
  return outDir;
}

const LOG_HEADER =
  "phone - userId - username - sent - date - code - note\n";

function formatLogLine({
  phone,
  userId,
  username,
  sent,
  date,
  code = "",
  note = "",
}) {
  return [
    phone || "",
    userId || "",
    username || "",
    sent,
    date,
    code || "",
    note || "",
  ].join(" - ");
}

/** Load already-sent keys from append log (by userId + phone dedupe key). */
function loadSentIndex(logPath) {
  const byUserId = new Map();
  const byPhone = new Map();
  if (!fs.existsSync(logPath)) return { byUserId, byPhone };

  const lines = fs.readFileSync(logPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("phone -")) continue;
    const parts = trimmed.split(" - ").map((p) => p.trim());
    if (parts.length < 5) continue;
    const [phone, userId, username, sent, date] = parts;
    if (String(sent).toLowerCase() !== "yes") continue;
    const row = { phone, userId, username, sent, date };
    if (userId) byUserId.set(userId, row);
    const key = phoneDedupeKey(phone);
    if (key) byPhone.set(key, row);
  }
  return { byUserId, byPhone };
}

function appendSendLog(logPath, rows) {
  ensureOutDir();
  if (!fs.existsSync(logPath)) {
    fs.writeFileSync(logPath, LOG_HEADER, "utf8");
  }
  const chunk = rows.map((r) => formatLogLine(r)).join("\n") + "\n";
  fs.appendFileSync(logPath, chunk, "utf8");
}

/**
 * Seed log from previous JSON reports (promo.success) so we don't re-send.
 * Only adds users not already present as sent=yes.
 */
function seedLogFromJsonReports(logPath, outDir) {
  const { byUserId } = loadSentIndex(logPath);
  const files = fs
    .readdirSync(outDir)
    .filter((f) => f.startsWith("promo-bulk-") && f.endsWith(".json"));
  const toAppend = [];

  for (const file of files) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(outDir, file), "utf8"));
    } catch {
      continue;
    }
    const successes = data?.promo?.success || [];
    const fromName = file.replace(/^promo-bulk-/, "").replace(/\.json$/, "");
    for (const row of successes) {
      if (!row.userId || byUserId.has(row.userId)) continue;
      byUserId.set(row.userId, row);
      toAppend.push({
        phone: row.userPhone || row.phone || "",
        userId: row.userId,
        username: row.username || "",
        sent: "yes",
        date: row.sentAt || fromName,
        code: row.code || data?.config?.promoCode || "",
        note: `seeded-from:${file}`,
      });
    }
  }

  if (toAppend.length) {
    appendSendLog(logPath, toAppend);
    console.log(`seeded send-log with ${toAppend.length} prior promo sends`);
  }
  return loadSentIndex(logPath);
}

async function main() {
  if (
    !CONFIG.appToken ||
    CONFIG.appToken.includes("PUT_") ||
    !CONFIG.adminUsername ||
    CONFIG.adminUsername.includes("PUT_") ||
    !CONFIG.adminPassword ||
    CONFIG.adminPassword.includes("PUT_")
  ) {
    throw new Error(
      "Fill CONFIG.appToken, CONFIG.adminUsername, CONFIG.adminPassword in scripts/bulk-promo-by-phone.mjs",
    );
  }

  const rawPhones = CONFIG.phones.map((p) => String(p).trim()).filter(Boolean);
  const { unique: phones, skipped: phoneDupes } = dedupePhones(rawPhones);
  if (!phones.length) {
    throw new Error("CONFIG.phones is empty — paste phone numbers in the script");
  }

  const numberOfDays = CONFIG.promoDays || 10;
  const promoCode = CONFIG.promoCode || "survey 10";
  const expireAt = promoExpireAt(numberOfDays);

  const doCreatePromo = CONFIG.createPromo === true;

  console.log(
    [
      `API: ${CONFIG.apiBase}`,
      `phones raw: ${rawPhones.length}`,
      `phones unique: ${phones.length}`,
      phoneDupes.length ? `phones skipped (dup): ${phoneDupes.join(", ")}` : null,
      `createPromo: ${doCreatePromo}`,
      doCreatePromo ? `promo code: ${promoCode}` : null,
      doCreatePromo ? `promo days: ${numberOfDays}` : null,
      doCreatePromo ? `expireAt: ${expireAt}` : null,
      `concurrency: ${CONFIG.concurrency}`,
      `role: ${CONFIG.role || "(none)"}`,
      "",
      "=== STEP 1: resolve phone → userId ===",
    ]
      .filter((line) => line !== null)
      .join("\n"),
  );

  const adminJwt = await loginWithPassword(
    CONFIG.adminUsername,
    CONFIG.adminPassword,
  );
  console.log("admin login ok\n");

  const resolved = [];
  const notFound = [];
  const resolveErrors = [];

  await runWithConcurrency(
    phones,
    CONFIG.concurrency,
    CONFIG.staggerMs,
    async (phone, index) => {
      const label = `[resolve ${index + 1}/${phones.length}] ${phone}`;
      try {
        const { user, tried } = await findUserByPhone(adminJwt, phone);
        if (!user) {
          console.warn(`${label} NOT FOUND (tried: ${tried.join(" | ")})`);
          notFound.push({ phone, tried });
          return;
        }

        console.log(
          `${label} OK → id=${user.id} username=${user.username} phone=${user.phone}`,
        );
        resolved.push({
          phone,
          userId: user.id,
          username: user.username,
          userPhone: user.phone,
        });
      } catch (err) {
        console.error(`${label} ERROR: ${err?.message || err}`);
        resolveErrors.push({ phone, error: String(err?.message || err) });
      }
    },
  );

  // Dedupe by userId (same account reached via different phone formats)
  const byUserId = new Map();
  const userIdDupes = [];
  for (const row of resolved) {
    if (byUserId.has(row.userId)) {
      userIdDupes.push(row);
      continue;
    }
    byUserId.set(row.userId, row);
  }
  const uniqueUsers = [...byUserId.values()];

  console.log(
    [
      "",
      `resolve done. found=${resolved.length} uniqueUsers=${uniqueUsers.length} notFound=${notFound.length} errors=${resolveErrors.length}`,
      userIdDupes.length
        ? `skipped duplicate userIds: ${userIdDupes.map((u) => u.userId).join(", ")}`
        : null,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  );

  const outDir = ensureOutDir();
  const logPath = CONFIG.sendLogFile || path.join(outDir, "promo-send-log.txt");
  const sentIndex = seedLogFromJsonReports(logPath, outDir);

  const alreadySent = [];
  const toSend = [];
  for (const user of uniqueUsers) {
    const phoneKey = phoneDedupeKey(user.userPhone || user.phone);
    const prior =
      sentIndex.byUserId.get(user.userId) ||
      (phoneKey ? sentIndex.byPhone.get(phoneKey) : null);
    if (prior) {
      alreadySent.push({ user, prior });
    } else {
      toSend.push(user);
    }
  }

  console.log(
    [
      "",
      `=== overlap with previous sends ===`,
      `already sent (skip): ${alreadySent.length}`,
      ...alreadySent.map(
        (x) =>
          `  SKIP ${x.user.phone} / ${x.user.username} (${x.user.userId}) — prior ${x.prior.date}`,
      ),
      `new to send: ${toSend.length}`,
    ].join("\n"),
  );

  const promoSuccess = [];
  const promoErrors = [];
  const logRows = [];
  const nowIso = new Date().toISOString();

  // Log not-found phones
  for (const row of notFound) {
    logRows.push({
      phone: row.phone,
      userId: "",
      username: "",
      sent: "no",
      date: nowIso,
      code: "",
      note: "not-found-in-system",
    });
  }

  // Log already-sent overlaps
  for (const { user, prior } of alreadySent) {
    logRows.push({
      phone: user.userPhone || user.phone,
      userId: user.userId,
      username: user.username,
      sent: "no",
      date: nowIso,
      code: prior.code || promoCode,
      note: `skipped-already-sent:${prior.date}`,
    });
  }

  if (doCreatePromo) {
    console.log("\n=== STEP 2: create promo codes ===\n");
    await runWithConcurrency(
      toSend,
      CONFIG.concurrency,
      CONFIG.staggerMs,
      async (user, index) => {
        const label = `[promo ${index + 1}/${toSend.length}] ${user.username} (${user.userId})`;
        try {
          const { ok, status, json } = await createPromo(adminJwt, {
            code: promoCode,
            userId: user.userId,
            numberOfDays,
            expireAt,
          });
          if (!ok) {
            console.error(
              `${label} FAIL ${status}: ${JSON.stringify(json)}`,
            );
            promoErrors.push({
              ...user,
              code: promoCode,
              status,
              error: json,
            });
            logRows.push({
              phone: user.userPhone || user.phone,
              userId: user.userId,
              username: user.username,
              sent: "no",
              date: nowIso,
              code: promoCode,
              note: `create-failed:${status}`,
            });
            return;
          }
          console.log(`${label} OK → code="${promoCode}" days=${numberOfDays}`);
          promoSuccess.push({
            ...user,
            code: promoCode,
            numberOfDays,
            expireAt,
            sentAt: nowIso,
          });
          logRows.push({
            phone: user.userPhone || user.phone,
            userId: user.userId,
            username: user.username,
            sent: "yes",
            date: nowIso,
            code: promoCode,
            note: `expireAt:${expireAt}`,
          });
        } catch (err) {
          console.error(`${label} ERROR: ${err?.message || err}`);
          promoErrors.push({
            ...user,
            code: promoCode,
            error: String(err?.message || err),
          });
          logRows.push({
            phone: user.userPhone || user.phone,
            userId: user.userId,
            username: user.username,
            sent: "no",
            date: nowIso,
            code: promoCode,
            note: `error:${err?.message || err}`,
          });
        }
      },
    );
  } else {
    console.log("\n(createPromo=false — skipped promo create)\n");
    for (const user of toSend) {
      logRows.push({
        phone: user.userPhone || user.phone,
        userId: user.userId,
        username: user.username,
        sent: "no",
        date: nowIso,
        code: "",
        note: "resolve-only",
      });
    }
  }

  if (logRows.length) {
    appendSendLog(logPath, logRows);
    console.log(`appended ${logRows.length} rows → ${logPath}`);
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const report = {
    config: {
      createPromo: doCreatePromo,
      promoCode: doCreatePromo ? promoCode : null,
      numberOfDays: doCreatePromo ? numberOfDays : null,
      expireAt: doCreatePromo ? expireAt : null,
    },
    phoneDupesSkipped: phoneDupes,
    alreadySent: alreadySent.map(({ user, prior }) => ({
      ...user,
      priorDate: prior.date,
    })),
    resolve: { resolved, uniqueUsers, notFound, errors: resolveErrors, userIdDupes },
    promo: { success: promoSuccess, errors: promoErrors },
  };
  const reportName = doCreatePromo ? `promo-bulk-${stamp}.json` : `phone-resolve-${stamp}.json`;
  const reportFile = path.join(outDir, reportName);
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), "utf8");

  console.log(
    [
      "",
      "=== DONE ===",
      `users with id=${uniqueUsers.length}`,
      `already sent (skipped)=${alreadySent.length}`,
      `not found phones=${notFound.length}`,
      doCreatePromo ? `promo success=${promoSuccess.length}` : null,
      doCreatePromo ? `promo errors=${promoErrors.length}` : null,
      `text log: ${logPath}`,
      `report: ${reportFile}`,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  );

  if (
    notFound.length ||
    resolveErrors.length ||
    promoErrors.length
  ) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
