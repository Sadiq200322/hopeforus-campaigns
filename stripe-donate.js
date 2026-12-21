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
    return (document.title || "").replace(/\s*[–\-]\s*HopeForUs$/i,"").trim() || "this fundraiser";
  }
  function pagePct(){
    var ring = document.querySelector(".ring-pct");
    if (ring) {
      var n = parseInt(ring.textContent, 10);
      if (!isNaN(n)) return Math.max(0, Math.min(100, n));
    }
    return 0;
  }
  function pageLeft(){
    var el = document.querySelector(".raised");
    if (!el) return "";
    var txt = el.textContent || "";
    var nums = txt.match(/[\d,.]+/g) || [];
    if (nums.length < 2) return "";
    var raised = Number(String(nums[0]).replace(/,/g,"")) || 0;
    var rawGoal = String(nums[1]).replace(/,/g,"");
    var goal = Number(rawGoal) || 0;
    if (/k/i.test(txt) && goal < 1000) goal = goal * 1000;
    var left = Math.max(0, goal - raised);
    if (!left) return "";
    return "Still $" + left.toLocaleString() + " to go. Help us build momentum.";
  }
  function donorLine(){
    var t = document.querySelector("#ticker .t, #ticker");
    var s = t && t.textContent ? t.textContent.trim() : "";
    if (!s || /donations$/i.test(s)) return "Be the next person to donate";
    return s;
  }
  function money(n){ return (Math.round(n * 100) / 100).toFixed(2); }
  function donationAmount(){
    var n = Number(($("hfAmt") && $("hfAmt").value || "").replace(/[^0-9.]/g,""));
    return isFinite(n) ? n : 0;
  }
  function tipPercent(){ var r = $("hfTip"); return r ? Number(r.value) || 0 : 0; }
  function showErr(msg){
    var e = $("hfStripeErr");
    if (!e) return;
    e.textContent = msg || "";
    e.style.display = msg ? "block" : "none";
  }
  function refreshTotals(){
    var amt = donationAmount();
    var pct = tipPercent();
    var tip = Math.round(amt * pct) / 100;
    var total = Math.round((amt + tip) * 100) / 100;
    var lab = $("hfTipLab");
    if (lab) lab.textContent = (pct % 1 ? pct.toFixed(1) : String(pct)) + "%";
    var btn = $("hfStripePay");
    if (btn && !btn.disabled) btn.textContent = amt >= 1 ? ("Donate $" + money(total) + " now") : "Donate now";
    var big = $("hfAmt");
    if (big && document.activeElement !== big && amt) {
      /* keep raw typing */
    }
  }
  function setAmount(n, fromChip){
    $("hfAmt").value = n ? String(n) : "";
    document.querySelectorAll("#hfChips .chip").forEach(function(x){
      x.classList.toggle("on", fromChip && Number(x.getAttribute("data-a")) === Number(n));
    });
    refreshTotals();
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr("Enter a valid email address.");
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
    btn.textContent = "Donate now";
    btn.classList.add("busy");
    var success = location.origin + location.pathname + location.search + (location.search ? "&" : "?") + "donated=1&amount=" + encodeURIComponent(String(amt));
    success = success.replace("?&","?");
    try {
      var res = await fetch(API + "/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: total, donation: amt, tip: tip, currency: "usd",
          name: name, email: email, phone: phone,
          campaign_id: id, campaign_title: title,
          success_url: success, cancel_url: location.href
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
      btn.classList.remove("busy");
      refreshTotals();
    }
  }
  function ensure(){
    if ($("hfDonateRoot")) return;
    var css = document.createElement("style");
    css.textContent = [
      "#hfDonateRoot{display:none;position:fixed;inset:0;z-index:100000;background:#f3f1ee;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,sans-serif;color:#222;overflow:auto;-webkit-overflow-scrolling:touch;}",
      "#hfDonateRoot.on{display:block;animation:hfFade .22s ease;}",
      "@keyframes hfFade{from{opacity:0}to{opacity:1}}",
      "@keyframes hfCard{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}",
      "#hfBar{height:56px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 16px;background:transparent;}",
      "#hfBack{justify-self:start;border:0;background:transparent;color:#3a3a3a;font-weight:600;font-size:15px;display:flex;align-items:center;gap:6px;cursor:pointer;padding:8px;}",
      "#hfLogo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:18px;color:#4C1D95;letter-spacing:-.03em;}",
      "#hfLogo img{width:26px;height:26px;}",
      "#hfAcct{justify-self:end;font-size:13px;color:#5c5c5c;}",
      "#hfAcct a{color:#6D28D9;font-weight:700;margin-left:4px;}",
      "#hfStage{max-width:1120px;margin:0 auto;padding:8px 16px 40px;display:flex;justify-content:center;}",
      "@media(min-width:900px){#hfStage{justify-content:flex-end;padding-right:6vw;padding-top:18px;}}",
      "#hfCard{width:100%;max-width:440px;background:#fff;border:1px solid #eceae6;border-radius:16px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 12px 40px rgba(40,30,20,.06);padding:22px 22px 20px;animation:hfCard .32s ease;}",
      "@media(max-width:699px){#hfCard{max-width:none;border-radius:14px;padding:18px 16px 18px;}}",
      ".hfHead{display:flex;gap:14px;align-items:flex-start;margin-bottom:18px;}",
      "#hfRing{--p:0;width:54px;height:54px;border-radius:50%;flex:0 0 auto;background:conic-gradient(#7C3AED calc(var(--p)*1%), #ece7f8 0);display:grid;place-items:center;}",
      "#hfRing i{width:42px;height:42px;border-radius:50%;background:#fff;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:13px;color:#3b0764;}",
      "#hfCard h2{margin:0 0 4px;font-size:22px;line-height:1.15;font-weight:800;letter-spacing:-.03em;color:#1c1c1c;}",
      "#hfLeft{margin:0;color:#5f5f5f;font-size:14px;line-height:1.35;}",
      ".hfLbl{font-size:14px;font-weight:700;margin:4px 0 10px;color:#2a2a2a;}",
      "#hfChips{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
      "@media(min-width:520px){#hfChips{grid-template-columns:repeat(6,1fr);}}",
      "#hfChips .chip{position:relative;border:1px solid #e3e0db;background:#fff;border-radius:8px;min-height:44px;font-weight:650;font-size:14px;color:#222;cursor:pointer;transition:border-color .15s, transform .12s, box-shadow .15s;}",
      "#hfChips .chip:active{transform:scale(.97);}",
      "#hfChips .chip.on{border-color:#7C3AED;box-shadow:inset 0 0 0 1px #7C3AED;}",
      "#hfChips .chip.on .sug{display:block;}",
      "#hfChips .sug{display:none;position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);background:#EDE9FE;color:#5B21B6;font-size:8px;font-weight:800;letter-spacing:.04em;padding:2px 5px;border-radius:4px;white-space:nowrap;}",
      "#hfAmtBox{margin-top:18px;border:1px solid #ddd9d3;border-radius:10px;min-height:78px;display:flex;align-items:center;padding:10px 16px;transition:border-color .15s, box-shadow .15s;}",
      "#hfAmtBox:focus-within{border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,.15);}",
      "#hfAmtBox .cur{color:#8a8680;font-weight:700;font-size:18px;line-height:1.05;}",
      "#hfAmtBox .cur small{display:block;font-size:11px;font-weight:600;letter-spacing:.04em;}",
      "#hfAmt{border:0;outline:none;flex:1;text-align:right;font-size:40px;font-weight:700;letter-spacing:-.03em;font-family:inherit;color:#1a1a1a;width:100%;background:transparent;}",
      "#hfAmt::placeholder{color:#d0ccc6;}",
      "#hfTick{display:flex;align-items:center;gap:8px;margin:14px 2px 6px;color:#444;font-size:14px;min-height:24px;}",
      "#hfTick svg{flex:0 0 auto;}",
      "#hfTick span{flex:1;animation:hfSlide .35s ease;}",
      "@keyframes hfSlide{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
      "#hfTick button{border:0;background:transparent;color:#888;font-size:18px;cursor:pointer;line-height:1;}",
      ".hfTip h3{font-size:16px;margin:16px 0 6px;font-weight:800;}",
      ".hfTip p{margin:0 0 10px;color:#6b6560;font-size:13.5px;line-height:1.4;}",
      ".hfTipRow{display:flex;justify-content:flex-end;font-weight:800;font-size:15px;margin-bottom:2px;}",
      "#hfTip{width:100%;appearance:none;height:4px;border-radius:99px;background:linear-gradient(90deg,#7C3AED var(--tip,0%), #e4e0db var(--tip,0%));outline:none;margin:8px 0 4px;}",
      "#hfTip::-webkit-slider-thumb{appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;border:1px solid #d5d0ca;box-shadow:0 1px 4px rgba(0,0,0,.18);cursor:pointer;}",
      "#hfCustomTip{border:0;background:none;color:#5c564f;font-size:13px;text-decoration:underline;cursor:pointer;padding:6px 0 2px;}",
      "#hfCustomTipBox{display:none;margin-top:6px;}",
      "#hfCustomTipBox.on{display:block;}",
      "#hfCustomTipBox input{width:100%;box-sizing:border-box;border:1px solid #e0dbd5;border-radius:8px;padding:10px 12px;font-size:16px;font-family:inherit;}",
      ".hfPayH{font-weight:800;font-size:16px;margin:18px 0 8px;}",
      "#hfMethods{border:1px solid #e6e2dc;border-radius:12px;overflow:hidden;}",
      ".hfOpt{display:flex;align-items:center;gap:10px;padding:14px 14px;border-top:1px solid #eeeae5;font-weight:650;font-size:15px;}",
      ".hfOpt:first-child{border-top:0;}",
      ".hfOpt input{accent-color:#7C3AED;width:18px;height:18px;}",
      ".hfV{width:22px;height:16px;border-radius:3px;background:#7C3AED;color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center;}",
      ".hfCardIco{width:22px;height:16px;border:1.5px solid #444;border-radius:3px;position:relative;}",
      ".hfCardIco:before{content:'';position:absolute;left:0;right:0;top:4px;height:3px;background:#444;}",
      "#hfFields{padding:0 12px 14px;display:grid;gap:8px;}",
      "#hfFields input{width:100%;box-sizing:border-box;border:1px solid #e0dbd5;border-radius:8px;padding:13px 12px;font-size:16px;font-family:inherit;background:#fff;transition:border-color .15s, box-shadow .15s;}",
      "#hfFields input:focus{outline:none;border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,.12);}",
      "#hfFields .split{display:grid;grid-template-columns:1fr 1fr;gap:8px;}",
      ".hfCheck{display:flex;align-items:center;gap:8px;font-size:14px;color:#444;font-weight:500;}",
      ".hfCheck input{width:16px;height:16px;accent-color:#7C3AED;}",
      ".hfNote{font-size:12.5px;color:#6b6560;line-height:1.35;margin:0;}",
      "#hfStripeErr{color:#b42318;font-size:13px;margin:10px 0 0;display:none;}",
      "#hfStripePay{width:100%;margin-top:16px;border:0;background:#7C3AED;color:#fff;border-radius:999px;padding:15px 18px;font-size:17px;font-weight:800;cursor:pointer;letter-spacing:-.01em;transition:transform .12s, background .15s;}",
      "#hfStripePay:hover{background:#6D28D9;}",
      "#hfStripePay:active{transform:scale(.985);}",
      "#hfStripePay.busy{opacity:.7;}",
      ".hfSecure{text-align:center;color:#8a847c;font-size:12px;margin:10px 0 0;}"
    ].join("");
    document.head.appendChild(css);

    var root = document.createElement("div");
    root.id = "hfDonateRoot";
    root.innerHTML = ''
      + '<div id="hfBar">'
      + '<button type="button" id="hfBack">‹ Fundraiser</button>'
      + '<div id="hfLogo"><img src="/logo-mark.svg" alt="">HopeForUs</div>'
      + '<div id="hfAcct">Already have an account? <a href="/dashboard/">Sign in</a></div>'
      + '</div>'
      + '<div id="hfStage"><div id="hfCard">'
      + '<div class="hfHead"><div id="hfRing"><i id="hfRingTxt">0%</i></div><div><h2 id="hfStripeCamp">Support this fundraiser</h2><p id="hfLeft">Every gift helps.</p></div></div>'
      + '<div class="hfLbl">Enter your donation</div>'
      + '<div id="hfChips"></div>'
      + '<div id="hfAmtBox"><div class="cur">$<small>USD</small></div><input id="hfAmt" inputmode="decimal" placeholder=".00" aria-label="Donation amount in USD"></div>'
      + '<div id="hfTick"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.6-7 10-7 10z"/></svg><span id="hfTicker">Be the next person to donate</span><button type="button" id="hfTickX" aria-label="Dismiss">×</button></div>'
      + '<div class="hfTip"><h3>Tip HopeForUs</h3><p>HopeForUs has a 0% platform fee for organizers. We keep running thanks to donors who leave an optional tip.</p><div class="hfTipRow"><span id="hfTipLab">0%</span></div><input id="hfTip" type="range" min="0" max="25" step="0.5" value="0"><button type="button" id="hfCustomTip">Enter custom tip</button><div id="hfCustomTipBox"><input id="hfTipCustom" inputmode="decimal" placeholder="Custom tip in USD"></div></div>'
      + '<div class="hfPayH">Payment method</div>'
      + '<div id="hfMethods">'
      + '<label class="hfOpt"><input type="radio" name="hfPay" value="card" checked><span class="hfCardIco"></span> Credit or debit</label>'
      + '<div id="hfFields">'
      + '<input id="hfEmail" type="email" placeholder="Email address" autocomplete="email">'
      + '<div class="split"><input id="hfFirst" placeholder="First name" autocomplete="given-name"><input id="hfLast" placeholder="Last name" autocomplete="family-name"></div>'
      + '<label class="hfCheck"><input id="hfBill" type="checkbox"> Use as billing name</label>'
      + '<input id="hfPhone" type="tel" placeholder="Phone (optional)" autocomplete="tel">'
      + '<p class="hfNote">Card number, expiry, and CVC open on the secure Stripe page when you tap Donate now. We never see the card.</p>'
      + '</div></div>'
      + '<p id="hfStripeErr"></p>'
      + '<button type="button" id="hfStripePay">Donate now</button>'
      + '<p class="hfSecure">Secure checkout · HopeForUs · Stripe</p>'
      + '</div></div>';
    document.body.appendChild(root);

    var chips = $("hfChips");
    PRESETS.forEach(function(n){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (n === 100 ? " on" : "");
      b.setAttribute("data-a", String(n));
      b.innerHTML = "$" + n.toLocaleString() + (n === 100 ? '<span class="sug">SUGGESTED</span>' : "");
      chips.appendChild(b);
    });
    chips.addEventListener("click", function(ev){
      var b = ev.target.closest(".chip");
      if (!b) return;
      setAmount(Number(b.getAttribute("data-a")), true);
    });
    $("hfAmt").addEventListener("input", function(){
      var v = donationAmount();
      document.querySelectorAll("#hfChips .chip").forEach(function(x){
        x.classList.toggle("on", Number(x.getAttribute("data-a")) === v);
      });
      refreshTotals();
    });
    var tip = $("hfTip");
    function paintTip(){
      var max = Number(tip.max) || 25;
      var p = (Number(tip.value) / max) * 100;
      tip.style.setProperty("--tip", p + "%");
      refreshTotals();
    }
    tip.addEventListener("input", paintTip);
    paintTip();
    $("hfCustomTip").onclick = function(){ $("hfCustomTipBox").classList.toggle("on"); $("hfTipCustom").focus(); };
    $("hfTipCustom").addEventListener("input", function(){
      var dollars = Number(this.value) || 0;
      var amt = donationAmount() || 1;
      var pct = Math.max(0, Math.min(25, (dollars / amt) * 100));
      tip.value = String(Math.round(pct * 2) / 2);
      paintTip();
    });
    $("hfStripePay").onclick = pay;
    function close(){ root.classList.remove("on"); document.body.style.overflow = ""; }
    $("hfBack").onclick = close;
    $("hfTickX").onclick = function(){ $("hfTick").style.display = "none"; };
    document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && root.classList.contains("on")) close(); });
  }
  function openSheet(){
    ensure();
    $("hfStripeCamp").textContent = campaignTitle();
    var pct = pagePct();
    $("hfRing").style.setProperty("--p", pct);
    $("hfRingTxt").textContent = pct + "%";
    var left = pageLeft();
    $("hfLeft").textContent = left || "Every gift helps this fundraiser.";
    $("hfTicker").textContent = donorLine();
    if (!$("hfAmt").value) setAmount(100, true);
    showErr("");
    refreshTotals();
    $("hfDonateRoot").classList.add("on");
    document.body.style.overflow = "hidden";
  }
  function bind(){
    var btn = $("donateBtn");
    if (!btn || btn.__stripeBound) return;
    btn.__stripeBound = true;
    btn.setAttribute("href", "javascript:void(0)");
    btn.removeAttribute("target");
    btn.addEventListener("click", function(ev){
      ev.preventDefault();
      ev.stopImmediatePropagation();
      openSheet();
    }, true);
  }
  function thanks(){
    try {
      var q = new URLSearchParams(location.search);
      if (q.get("donated") !== "1") return;
      ensure();
      var note = document.createElement("div");
      note.textContent = "Thank you. Your donation is processing.";
      note.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1a1a1a;color:#fff;padding:10px 16px;border-radius:999px;z-index:100001;font-weight:700;";
      document.body.appendChild(note);
      setTimeout(function(){ note.remove(); }, 2800);
      q.delete("donated"); q.delete("amount");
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
