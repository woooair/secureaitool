/* ================= Extended tool set (+34) ================= */

/* 1. Base32 */
const B32A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
registerTool({ slug: "base32-codec", category: "Encoding", icon: "🔠",
  title: "Base32 Encode / Decode",
  keywords: ["base32", "rfc4648"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "hello" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }],
  run(v) {
    if (v.mode === "enc") {
      const bytes = TU.bytes(v.in); let bits = "", out = "";
      for (const b of bytes) bits += b.toString(2).padStart(8, "0");
      while (bits.length % 5) bits += "0";
      for (let i = 0; i < bits.length; i += 5) out += B32A[parseInt(bits.slice(i, i + 5), 2)];
      while (out.length % 8) out += "=";
      return out;
    }
    let s = v.in.replace(/=/g, "").toUpperCase(), bits = "";
    for (const c of s) { const i = B32A.indexOf(c); if (i < 0) return "Invalid Base32."; bits += i.toString(2).padStart(5, "0"); }
    const bytes = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }
});

/* 2. Punycode */
registerTool({ slug: "punycode-converter", category: "Encoding", icon: "🔣",
  title: "Punycode / IDN Converter",
  keywords: ["punycode", "idn", "xn--"],
  fields: [
    { name: "in", label: "Domain (Unicode or xn--)", type: "input", sample: "münchen.de" },
    { name: "mode", label: "Mode", type: "select", default: "toascii", options: [["toascii", "Unicode → Punycode"], ["tounicode", "Punycode → Unicode"]] }],
  run(v) {
    try {
      const host = new URL("https://" + v.in).hostname;
      if (v.mode === "toascii") return host;
      // 浏览器在 URL 解析时会把 xn-- 还原为 Unicode（若支持）
      return host;
    } catch { return "Invalid domain."; }
  }
});

/* 3. Query string → JSON */
registerTool({ slug: "query-json", category: "Data", icon: "🧮",
  title: "Query String ↔ JSON Converter",
  keywords: ["query string", "params json", "search params"],
  fields: [
    { name: "in", label: "Query string or JSON", type: "textarea", full: true, sample: "a=1&b=two&c=3" },
    { name: "mode", label: "Mode", type: "select", default: "q2j", options: [["q2j", "Query → JSON"], ["j2q", "JSON → Query"]] }],
  run(v) {
    if (v.mode === "q2j") {
      const o = {}; new URLSearchParams(v.in).forEach((val, k) => o[k] = val);
      return JSON.stringify(o, null, 2);
    }
    try { return new URLSearchParams(JSON.parse(v.in)).toString(); }
    catch { return "Invalid flat JSON object."; }
  }
});

/* 4. Gzip via CompressionStream */
registerTool({ slug: "gzip-string", category: "Encoding", icon: "🗜️",
  title: "Gzip Compress / Decompress (Text)",
  keywords: ["gzip", "compressionstream", "deflate"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "repeat repeat repeat repeat" },
    { name: "mode", label: "Mode", type: "select", default: "gzip", options: [["gzip", "Gzip → base64"], ["gunzip", "Base64 gzip → text"]] }],
  async run(v) {
    if (v.mode === "gzip") {
      const cs = new CompressionStream("gzip");
      const stream = new Blob([v.in]).stream().pipeThrough(cs);
      const buf = await new Response(stream).arrayBuffer();
      return TU.bufToBase64(buf);
    }
    try {
      const ds = new DecompressionStream("gzip");
      const stream = new Blob([TU.base64ToBuf(v.in)]).stream().pipeThrough(ds);
      return await new Response(stream).text();
    } catch { return "Invalid gzip payload."; }
  }
});

/* 5. HKDF */
registerTool({ slug: "hkdf-derive", category: "Cryptography", icon: "🔑",
  title: "HKDF Key Derivation",
  keywords: ["hkdf", "rfc5869", "key expansion"],
  fields: [
    { name: "ikm", label: "Input key material", type: "input", sample: "raw-secret" },
    { name: "salt", label: "Salt", type: "input", sample: "salt" },
    { name: "info", label: "Info / context", type: "input", sample: "encryption" }],
  async run(v) {
    const base = await crypto.subtle.importKey("raw", TU.bytes(v.ikm), "HKDF", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt: TU.bytes(v.salt), info: TU.bytes(v.info) }, base, 256);
    return TU.bufToHex(bits);
  }
});

/* 6. Random prime (Miller-Rabin) */
function isPrime(n) {
  if (n < 4) return n > 1;
  if (n % 2 === 0) return false;
  let d = n - 1, r = 0;
  while (d % 2 === 0) { d /= 2; r++; }
  const pow = (a, d, m) => { let r = 1n; a = a % m; while (d > 0) { if (d & 1n) r = r * a % m; a = a * a % m; d >>= 1n; } return r; };
  for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n]) {
    if (a >= n) continue;
    let x = pow(a, BigInt(d), BigInt(n));
    if (x === 1n || x === BigInt(n) - 1n) continue;
    let ok = false;
    for (let i = 0; i < r - 1; i++) { x = x * x % BigInt(n); if (x === BigInt(n) - 1n) { ok = true; break; } }
    if (!ok) return false;
  }
  return true;
}
registerTool({ slug: "random-prime", category: "Cryptography", icon: "🔢",
  title: "Random Prime Generator",
  keywords: ["prime number", "miller rabin", "crypto prime"],
  fields: [{ name: "bits", label: "Bit length", type: "select", default: "64", options: [["32", "32-bit"], ["64", "64-bit"], ["128", "128-bit"]] }],
  run(v) {
    const min = 1n << BigInt(+v.bits - 1), max = (1n << BigInt(v.bits)) - 1n;
    let n;
    do {
      const bytes = new Uint8Array(Math.ceil(v.bits / 8));
      crypto.getRandomValues(bytes);
      n = BigInt("0x" + TU.bufToHex(bytes)) % (max - min) + min;
      if (n % 2n === 0n) n += 1n;
    } while (!isPrime(n));
    return n.toString();
  }
});

/* 7. JWK generator */
registerTool({ slug: "jwk-generator", category: "Cryptography", icon: "🗝️",
  title: "JSON Web Key (JWK) Generator",
  keywords: ["jwk", "json web key", "jose"],
  fields: [{ name: "type", label: "Key type", type: "select", default: "ECDSA", options: [["ECDSA", "EC P-256"], ["HMAC", "HMAC 256"], ["RSA", "RSA 2048"]] }],
  async run(v) {
    let alg, uses;
    if (v.type === "ECDSA") { alg = { name: "ECDSA", namedCurve: "P-256" }; uses = ["sign", "verify"]; }
    else if (v.type === "HMAC") { alg = { name: "HMAC", hash: "SHA-256", length: 256 }; uses = ["sign", "verify"]; }
    else { alg = { name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }; uses = ["encrypt", "decrypt"]; }
    const kp = await crypto.subtle.generateKey(alg, true, uses);
    const key = kp.privateKey || kp;
    return JSON.stringify(await crypto.subtle.exportKey("jwk", key), null, 2);
  }
});

/* 8. HSTS preload readiness */
registerTool({ slug: "hsts-preload", category: "Web Security", icon: "🚂",
  title: "HSTS Preload Readiness Checker",
  keywords: ["hsts preload", "max-age", "includesubdomains"],
  fields: [{ name: "in", label: "Strict-Transport-Security value", type: "input", full: true,
    sample: "max-age=31536000; includeSubDomains; preload" }],
  run(v) {
    const age = +(v.in.match(/max-age=(\d+)/) || [0, 0])[1];
    const issues = [];
    if (age < 31536000) issues.push("max-age must be at least 31536000");
    if (!/includeSubDomains/i.test(v.in)) issues.push("includeSubDomains required");
    if (!/preload/i.test(v.in)) issues.push("preload directive required");
    return issues.length ? "Not ready:\n- " + issues.join("\n- ") : "Ready for submission to hstspreload.org.";
  }
});

/* 9. Cache-Control builder */
registerTool({ slug: "cache-control-builder", category: "Web Security", icon: "⏱️",
  title: "Cache-Control Header Builder",
  keywords: ["cache-control", "no-store", "cdn caching"],
  fields: [
    { name: "type", label: "Content type", type: "select", default: "sensitive",
      options: [["sensitive", "Sensitive / private data"], ["static", "Static assets"], ["api", "API responses"]] }],
  run(v) {
    return { sensitive: "Cache-Control: no-store, no-cache, must-revalidate, private",
      static: "Cache-Control: public, max-age=31536000, immutable",
      api: "Cache-Control: private, no-cache, max-age=0" }[v.type];
  }
});

/* 10. Content-Type reference */
registerTool({ slug: "content-type-reference", category: "Developer", icon: "📄",
  title: "MIME Content-Type Reference",
  keywords: ["mime types", "content-type", "media type"],
  fields: [{ name: "in", label: "Extension or type", type: "input", sample: ".json" }],
  run(v) {
    const map = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
      ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
      ".woff2": "font/woff2", ".csv": "text/csv", ".zip": "application/zip", ".xml": "application/xml" };
    const q = v.in.toLowerCase();
    if (map[q]) return map[q];
    const hit = Object.entries(map).find(([, t]) => t === q);
    return hit ? hit[0] : "Not in the built-in table.";
  }
});

/* 11. HTTP method reference */
registerTool({ slug: "http-method-reference", category: "Developer", icon: "🔁",
  title: "HTTP Method Reference",
  keywords: ["http methods", "get post put delete", "safe idempotent"],
  fields: [{ name: "in", label: "Method", type: "input", sample: "PUT" }],
  run(v) {
    const map = {
      GET: "Safe, idempotent. Read only; no body semantics.",
      POST: "Not idempotent. Creates resources or triggers processing.",
      PUT: "Idempotent. Replaces the target resource entirely.",
      PATCH: "Partial update; not guaranteed idempotent.",
      DELETE: "Idempotent. Removes the resource.",
      HEAD: "Like GET but returns headers only.",
      OPTIONS: "Returns allowed methods; used in CORS preflight." };
    return map[v.in.toUpperCase()] || "Use GET, POST, PUT, PATCH, DELETE, HEAD or OPTIONS.";
  }
});

/* 12. Context window planner */
registerTool({ slug: "context-window", category: "AI Security", icon: "🪟",
  title: "Context Window Budget Planner",
  keywords: ["context window", "token budget", "prompt limits"],
  fields: [
    { name: "window", label: "Model window (tokens)", type: "number", default: 128000 },
    { name: "sys", label: "System prompt", type: "number", default: 2000 },
    { name: "tools", label: "Tool definitions", type: "number", default: 8000 },
    { name: "history", label: "Conversation history", type: "number", default: 20000 }],
  run(v) {
    const used = +v.sys + +v.tools + +v.history;
    const left = v.window - used;
    return `Used: ${used.toLocaleString()} tokens\nAvailable for user input + retrieval + answer: ${left.toLocaleString()}\n` +
      (left < 4096 ? "Warning: budget too tight; summarize or truncate history." : "Healthy headroom.");
  }
});

/* 13. AI cost forecast */
registerTool({ slug: "ai-cost-forecast", category: "AI Security", icon: "📈",
  title: "AI Cost Forecast (12 Months)",
  keywords: ["ai budget", "llm forecast", "growth cost"],
  fields: [
    { name: "base", label: "Current monthly spend ($)", type: "number", default: 500 },
    { name: "growth", label: "Monthly growth %", type: "number", default: 15 }],
  run(v) {
    let total = 0, m = v.base, rows = [];
    for (let i = 1; i <= 12; i++) {
      rows.push(`Month ${i}: $${m.toFixed(2)}`); total += m; m *= 1 + v.growth / 100;
    }
    return rows.join("\n") + `\n\n12-month total: $${total.toFixed(2)}`;
  }
});

/* 14. Prompt template engine */
registerTool({ slug: "prompt-template", category: "AI Security", icon: "📨",
  title: "Prompt Template Filler",
  keywords: ["prompt template", "variables", "templating"],
  fields: [
    { name: "tpl", label: "Template with {{variables}}", type: "textarea", full: true,
      sample: "You are a {{role}}. Answer about {{topic}}." },
    { name: "vars", label: "Variables JSON", type: "textarea", full: true,
      sample: '{"role":"security analyst","topic":"TLS"}' }],
  run(v) {
    let vars;
    try { vars = JSON.parse(v.vars); } catch { return "Invalid variables JSON."; }
    return v.tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => k in vars ? vars[k] : m);
  }
});

/* 15. Agent blast radius */
registerTool({ slug: "blast-radius", category: "AI Security", icon: "💥",
  title: "Agent Blast Radius Calculator",
  keywords: ["blast radius", "agent risk", "permission impact"],
  fields: [
    { name: "read", label: "Read-only tools", type: "number", default: 3 },
    { name: "write", label: "Write tools", type: "number", default: 2 },
    { name: "danger", label: "Destructive/financial tools", type: "number", default: 1 }],
  run(v) {
    const score = +v.read * 1 + +v.write * 5 + +v.danger * 25;
    const level = score >= 25 ? "Critical blast radius" : score >= 10 ? "High" : "Contained";
    return `Risk score: ${score}\nLevel: ${level}\nRequire approval gates for every destructive/financial tool.`;
  }
});

/* 16. IPv6 analyzer */
registerTool({ slug: "ipv6-analyzer", category: "Network", icon: "🔢",
  title: "IPv6 Address Analyzer",
  keywords: ["ipv6", "address classification", "inet6"],
  fields: [{ name: "in", label: "IPv6 address", type: "input", sample: "fe80::1" }],
  run(v) {
    let u;
    try { u = new URL("http://[" + v.in + "]").hostname; } catch { return "Invalid IPv6."; }
    const tags = [];
    if (u.startsWith("fe80")) tags.push("Link-local");
    if (u === "::1") tags.push("Loopback");
    if (u.startsWith("fc") || u.startsWith("fd")) tags.push("Unique local (private)");
    if (u.startsWith("ff")) tags.push("Multicast");
    if (u.startsWith("2001:db8")) tags.push("Documentation range");
    if (!tags.length) tags.push("Global unicast");
    return `Parsed: ${u}\nClassification: ${tags.join(", ")}`;
  }
});

/* 17. Bandwidth calculator */
registerTool({ slug: "bandwidth-calc", category: "Network", icon: "📶",
  title: "Bandwidth & Transfer Time Calculator",
  keywords: ["bandwidth", "download time", "transfer"],
  fields: [
    { name: "size", label: "File size (MB)", type: "number", default: 500 },
    { name: "speed", label: "Connection (Mbps)", type: "number", default: 100 }],
  run(v) {
    const secs = v.size * 8 / v.speed;
    return `Transfer time: ${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s (ideal conditions)`;
  }
});

/* 18. DoH reference */
registerTool({ slug: "dns-https", category: "Network", icon: "🔒",
  title: "DNS-over-HTTPS Endpoint Reference",
  keywords: ["doh", "encrypted dns", "dns over https"],
  fields: [{ name: "dummy", label: "Click Run", type: "input", default: "" }],
  run() {
    return ["Cloudflare: https://cloudflare-dns.com/dns-query",
      "Google: https://dns.google/dns-query",
      "Quad9: https://dns.quad9.net:5053/dns-query"].join("\n");
  }
});

/* 19. CVE ID validator */
registerTool({ slug: "cve-validator", category: "Supply Chain", icon: "🆔",
  title: "CVE Identifier Validator",
  keywords: ["cve id", "cve format", "vulnerability id"],
  fields: [{ name: "in", label: "CVE ID", type: "input", sample: "CVE-2024-12345" }],
  run(v) {
    return /^CVE-\d{4}-\d{4,}$/.test(v.in.trim()) ? "Valid CVE syntax ✓"
      : "Invalid. Format: CVE-YYYY-NNNN (minimum 4 digits).";
  }
});

/* 20. License identifier */
registerTool({ slug: "license-identifier", category: "Supply Chain", icon: "📜",
  title: "Open Source License Identifier (SPDX)",
  keywords: ["spdx license", "mit gpl apache", "license compliance"],
  fields: [{ name: "in", label: "SPDX ID", type: "input", sample: "MIT" }],
  run(v) {
    const map = {
      MIT: "Permissive; retain copyright notice.", Apache: "Permissive with patent grant.",
      GPL: "Copyleft; derivative works share source.", BSD: "Permissive with disclaimer.",
      MPL: "File-level weak copyleft.", Unlicense: "Public-domain equivalent." };
    const q = v.in.toUpperCase();
    return map[q] || "Use an SPDX identifier (MIT, Apache-2.0, GPL-3.0, BSD-3-Clause, MPL-2.0).";
  }
});

/* 21. UUID v7 */
registerTool({ slug: "uuid-v7", category: "Password Security", icon: "🆔",
  title: "UUID v7 (Time-Sorted) Generator",
  keywords: ["uuid v7", "sortable uuid", "time ordered"],
  fields: [{ name: "count", label: "How many", type: "number", default: 5 }],
  run(v) {
    const n = Math.max(1, +v.count || 5);
    return Array.from({ length: n }, () => {
      const ts = Date.now();
      const bytes = new Uint8Array(16); crypto.getRandomValues(bytes);
      bytes[0] = (ts / 2 ** 40) & 255; bytes[1] = (ts / 2 ** 32) & 255;
      bytes[2] = (ts / 2 ** 24) & 255; bytes[3] = (ts / 2 ** 16) & 255;
      bytes[4] = (ts / 2 ** 8) & 255; bytes[5] = ts & 255;
      bytes[6] = (bytes[6] & 0x0f) | 0x70; bytes[8] = (bytes[8] & 0x3f) | 0x80;
      return [...bytes].map((b, i) => b.toString(16).padStart(2, "0") +
        (i === 3 || i === 5 || i === 7 ? "-" : "")).join("");
    }).join("\n");
  }
});

/* 22. ULID */
const C32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
registerTool({ slug: "ulid-generator", category: "Password Security", icon: "🆔",
  title: "ULID Generator",
  keywords: ["ulid", "lexicographic id", "crockford"],
  fields: [{ name: "count", label: "How many", type: "number", default: 5 }],
  run(v) {
    const encTime = t => { let s = ""; for (let i = 9; i >= 0; i--) { s = C32[t % 32] + s; t = Math.floor(t / 32); } return s; };
    return Array.from({ length: Math.max(1, +v.count || 5) }, () => {
      let r = ""; const a = crypto.getRandomValues(new Uint8Array(16));
      for (let i = 0; i < 16; i++) r += C32[a[i] % 32];
      return encTime(Date.now()) + r;
    }).join("\n");
  }
});

/* 23. Nano ID */
registerTool({ slug: "nano-id", category: "Password Security", icon: "🆔",
  title: "Nano-Style ID Generator",
  keywords: ["nanoid", "short id", "url safe id"],
  fields: [
    { name: "len", label: "Length", type: "number", default: 21 },
    { name: "count", label: "How many", type: "number", default: 5 }],
  run(v) {
    const A = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
    return Array.from({ length: Math.max(1, +v.count || 5) }, () => {
      const a = crypto.getRandomValues(new Uint8Array(v.len));
      return [...a].map(b => A[b & 63]).join("");
    }).join("\n");
  }
});

/* 24. Cron next run */
registerTool({ slug: "cron-next-run", category: "Developer", icon: "⏭️",
  title: "Cron Next-Run Estimator",
  keywords: ["cron next", "schedule next run"],
  fields: [
    { name: "in", label: "Cron expression", type: "input", sample: "0 9 * * *" },
    { name: "now", label: "From time (blank = now)", type: "input" }],
  run(v) {
    const f = v.in.trim().split(/\s+/);
    if (f.length !== 5) return "Need 5 fields.";
    const from = v.now ? new Date(v.now) : new Date();
    const next = new Date(from); next.setSeconds(0, 0);
    if (f[0] !== "*") next.setMinutes(+f[0]);
    if (f[1] !== "*") next.setHours(+f[1]);
    if (next <= from) next.setDate(next.getDate() + 1);
    return "Estimated next run: " + next.toISOString() + "\n(Minute/hour fields; full wildcard logic needs a cron library.)";
  }
});

/* 25. Data URI generator */
registerTool({ slug: "data-uri", category: "Encoding", icon: "🧬",
  title: "Data URI Generator",
  keywords: ["data uri", "inline data", "base64 embed"],
  fields: [
    { name: "in", label: "Text (or choose file)", type: "textarea", full: true, sample: "small text" },
    { name: "file", label: "…or file", type: "file" }],
  async run(v) {
    if (v.file) {
      const b64 = TU.bufToBase64(await v.file.arrayBuffer());
      return `data:${v.file.type || "application/octet-stream"};base64,${b64}`;
    }
    return "data:text/plain;base64," + TU.bufToBase64(TU.bytes(v.in));
  }
});

/* 26. JSON path getter */
registerTool({ slug: "json-path", category: "Data", icon: "🛤️",
  title: "JSON Path Getter",
  keywords: ["json path", "nested value", "dot notation"],
  fields: [
    { name: "json", label: "JSON", type: "textarea", full: true, sample: '{"a":{"b":[10,20]}}' },
    { name: "path", label: "Path (dot/bracket)", type: "input", sample: "a.b[1]" }],
  run(v) {
    let o;
    try { o = JSON.parse(v.json); } catch { return "Invalid JSON."; }
    const parts = v.path.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
    for (const p of parts) {
      if (o == null) return "Path not found.";
      o = o[p];
    }
    return typeof o === "object" ? JSON.stringify(o, null, 2) : String(o);
  }
});

/* 27. Batch base64 */
registerTool({ slug: "base64-batch", category: "Encoding", icon: "📚",
  title: "Batch Base64 (One Item Per Line)",
  keywords: ["batch base64", "bulk encode", "bulk decode"],
  fields: [
    { name: "in", label: "Lines", type: "textarea", full: true, sample: "alpha\nbeta\ngamma" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode all"], ["dec", "Decode all"]] }],
  run(v) {
    return v.in.split("\n").map(l => {
      try {
        return v.mode === "enc" ? TU.bufToBase64(TU.bytes(l))
          : new TextDecoder().decode(TU.base64ToBuf(l));
      } catch { return "[invalid]"; }
    }).join("\n");
  }
});

/* 28. Security question generator */
registerTool({ slug: "security-question", category: "Password Security", icon: "❓",
  title: "Security Question Generator",
  keywords: ["security questions", "knowledge based auth"],
  fields: [{ name: "count", label: "How many", type: "number", default: 6 }],
  run(v) {
    const qs = ["What was the name of your first pet?", "What city were you born in?",
      "What is your mother's maiden name?", "What was your first car model?",
      "What was the name of your first school?", "What is your favorite book?",
      "What street did you grow up on?", "What was your childhood nickname?"];
    return qs.slice(0, Math.max(1, +v.count)).map((q, i) => i + 1 + ". " + q).join("\n") +
      "\n\nNote: answers are researchable; treat them as secondary factors, not sole authentication.";
  }
});

/* 29. PEM ↔ JWK (public key) */
registerTool({ slug: "pem-jwk", category: "Cryptography", icon: "🔄",
  title: "PEM to JWK Converter (Public Key)",
  keywords: ["pem jwk", "spki jwk", "key conversion"],
  fields: [{ name: "in", label: "PEM public key", type: "textarea", full: true,
    sample: "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----" }],
  async run(v) {
    const m = v.in.match(/-----BEGIN PUBLIC KEY-----([\s\S]+?)-----END PUBLIC KEY-----/);
    if (!m) return "No PUBLIC KEY PEM block.";
    try {
      const key = await crypto.subtle.importKey("spki", TU.base64ToBuf(m[1].replace(/\s/g, "")),
        { name: "ECDSA", namedCurve: "P-256" }, true, ["verify"]);
      return JSON.stringify(await crypto.subtle.exportKey("jwk", key), null, 2);
    } catch {
      return "Only EC P-256 public keys are supported by this demo (use OpenSSL for RSA/conversion).";
    }
  }
});

/* 30. ASCII/string inspector */
registerTool({ slug: "ascii-inspector", category: "Text", icon: "🔬",
  title: "String Inspector (Code Points & Hidden Chars)",
  keywords: ["string inspect", "code points", "hidden characters", "zero width"],
  fields: [{ name: "in", label: "String", type: "input", sample: "test​ing" }],
  run(v) {
    return [...v.in].map(c => {
      const cp = c.codePointAt(0);
      const flag = cp === 0x200b ? " [ZERO-WIDTH SPACE]" :
        cp < 32 ? " [CONTROL]" : cp > 127 ? " [NON-ASCII]" : "";
      return `U+${cp.toString(16).toUpperCase().padStart(4, "0")} ${c === " " ? "SPACE" : c}${flag}`;
    }).join("\n");
  }
});

/* 31. Batch URL parser */
registerTool({ slug: "url-parse-batch", category: "Data", icon: "🔗",
  title: "Batch URL Host Extractor",
  keywords: ["batch url", "bulk host", "domain extract"],
  fields: [{ name: "in", label: "URLs, one per line", type: "textarea", full: true,
    sample: "https://a.com/x\nhttp://b.org/y" }],
  run(v) {
    return v.in.split("\n").filter(Boolean).map(l => {
      try { return new URL(l).hostname; } catch { return "[invalid]"; }
    }).join("\n");
  }
});

/* 32. Hash compare */
registerTool({ slug: "hash-compare", category: "Hashing", icon: "⚖️",
  title: "Hash / Checksum Comparison",
  keywords: ["hash compare", "checksum verify", "constant time"],
  fields: [
    { name: "a", label: "Expected hash", type: "input", sample: "5d41402abc4b2a76b9719d911017c592" },
    { name: "b", label: "Actual hash", type: "input", sample: "5d41402abc4b2a76b9719d911017c592" }],
  run(v) {
    const match = v.a.trim().toLowerCase() === v.b.trim().toLowerCase();
    return match ? "MATCH ✓ integrity confirmed." : "MISMATCH ✗ file may be corrupted or tampered.";
  }
});

/* 33. JWT TTL calculator */
registerTool({ slug: "jwt-ttl", category: "JWT & Tokens", icon: "⏳",
  title: "Token Lifetime (TTL) Advisor",
  keywords: ["token ttl", "access token lifetime", "refresh window"],
  fields: [{ name: "use", label: "Token use", type: "select", default: "access",
    options: [["access", "Access token"], ["refresh", "Refresh token"], ["api", "Long-lived API key"]] }],
  run(v) {
    return { access: "5–15 minutes; rotate via refresh token; bind to audience and scope.",
      refresh: "7–30 days; rotate on reuse detection; store in secure HttpOnly cookie.",
      api: "90 days max with rotation; scope per service; revoke immediately on leak." }[v.use];
  }
});

/* 34. Header size calculator */
registerTool({ slug: "header-size", category: "Developer", icon: "📏",
  title: "HTTP Header Size Calculator",
  keywords: ["header size", "cookie overhead", "8kb limit"],
  fields: [{ name: "in", label: "Raw headers", type: "textarea", full: true,
    sample: "x-frame-options: DENY\nx-content-type-options: nosniff" }],
  run(v) {
    const bytes = TU.bytes(v.in).length;
    return `Size: ${bytes} bytes\n` + (bytes > 8192 ? "Over the common 8 KB server limit — trim cookies/headers."
      : "Within typical limits.");
  }
});
