/* ================= Cryptography & JWT tools (16) ================= */
function b64urlBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  return TU.base64ToBuf(s);
}
function b64urlEncode(buf) {
  return TU.bufToBase64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

registerTool({
  slug: "aes-encrypt-decrypt", category: "Cryptography", icon: "🔒",
  title: "AES-GCM Encrypt / Decrypt",
  keywords: ["aes", "encrypt", "gcm", "authenticated encryption"],
  fields: [
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encrypt"], ["dec", "Decrypt"]] },
    { name: "text", label: "Text", type: "textarea", full: true, sample: "secret message" },
    { name: "pass", label: "Passphrase", type: "input", sample: "strong-passphrase" },
    { name: "payload", label: "Encrypted payload (for decrypt)", type: "textarea", full: true }
  ],
  async run(v) {
    if (v.mode === "enc") {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const baseKey = await crypto.subtle.importKey("raw", TU.bytes(v.pass), "PBKDF2", false, ["deriveKey"]);
      const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, baseKey,
        { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
      const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, TU.bytes(v.text));
      return JSON.stringify({
        v: 1, alg: "AES-256-GCM",
        salt: b64urlEncode(salt), iv: b64urlEncode(iv),
        ct: b64urlEncode(ct)
      }, null, 2);
    }
    let p;
    try { p = JSON.parse(v.payload); } catch { return "Invalid payload JSON."; }
    const baseKey = await crypto.subtle.importKey("raw", TU.bytes(v.pass), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: b64urlBytes(p.salt), iterations: 150000, hash: "SHA-256" },
      baseKey, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    try {
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64urlBytes(p.iv) }, key, b64urlBytes(p.ct));
      return new TextDecoder().decode(pt);
    } catch { return "Decryption failed — wrong passphrase or tampered payload."; }
  }
});

registerTool({
  slug: "rsa-keygen", category: "Cryptography", icon: "🔑",
  title: "RSA Key Pair Generator",
  keywords: ["rsa", "key pair", "pem", "public private key"],
  fields: [{ name: "bits", label: "Key size", type: "select", default: "2048", options: [["2048", "2048 (recommended)"], ["3072", "3072"], ["4096", "4096"]] }],
  async run(v) {
    const pair = await crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: +v.bits,
      publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
    const pub = await crypto.subtle.exportKey("spki", pair.publicKey);
    const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
    const pem = (type, buf) => `-----BEGIN ${type}-----\n` +
      TU.bufToBase64(buf).match(/.{1,64}/g).join("\n") + `\n-----END ${type}-----\n`;
    return pem("PUBLIC KEY", pub) + pem("PRIVATE KEY", priv);
  }
});

registerTool({
  slug: "ecdsa-keygen", category: "Cryptography", icon: "✍️",
  title: "ECDSA (P-256) Key Generator",
  keywords: ["ecdsa", "p-256", "elliptic curve", "signing key"],
  fields: [{ name: "curve", label: "Curve", type: "select", default: "P-256", options: [["P-256", "P-256"], ["P-384", "P-384"]] }],
  async run(v) {
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: v.curve }, true, ["sign", "verify"]);
    const pub = await crypto.subtle.exportKey("spki", pair.publicKey);
    const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
    const pem = (type, buf) => `-----BEGIN ${type}-----\n` +
      TU.bufToBase64(buf).match(/.{1,64}/g).join("\n") + `\n-----END ${type}-----\n`;
    return pem("PUBLIC KEY", pub) + pem("PRIVATE KEY", priv);
  }
});

registerTool({
  slug: "rsa-sign-verify", category: "Cryptography", icon: "🖊️",
  title: "RSA-PSS Sign / Verify",
  keywords: ["rsa-pss", "digital signature", "sign message"],
  fields: [
    { name: "mode", label: "Mode", type: "select", default: "sign", options: [["sign", "Sign"], ["verify", "Verify"]] },
    { name: "msg", label: "Message", type: "textarea", full: true, sample: "message to sign" },
    { name: "sig", label: "Base64 signature (verify mode)", type: "input", full: true }
  ],
  async run(v) {
    const pair = await crypto.subtle.generateKey({ name: "RSA-PSS", modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
    if (v.mode === "sign") {
      const s = await crypto.subtle.sign({ name: "RSA-PSS", saltLength: 32 }, pair.privateKey, TU.bytes(v.msg));
      return TU.bufToBase64(s);
    }
    try {
      const ok = await crypto.subtle.verify({ name: "RSA-PSS", saltLength: 32 },
        pair.publicKey, TU.base64ToBuf(v.sig), TU.bytes(v.msg));
      return ok ? "Signature VALID ✓" : "Signature INVALID ✗";
    } catch { return "Malformed signature input."; }
  }
});

registerTool({
  slug: "ecdh-secret", category: "Cryptography", icon: "🤝",
  title: "ECDH Shared Secret Demo",
  keywords: ["ecdh", "key exchange", "shared secret"],
  fields: [{ name: "curve", label: "Curve", type: "select", default: "P-256", options: [["P-256", "P-256"], ["P-384", "P-384"]] }],
  async run(v) {
    const mk = () => crypto.subtle.generateKey({ name: "ECDH", namedCurve: v.curve }, true, ["deriveBits"]);
    const A = await mk(), B = await mk();
    const s1 = await crypto.subtle.deriveBits({ name: "ECDH", public: B.publicKey }, A.privateKey, 256);
    const s2 = await crypto.subtle.deriveBits({ name: "ECDH", public: A.publicKey }, B.privateKey, 256);
    const h1 = TU.bufToHex(s1), h2 = TU.bufToHex(s2);
    return `Party A derived: ${h1}\nParty B derived: ${h2}\nMatch: ${h1 === h2 ? "YES ✓ (both parties share the same secret)" : "NO"}`;
  }
});

registerTool({
  slug: "rsa-oaep-encrypt", category: "Cryptography", icon: "📨",
  title: "RSA-OAEP Encrypt / Decrypt Demo",
  keywords: ["rsa-oaep", "asymmetric encryption", "public key encrypt"],
  fields: [{ name: "msg", label: "Short message (<190 bytes)", type: "input", full: true, sample: "session-key-123" }],
  async run(v) {
    const pair = await crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
    const ct = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pair.publicKey, TU.bytes(v.msg));
    const pt = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, pair.privateKey, ct);
    return `Ciphertext (base64):\n${TU.bufToBase64(ct)}\n\nDecrypted round-trip:\n${new TextDecoder().decode(pt)}`;
  }
});

registerTool({ slug: "xor-cipher", category: "Cryptography", icon: "⊕",
  title: "XOR Cipher",
  keywords: ["xor", "symmetric cipher", "repeating key"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "hello" },
    { name: "key", label: "Key", type: "input", sample: "key" }
  ],
  run(v) {
    const data = TU.bytes(v.in), k = TU.bytes(v.key);
    const out = data.map((b, i) => b ^ k[i % k.length]);
    return "Hex: " + TU.bufToHex(out) + "\nText (printable): " +
      new TextDecoder().decode(out.map(b => b < 32 || b > 126 ? 0x2e : b));
  }
});

registerTool({ slug: "caesar-cipher", category: "Cryptography", icon: "🏛️",
  title: "Caesar Cipher",
  keywords: ["caesar", "shift cipher", "rot"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "Attack at dawn" },
    { name: "shift", label: "Shift", type: "number", default: 3 },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encrypt"], ["dec", "Decrypt"]] }
  ],
  run(v) {
    const s = (v.mode === "dec" ? -1 : 1) * (+v.shift || 0);
    return v.in.replace(/[a-z]/gi, c => {
      const base = c <= "Z" ? 65 : 97;
      return String.fromCharCode((c.charCodeAt(0) - base + s + 26 * 4) % 26 + base);
    });
  }
});

registerTool({ slug: "vigenere-cipher", category: "Cryptography", icon: "🔠",
  title: "Vigenère Cipher",
  keywords: ["vigenere", "polyalphabetic cipher"],
  fields: [
    { name: "in", label: "Text", type: "textarea", full: true, sample: "Hello World" },
    { name: "key", label: "Key", type: "input", sample: "lemon" },
    { name: "mode", label: "Mode", type: "select", default: "enc", options: [["enc", "Encrypt"], ["dec", "Decrypt"]] }
  ],
  run(v) {
    const key = v.key.toLowerCase().replace(/[^a-z]/g, "");
    let ki = 0;
    return v.in.replace(/[a-z]/gi, c => {
      const base = c <= "Z" ? 65 : 97, dir = v.mode === "dec" ? -1 : 1;
      const shift = key.charCodeAt(ki++ % key.length) - 97;
      return String.fromCharCode((c.charCodeAt(0) - base + dir * shift + 26) % 26 + base);
    });
  }
});

registerTool({ slug: "rot13", category: "Cryptography", icon: "🔄",
  title: "ROT13",
  keywords: ["rot13", "obfuscation"],
  fields: [{ name: "in", label: "Text", type: "textarea", full: true, sample: "Secret" }],
  run(v) {
    return v.in.replace(/[a-z]/gi, c => {
      const base = c <= "Z" ? 65 : 97;
      return String.fromCharCode((c.charCodeAt(0) - base + 13) % 26 + base);
    });
  }
});

/* ---------------- JWT ---------------- */
function decodeJwt(token) {
  const parts = token.trim().split(".");
  if (parts.length < 2) throw new Error("not a JWT (need 2-3 dot-separated parts)");
  const header = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64urlBytes(parts[1])));
  return { header, payload, parts };
}
registerTool({ slug: "jwt-decoder", category: "JWT & Tokens", icon: "🎟️",
  title: "JWT Decoder",
  keywords: ["jwt decode", "json web token", "claims"],
  fields: [{ name: "token", label: "JWT", type: "textarea", full: true,
    sample: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0IiwibmFtZSI6IkpvaG4iLCJpYXQiOjE1MTYyMzkwMjJ9.signature" }],
  run(v) {
    try {
      const { header, payload } = decodeJwt(v.token);
      return "Header:\n" + JSON.stringify(header, null, 2) + "\n\nPayload:\n" + JSON.stringify(payload, null, 2);
    } catch (e) { return "Invalid JWT: " + e.message; }
  }
});

registerTool({ slug: "jwt-security-scan", category: "JWT & Tokens", icon: "🛡️",
  title: "JWT Security Risk Scanner",
  keywords: ["jwt security", "none algorithm", "weak jwt", "exp claim"],
  fields: [{ name: "token", label: "JWT", type: "textarea", full: true,
    sample: "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0IiwiaWF0IjoxNTE2MjM5MDIyfQ." }],
  run(v) {
    try {
      const { header, payload, parts } = decodeJwt(v.token);
      const risks = [];
      if (String(header.alg).toLowerCase() === "none") risks.push("[CRITICAL] alg=none — signature can be forged");
      if (header.alg && header.alg.startsWith("HS")) risks.push("[INFO] HMAC symmetric key — verify key strength and rotation");
      if (!parts[2] || parts[2] === "") risks.push("[HIGH] No signature segment present");
      if (payload.exp === undefined) risks.push("[HIGH] No exp claim — token never expires");
      else {
        const now = Math.floor(Date.now() / 1000);
        if (payload.exp < now) risks.push("[MEDIUM] Token already expired");
        if (payload.exp - (payload.iat || now) > 86400) risks.push("[LOW] Lifetime exceeds 24h");
      }
      if (payload.iat === undefined) risks.push("[LOW] No iat claim");
      return risks.length ? risks.join("\n") : "No common JWT risks detected.";
    } catch (e) { return "Invalid JWT: " + e.message; }
  }
});

registerTool({ slug: "jwt-hs256-signer", category: "JWT & Tokens", icon: "✒️",
  title: "JWT HS256 Signer",
  keywords: ["jwt sign", "hs256", "hmac jwt"],
  fields: [
    { name: "payload", label: "Payload JSON", type: "textarea", full: true, sample: '{"sub":"1234","name":"Ann"}' },
    { name: "secret", label: "HMAC secret", type: "input", sample: "your-256-bit-secret" },
    { name: "expire", label: "Expires in (seconds, 0 = none)", type: "number", default: 3600 }
  ],
  async run(v) {
    let claims;
    try { claims = JSON.parse(v.payload); } catch { return "Invalid payload JSON."; }
    const header = { alg: "HS256", typ: "JWT" };
    const now = Math.floor(Date.now() / 1000);
    claims.iat = now;
    if (+v.expire > 0) claims.exp = now + +v.expire;
    const h = b64urlEncode(TU.bytes(JSON.stringify(header)));
    const p = b64urlEncode(TU.bytes(JSON.stringify(claims)));
    const key = await crypto.subtle.importKey("raw", TU.bytes(v.secret),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, TU.bytes(h + "." + p));
    return h + "." + p + "." + b64urlEncode(sig);
  }
});

registerTool({ slug: "oauth-pkce", category: "JWT & Tokens", icon: "🔐",
  title: "OAuth PKCE Generator",
  keywords: ["pkce", "oauth", "code verifier", "code challenge"],
  fields: [{ name: "dummy", label: "Click Run Tool to generate", type: "input", default: "" }],
  async run() {
    const a = crypto.getRandomValues(new Uint8Array(32));
    const verifier = b64urlEncode(a);
    const challenge = b64urlEncode(await crypto.subtle.digest("SHA-256", TU.bytes(verifier)));
    return `code_verifier:\n${verifier}\n\ncode_challenge (S256):\n${challenge}\n\nmethod: S256`;
  }
});

registerTool({ slug: "webhook-signature-verify", category: "JWT & Tokens", icon: "🪝",
  title: "Webhook Signature Verifier",
  keywords: ["webhook verify", "hmac compare", "github shopify signature"],
  fields: [
    { name: "body", label: "Raw request body", type: "textarea", full: true, sample: '{"event":"ping"}' },
    { name: "secret", label: "Signing secret", type: "input", sample: "whsec" },
    { name: "sig", label: "Provided signature (hex)", type: "input", sample: "" }
  ],
  async run(v) {
    const key = await crypto.subtle.importKey("raw", TU.bytes(v.secret),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const expected = TU.bufToHex(await crypto.subtle.sign("HMAC", key, TU.bytes(v.body)));
    if (!v.sig) return "Expected signature:\n" + expected;
    const match = expected.toLowerCase() === v.sig.toLowerCase();
    return `Expected: ${expected}\nProvided: ${v.sig}\nResult: ${match ? "MATCH ✓ accept the webhook" : "MISMATCH ✗ reject (possible forgery)"}`;
  }
});

registerTool({ slug: "key-size-advisor", category: "Cryptography", icon: "📐",
  title: "Key Length & Algorithm Advisor",
  keywords: ["key size", "rsa 2048", "algorithm comparison", "nist"],
  fields: [{ name: "algo", label: "Algorithm", type: "select", default: "RSA",
    options: [["RSA", "RSA"], ["ECDSA", "ECDSA/ECDH"], ["AES", "AES"], ["HMAC", "HMAC/SHA"]] }],
  run(v) {
    const data = {
      RSA: "Minimum 2048 bits (legacy OK); prefer 3072 for systems operating beyond 2030. Rotate every 1-2 years.",
      ECDSA: "P-256 ≈ RSA-3072 strength; P-384 for higher assurance. Faster, smaller signatures.",
      AES: "AES-128 acceptable for most data; AES-256 for top-secret / long-term protection.",
      HMAC: "Use SHA-256 or stronger; 256-bit random keys are sufficient; avoid SHA-1 for new systems."
    };
    return data[v.algo];
  }
});
