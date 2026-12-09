/* ================= Top-tier extension (+46 → 200 tools) ================= */

/* ---------- Text processing (10) ---------- */
registerTool({ slug: "text-dedupe-lines", category: "Text", icon: "🧹",
  title: "Deduplicate Lines",
  keywords: ["dedupe", "unique lines", "remove duplicates"],
  fields: [{ name: "in", label: "Lines", type: "textarea", full: true, sample: "a\nb\na\nc\nb" }],
  run(v) { return [...new Set(v.in.split("\n"))].join("\n"); }
});
registerTool({ slug: "text-sort-lines", category: "Text", icon: "🔤",
  title: "Sort Lines",
  keywords: ["sort lines", "alphabetical", "numeric sort"],
  fields: [
    { name: "in", label: "Lines", type: "textarea", full: true, sample: "banana\napple\ncherry" },
    { name: "order", label: "Order", type: "select", default: "asc", options: [["asc", "A-Z asc"], ["desc", "Z-X desc"], ["num", "Numeric"]] }],
  run(v) {
    let a = v.in.split("\n");
    if (v.order === "num") a.sort((x, y) => (+x) - (+y));
    else a.sort();
    if (v.order === "desc") a.reverse();
    return a.join("\n");
  }
});
registerTool({ slug: "text-line-stats", category: "Text", icon: "📊",
  title: "Line Statistics",
  keywords: ["line count", "longest line", "blank lines"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "one\n\ntwo\nthree" }],
  run(v) {
    const a = v.in.split("\n");
    return `Total lines: ${a.length}\nNon-blank: ${a.filter(Boolean).length}\nBlank: ${a.filter(x => !x).length}\n` +
      `Longest: ${Math.max(0, ...a.map(l => l.length))} chars`;
  }
});
registerTool({ slug: "whitespace-cleaner", category: "Text", icon: "🧽",
  title: "Whitespace Cleaner",
  keywords: ["trim whitespace", "trailing spaces", "normalize spaces"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "too   many   spaces\n trailing " },
    { name: "trim", label: "Trim each line", type: "checkbox", default: true },
    { name: "collapse", label: "Collapse repeated spaces", type: "checkbox", default: true }],
  run(v) {
    return v.in.split("\n").map(l => {
      if (v.collapse) l = l.replace(/[ \t]+/g, " ");
      if (v.trim) l = l.trim();
      return l;
    }).join("\n");
  }
});
registerTool({ slug: "zero-width-remover", category: "Text", icon: "🚫",
  title: "Zero-Width Character Remover",
  keywords: ["zero width", "invisible chars", "u200b"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "test​ing" }],
  run(v) { return v.in.replace(/[​‌‍﻿]/g, ""); }
});
registerTool({ slug: "line-ending-converter", category: "Text", icon: "↩️",
  title: "Line Ending Converter (LF / CRLF)",
  keywords: ["lf crlf", "line endings", "newline"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "a\nb\nc" },
    { name: "eol", label: "Ending", type: "select", default: "crlf", options: [["lf", "LF (Unix)"], ["crlf", "CRLF (Windows)"]] }],
  run(v) {
    const lf = v.in.replace(/\r\n/g, "\n");
    return v.eol === "crlf" ? lf.replace(/\n/g, "\r\n") : lf;
  }
});
registerTool({ slug: "text-reverse", category: "Text", icon: "🔄",
  title: "Reverse Text",
  keywords: ["reverse", "backwards text"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "hello" },
    { name: "word", label: "Reverse whole words (keep order)", type: "checkbox" }],
  run(v) {
    if (v.word) return v.in.split(" ").map(w => [...w].reverse().join("")).join(" ");
    return [...v.in].reverse().join("");
  }
});
registerTool({ slug: "text-truncate", category: "Text", icon: "✂️",
  title: "Text Truncator with Ellipsis",
  keywords: ["truncate", "ellipsis", "max length"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "A very long sentence that should be cut." },
    { name: "max", label: "Max characters", type: "number", default: 20 }],
  run(v) {
    return v.in.length > v.max ? v.in.slice(0, v.max) + "…" : v.in;
  }
});
registerTool({ slug: "fullwidth-halfwidth", category: "Text", icon: "🌓",
  title: "Full-Width / Half-Width Converter",
  keywords: ["fullwidth", "halfwidth", "zenkaku"],
  fields: [
    { name: "in", label: "Text", type: "input", sample: "ＡＢＣ１２３" },
    { name: "mode", label: "Mode", type: "select", default: "tohalf", options: [["tohalf", "Full → Half"], ["tofull", "Half → Full"]] }],
  run(v) {
    if (v.mode === "tohalf")
      return v.in.replace(/[！-～]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/　/g, " ");
    return v.in.replace(/[!-~]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xFEE0)).replace(/ /g, "　");
  }
});
registerTool({ slug: "text-split", category: "Text", icon: "🧱",
  title: "Text Split / Chunk Tool",
  keywords: ["split chunks", "fixed size", "batch text"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "abcdefghij" },
    { name: "size", label: "Chunk size", type: "number", default: 3 }],
  run(v) {
    const out = [];
    for (let i = 0; i < v.in.length; i += +v.size) out.push(v.in.slice(i, i + +v.size));
    return out.join("\n");
  }
});

/* ---------- Encoding (2) ---------- */
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
registerTool({ slug: "base58-codec", category: "Encoding", icon: "🔠",
  title: "Base58 Encode / Decode",
  keywords: ["base58", "bitcoin encoding"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "hello" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }],
  run(v) {
    if (v.mode === "enc") {
      let n = 0n;
      for (const b of TU.bytes(v.in)) n = n * 256n + BigInt(b);
      let out = "";
      while (n > 0n) { out = B58[n % 58n] + out; n /= 58n; }
      for (const b of TU.bytes(v.in)) { if (b !== 0) break; out = "1" + out; }
      return out;
    }
    let n = 0n;
    for (const c of v.in) { const i = B58.indexOf(c); if (i < 0) return "Invalid Base58."; n = n * 58n + BigInt(i); }
    let bytes = [];
    while (n > 0n) { bytes.push(Number(n % 256n)); n /= 256n; }
    for (const c of v.in) { if (c !== "1") break; bytes.push(0); }
    return new TextDecoder().decode(Uint8Array.from(bytes.reverse()));
  }
});
registerTool({ slug: "ascii85-codec", category: "Encoding", icon: "🔡",
  title: "Ascii85 / Base85 Encode",
  keywords: ["ascii85", "base85", "postscript"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "test" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }],
  run(v) {
    if (v.mode === "enc") {
      const bytes = TU.bytes(v.in), out = [];
      for (let i = 0; i < bytes.length; i += 4) {
        const chunk = Array.from({ length: 4 }, (_, k) => bytes[i + k] ?? 0);
        let n = chunk.reduce((a, b) => a * 256 + b, 0);
        if (n === 0 && i + 4 <= bytes.length) { out.push("z"); continue; }
        const g = [];
        for (let k = 0; k < 5; k++) { g.unshift(String.fromCharCode(33 + n % 85)); n = Math.floor(n / 85); }
        out.push(g.join("").slice(0, bytes.length - i + 1));
      }
      return "<~" + out.join("") + "~>";
    }
    let s = v.in.replace(/<~|~>/g, "").replace(/z/g, "!!!!!"), bytes = [];
    for (let i = 0; i < s.length; i += 5) {
      const g = s.slice(i, i + 5);
      let n = 0;
      for (const c of g.padEnd(5, "u")) n = n * 85 + (c.charCodeAt(0) - 33);
      for (let k = 0; k < g.length - 1; k++) bytes.push((n >>> (8 * (3 - k))) & 255);
    }
    return new TextDecoder().decode(Uint8Array.from(bytes));
  }
});

/* ---------- Classical ciphers (3) ---------- */
registerTool({ slug: "atbash-cipher", category: "Cryptography", icon: "🔤",
  title: "Atbash Cipher",
  keywords: ["atbash", "hebrew cipher", "reverse alphabet"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "hello" }],
  run(v) {
    return v.in.replace(/[a-z]/gi, c => {
      const base = c <= "Z" ? 65 : 97;
      return String.fromCharCode(base + (25 - (c.charCodeAt(0) - base)));
    });
  }
});
registerTool({ slug: "rail-fence-cipher", category: "Cryptography", icon: "🚧",
  title: "Rail Fence Cipher",
  keywords: ["rail fence", "zigzag cipher"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "WEAREDISCOVERED" },
    { name: "rails", label: "Rails", type: "number", default: 3 }],
  run(v) {
    const r = Math.max(2, +v.rails), fence = Array.from({ length: r }, () => []);
    let rail = 0, dir = 1;
    for (const c of v.in) {
      fence[rail].push(c);
      rail += dir;
      if (rail === 0 || rail === r - 1) dir *= -1;
    }
    return fence.flat().join("");
  }
});
registerTool({ slug: "bacon-cipher", category: "Cryptography", icon: "🥓",
  title: "Bacon Cipher",
  keywords: ["bacon", "steganography cipher"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "HELLO" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }],
  run(v) {
    if (v.mode === "enc")
      return [...v.in.toUpperCase().replace(/[^A-Z]/g, "")]
        .map(c => (c.charCodeAt(0) - 65).toString(2).padStart(5, "0").replace(/0/g, "A").replace(/1/g, "B")).join(" ");
    return v.in.replace(/\s/g, "").match(/[AB]{5}/g)
      .map(g => String.fromCharCode(parseInt(g.replace(/A/g, "0").replace(/B/g, "1"), 2) + 65)).join("");
  }
});

/* ---------- Password/random (2) ---------- */
registerTool({ slug: "salt-generator", category: "Password Security", icon: "🧂",
  title: "Cryptographic Salt Generator",
  keywords: ["salt", "unique salt", "password salt"],
  fields: [
    { name: "len", label: "Salt length (bytes)", type: "number", default: 16 },
    { name: "count", label: "How many", type: "number", default: 3 }],
  run(v) {
    return Array.from({ length: Math.max(1, +v.count) }, () => TU.randomHex(+v.len)).join("\n");
  }
});
registerTool({ slug: "dice-roller", category: "Password Security", icon: "🎲",
  title: "Dice Roller & Entropy",
  keywords: ["dice", "d6", "entropy dice"],
  fields: [
    { name: "sides", label: "Sides", type: "number", default: 6 },
    { name: "n", label: "Number of dice", type: "number", default: 2 }],
  run(v) {
    const rolls = Array.from({ length: +v.n }, () =>
      1 + crypto.getRandomValues(new Uint32Array(1))[0] % v.sides);
    return `Rolls: ${rolls.join(", ")}\nTotal: ${rolls.reduce((a, b) => a + b, 0)}`;
  }
});

/* ---------- Web/network (8) ---------- */
registerTool({ slug: "csp-nonce", category: "Web Security", icon: "🎲",
  title: "CSP Nonce Generator",
  keywords: ["csp nonce", "nonce based csp"],
  fields: [{ name: "count", label: "How many", type: "number", default: 3 }],
  run(v) {
    return Array.from({ length: Math.max(1, +v.count) }, () => {
      const n = TU.randomHex(16);
      return `nonce-${n}\nHeader: Content-Security-Policy: script-src 'nonce-${n}'`;
    }).join("\n\n");
  }
});
registerTool({ slug: "robots-builder", category: "Web Security", icon: "🤖",
  title: "robots.txt Rule Builder",
  keywords: ["robots txt", "crawl rules", "disallow"],
  fields: [
    { name: "path", label: "Path to block", type: "input", sample: "/private/" },
    { name: "agent", label: "User agent", type: "input", default: "*" }],
  run(v) {
    return `User-agent: ${v.agent}\nDisallow: ${v.path}\n\nSitemap: ${SITE_URL}/sitemap.xml`;
  }
});
registerTool({ slug: "cookie-attribute-builder", category: "Web Security", icon: "🍪",
  title: "Set-Cookie Attribute Builder",
  keywords: ["set-cookie builder", "cookie flags"],
  fields: [
    { name: "name", label: "Cookie name", type: "input", sample: "session" },
    { name: "val", label: "Value", type: "input", sample: "abc123" },
    { name: "http", label: "HttpOnly", type: "checkbox", default: true },
    { name: "sec", label: "Secure", type: "checkbox", default: true },
    { name: "ss", label: "SameSite", type: "select", default: "Lax", options: [["Lax", "Lax"], ["Strict", "Strict"], ["None", "None"]] }],
  run(v) {
    let s = `${v.name}=${v.val}; Path=/`;
    if (v.http) s += "; HttpOnly";
    if (v.sec) s += "; Secure";
    s += `; SameSite=${v.ss}`;
    return s;
  }
});
function ipInt(ip) { return ip.split(".").reduce((a, b) => (a << 8) + +b, 0) >>> 0; }
function toIp(n) { return [24, 16, 8, 0].map(s => (n >>> s) & 255).join("."); }
registerTool({ slug: "ip-range-cidr", category: "Network", icon: "↔️",
  title: "IP Range to CIDR Converter",
  keywords: ["range to cidr", "ip block", "start end cidr"],
  fields: [
    { name: "start", label: "Start IP", type: "input", sample: "192.168.0.0" },
    { name: "end", label: "End IP", type: "input", sample: "192.168.0.255" }],
  run(v) {
    let s = ipInt(v.start), e = ipInt(v.end);
    if (s > e) [s, e] = [e, s];
    const prefix = 32 - Math.ceil(Math.log2(e - s + 1));
    return `${toIp(s)}/${prefix}`;
  }
});
registerTool({ slug: "cidr-aggregator", category: "Network", icon: "🧊",
  title: "CIDR Aggregator / Summarizer",
  keywords: ["cidr aggregate", "supernet", "route summary"],
  fields: [{ name: "in", label: "Two adjacent /N blocks", type: "textarea", full: true,
    sample: "10.0.0.0/25\n10.0.0.128/25" }],
  run(v) {
    const lines = v.in.trim().split("\n").filter(Boolean);
    if (lines.length !== 2) return "Provide exactly two adjacent equal-prefix blocks.";
    const parse = l => { const [ip, p] = l.split("/"); return [ipInt(ip), +p]; };
    const [a, pa] = parse(lines[0]), [b, pb] = parse(lines[1]);
    if (pa !== pb) return "Prefixes must match.";
    const mask = (0xFFFFFFFF << (32 - pa)) >>> 0;
    if ((a & mask) !== (b & mask)) return "Not adjacent; cannot summarize.";
    return toIp(a) + "/" + (pa - 1);
  }
});
registerTool({ slug: "port-range", category: "Network", icon: "🔌",
  title: "Port Range Size Calculator",
  keywords: ["port range", "count ports"],
  fields: [
    { name: "from", label: "From", type: "number", default: 1024 },
    { name: "to", label: "To", type: "number", default: 65535 }],
  run(v) {
    return `Ports in range: ${v.to - v.from + 1}`;
  }
});
registerTool({ slug: "domain-length", category: "Network", icon: "📏",
  title: "Domain Length Checker",
  keywords: ["domain length", "max 253", "label 63"],
  fields: [{ name: "in", label: "Domain", type: "input", sample: "secureaitool.com" }],
  run(v) {
    const labels = v.in.split(".");
    const issues = [];
    if (v.in.length > 253) issues.push("Over 253 chars");
    if (labels.some(l => l.length > 63)) issues.push("Label over 63 chars");
    return `Total: ${v.in.length} chars\nLabels: ${labels.length}\n` + (issues.length ? issues.join(", ") : "Valid length.");
  }
});
registerTool({ slug: "header-reference", category: "Developer", icon: "📋",
  title: "HTTP Header Reference",
  keywords: ["header reference", "common headers"],
  fields: [{ name: "in", label: "Header name", type: "input", sample: "authorization" }],
  run(v) {
    const map = {
      authorization: "Credentials for authenticating the request", "content-type": "Media type of the body",
      accept: "Media types the client understands", host: "Target host and port",
      "user-agent": "Client software identifier", referer: "Origin URI of the request",
      origin: "Scheme+host initiating the request", "cache-control": "Caching directives" };
    return map[v.in.toLowerCase()] || "Not in the built-in reference.";
  }
});

/* ---------- Data/developer (8) ---------- */
registerTool({ slug: "status-batch", category: "Developer", icon: "📟",
  title: "Batch Status Code Explainer",
  keywords: ["batch status", "multiple codes"],
  fields: [{ name: "in", label: "Codes, one per line", type: "textarea", full: true, sample: "200\n404\n500" }],
  run(v) {
    const map = { 200: "OK", 301: "Permanent redirect", 400: "Bad request", 401: "Unauthorized",
      403: "Forbidden", 404: "Not found", 429: "Rate limited", 500: "Server error", 502: "Bad gateway", 503: "Unavailable" };
    return v.in.trim().split("\n").map(c => `${c} — ${map[c] || "unknown"}`).join("\n");
  }
});
function yamlEscape(s) { return s; }
registerTool({ slug: "json-yaml", category: "Data", icon: "📄",
  title: "JSON to YAML Converter (basic)",
  keywords: ["json yaml", "yaml output"],
  fields: [{ name: "in", label: "JSON", type: "textarea", full: true, sample: '{"a":1,"b":[2,3]}' }],
  run(v) {
    let o;
    try { o = JSON.parse(v.in); } catch { return "Invalid JSON."; }
    const emit = (x, indent) => {
      const pad = "  ".repeat(indent), out = [];
      if (Array.isArray(x)) {
        x.forEach(i => {
          if (typeof i === "object") { out.push(pad + "-"); out.push(emit(i, indent + 1)); }
          else out.push(pad + "- " + i);
        });
      } else {
        Object.entries(x).forEach(([k, val]) => {
          if (val && typeof val === "object") { out.push(pad + k + ":"); out.push(emit(val, indent + 1)); }
          else out.push(pad + k + ": " + (typeof val === "string" ? val : JSON.stringify(val)));
        });
      }
      return out.join("\n");
    };
    return emit(o, 0);
  }
});
registerTool({ slug: "yaml-json", category: "Data", icon: "📃",
  title: "YAML to JSON Converter (basic)",
  keywords: ["yaml json", "parse yaml"],
  fields: [{ name: "in", label: "Simple key: value YAML", type: "textarea", full: true,
    sample: "a: 1\nb:\n  c: 2" }],
  run(v) {
    const root = {}; const stack = [[-1, root]];
    v.in.split("\n").filter(Boolean).forEach(line => {
      const indent = line.match(/^\s*/)[0].length;
      const [k, val] = line.trim().split(/:\s*/);
      while (stack.length && stack[stack.length - 1][0] >= indent) stack.pop();
      const parent = stack[stack.length - 1][1];
      if (val === undefined) { parent[k] = {}; stack.push([indent, parent[k]]); }
      else parent[k] = isNaN(val) ? val.replace(/"/g, "") : +val;
    });
    return JSON.stringify(root, null, 2);
  }
});
registerTool({ slug: "markdown-html", category: "Data", icon: "📝",
  title: "Markdown to HTML (basic)",
  keywords: ["markdown html", "md converter"],
  fields: [{ name: "in", label: "Markdown", type: "textarea", full: true,
    sample: "# Title\n\n**bold** and [link](https://x.com)" }],
  run(v) {
    return v.in.split("\n").map(l => {
      if (l.startsWith("# ")) return "<h1>" + l.slice(2) + "</h1>";
      l = l.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
           .replace(/\*(.+?)\*/g, "<em>$1</em>")
           .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
      return l ? "<p>" + l + "</p>" : "";
    }).join("\n");
  }
});
registerTool({ slug: "csv-sql", category: "Data", icon: "🗄️",
  title: "CSV to SQL INSERT Statements",
  keywords: ["csv sql", "insert generator"],
  fields: [
    { name: "in", label: "CSV", type: "textarea", full: true, sample: "name,age\nAnn,30\nBob,25" },
    { name: "table", label: "Table name", type: "input", default: "users" }],
  run(v) {
    const rows = v.in.trim().split("\n").map(l => l.split(","));
    const heads = rows[0];
    return rows.slice(1).map(r =>
      `INSERT INTO ${v.table} (${heads.join(",")}) VALUES (${r.map(c => isNaN(c) ? `"${c}"` : c).join(",")});`).join("\n");
  }
});
registerTool({ slug: "timestamp-batch", category: "Developer", icon: "🕐",
  title: "Batch Epoch Converter",
  keywords: ["batch epoch", "timestamps"],
  fields: [{ name: "in", label: "Epoch seconds, one per line", type: "textarea", full: true, sample: "1700000000\n1700003600" }],
  run(v) {
    return v.in.trim().split("\n").map(t => `${t} → ${new Date(+t * 1000).toISOString()}`).join("\n");
  }
});
registerTool({ slug: "cron-batch", category: "Developer", icon: "⏰",
  title: "Batch Cron Explainer",
  keywords: ["batch cron", "cron fields"],
  fields: [{ name: "in", label: "Expressions, one per line", type: "textarea", full: true,
    sample: "0 9 * * *\n30 18 * * 1" }],
  run(v) {
    const names = ["minute", "hour", "day", "month", "weekday"];
    return v.in.trim().split("\n").map(l =>
      l + " → " + l.split(/\s+/).map((x, i) => `${names[i]}=${x === "*" ? "every" : x}`).join(", ")).join("\n");
  }
});
registerTool({ slug: "regex-escape", category: "Text", icon: ".*",
  title: "Regex Escape Tool",
  keywords: ["escape regex", "literal pattern"],
  fields: [{ name: "in", label: "Text to use literally", type: "input", sample: "price: $5.00 (x/y)" }],
  run(v) { return v.in.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
});

/* ---------- Logging/units (4) ---------- */
registerTool({ slug: "log-parser", category: "Developer", icon: "📜",
  title: "Common Log Format Parser",
  keywords: ["apache nginx log", "log parser"],
  fields: [{ name: "in", label: "Log line", type: "textarea", full: true,
    sample: '127.0.0.1 - ann [10/Oct/2026:13:55:36 +0000] "GET /a HTTP/1.1" 200 2326' }],
  run(v) {
    const m = v.in.match(/(\S+) \S+ (\S+) \[([^\]]+)\] "(\S+) (\S+) [^"]+" (\d+) (\S+)/);
    if (!m) return "Not a recognized common/combined log line.";
    return `IP: ${m[1]}\nUser: ${m[2]}\nTime: ${m[3]}\nMethod: ${m[4]}\nPath: ${m[5]}\nStatus: ${m[6]}\nSize: ${m[7]}`;
  }
});
registerTool({ slug: "data-size", category: "Developer", icon: "💾",
  title: "Data Size Unit Converter",
  keywords: ["bytes kb mb gb", "storage units"],
  fields: [
    { name: "val", label: "Value", type: "number", default: 1 },
    { name: "unit", label: "Unit", type: "select", default: "GB",
      options: [["B", "Bytes"], ["KB", "KB"], ["MB", "MB"], ["GB", "GB"], ["TB", "TB"]] }],
  run(v) {
    const u = { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 };
    const bytes = v.val * u[v.unit];
    return ["B", "KB", "MB", "GB", "TB"].map(x => `${(bytes / u[x]).toLocaleString()} ${x}`).join("\n");
  }
});
registerTool({ slug: "unit-converter", category: "Developer", icon: "🔁",
  title: "Length / Distance Unit Converter",
  keywords: ["unit converter", "miles km", "feet meters"],
  fields: [
    { name: "val", label: "Value", type: "number", default: 1 },
    { name: "unit", label: "Unit", type: "select", default: "mile",
      options: [["mile", "Miles"], ["km", "Kilometers"], ["foot", "Feet"], ["m", "Meters"]] }],
  run(v) {
    const toM = { mile: 1609.34, km: 1000, foot: .3048, m: 1 };
    const meters = v.val * toM[v.unit];
    return `Meters: ${meters.toFixed(2)}\nKm: ${(meters / 1000).toFixed(3)}\nFeet: ${(meters / .3048).toFixed(2)}\nMiles: ${(meters / 1609.34).toFixed(4)}`;
  }
});
registerTool({ slug: "color-palette", category: "Developer", icon: "🎨",
  title: "Color Shade / Palette Generator",
  keywords: ["color shades", "palette", "tints"],
  fields: [{ name: "in", label: "Base HEX", type: "input", sample: "#1d4ed8" }],
  run(v) {
    const m = v.in.match(/^#?([0-9a-f]{6})$/i);
    if (!m) return "Use #rrggbb.";
    const n = parseInt(m[1], 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return [10, 30, 50, 70, 90].map(p => {
      const mix = c => Math.round(c + (255 - c) * p / 100);
      return "#" + [mix(r), mix(g), mix(b)].map(c => c.toString(16).padStart(2, "0")).join("");
    }).join("\n");
  }
});

/* ---------- AI governance (4) ---------- */
registerTool({ slug: "model-card", category: "AI Security", icon: "🪪",
  title: "Model Card Generator",
  keywords: ["model card", "model documentation"],
  fields: [
    { name: "name", label: "Model name", type: "input", sample: "support-classifier-v2" },
    { name: "task", label: "Intended task", type: "input", sample: "ticket routing" },
    { name: "limit", label: "Known limitation", type: "input", sample: "non-English accuracy lower" }],
  run(v) {
    return JSON.stringify({
      model_details: { name: v.name, version: "1.0", date: "2026-12" },
      intended_use: v.task,
      limitations: [v.limit],
      ethical_considerations: ["bias monitoring", "human oversight"],
      evaluation: { metrics: ["accuracy", "safety"] }
    }, null, 2);
  }
});
registerTool({ slug: "ai-risk-register", category: "AI Security", icon: "📒",
  title: "AI Risk Register Builder",
  keywords: ["risk register", "ai governance"],
  fields: [
    { name: "risk", label: "Risk description", type: "input", sample: "prompt injection via tickets" },
    { name: "like", label: "Likelihood 1-5", type: "number", default: 4 },
    { name: "impact", label: "Impact 1-5", type: "number", default: 4 }],
  run(v) {
    const score = v.like * v.impact;
    return JSON.stringify({
      risk: v.risk, likelihood: +v.like, impact: +v.impact,
      score, tier: score >= 16 ? "critical" : score >= 9 ? "high" : "medium",
      owner: "AI platform lead", review: "quarterly"
    }, null, 2);
  }
});
registerTool({ slug: "dataset-mask", category: "AI Security", icon: "🎭",
  title: "Training Dataset Masker",
  keywords: ["dataset masking", "anonymize training"],
  fields: [{ name: "in", label: "CSV-like rows", type: "textarea", full: true,
    sample: "ann,ann@example.com,13800138000" }],
  run(v) {
    return v.in.split("\n").map(l => l
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/, "redacted@example.com")
      .replace(/\b1[3-9]\d{9}\b/, "00000000000")
      .replace(/^[^,]+/, "USER")).join("\n");
  }
});
registerTool({ slug: "eval-metrics", category: "AI Security", icon: "📈",
  title: "Classification Eval Metrics Calculator",
  keywords: ["precision recall", "f1", "accuracy"],
  fields: [
    { name: "tp", label: "True positives", type: "number", default: 80 },
    { name: "fp", label: "False positives", type: "number", default: 10 },
    { name: "fn", label: "False negatives", type: "number", default: 20 }],
  run(v) {
    const p = v.tp / (v.tp + v.fp), r = v.tp / (v.tp + v.fn);
    const f1 = 2 * p * r / (p + r);
    return `Precision: ${p.toFixed(3)}\nRecall: ${r.toFixed(3)}\nF1: ${f1.toFixed(3)}`;
  }
});

registerTool({ slug: "percentage-calculator", category: "Developer", icon: "％",
  title: "Percentage Calculator",
  keywords: ["percentage", "percent change"],
  fields: [
    { name: "whole", label: "Whole value", type: "number", default: 200 },
    { name: "part", label: "Part value", type: "number", default: 50 }],
  run(v) {
    return `${v.part} is ${(v.part / v.whole * 100).toFixed(2)}% of ${v.whole}`;
  }
});
registerTool({ slug: "model-pricing-table", category: "AI Security", icon: "🏷️",
  title: "LLM Pricing Table Generator",
  keywords: ["pricing table", "model comparison"],
  fields: [
    { name: "data", label: "model,input$/1M,output$/1M lines", type: "textarea", full: true,
      sample: "A,3,15\nB,0.5,1.5" }],
  run(v) {
    return "| Model | Input $/1M | Output $/1M |\n|---|---|---|\n" +
      v.data.trim().split("\n").map(l => {
        const [m, i, o] = l.split(",");
        return `| ${m} | ${i} | ${o} |`;
      }).join("\n");
  }
});
registerTool({ slug: "prompt-version", category: "AI Security", icon: "🔀",
  title: "Prompt Version Diff",
  keywords: ["prompt version", "prompt diff"],
  fields: [
    { name: "a", label: "Prompt A", type: "textarea", sample: "Answer concisely." },
    { name: "b", label: "Prompt B", type: "textarea", sample: "Answer concisely with citations." }],
  run(v) {
    const wa = v.a.split(/\s+/), wb = v.b.split(/\s+/);
    const added = wb.filter(w => !wa.includes(w)), removed = wa.filter(w => !wb.includes(w));
    return `Added: ${added.join(", ") || "-"}\nRemoved: ${removed.join(", ") || "-"}`;
  }
});
registerTool({ slug: "output-review", category: "AI Security", icon: "✅",
  title: "LLM Output Review Checklist",
  keywords: ["output review", "content safety"],
  fields: [{ name: "in", label: "Output text", type: "textarea", full: true,
    sample: "Here is your refund within 30 days." }],
  run(v) {
    const issues = [];
    if (/\b\d{3}-\d{2}-\d{4}\b|AKIA|ghp_/.test(v.in)) issues.push("contains secret-like content");
    if (v.in.length < 5) issues.push("too short");
    if (/[A-Z]{5,}/.test(v.in)) issues.push("possible shouting/error text");
    return issues.length ? "Review needed:\n- " + issues.join("\n- ") : "Output passes basic review.";
  }
});
registerTool({ slug: "training-data-risk", category: "AI Security", icon: "⚠️",
  title: "Training Data Risk Checklist",
  keywords: ["training risk", "data provenance"],
  fields: [{ name: "dummy", label: "Click Run", type: "input", default: "" }],
  run() {
    return ["PII present and not anonymized", "Copyright/license undocumented",
      "Source provenance not recorded", "Poisoning canary absent",
      "Class imbalance unverified", "Retention period undefined"]
      .map((x, i) => i + 1 + ". " + x).join("\n");
  }
});
