!function(){
  var API = window.STRIPE_API_URL || "https://stripe-hopeforus.ijogasadiq11.workers.dev";
  var SB = "sb_publishable_hSBxsefa3AzA7sLngR07Vw_ruW60q_h";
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
  function showErr(msg){
    var e = $("hfStripeErr");
    if (!e) return;
    e.textContent = msg || "";
    e.hidden = !msg;
  }
  async function pay(){
    showErr("");
    var amount = Number($("hfStripeCustom").value);
    var name = ($("hfStripeName").value || "").trim();
    var email = ($("hfStripeEmail").value || "").trim();
    var phone = ($("hfStripePhone").value || "").trim();
    if (!amount || amount < 1) return showErr("Enter an amount of at least $1.");
    if (amount > 3000) return showErr("Maximum $3,000 per donation.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr("A valid email is required.");
    var id = campaignId();
    var title = campaignTitle();
    if (id) {
      fetch("https://dmvldmffdwzgqnjfrrww.supabase.co/rest/v1/donation_intents", {
        method: "POST",
        headers: { apikey: SB, Authorization: "Bearer " + SB, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({
          id: "int_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          campaign_id: id, campaign_title: title, created_at: new Date().toISOString()
        })
      }).catch(function(){});
    }
    var btn = $("hfStripePay");
    btn.disabled = true;
    btn.textContent = "Redirecting…";
    var success = location.origin + location.pathname + location.search + (location.search ? "&" : "?") + "donated=1&amount=" + encodeURIComponent(String(amount));
    success = success.replace("?&", "?");
    try {
      var res = await fetch(API + "/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amount, currency: "usd", name: name || "Anonymous", email: email, phone: phone,
          campaign_id: id, campaign_title: title, success_url: success, cancel_url: location.href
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
      btn.textContent = "Continue to pay";
    }
  }
  function close(){
    var o = $("hfStripeOverlay");
    if (o) o.classList.remove("on");
    document.body.classList.remove("hf-lock");
  }
  function ensure(){
    if ($("hfStripeModal")) return;
    var css = document.createElement("style");
    css.textContent = [
      "body.hf-lock{overflow:hidden}",
      "#hfStripeOverlay{display:none;position:fixed;inset:0;z-index:99990;background:rgba(17,12,28,.48);align-items:flex-end;justify-content:center;padding:0;}",
      "#hfStripeOverlay.on{display:flex}",
      "#hfStripeModal{width:100%;max-width:440px;max-height:min(92vh,760px);overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#fff;border-radius:22px 22px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.18);padding:18px 18px calc(22px + env(safe-area-inset-bottom));font-family:Inter,system-ui,sans-serif;position:relative;animation:hfUp .22s ease;}",
      "@keyframes hfUp{from{transform:translateY(16px)}to{transform:none}}",
      "@media(min-width:640px){#hfStripeOverlay{align-items:center;padding:20px}#hfStripeModal{border-radius:20px;max-height:min(88vh,720px);box-shadow:0 18px 50px rgba(0,0,0,.2)}}",
      "#hfStripeModal h2{font-size:1.25rem;font-weight:800;margin:0 28px 2px 0;letter-spacing:-.02em}",
      "#hfStripeModal .sub{color:#6b7280;font-size:.92rem;margin:0 0 14px;line-height:1.35}",
      "#hfStripeModal .amounts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}",
      "#hfStripeModal .amt{border:1.5px solid #e7e5e4;background:#fff;border-radius:12px;padding:12px 6px;font-weight:800;font-size:1rem;cursor:pointer;color:#1a1a1a}",
      "#hfStripeModal .amt.on{border-color:#7C3AED;background:#F5F3FF;color:#4C1D95}",
      "#hfStripeModal label{display:block;font-size:.78rem;font-weight:700;color:#4b5563;margin:12px 0 5px}",
      "#hfStripeModal input{width:100%;box-sizing:border-box;border:1.5px solid #e7e5e4;border-radius:12px;padding:13px 14px;font-size:16px;font-family:inherit;background:#fff}",
      "#hfStripeModal input:focus{outline:none;border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,.16)}",
      "#hfStripeModal .row{display:flex;gap:10px;margin-top:16px}",
      "#hfStripeModal .cancel{flex:1;border:1.5px solid #e7e5e4;background:#fff;border-radius:999px;padding:14px;font-weight:700;cursor:pointer}",
      "#hfStripeModal .pay{flex:1.5;border:0;background:#7C3AED;color:#fff;border-radius:999px;padding:14px;font-weight:800;cursor:pointer}",
      "#hfStripeModal .pay:disabled{opacity:.65}",
      "#hfStripeModal .err{color:#b91c1c;font-size:.85rem;margin:10px 0 0}",
      "#hfStripeModal .closeX{position:absolute;top:12px;right:12px;border:0;background:#f3f4f6;width:34px;height:34px;border-radius:50%;font-size:1.15rem;cursor:pointer;line-height:1}",
      "#hfStripeModal .secure{margin:12px 0 0;font-size:.75rem;color:#9ca3af;text-align:center}",
      "#hfStripeToast{display:none;position:fixed;left:50%;transform:translateX(-50%);bottom:28px;background:#111;color:#fff;padding:10px 16px;border-radius:999px;z-index:99999;font-size:.85rem;font-weight:600}",
      "#hfStripeToast.on{display:block}"
    ].join("");
    document.head.appendChild(css);
    var overlay = document.createElement("div");
    overlay.id = "hfStripeOverlay";
    overlay.innerHTML = '<div id="hfStripeModal" role="dialog" aria-modal="true">'
      + '<button type="button" class="closeX" id="hfStripeClose" aria-label="Close">×</button>'
      + '<h2>Donate</h2>'
      + '<p class="sub" id="hfStripeCamp">Support this campaign</p>'
      + '<div class="amounts" id="hfStripeAmts">'
      + '<button type="button" class="amt" data-a="10">$10</button>'
      + '<button type="button" class="amt on" data-a="25">$25</button>'
      + '<button type="button" class="amt" data-a="50">$50</button>'
      + '<button type="button" class="amt" data-a="100">$100</button>'
      + '<button type="button" class="amt" data-a="150">$150</button>'
      + '<button type="button" class="amt" data-a="0">Other</button>'
      + '</div>'
      + '<label for="hfStripeCustom">Amount (USD)</label>'
      + '<input id="hfStripeCustom" type="number" min="1" max="3000" step="1" value="25" inputmode="decimal">'
      + '<label for="hfStripeName">Your name</label>'
      + '<input id="hfStripeName" type="text" placeholder="Name on donation" autocomplete="name">'
      + '<label for="hfStripeEmail">Email</label>'
      + '<input id="hfStripeEmail" type="email" placeholder="you@email.com" autocomplete="email">'
      + '<label for="hfStripePhone">Phone <span style="font-weight:500;color:#9ca3af">(optional)</span></label>'
      + '<input id="hfStripePhone" type="tel" placeholder="+1 …" autocomplete="tel">'
      + '<p class="err" id="hfStripeErr" hidden></p>'
      + '<div class="row"><button type="button" class="cancel" id="hfStripeCancel">Cancel</button><button type="button" class="pay" id="hfStripePay">Continue to pay</button></div>'
      + '<p class="secure">Secure card payment · Powered by Stripe</p>'
      + '</div>';
    document.body.appendChild(overlay);
    var toast = document.createElement("div");
    toast.id = "hfStripeToast";
    document.body.appendChild(toast);
    $("hfStripeClose").onclick = close;
    $("hfStripeCancel").onclick = close;
    overlay.addEventListener("click", function(ev){ if (ev.target === overlay) close(); });
    var amts = $("hfStripeAmts");
    amts.addEventListener("click", function(ev){
      var b = ev.target.closest(".amt");
      if (!b) return;
      amts.querySelectorAll(".amt").forEach(function(x){ x.classList.remove("on"); });
      b.classList.add("on");
      var n = Number(b.getAttribute("data-a")) || 0;
      if (n > 0) $("hfStripeCustom").value = String(n);
      else { $("hfStripeCustom").value = ""; $("hfStripeCustom").focus(); }
    });
    $("hfStripeCustom").addEventListener("input", function(){
      var v = Number(this.value);
      amts.querySelectorAll(".amt").forEach(function(x){
        x.classList.toggle("on", Number(x.getAttribute("data-a")) === v);
      });
    });
    $("hfStripePay").onclick = pay;
  }
  function openSheet(){
    ensure();
    $("hfStripeCamp").textContent = campaignTitle() || "Support this campaign";
    showErr("");
    $("hfStripeOverlay").classList.add("on");
    document.body.classList.add("hf-lock");
  }
  function bind(){
    var btn = $("donateBtn");
    if (!btn || btn.__stripeBound) return;
    btn.__stripeBound = true;
    btn.setAttribute("href", "javascript:void(0)");
    btn.removeAttribute("target");
    btn.addEventListener("click", function(ev){
      ev.preventDefault();
      if (window.HFStripeOpen) window.HFStripeOpen();
    });
  }
  function thanks(){
    try {
      var q = new URLSearchParams(location.search);
      if (q.get("donated") !== "1") return;
      ensure();
      var toast = $("hfStripeToast");
      toast.textContent = "Thank you. Your donation is processing.";
      toast.classList.add("on");
      setTimeout(function(){ toast.classList.remove("on"); }, 2500);
      q.delete("donated");
      q.delete("amount");
      var s = q.toString();
      if (history.replaceState) history.replaceState({}, "", location.pathname + (s ? "?" + s : "") + location.hash);
    } catch (e) {}
  }
  window.HFStripeOpen = openSheet;
  function boot(){ bind(); thanks(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setInterval(bind, 800);
}();
