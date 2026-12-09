/* ================= Password, hashing & randomness (18) ================= */
const PW_SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz", upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789", symbols: "!@#$%^&*()-_=+[]{};:,.<>?/"
};
function pick(chars) { return chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length]; }

registerTool({
  slug: "password-generator", category: "Password Security", icon: "🔐",
  title: "Password Generator",
  keywords: ["password", "generator", "random", "strong password"],
  fields: [
    { name: "len", label: "Length", type: "number", default: 20, min: 4 },
    { name: "upper", label: "Uppercase A-Z", type: "checkbox", default: true },
    { name: "digits", label: "Digits 0-9", type: "checkbox", default: true },
    { name: "symbols", label: "Symbols !@#", type: "checkbox", default: true },
    { name: "count", label: "How many passwords", type: "number", default: 5 }
  ],
  run(v) {
    let pool = PW_SETS.lower;
    if (v.upper) pool += PW_SETS.upper;
    if (v.digits) pool += PW_SETS.digits;
    if (v.symbols) pool += PW_SETS.symbols;
    const n = Math.max(1, +v.count || 1), len = Math.max(4, +v.len || 12);
    const out = [];
    for (let i = 0; i < n; i++) {
      let p = "";
      const arr = crypto.getRandomValues(new Uint32Array(len));
      for (let j = 0; j < len; j++) p += pool[arr[j] % pool.length];
      out.push(p);
    }
    return out.join("\n");
  }
});

registerTool({
  slug: "passphrase-generator", category: "Password Security", icon: "🗝️",
  title: "Passphrase Generator",
  keywords: ["passphrase", "diceware", "memorable password"],
  fields: [
    { name: "words", label: "Number of words", type: "number", default: 5 },
    { name: "sep", label: "Separator", type: "input", default: "-" },
    { name: "cap", label: "Capitalise each word", type: "checkbox", default: true },
    { name: "num", label: "Append random number", type: "checkbox", default: true }
  ],
  run(v) {
    const words = "apple river mountain anchor beacon cipher delta ember falcon garden harbor iron jargon kettle lantern meadow nectar orbit pebble quartz ridge summit timber upland valley willow xerarch yonder zenith bronze copper crimson dahlia eclipse fjord glacier horizon igloo jubilee".split(" ");
    const n = Math.max(2, +v.words || 4), sep = v.sep || "-";
    const arr = crypto.getRandomValues(new Uint32Array(n));
    let picked = [];
    for (let i = 0; i < n; i++) {
      let w = words[arr[i] % words.length];
      if (v.cap) w = w[0].toUpperCase() + w.slice(1);
      picked.push(w);
    }
    let s = picked.join(sep);
    if (v.num) s += sep + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000 + 1000);
    return s;
  }
});

registerTool({
  slug: "password-strength-checker", category: "Password Security", icon: "💪",
  title: "Password Strength Checker",
  keywords: ["password strength", "entropy", "weak password"],
  fields: [{ name: "pw", label: "Password to evaluate", type: "input", full: true }],
  run(v) {
    const pw = v.pw;
    if (!pw) return "Enter a password first.";
    let space = 0;
    if (/[a-z]/.test(pw)) space += 26;
    if (/[A-Z]/.test(pw)) space += 26;
    if (/[0-9]/.test(pw)) space += 10;
    if (/[^A-Za-z0-9]/.test(pw)) space += 33;
    const entropy = Math.round(pw.length * Math.log2(space || 1));
    const issues = [];
    if (pw.length < 12) issues.push("Shorter than 12 characters");
    if (!/[A-Z]/.test(pw)) issues.push("No uppercase letter");
    if (!/[0-9]/.test(pw)) issues.push("No digit");
    if (!/[^A-Za-z0-9]/.test(pw)) issues.push("No symbol");
    if (/(.)\1{2,}/.test(pw)) issues.push("Repeated characters");
    if (/^(123|password|qwerty|abc)/i.test(pw)) issues.push("Common predictable prefix");
    let rating = "Very Weak";
    if (entropy >= 100) rating = "Excellent";
    else if (entropy >= 75) rating = "Strong";
    else if (entropy >= 50) rating = "Fair";
    else if (entropy >= 28) rating = "Weak";
    return `Length: ${pw.length}\nCharacter-pool size: ${space}\nEstimated entropy: ${entropy} bits\nRating: ${rating}\n` +
      (issues.length ? "Issues:\n- " + issues.join("\n- ") : "No common weaknesses detected.");
  }
});

registerTool({
  slug: "password-policy-simulator", category: "Password Security", icon: "📏",
  title: "Password Policy Simulator",
  keywords: ["password policy", "compliance", "nist"],
  fields: [
    { name: "pw", label: "Password", type: "input" },
    { name: "min", label: "Minimum length", type: "number", default: 12 },
    { name: "upper", label: "Require uppercase", type: "checkbox", default: true },
    { name: "digit", label: "Require digit", type: "checkbox", default: true },
    { name: "sym", label: "Require symbol", type: "checkbox" }
  ],
  run(v) {
    const fails = [];
    if (v.pw.length < (+v.min || 12)) fails.push(`Must be at least ${v.min} characters`);
    if (v.upper && !/[A-Z]/.test(v.pw)) fails.push("Must contain an uppercase letter");
    if (v.digit && !/[0-9]/.test(v.pw)) fails.push("Must contain a digit");
    if (v.sym && !/[^A-Za-z0-9]/.test(v.pw)) fails.push("Must contain a symbol");
    return fails.length ? "POLICY FAIL:\n- " + fails.join("\n- ") : "POLICY PASS — password satisfies every configured rule.";
  }
});

registerTool({
  slug: "pin-generator", category: "Password Security", icon: "🔢",
  title: "PIN Generator",
  keywords: ["pin", "security code", "banking pin"],
  fields: [
    { name: "digits", label: "Digits", type: "number", default: 6 },
    { name: "count", label: "How many", type: "number", default: 5 }
  ],
  run(v) {
    const d = Math.max(4, +v.digits || 6), n = Math.max(1, +v.count || 5);
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = crypto.getRandomValues(new Uint32Array(d));
      out.push([...a].map(x => x % 10).join(""));
    }
    return out.join("\n");
  }
});

registerTool({
  slug: "weak-password-dictionary", category: "Password Security", icon: "📖",
  title: "Weak Password Dictionary Check",
  keywords: ["common passwords", "dictionary attack", "rockyou"],
  fields: [{ name: "pw", label: "Password", type: "input", full: true }],
  run(v) {
    const common = ("password,123456,123456789,qwerty,111111,12345678,abc123,1234567,password1,12345,1234,iloveyou,admin,welcome,monkey,login,princess,qwerty123,000000,passw0rd,football,letmein,charlie,dragon,master,shadow,superman,baseball,trustno1").split(",");
    const hit = common.some(c => c.toLowerCase() === v.pw.toLowerCase());
    return hit ? "FOUND in common-password list — this password is cracked in seconds. Change it immediately."
      : "Not found in the built-in top-30 common list. Note: this is a local basic check, not a full breach-database lookup.";
  }
});

/* ---- MD5 (compact reference implementation) ---- */
function md5(input) {
  function rh(n) { let s = ""; for (let j = 0; j <= 3; j++) s += ((n >> (j * 8 + 4)) & 0x0F).toString(16) + ((n >> (j * 8)) & 0x0F).toString(16); return s; }
  function ad(x, y) { const l = (x & 0xFFFF) + (y & 0xFFFF); const m = (x >> 16) + (y >> 16) + (l >> 16); return (m << 16) | (l & 0xFFFF); }
  function rl(n, c) { return (n << c) | (n >>> (32 - c)); }
  function cm(q, a, b, x, s, t) { return ad(rl(ad(ad(a, q), ad(x, t)), s), b); }
  function ff(a, b, c, d, x, s, t) { return cm((b & c) | (~b & d), a, b, x, s, t); }
  function gg(a, b, c, d, x, s, t) { return cm((b & d) | (c & ~d), a, b, x, s, t); }
  function hh(a, b, c, d, x, s, t) { return cm(b ^ c ^ d, a, b, x, s, t); }
  function ii(a, b, c, d, x, s, t) { return cm(c ^ (b | ~d), a, b, x, s, t); }
  const bytes = [...TU.bytes(input)];
  let x = [];
  for (let i = 0; i < bytes.length; i++) x[i >> 2] = (x[i >> 2] || 0) | (bytes[i] << ((i) % 4 * 8));
  x[bytes.length >> 2] = (x[bytes.length >> 2] || 0) | (0x80 << ((bytes.length) % 4 * 8));
  x[(((bytes.length + 8) >> 6) + 1) * 16 - 1] = bytes.length * 8;
  let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
  for (let i = 0; i < x.length; i += 16) {
    const oa = a, ob = b, oc = c, od = d;
    a = ff(a, b, c, d, x[i], 7, -680876936); d = ff(d, a, b, c, x[i + 1], 12, -389564586); c = ff(c, d, a, b, x[i + 2], 17, 606105819); b = ff(b, c, d, a, x[i + 3], 22, -1044525330);
    a = ff(a, b, c, d, x[i + 4], 7, -176418897); d = ff(d, a, b, c, x[i + 5], 12, 1200080426); c = ff(c, d, a, b, x[i + 6], 17, -1473231341); b = ff(b, c, d, a, x[i + 7], 22, -45705983);
    a = ff(a, b, c, d, x[i + 8], 7, 1770035416); d = ff(d, a, b, c, x[i + 9], 12, -1958414417); c = ff(c, d, a, b, x[i + 10], 17, -42063); b = ff(b, c, d, a, x[i + 11], 22, -1990404162);
    a = ff(a, b, c, d, x[i + 12], 7, 1804603682); d = ff(d, a, b, c, x[i + 13], 12, -40341101); c = ff(c, d, a, b, x[i + 14], 17, -1502002290); b = ff(b, c, d, a, x[i + 15], 22, 1236535329);
    a = gg(a, b, c, d, x[i + 1], 5, -165796510); d = gg(d, a, b, c, x[i + 6], 9, -1069501632); c = gg(c, d, a, b, x[i + 11], 14, 643717713); b = gg(b, c, d, a, x[i], 20, -373897302);
    a = gg(a, b, c, d, x[i + 5], 5, -701558691); d = gg(d, a, b, c, x[i + 10], 9, 38016083); c = gg(c, d, a, b, x[i + 15], 14, -660478335); b = gg(b, c, d, a, x[i + 4], 20, -405537848);
    a = gg(a, b, c, d, x[i + 9], 5, 568446438); d = gg(d, a, b, c, x[i + 14], 9, -1019803690); c = gg(c, d, a, b, x[i + 3], 14, -187363961); b = gg(b, c, d, a, x[i + 8], 20, 1163531501);
    a = gg(a, b, c, d, x[i + 13], 5, -1444681467); d = gg(d, a, b, c, x[i + 2], 9, -51403784); c = gg(c, d, a, b, x[i + 7], 14, 1735328473); b = gg(b, c, d, a, x[i + 12], 20, -1926607734);
    a = hh(a, b, c, d, x[i + 5], 4, -378558); d = hh(d, a, b, c, x[i + 8], 11, -2022574463); c = hh(c, d, a, b, x[i + 11], 16, 1839030562); b = hh(b, c, d, a, x[i + 14], 23, -35309556);
    a = hh(a, b, c, d, x[i + 1], 4, -1530992060); d = hh(d, a, b, c, x[i + 4], 11, 1272893353); c = hh(c, d, a, b, x[i + 7], 16, -155497632); b = hh(b, c, d, a, x[i + 10], 23, -1094730640);
    a = hh(a, b, c, d, x[i + 13], 4, 681279174); d = hh(d, a, b, c, x[i], 11, -358537222); c = hh(c, d, a, b, x[i + 3], 16, -722521979); b = hh(b, c, d, a, x[i + 6], 23, 76029189);
    a = hh(a, b, c, d, x[i + 9], 4, -640364487); d = hh(d, a, b, c, x[i + 12], 11, -421815835); c = hh(c, d, a, b, x[i + 15], 16, 530742520); b = hh(b, c, d, a, x[i + 2], 23, -995338651);
    a = ii(a, b, c, d, x[i], 6, -198630844); d = ii(d, a, b, c, x[i + 7], 10, 1126891415); c = ii(c, d, a, b, x[i + 14], 15, -1416354905); b = ii(b, c, d, a, x[i + 5], 21, -57434055);
    a = ii(a, b, c, d, x[i + 12], 6, 1700485571); d = ii(d, a, b, c, x[i + 3], 10, -1894986606); c = ii(c, d, a, b, x[i + 10], 15, -1051523); b = ii(b, c, d, a, x[i + 1], 21, -2054922799);
    a = ii(a, b, c, d, x[i + 8], 6, 1873313359); d = ii(d, a, b, c, x[i + 15], 10, -30611744); c = ii(c, d, a, b, x[i + 6], 15, -1560198380); b = ii(b, c, d, a, x[i + 13], 21, 1309151649);
    a = ii(a, b, c, d, x[i + 4], 6, -145523070); d = ii(d, a, b, c, x[i + 11], 10, -1120210379); c = ii(c, d, a, b, x[i + 2], 15, 718787259); b = ii(b, c, d, a, x[i + 9], 21, -343485551);
    a = ad(a, oa); b = ad(b, ob); c = ad(c, oc); d = ad(d, od);
  }
  return rh(a) + rh(b) + rh(c) + rh(d);
}

registerTool({
  slug: "md5-hash", category: "Hashing", icon: "#️⃣",
  title: "MD5 Hash Generator",
  keywords: ["md5", "hash", "checksum"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "hello" }],
  run(v) { return v.in ? md5(v.in) : "Enter text first."; }
});

registerTool({
  slug: "sha-hash-generator", category: "Hashing", icon: "🧮",
  title: "SHA Hash Generator (1/256/384/512)",
  keywords: ["sha256", "sha512", "sha1", "hash"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "hello" },
    { name: "algo", label: "Algorithm", type: "select", default: "SHA-256", options: [["SHA-1", "SHA-1"], ["SHA-256", "SHA-256"], ["SHA-384", "SHA-384"], ["SHA-512", "SHA-512"]] }
  ],
  async run(v) {
    if (!v.in) return "Enter text first.";
    return (await TU.cryptoHash(v.algo, v.in)).toUpperCase();
  }
});

registerTool({
  slug: "hmac-generator", category: "Hashing", icon: "🔏",
  title: "HMAC Generator",
  keywords: ["hmac", "webhook", "signature", "shared secret"],
  fields: [
    { name: "msg", label: "Message", type: "textarea", full: true, sample: "event-data" },
    { name: "key", label: "Secret key", type: "input", sample: "my-secret" },
    { name: "algo", label: "Algorithm", type: "select", default: "SHA-256", options: [["SHA-1", "SHA-1"], ["SHA-256", "SHA-256"], ["SHA-384", "SHA-384"], ["SHA-512", "SHA-512"]] }
  ],
  async run(v) {
    const key = await crypto.subtle.importKey("raw", TU.bytes(v.key),
      { name: "HMAC", hash: v.algo }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, TU.bytes(v.msg));
    return TU.bufToHex(sig);
  }
});

registerTool({
  slug: "pbkdf2-derive", category: "Hashing", icon: "🧂",
  title: "PBKDF2 Key Derivation",
  keywords: ["pbkdf2", "key stretching", "salt", "password hashing"],
  fields: [
    { name: "pw", label: "Password", type: "input", sample: "hunter2" },
    { name: "salt", label: "Salt", type: "input", sample: "random-salt" },
    { name: "iters", label: "Iterations", type: "number", default: 100000 },
    { name: "algo", label: "Hash", type: "select", default: "SHA-256", options: [["SHA-256", "SHA-256"], ["SHA-384", "SHA-384"], ["SHA-512", "SHA-512"]] }
  ],
  async run(v) {
    const base = await crypto.subtle.importKey("raw", TU.bytes(v.pw), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: TU.bytes(v.salt), iterations: +v.iterations || 100000, hash: v.algo }, base, 256);
    return TU.bufToHex(bits);
  }
});

function crc32(str) {
  let table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  let crc = 0xFFFFFFFF;
  for (const b of TU.bytes(str)) crc = table[(crc ^ b) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
registerTool({
  slug: "crc32-checksum", category: "Hashing", icon: "🧷",
  title: "CRC32 Checksum",
  keywords: ["crc32", "checksum", "error detection"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "hello" }],
  run(v) { return crc32(v.in).toString(16).padStart(8, "0"); }
});

registerTool({
  slug: "file-checksum", category: "Hashing", icon: "📁",
  title: "File Hash / Checksum Calculator",
  keywords: ["file hash", "sha256 file", "integrity", "download verification"],
  fields: [
    { name: "file", label: "Choose a file (never uploaded)", type: "file" },
    { name: "algo", label: "Algorithm", type: "select", default: "SHA-256", options: [["SHA-1", "SHA-1"], ["SHA-256", "SHA-256"], ["SHA-384", "SHA-384"], ["SHA-512", "SHA-512"]] }
  ],
  async run(v) {
    if (!v.file) return "Choose a file first.";
    const buf = await v.file.arrayBuffer();
    const hash = await crypto.subtle.digest(v.algo, buf);
    return `${v.file.name} (${v.file.size} bytes)\n${v.algo}: ${TU.bufToHex(hash)}`;
  }
});

registerTool({
  slug: "entropy-calculator", category: "Password Security", icon: "📊",
  title: "Entropy Calculator",
  keywords: ["entropy", "bits", "randomness"],
  fields: [
    { name: "s", label: "String", type: "input" },
    { name: "pool", label: "Character pool size", type: "number", default: 94 }
  ],
  run(v) {
    const e = v.s.length * Math.log2(+v.pool || 94);
    return `Length: ${v.s.length}\nPool: ${v.pool} symbols\nEntropy: ${e.toFixed(1)} bits\n` +
      `Average guesses needed: ${Math.round(Math.pow(2, e) / 2).toExponential(2)}`;
  }
});

registerTool({
  slug: "username-generator", category: "Password Security", icon: "🧑‍💻",
  title: "Secure Username Generator",
  keywords: ["username", "handle", "anonymous identity"],
  fields: [{ name: "count", label: "How many", type: "number", default: 8 }],
  run(v) {
    const adj = ["silent", "rapid", "cipher", "hidden", "nova", "iron", "swift", "lunar", "frost", "phantom"];
    const noun = ["fox", "hawk", "otter", "lynx", "wolf", "raven", "panda", "tiger", "heron", "moth"];
    const n = Math.max(1, +v.count || 8), a = crypto.getRandomValues(new Uint32Array(n * 2));
    return Array.from({ length: n }, (_, i) =>
      adj[a[i] % adj.length] + noun[a[i + n] % noun.length] + (a[i] % 900 + 100)).join("\n");
  }
});

registerTool({
  slug: "random-token", category: "Password Security", icon: "🎫",
  title: "Random Token Generator",
  keywords: ["token", "nonce", "secret", "session id"],
  fields: [
    { name: "bytes", label: "Entropy bytes", type: "number", default: 32 },
    { name: "fmt", label: "Format", type: "select", default: "hex", options: [["hex", "Hexadecimal"], ["base64", "Base64"], ["base64url", "Base64URL"]] }
  ],
  run(v) {
    const a = crypto.getRandomValues(new Uint8Array(+v.bytes || 32));
    if (v.fmt === "hex") return TU.bufToHex(a.buffer);
    if (v.fmt === "base64") return TU.bufToBase64(a.buffer);
    return TU.bufToBase64(a.buffer).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
});

registerTool({
  slug: "api-key-generator", category: "Password Security", icon: "🗝️",
  title: "API Key Generator",
  keywords: ["api key", "service credential"],
  fields: [{ name: "count", label: "How many", type: "number", default: 5 }],
  run(v) {
    const n = Math.max(1, +v.count || 5);
    return Array.from({ length: n }, () => {
      const a = crypto.getRandomValues(new Uint8Array(24));
      return "sk_" + TU.bufToBase64(a.buffer).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }).join("\n");
  }
});

registerTool({
  slug: "uuid-generator", category: "Password Security", icon: "🆔",
  title: "UUID v4 Generator",
  keywords: ["uuid", "guid", "unique identifier"],
  fields: [{ name: "count", label: "How many", type: "number", default: 5 }],
  run(v) {
    const n = Math.max(1, +v.count || 5);
    return Array.from({ length: n }, () => {
      if (crypto.randomUUID) return crypto.randomUUID();
      return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
    }).join("\n");
  }
});

registerTool({
  slug: "random-bytes", category: "Password Security", icon: "🎲",
  title: "Random Bytes Generator",
  keywords: ["random bytes", "csprng", "crypto random"],
  fields: [
    { name: "n", label: "Number of bytes", type: "number", default: 16 },
    { name: "fmt", label: "Output", type: "select", default: "hex", options: [["hex", "Hex + decimal"], ["dec", "Decimal array"]] }
  ],
  run(v) {
    const a = crypto.getRandomValues(new Uint8Array(+v.n || 16));
    return v.fmt === "dec" ? [...a].join(",") :
      TU.bufToHex(a.buffer) + "\n" + [...a].join(" ");
  }
});
