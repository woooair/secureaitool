/* ============================================================
   SecureAITool global script
   上线前替换本文件顶部配置常量即可，其余逻辑无需改动。
   ============================================================ */
const CONFIG = {
  // ---- 表单（二选一，留空一个即可；都为空则自动回退 mailto）----
  WEB3FORMS_KEY: "",                 // 例如 "a1b2c3d4-..."
  FORMSPREE_ENDPOINT: "",            // 例如 "https://formspree.io/f/xxxxxxx"
  // ---- 在线客服（留空则不加载，不拖慢页面）----
  CRISP_WEBSITE_ID: "",              // 例如 "xxxx-xxxx-xxxx"
  // ---- AdSense ----
  ADSENSE_CLIENT: "",                // 例如 "ca-pub-1234567890123456"
  // ---- 分析（留空则不加载）----
  GA4_ID: "",                        // 例如 "G-XXXXXXXXXX"
  PLAUSIBLE_DOMAIN: "",              // 例如 "secureaitool.com"
  // ---- 联系信息 ----
  CONTACT_EMAIL: "contact@secureaitool.com",
  SITE_NAME: "SecureAITool",
  SITE_URL: "https://secureaitool.com",
  // ---- 联盟 ID（替换为你自己的）----
  AFFILIATE_IDS: {
    bitwarden: "", onepassword: "", nordvpn: "", protonmail: "",
    cloudflare: "", bunny: "", fastly: "", namecheap: "", udemy: ""
  }
};

/* ---------------- Mobile nav ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (toggle && links) toggle.addEventListener("click", () => links.classList.toggle("open"));

  initCookieBanner();
  initForms();
  initCrisp();
  initAnalytics();
  initAdsense();
  initLiveSearch();
  initToolMeta();
});

/* ---------------- Cookie banner ---------------- */
function initCookieBanner() {
  const banner = document.getElementById("cookie-banner");
  if (!banner) return;
  if (!localStorage.getItem("cookie_consent")) banner.classList.add("show");
  banner.querySelectorAll("[data-consent]").forEach(btn => {
    btn.addEventListener("click", () => {
      localStorage.setItem("cookie_consent", btn.dataset.consent);
      banner.classList.remove("show");
    });
  });
}

/* ---------------- Forms: Web3Forms -> Formspree -> mailto ---------------- */
function initForms() {
  document.querySelectorAll("form[data-contact-form]").forEach(form => {
    const honeypot = form.querySelector('input[name="botcheck"]');
    const status = form.querySelector(".form-status");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (honeypot && honeypot.value) return; // bot
      const data = Object.fromEntries(new FormData(form).entries());
      data.site = CONFIG.SITE_URL;
      const setMsg = (cls, msg) => { if (status) { status.className = "notice " + cls; status.textContent = msg; } };
      try {
        let endpoint = null;
        if (CONFIG.WEB3FORMS_KEY) endpoint = "https://api.web3forms.com/submit";
        else if (CONFIG.FORMSPREE_ENDPOINT) endpoint = CONFIG.FORMSPREE_ENDPOINT;
        if (endpoint) {
          const payload = CONFIG.WEB3FORMS_KEY
            ? { ...data, access_key: CONFIG.WEB3FORMS_KEY } : data;
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error("submit failed");
          form.reset();
          const ty = form.dataset.thankYou;
          if (ty) window.location.href = ty; else setMsg("ok", "Thanks! Your message has been sent.");
        } else {
          throw new Error("no endpoint configured");
        }
      } catch {
        // 三级降级：mailto，不丢线索
        const subject = encodeURIComponent(data.subject || "Website enquiry");
        const body = encodeURIComponent(Object.entries(data).map(([k, v]) => k + ": " + v).join("\n"));
        window.location.href = "mailto:" + CONFIG.CONTACT_EMAIL + "?subject=" + subject + "&body=" + body;
      }
    });
  });
}

/* ---------------- Crisp (only when configured) ---------------- */
function initCrisp() {
  if (!CONFIG.CRISP_WEBSITE_ID) return;
  window.$crisp = []; window.CRISP_WEBSITE_ID = CONFIG.CRISP_WEBSITE_ID;
  const s = document.createElement("script");
  s.src = "https://client.crisp.chat/l.js"; s.async = 1;
  document.head.appendChild(s);
}

/* ---------------- Analytics ---------------- */
function initAnalytics() {
  if (CONFIG.GA4_ID) {
    const s = document.createElement("script");
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.GA4_ID; s.async = 1;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date()); gtag("config", CONFIG.GA4_ID, { anonymize_ip: true });
  }
  if (CONFIG.PLAUSIBLE_DOMAIN) {
    const s = document.createElement("script");
    s.src = "https://plausible.io/js/script.js"; s.defer = 1;
    s.setAttribute("data-domain", CONFIG.PLAUSIBLE_DOMAIN);
    document.head.appendChild(s);
  }
}
function trackEvent(name, props) {
  if (window.plausible) plausible(name, { props });
  if (window.gtag) gtag("event", name, props);
}

/* ---------------- AdSense (lazy, fixed-height containers prevent CLS) ---------------- */
function initAdsense() {
  if (!CONFIG.ADSENSE_CLIENT) return;
  const s = document.createElement("script");
  s.async = 1; s.crossOrigin = "anonymous";
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + CONFIG.ADSENSE_CLIENT;
  document.head.appendChild(s);
  // 广告位进入视口后再 push
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        try { (adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
        io.unobserve(en.target);
      }
    });
  }, { rootMargin: "200px" });
  document.querySelectorAll(".adsbygoogle").forEach(el => io.observe(el));
}

/* ---------------- Saved / recent tools (localStorage) ---------------- */
const ToolStore = {
  getSaved() { return JSON.parse(localStorage.getItem("saved_tools") || "[]"); },
  isSaved(slug) { return this.getSaved().includes(slug); },
  toggle(slug) {
    let list = this.getSaved();
    if (list.includes(slug)) list = list.filter(s => s !== slug);
    else list.push(slug);
    localStorage.setItem("saved_tools", JSON.stringify(list));
    return list.includes(slug);
  },
  addRecent(slug, title) {
    let list = JSON.parse(localStorage.getItem("recent_tools") || "[]");
    list = list.filter(t => t.slug !== slug);
    list.unshift({ slug, title });
    localStorage.setItem("recent_tools", JSON.stringify(list.slice(0, 8)));
  }
};
function initToolMeta() {
  const app = document.getElementById("tool-app");
  if (!app) return;
  const slug = app.dataset.tool;
  const title = document.title;
  ToolStore.addRecent(slug, title);
  document.querySelectorAll(".save-btn").forEach(btn => {
    const render = () => { btn.textContent = ToolStore.isSaved(slug) ? "★ Saved" : "☆ Save"; };
    render();
    btn.addEventListener("click", () => {
      const saved = ToolStore.toggle(slug);
      render(); trackEvent("tool_save", { slug, saved });
    });
  });
}

/* ---------------- Live search ---------------- */
function initLiveSearch() {
  const box = document.querySelector(".search-box");
  if (!box || !window.TOOL_INDEX) return;
  const input = box.querySelector("input");
  const out = box.querySelector(".search-results");
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { out.style.display = "none"; return; }
    const hits = window.TOOL_INDEX.filter(t =>
      t.title.toLowerCase().includes(q) || t.keywords.some(k => k.includes(q))).slice(0, 10);
    out.innerHTML = hits.length ? hits.map(t =>
      `<a href="${t.url}"><span class="cat">${t.category}</span><br>${t.title}</a>`).join("")
      : `<a>No matching tools</a>`;
    out.style.display = "block";
  });
  document.addEventListener("click", e => { if (!box.contains(e.target)) out.style.display = "none"; });
}

/* ---------------- Shared helpers used by tool modules ---------------- */
window.TU = {
  bytes(str) { return new TextEncoder().encode(str); },
  bufToHex(buf) { return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join(""); },
  bufToBase64(buf) {
    const a = new Uint8Array(buf); let s = "";
    for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
    return btoa(s);
  },
  base64ToBuf(b64) {
    const bin = atob(b64.trim().replace(/-/g, "+").replace(/_/g, "/"));
    const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  },
  randomHex(len) {
    const a = new Uint8Array(len); crypto.getRandomValues(a);
    return [...a].map(b => b.toString(16).padStart(2, "0")).join("");
  },
  escHtml(s) { return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
  copyText(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
      if (btn) { const old = btn.textContent; btn.textContent = "✓ Copied"; setTimeout(() => btn.textContent = old, 1400); }
    });
  },
  async cryptoHash(algo, str) {
    return this.bufToHex(await crypto.subtle.digest(algo, this.bytes(str)));
  }
};
