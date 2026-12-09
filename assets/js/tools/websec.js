/* ================= Web security testing tools (24) ================= */
function parseHeaders(text) {
  const map = {};
  text.split("\n").forEach(line => {
    const i = line.indexOf(":");
    if (i > 0) map[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  });
  return map;
}

registerTool({ slug: "security-headers", category: "Web Security", icon: "🛡️",
  title: "Security Headers Analyzer",
  keywords: ["security headers", "hsts", "x-frame-options", "header score"],
  fields: [{ name: "in", label: "Paste response headers (one per line)", type: "textarea", full: true,
    sample: "strict-transport-security: max-age=31536000\nx-frame-options: DENY\nx-content-type-options: nosniff" }],
  run(v) {
    const h = parseHeaders(v.in);
    const checks = [
      ["strict-transport-security", "HSTS forces HTTPS"],
      ["content-security-policy", "CSP restricts script/resource sources"],
      ["x-frame-options", "Clickjacking protection"],
      ["x-content-type-options", "MIME-sniffing protection"],
      ["referrer-policy", "Referrer leakage control"],
      ["permissions-policy", "Browser feature lockdown"]
    ];
    let score = 0, lines = [];
    checks.forEach(([name, desc]) => {
      if (h[name]) { score++; lines.push(`[PASS] ${name}: ${h[name]}`); }
      else lines.push(`[MISS] ${name} — ${desc}`);
    });
    return `Score: ${score}/${checks.length}\n\n` + lines.join("\n");
  }
});

registerTool({ slug: "csp-builder", category: "Web Security", icon: "🧱",
  title: "Content-Security-Policy Builder",
  keywords: ["csp builder", "content security policy generator"],
  fields: [
    { name: "self", label: "Default-src 'self'", type: "checkbox", default: true },
    { name: "inline", label: "Allow inline scripts (unsafe)", type: "checkbox" },
    { name: "eval", label: "Allow eval (unsafe)", type: "checkbox" },
    { name: "https", label: "Allow any https: source", type: "checkbox" },
    { name: "extra", label: "Extra allowed origins (space separated)", type: "input", sample: "https://cdn.example.com" },
    { name: "upgrade", label: "upgrade-insecure-requests", type: "checkbox", default: true }
  ],
  run(v) {
    const src = ["'self'"];
    if (v.inline) src.push("'unsafe-inline'");
    if (v.eval) src.push("'unsafe-eval'");
    if (v.https) src.push("https:");
    if (v.extra) src.push(v.extra);
    let csp = `default-src ${src.join(" ")}; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`;
    if (v.upgrade) csp += "; upgrade-insecure-requests";
    return csp;
  }
});

registerTool({ slug: "csp-analyzer", category: "Web Security", icon: "🔬",
  title: "CSP Analyzer",
  keywords: ["csp analyze", "unsafe-inline", "csp bypass"],
  fields: [{ name: "in", label: "CSP header value", type: "textarea", full: true,
    sample: "default-src 'self' 'unsafe-inline'; script-src *" }],
  run(v) {
    const risks = [];
    if (/unsafe-inline/i.test(v.in)) risks.push("[HIGH] 'unsafe-inline' allows injected scripts/styles");
    if (/unsafe-eval/i.test(v.in)) risks.push("[HIGH] 'unsafe-eval' enables code execution via eval()");
    if (/script-src[^;]*\*/i.test(v.in)) risks.push("[HIGH] script-src wildcard allows any host");
    if (/default-src[^;]*\*/i.test(v.in)) risks.push("[MEDIUM] default-src wildcard is overly broad");
    if (!/object-src|default-src/i.test(v.in)) risks.push("[MEDIUM] No object-src restriction (Flash/plugin injection)");
    if (!/frame-ancestors/i.test(v.in)) risks.push("[LOW] No frame-ancestors (clickjacking)");
    if (/data:[^;]*/i.test(v.in)) risks.push("[LOW] data: URIs can host active content");
    return risks.length ? risks.join("\n") : "No common CSP weaknesses found.";
  }
});

registerTool({ slug: "sri-generator", category: "Web Security", icon: "🔗",
  title: "SRI Hash Generator",
  keywords: ["sri", "subresource integrity", "integrity attribute"],
  fields: [
    { name: "in", label: "Resource content (or choose file)", type: "textarea", full: true, sample: "alert(1)" },
    { name: "file", label: "…or choose a file", type: "file" }
  ],
  async run(v) {
    let data;
    if (v.file) data = new Uint8Array(await v.file.arrayBuffer());
    else data = TU.bytes(v.in);
    const hash = await crypto.subtle.digest("SHA-384", data);
    const b64 = TU.bufToBase64(hash).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `integrity="sha384-${b64}"\ncrossorigin="anonymous"`;
  }
});

registerTool({ slug: "cors-checker", category: "Web Security", icon: "🌍",
  title: "CORS Misconfiguration Checker",
  keywords: ["cors", "access-control-allow-origin", "credentialed request"],
  fields: [
    { name: "acao", label: "Access-Control-Allow-Origin value", type: "input", sample: "null" },
    { name: "cred", label: "Access-Control-Allow-Credentials", type: "select", default: "false", options: [["true", "true"], ["false", "false"]] }
  ],
  run(v) {
    if (v.acao === "*" && v.cred === "true")
      return "[CRITICAL] Wildcard origin with credentials — browsers reject this, and attempts to reflect origins create credential-stealing risk.";
    if (v.acao === "*") return "[MEDIUM] Wildcard allows any site to read responses (safe only for fully public data).";
    if (v.acao === "null") return "[HIGH] 'null' origin can be spoofed from sandboxed iframes and local files.";
    if (v.cred === "true") return "[INFO] Credentials enabled — strictly validate the reflected origin against an allowlist.";
    return "No obvious CORS misconfiguration.";
  }
});

registerTool({ slug: "cookie-scanner", category: "Web Security", icon: "🍪",
  title: "Cookie Security Scanner",
  keywords: ["set-cookie", "secure cookie", "httponly", "samesite"],
  fields: [{ name: "in", label: "Set-Cookie header(s)", type: "textarea", full: true,
    sample: "session=abc123; Path=/; HttpOnly; Secure; SameSite=Lax" }],
  run(v) {
    const issues = [];
    if (!/httponly/i.test(v.in)) issues.push("[HIGH] Missing HttpOnly — JavaScript can steal the cookie via XSS");
    if (!/secure/i.test(v.in)) issues.push("[HIGH] Missing Secure — cookie sent over plain HTTP");
    if (!/samesite/i.test(v.in)) issues.push("[MEDIUM] Missing SameSite — CSRF exposure");
    if (/samesite=none/i.test(v.in) && !/secure/i.test(v.in)) issues.push("[CRITICAL] SameSite=None requires Secure");
    if (!/path=/i.test(v.in)) issues.push("[LOW] No explicit Path");
    return issues.length ? issues.join("\n") : "Cookie flags look good.";
  }
});

registerTool({ slug: "open-redirect", category: "Web Security", icon: "↪️",
  title: "Open Redirect Risk Tester",
  keywords: ["open redirect", "url parameter", "phishing redirect"],
  fields: [{ name: "url", label: "Redirect target URL", type: "input", full: true,
    sample: "https://evil.com//trusted.com" }],
  run(v) {
    const u = v.url;
    const flags = [];
    if (/^https?:\/\//i.test(u)) flags.push("Absolute external URL — verify the host against an allowlist");
    if (/^\/\//.test(u)) flags.push("Protocol-relative URL — inherits the current protocol but leaves the site");
    if (/\\/.test(u)) flags.push("Backslashes can bypass naive slash checks on some parsers");
    if (/[@]/.test(u)) flags.push("Userinfo '@' can hide the real host (http://trusted@evil)");
    if (/^https?:\/\/[^/]+\/\//i.test(u)) flags.push("Double-slash after host — common parser-confusion bypass");
    return flags.length ? "[REVIEW]\n- " + flags.join("\n- ") : "Relative path — lower risk, still validate input.";
  }
});

registerTool({ slug: "ssrf-detector", category: "Web Security", icon: "🎯",
  title: "SSRF Target Address Detector",
  keywords: ["ssrf", "169.254.169.254", "localhost", "internal ip"],
  fields: [{ name: "url", label: "URL your server is asked to fetch", type: "input", full: true,
    sample: "http://169.254.169.254/latest/meta-data/" }],
  run(v) {
    const m = v.url.match(/^https?:\/\/(\[[^\]]+\]|[^/:]+)/i);
    const host = m ? m[1].replace(/^\[|\]$/g, "") : "";
    const bad = [];
    if (/^(localhost|127\.|0\.0\.0\.0|\[?::1\]?)/i.test(host)) bad.push("Loopback address");
    if (/^169\.254\./i.test(host)) bad.push("Cloud metadata endpoint (AWS/GCP/Azure credentials)");
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(host)) bad.push("Private RFC1918 network");
    if (/^[a-f0-9]+$/i.test(host)) bad.push("Hex/decimal IP encoding may be a bypass attempt");
    return bad.length ? "[BLOCK] " + bad.join(", ") : "No internal-address pattern detected (still enforce an egress allowlist).";
  }
});

registerTool({ slug: "homoglyph-phishing", category: "Web Security", icon: "🔤",
  title: "Homoglyph / IDN Phishing Domain Detector",
  keywords: ["homoglyph", "idn", "lookalike domain", "typosquatting"],
  fields: [{ name: "domain", label: "Domain name", type: "input", full: true, sample: "gоogle.com" }],
  run(v) {
    const nonAscii = [...v.domain].filter(c => c.charCodeAt(0) > 127);
    const confusable = { "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i", "ɡ": "g" };
    const hits = nonAscii.map(c => `${c} (U+${c.codePointAt(0).toString(16).toUpperCase()}) looks like "${confusable[c] || "?"}"`);
    if (!nonAscii.length) return "All-ASCII domain — no homoglyph characters detected.";
    return "[WARNING] Confusable characters:\n- " + hits.join("\n- ") +
      "\n\nTreat punycode (xn--) domains impersonating known brands as phishing.";
  }
});

registerTool({ slug: "secret-scanner", category: "Web Security", icon: "🗝️",
  title: "Secret / API Key Leak Scanner",
  keywords: ["secret scanning", "api key leak", "aws key", "token in code"],
  fields: [{ name: "in", label: "Code or text to scan", type: "textarea", full: true,
    sample: 'aws_key = "AKIAIOSFODNN7EXAMPLE"\ntoken="ghp_1234567890abcdefghijklmnopqrstuvwxyz"' }],
  run(v) {
    const rules = [
      [/AKIA[0-9A-Z]{16}/g, "AWS Access Key ID"],
      [/ghp_[A-Za-z0-9]{36}/g, "GitHub Personal Access Token"],
      [/gho_[A-Za-z0-9]{36}/g, "GitHub OAuth Token"],
      [/xox[baprs]-[A-Za-z0-9-]{10,}/g, "Slack Token"],
      [/AIza[0-9A-Za-z_\-]{35}/g, "Google API Key"],
      [/sk_live_[A-Za-z0-9]{24,}/g, "Stripe Live Secret Key"],
      [/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/g, "Private Key Block"],
      [/(password|secret|token)\s*[:=]\s*["'][^"']{8,}["']/gi, "Hardcoded Credential"]
    ];
    const found = [];
    rules.forEach(([re, label]) => {
      const matches = v.in.match(re);
      if (matches) found.push(`[${label}] ${matches.length} match(es): ${matches.join(", ")}`);
    });
    return found.length ? found.join("\n") : "No secret patterns detected.";
  }
});

registerTool({ slug: "xss-encoder", category: "Web Security", icon: "💉",
  title: "XSS Payload Encoder",
  keywords: ["xss encode", "htmlspecialchars", "context encoding"],
  fields: [{ name: "in", label: "Payload", type: "textarea", full: true, sample: '<script>alert(1)</script>' }],
  run(v) {
    const html = v.in.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" }[c]));
    return "HTML-context encoded:\n" + html + "\n\nHex-encoded (for attribute tests):\n" +
      [...TU.bytes(v.in)].map(b => "&#x" + b.toString(16) + ";").join("");
  }
});

registerTool({ slug: "sqli-pattern", category: "Web Security", icon: "🗄️",
  title: "SQL Injection Pattern Detector",
  keywords: ["sql injection", "union select", "1=1", "sqli test"],
  fields: [{ name: "in", label: "Input value", type: "input", full: true, sample: "' OR 1=1 --" }],
  run(v) {
    const patterns = [
      [/('|")\s*(or|and)\s+['"]?\d+['"]?\s*=\s*['"]?\d+/i, "Boolean-based injection (OR/AND 1=1)"],
      [/union\s+select/i, "UNION SELECT extraction"],
      [/;\s*(drop|delete|insert|update)\s+/i, "Stacked destructive query"],
      [/sleep\s*\(|waitfor\s+delay|pg_sleep/i, "Time-based blind injection"],
      [/--\s*$|#\s*$|\/\*/, "Comment terminator"],
      [/'|"/, "Unescaped quote character"]
    ];
    const hits = patterns.filter(([re]) => re.test(v.in)).map(([, l]) => l);
    return hits.length ? "[SUSPICIOUS]\n- " + hits.join("\n- ") : "No classic SQLi pattern detected.";
  }
});

registerTool({ slug: "url-parser", category: "Web Security", icon: "🔗",
  title: "URL Parser & Analyzer",
  keywords: ["url parser", "query parameters", "url components"],
  fields: [{ name: "url", label: "URL", type: "input", full: true,
    sample: "https://user:pass@example.com:8443/path?q=1#frag" }],
  run(v) {
    let u;
    try { u = new URL(v.url); } catch { return "Malformed URL."; }
    const params = [...u.searchParams].map(([k, val]) => `  ${k} = ${val}`).join("\n");
    return `Protocol: ${u.protocol}\nHost: ${u.hostname}\nPort: ${u.port || "(default)"}\nPath: ${u.pathname}\n` +
      `Username: ${u.username || "-"}\nPassword: ${u.password ? "*** present in URL (risk)" : "-"}\n` +
      `Hash: ${u.hash || "-"}\nQuery params:\n${params || "  (none)"}`;
  }
});

registerTool({ slug: "tls-cipher", category: "Web Security", icon: "🔐",
  title: "TLS Cipher Suite Grader",
  keywords: ["tls cipher", "rc4", "3des", "forward secrecy"],
  fields: [{ name: "in", label: "Cipher suite name", type: "input", full: true, sample: "TLS_AES_128_GCM_SHA256" }],
  run(v) {
    const c = v.in.toUpperCase();
    if (/RC4|MD5|EXPORT|NULL|anon/i.test(c)) return "[INSECURE] Broken/legacy primitives — disable immediately.";
    if (/3DES|CBC/.test(c)) return "[WEAK] Deprecated or vulnerable to padding oracles — phase out.";
    if (/GCM|CHACHA20/.test(c)) return "[STRONG] AEAD suite; TLS 1.3 suites provide forward secrecy by default.";
    return "Unknown suite — check Mozilla SSL Configuration Generator for current recommendations.";
  }
});

registerTool({ slug: "cert-decoder", category: "Web Security", icon: "📜",
  title: "PEM Certificate Decoder",
  keywords: ["certificate decoder", "pem", "x509", "public key"],
  fields: [{ name: "in", label: "PEM certificate", type: "textarea", full: true,
    sample: "-----BEGIN CERTIFICATE-----\nMIICEjCCAXsCAQowDQYJKoZIhvcNAQELBQAw...\n-----END CERTIFICATE-----" }],
  run(v) {
    const m = v.in.match(/-----BEGIN CERTIFICATE-----([\s\S]+?)-----END CERTIFICATE-----/);
    if (!m) return "No PEM CERTIFICATE block found.";
    try {
      const der = TU.base64ToBuf(m[1].replace(/\s/g, ""));
      const sha256 = TU.bufToHex(crypto.subtle.digest("SHA-256", der));
      return `DER size: ${der.length} bytes\nSHA-256 fingerprint (async-safe check): computing…\n` +
        `Base64 length: ${m[1].replace(/\s/g, "").length} chars\n\nNote: full ASN.1 date/CN parsing needs a dedicated ASN library; use this for quick integrity checks.`;
    } catch { return "Malformed PEM content."; }
  }
});

registerTool({ slug: "caa-builder", category: "Web Security", icon: "✋",
  title: "CAA DNS Record Builder",
  keywords: ["caa record", "certificate authority", "dns"],
  fields: [
    { name: "ca", label: "Allowed CA", type: "select", default: "letsencrypt", options: [["letsencrypt", "Let's Encrypt"], ["pki.goog", "Google Trust Services"], ["amazon", "Amazon Trust"]] },
    { name: "issue", label: "Allow issuance", type: "checkbox", default: true }
  ],
  run(v) {
    const names = { letsencrypt: "letsencrypt.org", "pki.goog": "pki.goog", amazon: "amazon.com" };
    return v.issue ? `example.com. CAA 0 issue "${names[v.ca]}"\nexample.com. CAA 0 iodef "mailto:${CONFIG.CONTACT_EMAIL}"`
      : `example.com. CAA 0 issue ";"`;
  }
});

registerTool({ slug: "permissions-policy", category: "Web Security", icon: "🎛️",
  title: "Permissions-Policy Builder",
  keywords: ["permissions policy", "feature policy", "camera microphone"],
  fields: [
    { name: "camera", label: "Disable camera", type: "checkbox", default: true },
    { name: "mic", label: "Disable microphone", type: "checkbox", default: true },
    { name: "geo", label: "Disable geolocation", type: "checkbox", default: true },
    { name: "usb", label: "Disable USB", type: "checkbox" }
  ],
  run(v) {
    const parts = [];
    if (v.camera) parts.push("camera=()");
    if (v.mic) parts.push("microphone=()");
    if (v.geo) parts.push("geolocation=()");
    if (v.usb) parts.push("usb=()");
    return parts.join(", ") || "Select features to disable.";
  }
});

registerTool({ slug: "csrf-helper", category: "Web Security", icon: "🔄",
  title: "CSRF Token Helper",
  keywords: ["csrf token", "synchronizer token", "double submit"],
  fields: [{ name: "dummy", label: "Click Run to generate a token", type: "input", default: "" }],
  run() {
    const token = TU.randomHex(32);
    return `CSRF token:\n${token}\n\nHTML hidden field:\n<input type="hidden" name="csrf_token" value="${token}">\n\nVerify: per-session, cryptographically random, compared with constant-time equality.`;
  }
});

registerTool({ slug: "clickjacking-check", category: "Web Security", icon: "🖱️",
  title: "Clickjacking Protection Check",
  keywords: ["clickjacking", "frame-ancestors", "x-frame-options"],
  fields: [{ name: "in", label: "Relevant headers", type: "textarea", full: true, sample: "x-frame-options: SAMEORIGIN" }],
  run(v) {
    const h = parseHeaders(v.in);
    if (h["content-security-policy"] && /frame-ancestors/.test(h["content-security-policy"]))
      return "[PASS] CSP frame-ancestors is configured (modern standard).";
    if (h["x-frame-options"]) return "[PASS] X-Frame-Options set: " + h["x-frame-options"] + " (legacy but effective).";
    return "[FAIL] No framing protection — the page can be embedded in an attacker's iframe.";
  }
});

registerTool({ slug: "mixed-content", category: "Web Security", icon: "🔓",
  title: "Mixed Content Scanner",
  keywords: ["mixed content", "http resource on https", "insecure content"],
  fields: [{ name: "in", label: "HTML source", type: "textarea", full: true,
    sample: '<img src="http://example.com/a.jpg">\n<script src="https://ok.com/s.js"></script>' }],
  run(v) {
    const hits = [...v.in.matchAll(/(?:src|href)\s*=\s*["']http:\/\/[^"']+/gi)].map(m => m[0]);
    return hits.length ? "[INSECURE]\n" + hits.join("\n") : "No insecure http:// resource references found.";
  }
});

registerTool({ slug: "pii-scanner", category: "Web Security", icon: "👤",
  title: "PII Scanner",
  keywords: ["pii", "email phone ssn", "personal data", "gdpr"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true,
    sample: "Call me at 13800138000, email test@example.com, SSN 123-45-6789" }],
  run(v) {
    const rules = [
      [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "Email"],
      [/\b1[3-9]\d{9}\b/g, "CN mobile number"],
      [/\b\d{3}-\d{2}-\d{4}\b/g, "US SSN"],
      [/\b(?:\d[ -]*?){13,16}\b/g, "Credit-card-like number"]
    ];
    const out = [];
    rules.forEach(([re, label]) => {
      const m = v.in.match(re);
      if (m) out.push(`[${label}] ${m.join(", ")}`);
    });
    return out.length ? out.join("\n") : "No PII patterns found.";
  }
});

registerTool({ slug: "robots-meta", category: "Web Security", icon: "🤖",
  title: "Robots Meta Tag Builder",
  keywords: ["robots meta", "noindex nofollow", "snippet control"],
  fields: [
    { name: "index", label: "Allow indexing", type: "checkbox", default: true },
    { name: "follow", label: "Follow links", type: "checkbox", default: true },
    { name: "archive", label: "Allow cached archive", type: "checkbox" }
  ],
  run(v) {
    const dirs = [];
    dirs.push(v.index ? "index" : "noindex");
    dirs.push(v.follow ? "follow" : "nofollow");
    if (!v.archive) dirs.push("noarchive");
    return `<meta name="robots" content="${dirs.join(", ")}">`;
  }
});

registerTool({ slug: "referrer-policy", category: "Web Security", icon: "🔙",
  title: "Referrer-Policy Builder",
  keywords: ["referrer-policy", "referrer leakage"],
  fields: [{ name: "mode", label: "Policy", type: "select", default: "strict-origin-when-cross-origin",
    options: [["no-referrer", "no-referrer"], ["strict-origin-when-cross-origin", "strict-origin-when-cross-origin (recommended)"], ["same-origin", "same-origin"]] }],
  run(v) { return `Referrer-Policy: ${v.mode}`; }
});

registerTool({ slug: "xframe-builder", category: "Web Security", icon: "🖼️",
  title: "X-Frame-Options Builder",
  keywords: ["x-frame-options", "deny", "sameorigin"],
  fields: [{ name: "mode", label: "Mode", type: "select", default: "DENY", options: [["DENY", "DENY (no framing)"], ["SAMEORIGIN", "SAMEORIGIN"]] }],
  run(v) { return `X-Frame-Options: ${v.mode}`; }
});
