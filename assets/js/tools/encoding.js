/* ================= Encoding, data & text tools (20) ================= */
registerTool({
  slug: "base64-encode-decode", category: "Encoding", icon: "🔤",
  title: "Base64 Encode / Decode",
  keywords: ["base64", "encode", "decode", "utf8"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "hello world" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }
  ],
  run(v) {
    if (v.mode === "enc") return TU.bufToBase64(TU.bytes(v.in));
    try { return new TextDecoder().decode(TU.base64ToBuf(v.in)); }
    catch { return "Invalid Base64 input."; }
  }
});

registerTool({
  slug: "base64url", category: "Encoding", icon: "🔡",
  title: "Base64URL Encode / Decode",
  keywords: ["base64url", "jwt", "token encoding"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "subjects?_d=1" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }
  ],
  run(v) {
    if (v.mode === "enc")
      return TU.bufToBase64(TU.bytes(v.in)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    try { return new TextDecoder().decode(TU.base64ToBuf(v.in)); }
    catch { return "Invalid Base64URL input."; }
  }
});

registerTool({
  slug: "url-encode", category: "Encoding", icon: "🌐",
  title: "URL Encode / Decode",
  keywords: ["url encode", "percent encoding", "query string"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "name=John & age=30" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }
  ],
  run(v) { return v.mode === "enc" ? encodeURIComponent(v.in) : decodeURIComponent(v.in); }
});

registerTool({
  slug: "html-entities", category: "Encoding", icon: "🏷️",
  title: "HTML Entity Encode / Decode",
  keywords: ["html entities", "xss encoding", "escape"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "<script>alert(1)</script>" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }
  ],
  run(v) {
    if (v.mode === "enc")
      return v.in.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const d = document.createElement("textarea"); d.innerHTML = v.in; return d.value;
  }
});

registerTool({
  slug: "hex-encode", category: "Encoding", icon: "🔣",
  title: "Hex Encode / Decode",
  keywords: ["hex", "hexadecimal", "binary text"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "abc" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encode"], ["dec", "Decode"]] }
  ],
  run(v) {
    if (v.mode === "enc") return [...TU.bytes(v.in)].map(b => b.toString(16).padStart(2, "0")).join(" ");
    const clean = v.in.replace(/\s+/g, "");
    if (!/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2) return "Invalid hex string.";
    return new TextDecoder().decode(Uint8Array.from(clean.match(/../g).map(h => parseInt(h, 16))));
  }
});

registerTool({
  slug: "binary-converter", category: "Encoding", icon: "💾",
  title: "Text to Binary / Binary to Text",
  keywords: ["binary", "bits", "ascii binary"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "Hi" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Text → Binary"], ["dec", "Binary → Text"]] }
  ],
  run(v) {
    if (v.mode === "enc")
      return [...TU.bytes(v.in)].map(b => b.toString(2).padStart(8, "0")).join(" ");
    const parts = v.in.trim().split(/\s+/);
    if (parts.some(p => !/^[01]{8}$/.test(p))) return "Invalid binary (groups of 8 bits expected).";
    return new TextDecoder().decode(Uint8Array.from(parts.map(p => parseInt(p, 2))));
  }
});

registerTool({
  slug: "number-base-converter", category: "Encoding", icon: "🔢",
  title: "Number Base Converter",
  keywords: ["hex decimal binary octal", "base conversion", "radix"],
  fields: [
    { name: "in", label: "Number", type: "input", sample: "255" },
    { name: "from", label: "From base", type: "select", default: "10", options: [["2", "Binary"], ["8", "Octal"], ["10", "Decimal"], ["16", "Hex"]] }
  ],
  run(v) {
    const n = parseInt(v.in.trim(), +v.from);
    if (isNaN(n)) return "Invalid number for the selected base.";
    return `Decimal: ${n.toString(10)}\nBinary: ${n.toString(2)}\nOctal: ${n.toString(8)}\nHex: ${n.toString(16).toUpperCase()}`;
  }
});

registerTool({
  slug: "unicode-escape", category: "Encoding", icon: "🈶",
  title: "Unicode Escape / Unescape",
  keywords: ["unicode", "\\u escape", "javascript string"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "café ☕" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Escape"], ["dec", "Unescape"]] }
  ],
  run(v) {
    if (v.mode === "enc")
      return [...v.in].map(c => c.codePointAt(0) > 127 ? "\\u" + c.codePointAt(0).toString(16).padStart(4, "0") : c).join("");
    return v.in.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
  }
});

const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", " ": "/" };
registerTool({
  slug: "morse-code", category: "Encoding", icon: "📡",
  title: "Morse Code Translator",
  keywords: ["morse", "telegraph", "cw"],
  fields: [
    { name: "in", label: "Input", type: "textarea", full: true, sample: "SOS" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Text → Morse"], ["dec", "Morse → Text"]] }
  ],
  run(v) {
    if (v.mode === "enc")
      return v.in.toUpperCase().split("").map(c => MORSE[c] ?? "").join(" ").replace(/\s+/g, " ").trim();
    const rev = Object.fromEntries(Object.entries(MORSE).map(([k, val]) => [val, k]));
    return v.in.trim().split(/\s+/).map(c => rev[c] ?? "").join("").replace(/\//g, " ");
  }
});

registerTool({
  slug: "json-formatter", category: "Data", icon: "🧾",
  title: "JSON Formatter & Validator",
  keywords: ["json", "pretty print", "beautify", "minify"],
  fields: [
    { name: "in", label: "Raw JSON", type: "textarea", full: true, sample: '{"a":1,"b":[2,3]}' },
    { name: "indent", label: "Indent", type: "select", default: "2", options: [["2", "2 spaces"], ["4", "4 spaces"], ["0", "Minified"]] }
  ],
  run(v) {
    try {
      const obj = JSON.parse(v.in);
      return v.indent === "0" ? JSON.stringify(obj) : JSON.stringify(obj, null, +v.indent);
    } catch (e) { return "Invalid JSON: " + e.message; }
  }
});

registerTool({
  slug: "json-validator", category: "Data", icon: "✅",
  title: "JSON Validator",
  keywords: ["json validator", "json error", "syntax check"],
  fields: [{ name: "in", label: "JSON", type: "textarea", full: true, sample: '{"ok":true}' }],
  run(v) {
    try { JSON.parse(v.in); return "Valid JSON ✓"; }
    catch (e) { return "Invalid ✗ " + e.message; }
  }
});

registerTool({
  slug: "json-to-csv", category: "Data", icon: "📊",
  title: "JSON to CSV Converter",
  keywords: ["json csv", "array of objects", "export"],
  fields: [{ name: "in", label: "JSON array", type: "textarea", full: true, sample: '[{"name":"Ann","age":30},{"name":"Bob","age":25}]' }],
  run(v) {
    let data;
    try { data = JSON.parse(v.in); } catch (e) { return "Invalid JSON: " + e.message; }
    if (!Array.isArray(data) || !data.length) return "Provide a non-empty JSON array of objects.";
    const cols = [...new Set(data.flatMap(o => Object.keys(o)))];
    const esc = x => { const s = x == null ? "" : String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return [cols.join(","), ...data.map(row => cols.map(c => esc(row[c])).join(","))].join("\n");
  }
});

registerTool({
  slug: "csv-to-json", category: "Data", icon: "📈",
  title: "CSV to JSON Converter",
  keywords: ["csv json", "parse csv", "headers"],
  fields: [{ name: "in", label: "CSV", type: "textarea", full: true, sample: "name,age\nAnn,30\nBob,25" }],
  run(v) {
    const rows = [];
    let row = [], cur = "", q = false;
    const src = v.in + "\n";
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { if (cur !== "" || row.length) { row.push(cur); rows.push(row); } row = []; cur = ""; }
      else cur += c;
    }
    if (!rows.length) return "No CSV rows found.";
    const headers = rows[0];
    return JSON.stringify(rows.slice(1).filter(r => r.length === headers.length)
      .map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]]))), null, 2);
  }
});

registerTool({
  slug: "case-converter", category: "Text", icon: "Aa",
  title: "Case Converter",
  keywords: ["camelcase", "snake_case", "uppercase", "kebab"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "Hello World Example" },
    { name: "mode", label: "Convert to", type: "select", default: "camel", options: [["camel", "camelCase"], ["snake", "snake_case"], ["kebab", "kebab-case"], ["upper", "UPPER"], ["lower", "lower"], ["title", "Title Case"], ["const", "CONSTANT_CASE"]] }
  ],
  run(v) {
    const words = v.in.trim().split(/[\s_\-]+/).filter(Boolean);
    switch (v.mode) {
      case "camel": return words.map((w, i) => i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()).join("");
      case "snake": return words.map(w => w.toLowerCase()).join("_");
      case "kebab": return words.map(w => w.toLowerCase()).join("-");
      case "upper": return v.in.toUpperCase();
      case "lower": return v.in.toLowerCase();
      case "title": return words.map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
      case "const": return words.map(w => w.toUpperCase()).join("_");
    }
  }
});

registerTool({
  slug: "slug-generator", category: "Text", icon: "🔗",
  title: "URL Slug Generator",
  keywords: ["slug", "permalink", "seo url"],
  fields: [{ name: "in", label: "Title / heading", type: "input", full: true, sample: "10 Ways To Secure Your API!" }],
  run(v) {
    return v.in.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-");
  }
});

function lcs(a, b) {
  const m = a.length, n = b.length, dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp;
}
registerTool({
  slug: "text-diff", category: "Text", icon: "🔍",
  title: "Text Diff Checker",
  keywords: ["diff", "compare text", "line difference"],
  fields: [
    { name: "a", label: "Original text", type: "textarea", sample: "line1\nline2\nline3" },
    { name: "b", label: "Changed text", type: "textarea", sample: "line1\nline2 edited\nline3\nline4" }
  ],
  run(v, setOut) {
    const A = v.a.split("\n"), B = v.b.split("\n");
    const dp = lcs(A, B);
    let i = A.length, j = B.length, parts = [];
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && A[i - 1] === B[j - 1]) { parts.push("  " + A[i - 1]); i--; j--; }
      else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) { parts.push("+ " + B[j - 1]); j--; }
      else { parts.push("- " + A[i - 1]); i--; }
    }
    return parts.reverse().join("\n");
  }
});

registerTool({
  slug: "json-diff", category: "Data", icon: "🧬",
  title: "JSON Diff",
  keywords: ["json diff", "compare objects", "config change"],
  fields: [
    { name: "a", label: "JSON A", type: "textarea", sample: '{"x":1,"y":2}' },
    { name: "b", label: "JSON B", type: "textarea", sample: '{"x":1,"y":3,"z":4}' }
  ],
  run(v) {
    let A, B;
    try { A = JSON.parse(v.a); B = JSON.parse(v.b); } catch (e) { return "Invalid JSON: " + e.message; }
    const flat = (o, p = "", acc = {}) => {
      Object.entries(o).forEach(([k, val]) => {
        const key = p ? p + "." + k : k;
        val && typeof val === "object" && !Array.isArray(val) ? flat(val, key, acc) : acc[key] = JSON.stringify(val);
      });
      return acc;
    };
    const fa = flat(A), fb = flat(B), keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])].sort();
    return keys.map(k => {
      if (!(k in fa)) return `+ ${k} = ${fb[k]}`;
      if (!(k in fb)) return `- ${k} = ${fa[k]}`;
      if (fa[k] !== fb[k]) return `~ ${k}: ${fa[k]} → ${fb[k]}`;
      return `  ${k} = ${fa[k]}`;
    }).join("\n");
  }
});

registerTool({
  slug: "regex-tester", category: "Text", icon: ".*",
  title: "Regex Tester",
  keywords: ["regex", "regular expression", "pattern match"],
  fields: [
    { name: "pat", label: "Pattern (without slashes)", type: "input", sample: "\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}" },
    { name: "flags", label: "Flags", type: "input", default: "g" },
    { name: "txt", label: "Test string", type: "textarea", full: true, sample: "Contact ann@example.com or bob@test.io" }
  ],
  run(v) {
    let re;
    try { re = new RegExp(v.pat, v.flags || "g"); }
    catch (e) { return "Invalid regex: " + e.message; }
    const useFlags = (v.flags || "").includes("g") ? v.flags : (v.flags || "") + "g";
    const matches = [...v.txt.matchAll(new RegExp(v.pat, useFlags))];
    if (!matches.length) return "No matches found.";
    return `Matches: ${matches.length}\n` + matches.map((m, i) =>
      `${i + 1}. "${m[0]}" at index ${m.index}${m.groups ? " groups=" + JSON.stringify(m.groups) : ""}`).join("\n");
  }
});

registerTool({
  slug: "lorem-ipsum", category: "Text", icon: "📝",
  title: "Lorem Ipsum Generator",
  keywords: ["lorem ipsum", "placeholder text", "dummy content"],
  fields: [
    { name: "paras", label: "Paragraphs", type: "number", default: 3 },
    { name: "start", label: "Start with 'Lorem ipsum'", type: "checkbox", default: true }
  ],
  run(v) {
    const words = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat".split(" ");
    const n = Math.max(1, +v.paras || 3);
    return Array.from({ length: n }, (_, p) => {
      const len = 40 + (crypto.getRandomValues(new Uint32Array(1))[0] % 40);
      let s = "";
      for (let i = 0; i < len; i++) s += words[crypto.getRandomValues(new Uint32Array(1))[0] % words.length] + " ";
      s = s.trim() + ".";
      if (p === 0 && v.start) s = "Lorem ipsum dolor sit amet, " + s;
      return s[0].toUpperCase() + s.slice(1);
    }).join("\n\n");
  }
});
