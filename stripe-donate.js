!function(){
  var API = window.STRIPE_API_URL || "https://stripe-hopeforus.ijogasadiq11.workers.dev";
  var SB = "sb_publishable_hSBxsefa3AzA7sLngR07Vw_ruW60q_h";
  var PRESETS = [1000,750,500,300,200,100];
  function $(id){ return document.getElementById(id); }
  function campaignId(){
    try {
      var q = new URLSearchParams(location.search);
      var id = (q.get("id") || q.get("c") || "").trim();
      if (id) return id;
      var parts = location.pathname.replace(/^\//,"").split("/").filter(Boolean);
      if (parts[0] === "c" && parts[1]) return parts[1];
      if (parts[0] && parts[0].length > 3 && parts[0].indexOf(".") < 0 && parts[0] !== "campaign") return parts[0];
      return "";
    } catch (e) { return ""; }
  }
  function campaignTitle(){
    var h = document.querySelector("h1");
    if (h && h.textContent) return h.textContent.trim();
    return (document.title || "").replace(/\s*[–\-]\s*HopeForUs$/i,"").trim() || "Campaign";
  }
  function money(n){ return (Math.round(n * 100) / 100).toFixed(2); }
  function showErr(msg){
    var e = $("hfStripeErr");
    if (!e) return;
    e.textContent = msg || "";
    e.style.display = msg ? "block" : "none";
  }
  function tipPercent(){
    var r = $("hfTip");
    return r ? Number(r.value) || 0 : 0;
  }
  function donationAmount(){
    var n = Number(($("hfAmt").value || "").replace(/[^0-9.]/g,""));
    return isFinite(n) ? n : 0;
  }
  function refreshTotals(){
    var amt = donationAmount();
    var tip = Math.round(amt * tipPercent()) / 100;
    var total = amt + tip;
    var lab = $("hfTipLab");
    if (lab) lab.textContent = tipPercent().toFixed(1).replace(/\.0$/,"") + "%";
    var pay = $("hfStripePay");
    if (pay && !pay.disabled) pay.textContent = amt >= 1 ? ("Donate $" + money(total)) : "Donate";
    var big = $("hfAmtBig");
    if (big) big.textContent = amt ? money(amt).replace(/\.00$/,"") : "";
  }
  function paintRing(){
    var ring = $("hfRing");
    if (!ring) return;
    var bar = document.querySelector("[class*='progress'], .ring, .pct");
    var pct = 0;
    var node = document.body.innerText.match(/(\d{1,3})%/);
    if (node) pct = Math.min(100, Number(node[1]) || 0);
    ring.style.setProperty("--p", pct);
    var t = $("hfRingTxt");
    if (t) t.textContent = pct + "%";
  }
  async function pay(){
    showErr("");
    var amt = donationAmount();
    var email = ($("hfEmail").value || "").trim();
    var first = ($("hfFirst").value || "").trim();
    var last = ($("hfLast").value || "").trim();
    var phone = ($("hfPhone").value || "").trim();
    var name = (first + " " + last).trim() || "Anonymous";
    if (!amt || amt < 1) return showErr("Enter at least $1.");
    if (amt > 3000) return showErr("Maximum $3,000 per donation.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr("A valid email is required.");
    var tip = Math.round(amt * tipPercent()) / 100;
    var total = Math.round((amt + tip) * 100) / 100;
    var id = campaignId();
    var title = campaignTitle();
    if (id) {
      fetch("https://dmvldmffdwzgqnjfrrww.supabase.co/rest/v1/donation_intents", {
        method: "POST",
        headers: { apikey: SB, Authorization: "Bearer " + SB, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ id: "int_" + Date.now().toString(36) + Math.random().toString(36).slice(2,6), campaign_id: id, campaign_title: title, created_at: new Date().toISOString() })
      }).catch(function(){});
    }
    var btn = $("hfStripePay");
    btn.disabled = true;
    btn.textContent = "Opening secure checkout…";
    var success = location.origin + location.pathname + location.search + (location.search ? "&" : "?") + "donated=1&amount=" + encodeURIComponent(String(amt));
    success = success.replace("?&","?");
    try {
      var res = await fetch(API + "/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: total,
          donation: amt,
          tip: tip,
          currency: "usd",
          name: name,
          email: email,
          phone: phone,
          campaign_id: id,
          campaign_title: title,
          success_url: success,
          cancel_url: location.href
        })
      });
      var data = await res.json().catch(function(){ return {}; });
      if (!res.ok || !data.url) throw new Error(data.error || ("Payment server error (" + res.status + ")."));
      location.href = data.url;
    } catch (err) {
      var msg = (err && err.message) || "Payment could not start.";
      if (/Failed to fetch|NetworkError|Load failed|fetch/i.test(msg)) msg = "Payment server is offline.";
      showErr(msg);
      btn.disabled = false;
      refreshTotals();
    }
  }
  function ensure(){
    if ($("hfStripeModal")) return;
    var css = document.createElement("style");
    css.id = "hfStripeCss";
    css.textContent = [
      "#hfStripeOverlay{display:none;position:fixed;inset:0;z-index:99990;background:rgba(20,24,20,.45);align-items:flex-end;justify-content:center;}",
      "#hfStripeOverlay.on{display:flex;}",
      "#hfStripeOverlay.on #hfStripeModal{animation:hfUp .28s ease;}",
      "@keyframes hfUp{from{transform:translateY(24px);opacity:.6}to{transform:none;opacity:1}}",
      "@media(min-width:720px){#hfStripeOverlay{align-items:center;padding:24px;}#hfStripeModal{border-radius:16px!important;max-width:460px;box-shadow:0 18px 60px rgba(0,0,0,.22);}}",
      "@media(min-width:1100px){#hfStripeModal{max-width:480px;}}",
      "#hfStripeModal{width:100%;max-width:480px;max-height:94vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;font-family:Inter,system-ui,-apple-system,sans-serif;color:#1a1a1a;padding:18px 18px 22px;-webkit-overflow-scrolling:touch;}",
      "#hfStripeModal .top{display:flex;align-items:flex-start;gap:12px;margin-bottom:14px;}",
      "#hfRing{--p:0;width:52px;height:52px;border-radius:50%;background:conic-gradient(#00a86b calc(var(--p)*1%),#e6e6e6 0);display:grid;place-items:center;flex:0 0 auto;}",
      "#hfRing span{width:40px;height:40px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:12px;font-weight:800;}",
      "#hfStripeModal h2{font-size:1.25rem;line-height:1.2;margin:0 0 4px;font-weight:800;letter-spacing:-.02em;}",
      "#hfStripeModal .sub{margin:0;color:#5c5c5c;font-size:.9rem;}",
      "#hfStripeModal .lbl{font-size:.82rem;font-weight:700;margin:8px 0 8px;}",
      ".chips{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
      "@media(min-width:400px){.chips{grid-template-columns:repeat(6,1fr);}}",
      ".chip{border:1px solid #d9d9d9;background:#fff;border-radius:8px;padding:10px 4px;font-weight:700;font-size:.92rem;cursor:pointer;}",
      ".chip.on{border-color:#00a86b;box-shadow:0 0 0 1px #00a86b;position:relative;}",
      ".chip.on:after{content:'SUGGESTED';position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);background:#e8f7ef;color:#067a45;font-size:8px;font-weight:800;letter-spacing:.04em;padding:1px 4px;border-radius:4px;white-space:nowrap;}",
      ".amtbox{margin-top:14px;border:1px solid #cfcfcf;border-radius:10px;display:flex;align-items:center;padding:8px 14px;min-height:72px;}",
      ".amtbox .cur{color:#888;font-weight:700;line-height:1.1;}",
      ".amtbox .cur small{display:block;font-weight:600;font-size:11px;}",
      ".amtbox input{border:0;flex:1;text-align:right;font-size:2rem;font-weight:700;width:100%;outline:none;font-family:inherit;}",
      ".ticker{display:flex;align-items:center;gap:8px;margin:12px 0;color:#444;font-size:.9rem;}",
      ".ticker button{margin-left:auto;border:0;background:transparent;font-size:18px;cursor:pointer;color:#888;}",
      ".tip h3{font-size:1rem;margin:8px 0 4px;}",
      ".tip p{margin:0 0 8px;color:#666;font-size:.82rem;line-height:1.35;}",
      ".tiprow{display:flex;justify-content:flex-end;font-weight:800;color:#222;}",
      "input[type=range]{width:100%;accent-color:#767676;}",
      ".payhead{font-weight:800;margin:14px 0 8px;}",
      ".method{border:1px solid #ddd;border-radius:10px;overflow:hidden;}",
      ".method label.opt{display:flex;align-items:center;gap:10px;padding:12px 14px;border-top:1px solid #eee;cursor:pointer;font-weight:600;}",
      ".method label.opt:first-child{border-top:0;}",
      ".fields{padding:0 12px 12px;display:grid;gap:8px;}",
      ".fields input{width:100%;box-sizing:border-box;border:1px solid #d5d5d5;border-radius:8px;padding:12px;font-size:16px;font-family:inherit;}",
      ".fields .split{display:grid;grid-template-columns:1fr 1fr;gap:8px;}",
      ".cardnote{font-size:.78rem;color:#666;padding:0 2px 4px;}",
      "#hfStripeErr{color:#b42318;font-size:.85rem;margin:8px 0 0;display:none;}",
      "#hfStripePay{width:100%;margin-top:14px;border:0;background:#00a86b;color:#fff;border-radius:999px;padding:14px;font-size:1.05rem;font-weight:800;cursor:pointer;}",
      "#hfStripePay:disabled{opacity:.65;}",
      ".secure{text-align:center;color:#8a8a8a;font-size:.75rem;margin:8px 0 0;}",
      "#hfStripeClose{position:sticky;top:0;float:right;border:0;background:#f2f2f2;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;}",
      "#hfStripeToast{display:none;position:fixed;left:50%;transform:translateX(-50%);bottom:24px;background:#111;color:#fff;padding:10px 16px;border-radius:999px;z-index:99999;font-weight:600;}",
      "#hfStripeToast.on{display:block;}"
    ].join("");
    document.head.appendChild(css);
    var wrap = document.createElement("div");
    wrap.id = "hfStripeOverlay";
    wrap.innerHTML = ''
      + '<div id="hfStripeModal" role="dialog" aria-modal="true">'
      + '<button type="button" id="hfStripeClose" aria-label="Close">×</button>'
      + '<div class="top"><div id="hfRing"><span id="hfRingTxt">0%</span></div><div><h2 id="hfStripeCamp">Support this fundraiser</h2><p class="sub" id="hfLeft">Every gift helps.</p></div></div>'
      + '<div class="lbl">Enter your donation</div>'
      + '<div class="chips" id="hfChips"></div>'
      + '<div class="amtbox"><div class="cur">$<small>USD</small></div><input id="hfAmt" inputmode="decimal" placeholder="0.00" aria-label="Donation amount"><span id="hfAmtBig" hidden></span></div>'
      + '<div class="ticker"><span>♡</span><span id="hfTicker">Be the next to donate</span><button type="button" id="hfTickX" aria-label="Dismiss">×</button></div>'
      + '<div class="tip"><h3>Optional tip</h3><p>HopeForUs keeps a 0% platform fee. A tip is optional and helps cover card fees.</p><div class="tiprow"><span id="hfTipLab">0%</span></div><input id="hfTip" type="range" min="0" max="20" step="0.5" value="0"></div>'
      + '<div class="payhead">Your details</div>'
      + '<div class="method"><div class="fields">'
      + '<input id="hfEmail" type="email" placeholder="Email address" autocomplete="email" required>'
      + '<div class="split"><input id="hfFirst" placeholder="First name" autocomplete="given-name"><input id="hfLast" placeholder="Last name" autocomplete="family-name"></div>'
      + '<input id="hfPhone" type="tel" placeholder="Phone (optional)" autocomplete="tel">'
      + '<p class="cardnote">Card number is entered on the next screen — Stripe, not this page. Visa, Mastercard, and debit.</p>'
      + '</div></div>'
      + '<p id="hfStripeErr"></p>'
      + '<button type="button" id="hfStripePay">Donate</button>'
      + '<p class="secure">Secure checkout · Powered by Stripe</p>'
      + '</div>';
    document.body.appendChild(wrap);
    var chips = $("hfChips");
    PRESETS.forEach(function(n, i){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (n === 100 ? " on" : "");
      b.textContent = "$" + n.toLocaleString();
      b.setAttribute("data-a", String(n));
      if (n === 100) b.setAttribute("data-sug", "1");
      chips.appendChild(b);
    });
    chips.addEventListener("click", function(ev){
      var b = ev.target.closest(".chip");
      if (!b) return;
      chips.querySelectorAll(".chip").forEach(function(x){ x.classList.remove("on"); });
      b.classList.add("on");
      $("hfAmt").value = b.getAttribute("data-a");
      refreshTotals();
    });
    $("hfAmt").addEventListener("input", function(){
      var v = donationAmount();
      chips.querySelectorAll(".chip").forEach(function(x){
        x.classList.toggle("on", Number(x.getAttribute("data-a")) === v);
      });
      refreshTotals();
    });
    $("hfTip").addEventListener("input", refreshTotals);
    $("hfStripePay").onclick = pay;
    function close(){ wrap.classList.remove("on"); }
    $("hfStripeClose").onclick = close;
    wrap.addEventListener("click", function(ev){ if (ev.target === wrap) close(); });
    var tx = $("hfTickX");
    if (tx) tx.onclick = function(){ var t = document.querySelector("#hfStripeModal .ticker"); if (t) t.style.display = "none"; };
    var toast = document.createElement("div");
    toast.id = "hfStripeToast";
    document.body.appendChild(toast);
  }
  function openSheet(){
    ensure();
    $("hfStripeCamp").textContent = campaignTitle() || "Support this fundraiser";
    var goal = document.body.innerText.match(/\$[\d,.]+/);
    paintRing();
    if (!$("hfAmt").value) { $("hfAmt").value = "100"; }
    showErr("");
    refreshTotals();
    $("hfStripeOverlay").classList.add("on");
    setTimeout(function(){ try { $("hfAmt").focus(); } catch(e){} }, 50);
  }
  function bind(){
    var btn = $("donateBtn");
    if (!btn || btn.__stripeBound) return;
    btn.__stripeBound = true;
    btn.setAttribute("href", "javascript:void(0)");
    btn.removeAttribute("target");
    btn.addEventListener("click", function(ev){ ev.preventDefault(); openSheet(); });
  }
  function thanks(){
    try {
      var q = new URLSearchParams(location.search);
      if (q.get("donated") !== "1") return;
      ensure();
      var toast = $("hfStripeToast");
      toast.textContent = "Thank you. Your donation is processing.";
      toast.classList.add("on");
      setTimeout(function(){ toast.classList.remove("on"); }, 2800);
      q.delete("donated"); q.delete("amount");
      var s = q.toString();
      if (history.replaceState) history.replaceState({}, "", location.pathname + (s ? "?" + s : "") + location.hash);
    } catch (e) {}
  }
  function boot(){ bind(); thanks(); }
  window.HFStripeOpen = openSheet;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setInterval(bind, 800);
}();
