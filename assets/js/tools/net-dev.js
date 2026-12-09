/* ================= Network, cloud & developer tools (26) ================= */
function ipToInt(ip) { return ip.split(".").reduce((a, b) => (a << 8) + +b, 0) >>> 0; }
function intToIp(n) { return [24, 16, 8, 0].map(s => (n >>> s) & 255).join("."); }

registerTool({ slug: "ip-analyzer", category: "Network", icon: "🌐",
  title: "IP Address Analyzer",
  keywords: ["ip address", "private public ip", "loopback", "ipv4"],
  fields: [{ name: "ip", label: "IPv4 address", type: "input", sample: "192.168.1.10" }],
  run(v) {
    const parts = v.ip.split(".");
    if (parts.length !== 4 || parts.some(p => +p < 0 || +p > 255 || p === "")) return "Invalid IPv4.";
    const a = +parts[0], b = +parts[1];
    const tags = [];
    if (a === 10) tags.push("Private (RFC1918)");
    if (a === 172 && b >= 16 && b <= 31) tags.push("Private (RFC1918)");
    if (a === 192 && b === 168) tags.push("Private (RFC1918)");
    if (a === 127) tags.push("Loopback");
    if (a === 169 && b === 254) tags.push("Link-local");
    if (a === 100 && b >= 64 && b <= 127) tags.push("CGNAT (RFC6598)");
    if (a === 224) tags.push("Multicast");
    if (!tags.length) tags.push("Public / globally routable");
    return `Decimal: ${ipToInt(v.ip)}\nHex: 0x${ipToInt(v.ip).toString(16).toUpperCase()}\nClassification: ${tags.join(", ")}`;
  }
});

registerTool({ slug: "cidr-calculator", category: "Network", icon: "🧮",
  title: "CIDR Range Calculator",
  keywords: ["cidr", "ip range", "network address", "host count"],
  fields: [{ name: "in", label: "CIDR block", type: "input", sample: "10.0.0.0/24" }],
  run(v) {
    const m = v.in.match(/^([\d.]+)\/(\d{1,2})$/);
    if (!m || +m[2] > 32) return "Format: x.x.x.x/NN";
    const mask = +m[2];
    const maskInt = mask === 0 ? 0 : (0xFFFFFFFF << (32 - mask)) >>> 0;
    const net = (ipToInt(m[1]) & maskInt) >>> 0;
    const broadcast = (net | (~maskInt >>> 0)) >>> 0;
    const hosts = mask >= 31 ? (mask === 32 ? 1 : 2) : broadcast - net - 1;
    return `Network: ${intToIp(net)}\nBroadcast: ${intToIp(broadcast)}\nNetmask: ${intToIp(maskInt)}\nUsable hosts: ${hosts}\nFirst/last: ${intToIp(net + 1)} … ${intToIp(broadcast - 1)}`;
  }
});

registerTool({ slug: "subnet-planner", category: "Network", icon: "🗂️",
  title: "Subnet Planner",
  keywords: ["subnet", "vlsm", "split network"],
  fields: [
    { name: "in", label: "Base CIDR", type: "input", sample: "192.168.1.0/24" },
    { name: "sub", label: "New prefix length", type: "number", default: 26 }
  ],
  run(v) {
    const m = v.in.match(/^([\d.]+)\/(\d{1,2})$/), newPrefix = +v.sub;
    if (!m || newPrefix < +m[2] || newPrefix > 32) return "New prefix must be between base prefix and 32.";
    const base = ipToInt(m[1]) & (0xFFFFFFFF << (32 - +m[2]));
    const count = Math.pow(2, newPrefix - +m[2]);
    const size = Math.pow(2, 32 - newPrefix);
    return Array.from({ length: count }, (_, i) =>
      `${intToIp(base + i * size)}/${newPrefix}  (${newPrefix >= 31 ? 1 : size - 2} hosts)`).join("\n");
  }
});

registerTool({ slug: "mac-validator", category: "Network", icon: "🔠",
  title: "MAC Address Validator",
  keywords: ["mac address", "oui", "ethernet"],
  fields: [{ name: "in", label: "MAC", type: "input", sample: "00:1A:2B:3C:4D:5E" }],
  run(v) {
    const clean = v.in.replace(/[:-]/g, "");
    if (!/^[0-9a-fA-F]{12}$/.test(clean)) return "Invalid MAC (need 6 hex octets).";
    const u = /[26aeAE][0-9a-fA-F]$/.test(clean.slice(0, 2));
    return `Normalized: ${clean.match(/../g).join(":").toUpperCase()}\nOUI: ${clean.slice(0, 6).toUpperCase()}\nLocally administered: ${u ? "yes" : "no"}`;
  }
});

registerTool({ slug: "iam-policy-check", category: "Cloud", icon: "👤",
  title: "IAM Policy Validator",
  keywords: ["aws iam", "policy json", "wildcard action", "principal"],
  fields: [{ name: "in", label: "Policy JSON", type: "textarea", full: true,
    sample: '{"Statement":[{"Effect":"Allow","Action":"*","Resource":"*"}]}' }],
  run(v) {
    let p;
    try { p = JSON.parse(v.in); } catch { return "Invalid JSON."; }
    const stmts = p.Statement || p.Statements || [];
    const issues = [];
    stmts.forEach(s => {
      const a = [].concat(s.Action || []), r = [].concat(s.Resource || []);
      if (s.Effect === "Allow" && a.includes("*")) issues.push("Allow on action '*' — full service/admin exposure");
      if (s.Effect === "Allow" && r.includes("*")) issues.push("Allow on resource '*'");
      if (s.Principal === "*" && s.Effect === "Allow") issues.push("Public principal — anyone can assume/use");
    });
    return issues.length ? "[RISKS]\n- " + issues.join("\n- ") : "No obvious over-privilege.";
  }
});

registerTool({ slug: "s3-policy-check", category: "Cloud", icon: "🪣",
  title: "S3 Bucket Policy Checker",
  keywords: ["s3 policy", "public bucket", "s3 security"],
  fields: [{ name: "in", label: "Bucket policy JSON", type: "textarea", full: true,
    sample: '{"Statement":[{"Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::b/*"}]}' }],
  run(v) {
    let p;
    try { p = JSON.parse(v.in); } catch { return "Invalid JSON."; }
    const issues = [];
    p.Statement.forEach(s => {
      if (s.Principal === "*" && /GetObject/.test(s.Action)) issues.push("Public read access — enable Block Public Access unless intentional");
      if (s.Principal === "*" && /PutObject|Delete/.test(s.Action)) issues.push("Public write/delete — critical");
    });
    return issues.length ? "[RISKS]\n- " + issues.join("\n- ") : "No public exposure pattern.";
  }
});

registerTool({ slug: "nginx-audit", category: "Cloud", icon: "⚙️",
  title: "Nginx Config Auditor",
  keywords: ["nginx", "server hardening", "tls config"],
  fields: [{ name: "in", label: "nginx server block", type: "textarea", full: true,
    sample: "server {\n listen 80;\n server_name example.com;\n}" }],
  run(v) {
    const issues = [];
    if (/listen\s+80/.test(v.in) && !/return 301/.test(v.in)) issues.push("Plain HTTP without redirect to HTTPS");
    if (!/ssl_protocols/.test(v.in)) issues.push("No ssl_protocols — disable TLS 1.0/1.1 explicitly");
    if (!/add_header.*X-Frame-Options/.test(v.in)) issues.push("Missing security headers");
    if (/autoindex\s+on/.test(v.in)) issues.push("Directory autoindex enabled");
    if (/server_tokens\s+on|(?!off)/.test(v.in) && !/server_tokens\s+off/.test(v.in)) issues.push("Hide version with server_tokens off");
    return issues.length ? "[REVIEW]\n- " + issues.join("\n- ") : "Baseline looks hardened.";
  }
});

registerTool({ slug: "k8s-check", category: "Cloud", icon: "☸️",
  title: "Kubernetes Manifest Check",
  keywords: ["kubernetes", "k8s security", "pod security", "privileged"],
  fields: [{ name: "in", label: "Manifest YAML/JSON-ish text", type: "textarea", full: true,
    sample: "containers:\n  - name: app\n    securityContext:\n      privileged: true" }],
  run(v) {
    const issues = [];
    if (/privileged:\s*true/.test(v.in)) issues.push("Privileged container — host-equivalent access");
    if (!/runAsNonRoot:\s*true/.test(v.in)) issues.push("runAsNonRoot not enforced");
    if (/hostNetwork:\s*true|hostPID:\s*true/.test(v.in)) issues.push("Host namespace shared");
    if (!/readOnlyRootFilesystem:\s*true/.test(v.in)) issues.push("Writable root filesystem");
    if (/latest\s*$|image:\s*[^:]+$/m.test(v.in)) issues.push("Image without pinned tag/digest");
    return issues.length ? "[RISKS]\n- " + issues.join("\n- ") : "No common pod-security gaps.";
  }
});

registerTool({ slug: "terraform-check", category: "Cloud", icon: "🌍",
  title: "Terraform Security Checklist",
  keywords: ["terraform", "iac security", "open bucket"],
  fields: [{ name: "in", label: "Terraform snippets", type: "textarea", full: true,
    sample: 'resource "aws_s3_bucket" "a" {\n bucket = "x"\n}' }],
  run(v) {
    const issues = [];
    if (/aws_s3_bucket/.test(v.in) && !/versioning/.test(v.in)) issues.push("S3 without versioning block");
    if (!/server_side_encryption|kms/.test(v.in)) issues.push("No encryption-at-rest references");
    if (/0\.0\.0\.0\/0/.test(v.in)) issues.push("Security group open to 0.0.0.0/0");
    return issues.length ? "[REVIEW]\n- " + issues.join("\n- ") : "No obvious IaC gaps.";
  }
});

registerTool({ slug: "log-masker", category: "Developer", icon: "🎭",
  title: "Log Data Masker",
  keywords: ["log masking", "redact logs", "pii logs"],
  fields: [{ name: "in", label: "Raw log line", type: "textarea", full: true,
    sample: "user=ann email=ann@example.com card=4111111111111111" }],
  run(v) {
    return v.in
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, m => m[0] + "***@" + m.split("@")[1])
      .replace(/\b\d{13,16}\b/g, c => c.slice(0, 4) + "********" + c.slice(-4))
      .replace(/(token|key|password)=\S+/gi, "$1=***");
  }
});

registerTool({ slug: "rate-limit", category: "Network", icon: "🚦",
  title: "Rate Limit Calculator",
  keywords: ["rate limit", "token bucket", "requests per second"],
  fields: [
    { name: "rpm", label: "Allowed requests / minute", type: "number", default: 600 },
    { name: "burst", label: "Burst size", type: "number", default: 100 }
  ],
  run(v) {
    const rps = v.rpm / 60;
    return `Sustained rate: ${rps.toFixed(2)} req/s\nToken refill interval: ${(1000 / rps).toFixed(0)} ms/token\nBurst absorbs: ${(v.burst / rps).toFixed(1)} seconds of full-speed traffic`;
  }
});

registerTool({ slug: "user-agent-parser", category: "Developer", icon: "🧑‍💻",
  title: "User-Agent Parser",
  keywords: ["user agent", "browser detection", "bot detection"],
  fields: [{ name: "in", label: "User-Agent string", type: "textarea", full: true,
    sample: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1" }],
  run(v) {
    const out = [];
    if (/iPhone|iPad|Android/.test(v.in)) out.push("Mobile device: " + (/iPhone|iPad/.test(v.in) ? "iOS" : "Android"));
    else if (/Windows/.test(v.in)) out.push("OS: Windows");
    else if (/Mac OS X/.test(v.in)) out.push("OS: macOS");
    else if (/Linux/.test(v.in)) out.push("OS: Linux");
    if (/Edg\//.test(v.in)) out.push("Browser: Edge");
    else if (/Chrome\//.test(v.in)) out.push("Browser: Chrome");
    else if (/Firefox\//.test(v.in)) out.push("Browser: Firefox");
    else if (/Safari\//.test(v.in)) out.push("Browser: Safari");
    if (/bot|crawler|spider/i.test(v.in)) out.push("Automated bot/crawler");
    return out.join("\n") || "Could not classify.";
  }
});

registerTool({ slug: "dns-explainer", category: "Network", icon: "📖",
  title: "DNS Record Type Explainer",
  keywords: ["dns records", "mx txt cname", "nameserver"],
  fields: [{ name: "in", label: "Record type", type: "input", sample: "MX" }],
  run(v) {
    const data = {
      A: "Maps a hostname to an IPv4 address", AAAA: "Maps a hostname to an IPv6 address",
      CNAME: "Canonical alias to another hostname", MX: "Mail servers accepting email for the domain",
      TXT: "Free-text records: SPF, DKIM, domain verification", NS: "Authoritative nameservers",
      CAA: "Restricts which certificate authorities may issue certs", PTR: "Reverse DNS: IP to hostname",
      SRV: "Service location with host and port", SOA: "Zone authority and expiry parameters"
    };
    return data[v.in.toUpperCase()] || "Unknown record type (A, AAAA, CNAME, MX, TXT, NS, CAA, PTR, SRV, SOA).";
  }
});

const PORTS = { 22: "SSH", 25: "SMTP", 53: "DNS", 80: "HTTP", 110: "POP3", 143: "IMAP", 443: "HTTPS", 465: "SMTPS", 587: "SMTP submission", 993: "IMAPS", 3306: "MySQL", 3389: "RDP", 5432: "PostgreSQL", 6379: "Redis", 8080: "HTTP alt", 27017: "MongoDB" };
registerTool({ slug: "port-reference", category: "Network", icon: "🔌",
  title: "TCP/UDP Port Reference",
  keywords: ["port number", "well-known ports", "service port"],
  fields: [{ name: "in", label: "Port number", type: "number", sample: 443 }],
  run(v) { return PORTS[v.in] ? `${v.in}/tcp — ${PORTS[v.in]}` : "Not in the built-in common-port table."; }
});

const HTTP_CODES = { 200: "OK", 301: "Moved Permanently", 302: "Found (temporary redirect)", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 429: "Too Many Requests", 500: "Internal Server Error", 502: "Bad Gateway", 503: "Service Unavailable" };
registerTool({ slug: "http-status", category: "Developer", icon: "📟",
  title: "HTTP Status Code Reference",
  keywords: ["http status codes", "404 500 301", "response codes"],
  fields: [{ name: "in", label: "Status code", type: "number", sample: 429 }],
  run(v) { return HTTP_CODES[v.in] ? `${v.in} — ${HTTP_CODES[v.in]}` : "Not in the built-in table."; }
});

registerTool({ slug: "cron-explainer", category: "Developer", icon: "⏰",
  title: "Cron Expression Explainer",
  keywords: ["cron", "schedule expression", "crontab"],
  fields: [{ name: "in", label: "5-field expression", type: "input", sample: "0 9 * * 1-5" }],
  run(v) {
    const f = v.in.trim().split(/\s+/);
    if (f.length !== 5) return "Need exactly 5 fields: minute hour day month weekday.";
    const names = ["minute", "hour", "day of month", "month", "day of week"];
    return f.map((x, i) => `${names[i]}: ${x === "*" ? "every" : x}`).join("\n") +
      `\n\nExample "${v.in}" runs at 09:00 on weekdays (Mon-Fri).`;
  }
});

registerTool({ slug: "epoch-converter", category: "Developer", icon: "🕐",
  title: "Unix Epoch Converter",
  keywords: ["epoch", "unix timestamp", "utc time"],
  fields: [{ name: "in", label: "Epoch seconds (blank = now)", type: "input" }],
  run(v) {
    const t = v.in ? +v.in : Math.floor(Date.now() / 1000);
    const d = new Date(t * 1000);
    return `Epoch: ${t}\nUTC: ${d.toISOString()}\nLocal: ${d.toLocaleString()}`;
  }
});

registerTool({ slug: "word-counter", category: "Text", icon: "🔢",
  title: "Word & Character Counter",
  keywords: ["word count", "character count", "reading time"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "Count these words and characters." }],
  run(v) {
    const words = v.in.trim().split(/\s+/).filter(Boolean).length;
    return `Characters: ${v.in.length}\nCharacters (no spaces): ${v.in.replace(/\s/g, "").length}\nWords: ${words}\nSentences: ${(v.in.match(/[.!?]+/g) || []).length}\nReading time: ${Math.ceil(words / 220)} min`;
  }
});

registerTool({ slug: "color-converter", category: "Developer", icon: "🎨",
  title: "HEX / RGB Color Converter",
  keywords: ["hex rgb", "color converter", "css colors"],
  fields: [{ name: "in", label: "HEX or rgb()", type: "input", sample: "#1d4ed8" }],
  run(v) {
    let hex = v.in.trim().match(/^#?([0-9a-f]{6})$/i);
    if (hex) {
      const n = parseInt(hex[1], 16);
      return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
    }
    const rgb = v.in.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/i);
    if (rgb) return "#" + rgb.slice(1).map(x => (+x).toString(16).padStart(2, "0")).join("");
    return "Use #rrggbb or rgb(r,g,b).";
  }
});

registerTool({ slug: "lockfile-audit", category: "Supply Chain", icon: "📦",
  title: "package.json / Lockfile Risk Audit",
  keywords: ["package.json audit", "dependency risk", "supply chain"],
  fields: [{ name: "in", label: "package.json", type: "textarea", full: true,
    sample: '{"dependencies":{"left-pad":"1.0.0","express":"*"},"devDependencies":{"jest":"29"}}' }],
  run(v) {
    let p;
    try { p = JSON.parse(v.in); } catch { return "Invalid JSON."; }
    const deps = { ...p.dependencies, ...p.devDependencies };
    const issues = [];
    Object.entries(deps).forEach(([name, ver]) => {
      if (ver === "*" || ver === "latest") issues.push(`${name}: unpinned version (${ver})`);
      if (/^[~^]?\d+\.\d+\.\d+$/.test(ver) === false && ver !== "*") issues.push(`${name}: non-exact spec ${ver}`);
    });
    return issues.length ? "[REVIEW]\n- " + issues.join("\n- ") : "All dependencies use exact versions.";
  }
});

registerTool({ slug: "semver-check", category: "Supply Chain", icon: "🏷️",
  title: "Semantic Version Checker",
  keywords: ["semver", "version compare", "major minor patch"],
  fields: [
    { name: "a", label: "Version A", type: "input", sample: "1.4.2" },
    { name: "b", label: "Version B", type: "input", sample: "1.5.0" }
  ],
  run(v) {
    const pa = v.a.match(/(\d+)\.(\d+)\.(\d+)/), pb = v.b.match(/(\d+)\.(\d+)\.(\d+)/);
    if (!pa || !pb) return "Use major.minor.patch format.";
    const A = pa.slice(1).map(Number), B = pb.slice(1).map(Number);
    let rel = "equal";
    for (let i = 0; i < 3; i++) if (A[i] !== B[i]) { rel = A[i] > B[i] ? "A is newer" : "B is newer"; break; }
    return `A=${v.a} B=${v.b}\nResult: ${rel}\nMajor bump = breaking changes, minor = features, patch = fixes.`;
  }
});

registerTool({ slug: "cvss-calc", category: "Web Security", icon: "📊",
  title: "Vulnerability Priority (CVSS-style) Calculator",
  keywords: ["cvss", "vulnerability severity", "priority score"],
  fields: [
    { name: "av", label: "Attack vector", type: "select", default: "N", options: [["N", "Network (0.85)"], ["A", "Adjacent (0.62)"], ["L", "Local (0.55)"]] },
    { name: "ac", label: "Attack complexity", type: "select", default: "L", options: [["L", "Low (0.77)"], ["H", "High (0.44)"]] },
    { name: "pr", label: "Privileges required", type: "select", default: "N", options: [["N", "None (0.85)"], ["L", "Low (0.62)"]] }
  ],
  run(v) {
    const vals = {
      N: .85, A: .62, L: .55, H: .44
    };
    const score = Math.min(10, Math.round(vals[v.av] * vals[v.ac] * vals[v.pr] * 10 * 10) / 10);
    const sev = score >= 9 ? "Critical" : score >= 7 ? "High" : score >= 4 ? "Medium" : "Low";
    return `Base score: ${score}\nSeverity: ${sev}\nFix order: critical → high within 7/30 days, then medium.`;
  }
});

registerTool({ slug: "threat-model", category: "Web Security", icon: "🧠",
  title: "Threat Model Canvas",
  keywords: ["threat modeling", "stride", "attack surface"],
  fields: [
    { name: "asset", label: "Asset being protected", type: "input", sample: "customer payment database" },
    { name: "entry", label: "Entry points", type: "input", sample: "web login, admin API" }
  ],
  run(v) {
    const STRIDE = ["Spoofing: enforce MFA + strong auth", "Tampering: signatures + integrity checks",
      "Repudiation: tamper-evident audit logs", "Information disclosure: encryption + least privilege",
      "Denial of service: rate limits + autoscaling", "Elevation of privilege: strict authorization tests"];
    return `Asset: ${v.asset}\nEntry points: ${v.entry}\n\nSTRIDE review:\n- ` + STRIDE.join("\n- ");
  }
});

registerTool({ slug: "file-upload-check", category: "Web Security", icon: "📤",
  title: "File Upload Security Check",
  keywords: ["file upload", "webshell", "mime validation", "upload security"],
  fields: [{ name: "in", label: "Upload handling description / filename", type: "textarea", full: true,
    sample: "accepts .php files, stores in /var/www/html/uploads" }],
  run(v) {
    const issues = [];
    if (/\.php|\.jsp|\.asp|\.exe|\.sh/i.test(v.in)) issues.push("Executable extension accepted — webshell risk");
    if (/\/var\/www|webroot|html\/uploads/.test(v.in)) issues.push("Stored inside the web root with executable path");
    if (!/magic|content-type|allowlist|random/i.test(v.in)) issues.push("No mention of MIME/allowlist validation or randomized names");
    return issues.length ? "[RISKS]\n- " + issues.join("\n- ") : "No obvious upload weakness in the description.";
  }
});

registerTool({ slug: "email-validator", category: "Developer", icon: "📧",
  title: "Email Syntax Validator",
  keywords: ["email validation", "rfc5322", "address check"],
  fields: [{ name: "in", label: "Email", type: "input", sample: "user@example.com" }],
  run(v) {
    return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(v.in)
      ? "Valid syntax ✓ (delivery still requires MX/DNS verification)." : "Invalid email syntax ✗";
  }
});

registerTool({ slug: "backup-policy", category: "Cloud", icon: "💾",
  title: "Backup Policy Planner",
  keywords: ["backup", "3-2-1 rule", "rpo rto", "disaster recovery"],
  fields: [
    { name: "rpo", label: "Acceptable data loss (hours)", type: "number", default: 24 },
    { name: "rto", label: "Restore time target (hours)", type: "number", default: 4 }
  ],
  run(v) {
    return `RPO: ${v.rpo}h → schedule backups at least every ${v.rpo}h\nRTO: ${v.rto}h → keep restores tested within that window\n` +
      "Apply the 3-2-1 rule: 3 copies, 2 media types, 1 offsite/immutable copy. Encrypt backups and test restores quarterly.";
  }
});

registerTool({ slug: "hash-identifier", category: "Hashing", icon: "🔎",
  title: "Hash Type Identifier",
  keywords: ["hash identify", "what hash is this", "hash length"],
  fields: [{ name: "in", label: "Hash string", type: "input", sample: "5d41402abc4b2a76b9719d911017c592" }],
  run(v) {
    const h = v.in.trim();
    if (!/^[0-9a-fA-F]+$/.test(h)) return "Not a hexadecimal hash.";
    const map = {
      32: "MD5 (128-bit) or NTLM (also 32 hex chars)",
      40: "SHA-1 (160-bit)",
      56: "SHA-224 (224-bit)",
      64: "SHA-256 (256-bit)",
      96: "SHA-384 (384-bit)",
      128: "SHA-512 (512-bit)"
    };
    return map[h.length] || `Length ${h.length} hex chars (${h.length * 4} bits) — not a standard single-round hash length.`;
  }
});
