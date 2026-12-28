/* HopeForUs shared store - loader restores last known-good build then applies newest-first donor sort */
(function(){
  var s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/gh/Sadiq200322/hopeforus-campaigns@25e0ee107e838401833a7dbe7dc1632af9fffec2/supabase.js';
  s.onload=function(){
    try{
      if(!window.HFDB||!HFDB.loadDonors) return;
      var _one=HFDB.one.bind(HFDB);
      HFDB.one=function(id){
        return _one(id).then(function(c){
          if(!c||!Array.isArray(c.donors)) return c;
          c.donors=c.donors.slice().sort(function(a,b){
            function ts(x){if(!x)return 0;if(typeof x.time==='number'&&x.time)return x.time;var p=Date.parse(x.at||x.created_at||'')||0;if(p)return p;var id=String(x.giftId||x.id||'');var d=id.match(/(\d{9,13})$/);if(d){var n=Number(d[1]);if(n>1e9&&n<1e13)return n<1e12?n*1000:n;}return 0;}
            return ts(b)-ts(a);
          });
          return c;
        });
      };
      var _ld=HFDB.loadDonors.bind(HFDB);
      HFDB.loadDonors=function(id){
        return fetch('https://dmvldmffdwzgqnjfrrww.supabase.co/rest/v1/gifts?campaign_id=eq.'+encodeURIComponent(id)+'&select=id,donor,amount,note,created_at&order=created_at.desc',{headers:{apikey:'sb_publishable_hSBxsefa3AzA7sLngR07Vw_ruW60q_h',Authorization:'Bearer sb_publishable_hSBxsefa3AzA7sLngR07Vw_ruW60q_h'}}).then(function(r){return r.json().then(function(data){
          if(r.ok&&Array.isArray(data)&&data.length){
            return data.map(function(g){return{name:g.donor||'Anonymous',amount:Number(g.amount)||0,note:g.note||'',giftId:g.id||'',at:g.created_at||'',created_at:g.created_at||'',time:g.created_at?Date.parse(g.created_at):0};});
          }
          return _ld(id);
        });}).catch(function(){return _ld(id);});
      };
    }catch(e){}
  };
  document.head.appendChild(s);
})();
