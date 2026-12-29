/* HopeForUs shared store. Publishable key is meant for the browser. */
(function(w){
  var URL='https://dmvldmffdwzgqnjfrrww.supabase.co';
  var KEY='sb_publishable_hSBxsefa3AzA7sLngR07Vw_ruW60q_h';
  function headers(extra){
    var h={'apikey':KEY,'Authorization':'Bearer '+KEY};
    if(extra) Object.keys(extra).forEach(function(k){ h[k]=extra[k]; });
    return h;
  }
  function codeFromMedia(media){
    if(!Array.isArray(media)) return '';
    for(var i=0;i<media.length;i++){
      var m=media[i];
      if(m && (m.type==='share' || m.kind==='share') && m.code) return String(m.code);
    }
    return '';
  }
  function withShare(media, code){
    var list=Array.isArray(media)?media.slice():[];
    if(!code) return list;
    var has=false;
    list.forEach(function(m){ if(m && (m.type==='share' || m.kind==='share')){ m.code=String(code); has=true; } });
    if(!has) list.push({type:'share', code:String(code)});
    return list;
  }
  function giftTime(m){
    if(!m) return 0;
    var t=m.at||m.created_at||m.time||'';
    if(typeof t==='number' && t>0) return t;
    if(t){ var p=Date.parse(t); if(p) return p; }
    var id=String(m.id||m.giftId||'');
    var dig=id.match(/(\d{9,13})$/);
    if(dig){ var n=Number(dig[1]); if(n>1e9 && n<1e13) return n<1e12?n*1000:n; }
    return 0;
  }
  function campFrom(r){
    if(!r) return null;
    var img=r.image_url||'';
    if(String(img).indexOf('data:')===0) img='';
    var media=Array.isArray(r.media)?r.media:[];
    if(!img){ for(var i=0;i<media.length;i++){ var m=media[i]; var u=(m&&(m.url||m.dataUrl))||''; if(String(u).indexOf('http')===0){ img=u; break; } } }
    var giftDonors=[], giftSum=0, orgAv='';
    media.forEach(function(m){
      if(!m) return;
      if(m.type==='gift'){
        var amt=Number(m.amount)||0; giftSum+=amt;
        var tm=giftTime(m);
        giftDonors.push({name:m.donor||m.name||'Anonymous', amount:amt, note:m.note||'', giftId:m.id||'', time:tm||'', at:tm?new Date(tm).toISOString():(m.created_at||'')});
      }
      if(m.type==='avatar' && (m.url||m.dataUrl)) orgAv=m.url||m.dataUrl;
    });
    giftDonors.sort(function(a,b){ return (Number(b.time)||Date.parse(b.at||'')||0)-(Number(a.time)||Date.parse(a.at||'')||0); });
    media=media.filter(function(m){ return m && m.type!=='share' && m.kind!=='share' && m.type!=='gift' && m.type!=='avatar'; });
    var raised=Math.max(Number(r.raised)||0, giftSum);
    var donations=Math.max(Number(r.donations)||0, giftDonors.length);
    return {
      id:r.id, title:r.title||'', story:r.story||'',
      ownerEmail:r.owner_email||'', organizerEmail:r.owner_email||'', organizer:r.organizer||'',
      goal:Number(r.goal)||0, raised:raised, donations:donations,
      image:img, image_url:img, media:media, donors:giftDonors,
      organizerAvatar:orgAv, ownerAvatar:orgAv,
      status:r.status||'pending', donationLink:r.donation_link||'',
      code:codeFromMedia(r.media)||'', createdAt:r.created_at||''
    };
  }
  function update(id, patch){
    return fetch(URL+'/rest/v1/campaigns?id=eq.'+encodeURIComponent(id),{
      method:'PATCH', headers:headers({'Content-Type':'application/json','Prefer':'return=minimal'}),
      body:JSON.stringify(patch)
    }).then(function(r){ return r.text().then(function(t){ if(!r.ok) throw new Error(t||'update failed'); return t; }); });
  }
  function list(){
    return fetch(URL+'/rest/v1/campaigns?select=*&order=created_at.desc',{headers:headers()}).then(function(r){
      return r.json().then(function(data){ if(!r.ok) throw new Error((data&&data.message)||'list failed'); return (data||[]).map(campFrom); });
    });
  }
  function one(id){
    return fetch(URL+'/rest/v1/campaigns?id=eq.'+encodeURIComponent(id)+'&select=*',{headers:headers()}).then(function(r){
      return r.json().then(function(data){
        if(!r.ok) throw new Error((data&&data.message)||'load failed');
        var row=data&&data[0];
        if(!row) return null;
        return fetch(URL+'/rest/v1/gifts?campaign_id=eq.'+encodeURIComponent(row.id)+'&select=id,donor,amount,note,created_at&order=created_at.desc',{headers:headers()}).then(function(gr){
          return gr.json().then(function(gifts){
            if(!gr.ok||!Array.isArray(gifts)||!gifts.length) return campFrom(row);
            var media=Array.isArray(row.media)?row.media.slice():[];
            var byId={};
            media.forEach(function(m,i){ if(m&&m.type==='gift'&&m.id) byId[m.id]=i; });
            gifts.forEach(function(g){
              if(!g||!g.id) return;
              var entry={type:'gift',donor:g.donor||'Anonymous',amount:Number(g.amount)||0,id:g.id,note:g.note||'',at:g.created_at||'',created_at:g.created_at||''};
              if(byId[g.id]!=null) media[byId[g.id]]=Object.assign({}, media[byId[g.id]], entry);
              else media.unshift(entry);
            });
            row.media=media;
            return campFrom(row);
          });
        }).catch(function(){ return campFrom(row); });
      });
    });
  }
  function loadDonors(id){
    return fetch(URL+'/rest/v1/gifts?campaign_id=eq.'+encodeURIComponent(id)+'&select=id,donor,amount,note,created_at&order=created_at.desc',{headers:headers()}).then(function(r){
      return r.json().then(function(data){
        if(r.ok && Array.isArray(data) && data.length){
          return data.map(function(g){ return {name:g.donor||'Anonymous', amount:Number(g.amount)||0, note:g.note||'', giftId:g.id||'', at:g.created_at||'', created_at:g.created_at||'', time:g.created_at?Date.parse(g.created_at):0}; });
        }
        return [];
      });
    }).catch(function(){ return []; });
  }
  function listGifts(){
    return fetch(URL+'/rest/v1/gifts?select=*&order=created_at.desc',{headers:headers()}).then(function(r){
      return r.json().then(function(data){ return Array.isArray(data)?data.map(function(g){ return {id:g.id,campaignId:g.campaign_id,title:g.title||'',ownerEmail:g.owner_email||'',donor:g.donor||'Anonymous',amount:Number(g.amount)||0,note:g.note||'',at:g.created_at?Date.parse(g.created_at):Date.now()}; }):[]; });
    }).catch(function(){ return []; });
  }
  function rowFrom(c){
    return {
      id:c.id, title:c.title||'', story:c.story||'',
      owner_email:c.ownerEmail||c.organizerEmail||'', organizer:c.organizer||'',
      goal:Number(c.goal)||0, raised:Number(c.raised)||0, donations:Number(c.donations)||0,
      image_url:c.image_url||c.image||'', media:withShare(Array.isArray(c.media)?c.media:[], c.code||''),
      status:c.status||'pending', donation_link:c.donationLink||c.donation_link||'',
      created_at:c.createdAt||c.created_at||new Date().toISOString()
    };
  }
  function save(c){
    var row=rowFrom(c);
    return fetch(URL+'/rest/v1/campaigns?on_conflict=id',{ method:'POST', headers:headers({'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=representation'}), body:JSON.stringify(row) }).then(function(r){
      return r.text().then(function(t){ if(!r.ok) throw new Error(t||'save failed'); try{ return JSON.parse(t); }catch(e){ return t; } });
    });
  }
  function findOwner(email){
    email=String(email||'').toLowerCase().trim();
    if(!email) return Promise.resolve(null);
    return fetch(URL+'/rest/v1/campaigns?owner_email=eq.'+encodeURIComponent(email)+'&status=neq.deleted&select=id,organizer,owner_email&limit=1',{headers:headers()}).then(function(r){
      return r.json().then(function(data){ if(!r.ok || !data || !data[0]) return null; return {email:email, name:data[0].organizer||email.split('@')[0]}; });
    }).catch(function(){ return null; });
  }
  function remove(id){
    return update(id, {status:'deleted'});
  }
  w.HFDB={
    URL:URL, KEY:KEY, headers:headers, campFrom:campFrom, one:one, list:list, loadDonors:loadDonors,
    listGifts:listGifts, save:save, update:update, findOwner:findOwner, remove:remove, withShare:withShare
  };
})(window);
