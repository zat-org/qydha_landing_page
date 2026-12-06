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
  /** Promo assigned to each resolved user */
  promoCode: "survey 10",
  promoDays: 10,
  /** Phone list from phone.txt (duplicates removed at runtime) */
  phones: [
    "966542466611",
    "966553821188",
    "966553996629",
    "966546882926",
    "966553832569",
    "966562353930",
    "966583382828",
    "96598893011",
    "96599050241",
    "966567993732",
    "218911711631",
    "966553106015",
    "966507848872",
    "966550388819",
    "9660555384054",
    "971559559116",
    "966536397776",
    "966557088743",
    "966508057736",
    "966502199085",
    "966537559952",
    "96565657449",
    "9660553294231",
    "966577556954",
    "96598505552",
    "966534426847",
    "9660530207370",
    "966503401823",
    "966508601986",
    "966564046373",
    "9660562811461",
    "966568330289",
    "966566185982",
    "966537596951",
    "9660583389672",
    "966555372095",
    "966555237726",
    "966590995119",
    "966540998145",
    "966537111719",
    "966501516380",
    "966507622337",
    "966551511451",
    "966557921455",
    "9660558573396",
    "966506644143",
    "966534036816",
    "97333323220",
    "966503488835",
    "966541403733",
    "96560007682",
    "96555188650",
    "966503472854",
    "966503462887",
    "962780660491",
    "96596622043",
    "971529965467",
    "966533570005",
    "966598588298",
    "9660557976608",
    "971562553835",
    "9660533891033",
    "9660578224296",
    "966542335055",
    "966507442147",
    "966502272755",
    "966541862050",
    "966554096296",
    "9660507684008",
    "966556311682",
    "966560671505",
    "966545249491",
    "966542195004",
    "966570776902",
    "966508520626",
    "966501163945",
    "966551174409",
    "966505764162",
    "966558222600",
    "966500628375",
    "966562729078",
    "9660595009779",
    "966533198718",
    "966557160012",
    "966507435352",
    "966505333301",
    "966530453425",
    "966566912976",
    "966555223664",
    "9660551013713",
    "96555991000",
    "966505544144",
    "966559886777",
    "966530550249",
    "96407726671566",
    "966537011806",
    "966531861694",
    "966558583085",
    "9660555697684",
    "966556991866",
    "966583021034",
    "9660549038275",
    "966533682334",
    "96597352901",
    "966569697191",
    "966543085808",
    "9660508268238",
    "966597000022",
    "966545032526",
    "97450636624",
    "966535112129",
    "966504478108",
    "966538387988",
    "966503148170",
    "966565372662",
    "966541288844",
    "966568064088",
    "966501231209",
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

/** SA-style phone search variants. */
function phoneVariants(raw) {
  const original = String(raw || "").trim();
  if (!original) return [];

  const digits = digitsOnly(original);
  const variants = new Set();
  const push = (v) => {
    if (v) variants.add(v);
  };

  push(original);
  push(digits);

  let national = digits;

  // 9660XXXXXXXXX → drop country + trunk 0
  if (national.startsWith("9660") && national.length >= 13) {
    national = national.slice(4);
  } else if (national.startsWith("966") && national.length >= 12) {
    national = national.slice(3);
  } else if (national.startsWith("0") && national.length >= 10) {
    national = national.slice(1);
  }

  // SA mobile 5XXXXXXXX
  if (/^5\d{8}$/.test(national)) {
    push(`+966${national}`);
    push(`966${national}`);
    push(`0${national}`);
    push(national);
  }

  // Other GCC / intl: keep +digits and digits
  if (digits) {
    push(`+${digits}`);
  }

  return [...variants];
}

function phonesEqual(a, b) {
  const da = digitsOnly(a);
  const db = digitsOnly(b);
  if (!da || !db) return false;
  if (da === db) return true;

  const norm = (d) => {
    let n = d;
    if (n.startsWith("9660") && n.length >= 13) n = n.slice(4);
    else if (n.startsWith("966") && n.length >= 12) n = n.slice(3);
    else if (n.startsWith("0") && n.length >= 10) n = n.slice(1);
    // drop leftover trunk 0 (0555… → 555…)
    if (n.startsWith("0") && n.length === 10) n = n.slice(1);
    return n;
  };
  return norm(da) === norm(db);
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

/** Prefer SA-normalized form so 9660… and 966… collapse. */
function phoneDedupeKey(phone) {
  let n = digitsOnly(phone);
  if (n.startsWith("9660") && n.length >= 13) n = "966" + n.slice(4);
  else if (n.startsWith("9640") && n.length >= 14) n = "964" + n.slice(4);
  return n;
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

  console.log(
    [
      `API: ${CONFIG.apiBase}`,
      `phones raw: ${rawPhones.length}`,
      `phones unique: ${phones.length}`,
      phoneDupes.length ? `phones skipped (dup): ${phoneDupes.join(", ")}` : null,
      `promo code: ${promoCode}`,
      `promo days: ${numberOfDays}`,
      `expireAt: ${expireAt}`,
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
      "",
      "=== STEP 2: create promo codes ===",
    ]
      .filter((line) => line !== null)
      .join("\n"),
  );

  const promoSuccess = [];
  const promoErrors = [];

  await runWithConcurrency(
    uniqueUsers,
    CONFIG.concurrency,
    CONFIG.staggerMs,
    async (user, index) => {
      const label = `[promo ${index + 1}/${uniqueUsers.length}] ${user.username} (${user.userId})`;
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
          return;
        }
        console.log(`${label} OK → code="${promoCode}" days=${numberOfDays}`);
        promoSuccess.push({
          ...user,
          code: promoCode,
          numberOfDays,
          expireAt,
        });
      } catch (err) {
        console.error(`${label} ERROR: ${err?.message || err}`);
        promoErrors.push({
          ...user,
          code: promoCode,
          error: String(err?.message || err),
        });
      }
    },
  );

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outDir = ensureOutDir();
  const report = {
    config: { promoCode, numberOfDays, expireAt },
    phoneDupesSkipped: phoneDupes,
    resolve: { resolved, uniqueUsers, notFound, errors: resolveErrors, userIdDupes },
    promo: { success: promoSuccess, errors: promoErrors },
  };
  const reportFile = path.join(outDir, `promo-bulk-${stamp}.json`);
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), "utf8");

  console.log(
    [
      "",
      "=== DONE ===",
      `promo success=${promoSuccess.length}`,
      `promo errors=${promoErrors.length}`,
      `not found phones=${notFound.length}`,
      `report: ${reportFile}`,
    ].join("\n"),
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
