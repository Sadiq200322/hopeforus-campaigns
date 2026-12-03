(function() {
  var KOFI_USER = 'hope1forus';
  var SUPABASE_URL = 'https://dmvldmffdwzgqnjfrrww.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_hSBxsefa3AzA7sLngR07Vw_ruW60q_h';

  function getCampaignId() {
    try {
      var params = new URLSearchParams(location.search);
      var id = (params.get('id') || params.get('c') || '').trim();
      var path = location.pathname.replace(/^\//,'').split('/')[0];
      if (!id && path && path.length > 3 && path.indexOf('.') < 0) id = path;
      return id || '';
    } catch(e) { return ''; }
  }

  function getCampaignTitle() {
    var h1 = document.querySelector('h1');
    if (h1 && h1.textContent) return h1.textContent.trim();
    return (document.title || '').replace(/\s*[\u2013\-]\s*HopeForUs$/i, '').trim() || 'Campaign';
  }

  function recordIntent() {
    var campaignId = getCampaignId();
    if (!campaignId) return;
    fetch(SUPABASE_URL + '/rest/v1/donation_intents', {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        id: 'int_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        campaign_id: campaignId,
        campaign_title: getCampaignTitle(),
        created_at: new Date().toISOString()
      })
    }).catch(function(){});
  }

  function killOurs() {
    var ours = document.getElementById('donateBtn');
    if (ours) ours.remove();
  }

  var style = document.getElementById('kofiPos');
  if (!style) {
    style = document.createElement('style');
    style.id = 'kofiPos';
    document.head.appendChild(style);
  }

  function place() {
    killOurs();
    var card = document.querySelector('.side .card') || document.querySelector('.card');
    var bottom = 16, left = 16;
    if (card) {
      var r = card.getBoundingClientRect();
      if (r.width > 0) {
        left = Math.max(8, Math.round(r.left + 8));
        bottom = Math.max(8, Math.round(window.innerHeight - r.bottom - 18));
      }
    }
    window.__kofiAnchor = { left: left, bottom: bottom };
    style.textContent =
      '.floatingchat-container-wrap{display:block!important;visibility:visible!important;opacity:1!important;height:46px!important;width:168px!important;max-width:168px!important;position:fixed!important;z-index:90!important;overflow:hidden!important;background:transparent!important;border:0!important;outline:0!important;box-shadow:none!important;left:' + left + 'px!important;bottom:' + bottom + 'px!important;right:auto!important;top:auto!important;}' +
      '.floatingchat-container{display:block!important;visibility:visible!important;opacity:1!important;position:absolute!important;top:0!important;left:0!important;right:0!important;bottom:0!important;width:168px!important;height:46px!important;border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important;}' +
      '.floatingchat-container-wrap-mobi,.floatingchat-container-mobi{display:none!important;}';
    fitPopup();
  }

  function fitPopup() {
    var pop = document.querySelector('.floating-chat-kofi-popup-iframe');
    if (!pop) return;
    var anchor = window.__kofiAnchor || { bottom: 16 };
    var cs = getComputedStyle(pop);
    var open = parseFloat(cs.opacity) > 0.4 && pop.getBoundingClientRect().height > 40;
    if (!open) {
      if (pop.dataset.fit) {
        ['position','left','right','width','bottom','top','height','max-height','z-index','transform','opacity'].forEach(function(p){ pop.style.removeProperty(p); });
        delete pop.dataset.fit;
      }
      return;
    }
    var h = Math.max(280, Math.min(520, window.innerHeight - 150));
    pop.dataset.fit = '1';
    pop.style.setProperty('position', 'fixed', 'important');
    pop.style.setProperty('left', '10px', 'important');
    pop.style.setProperty('right', '10px', 'important');
    pop.style.setProperty('width', 'auto', 'important');
    pop.style.setProperty('bottom', (anchor.bottom + 58) + 'px', 'important');
    pop.style.setProperty('top', 'auto', 'important');
    pop.style.setProperty('height', h + 'px', 'important');
    pop.style.setProperty('max-height', h + 'px', 'important');
    pop.style.setProperty('z-index', '100001', 'important');
    pop.style.setProperty('transform', 'none', 'important');
    pop.style.setProperty('opacity', '1', 'important');
  }

  function reveal() {
    var frames = document.querySelectorAll('iframe.floatingchat-container');
    for (var i = 0; i < frames.length; i++) {
      var doc;
      try { doc = frames[i].contentDocument; } catch (e) { continue; }
      if (!doc) continue;
      var btn = doc.querySelector('.floatingchat-donate-button');
      if (!btn) continue;
      btn.classList.remove('hiddenUntilReady');
      btn.style.display = 'flex';
      if (!btn.dataset.logged) {
        btn.dataset.logged = '1';
        btn.addEventListener('click', recordIntent);
      }
    }
  }

  function draw() {
    if (window.__kofiDrawn || !window.kofiWidgetOverlay) return;
    window.kofiWidgetOverlay.draw(KOFI_USER, {
      type: 'floating-chat',
      'floating-chat.donateButton.text': 'Donate',
      'floating-chat.donateButton.background-color': '#7C3AED',
      'floating-chat.donateButton.text-color': '#ffffff'
    });
    window.__kofiDrawn = true;
    place();
    reveal();
  }

  function boot() {
    place();
    if (window.kofiWidgetOverlay) { draw(); return; }
    var s = document.createElement('script');
    s.src = 'https://storage.ko-fi.com/cdn/scripts/overlay-widget.js';
    s.async = true;
    s.onload = draw;
    document.head.appendChild(s);
  }

  boot();
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, { passive: true });
  setInterval(function() { place(); if (window.kofiWidgetOverlay) draw(); reveal(); fitPopup(); }, 250);
})();
