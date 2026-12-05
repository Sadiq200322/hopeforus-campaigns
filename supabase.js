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
  function campFrom(r){
    if(!r) return null;
    var img=r.image_url||'';
    if(String(img).indexOf('data:')===0) img='';
    var media=Array.isArray(r.media)?r.media:[];
    if(!img){ for(var i=0;i<media.length;i++){ var m=media[i]; var u=(m&&(m.url||m.dataUrl))||''; if(String(u).indexOf('http')===0){ img=u; break; } } }
    var giftDonors=[], giftSum=0, orgAv='';
    media.forEach(function(m){
      if(!m) return;
      if(m.type==='gift'){ var amt=Number(m.amount)||0; giftSum+=amt; giftDonors.push({name:m.donor||m.name||'Anonymous', amount:amt, note:m.note||'', giftId:m.id||'', time:''}); }
      if(m.type==='avatar' && (m.url||m.dataUrl)) orgAv=m.url||m.dataUrl;
    });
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
  function blobFrom(dataUrl){
    var parts=String(dataUrl).split(','); var mime=(parts[0].match(/:(.*?);/)||[])[1]||'application/octet-stream';
    var bin=atob(parts[1]||''); var arr=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    return new Blob([arr],{type:mime});
  }
  function upload(dataUrl, name){
    if(!dataUrl) return Promise.resolve('');
    if(String(dataUrl).indexOf('http')===0) return Promise.resolve(dataUrl);
    if(String(dataUrl).indexOf('data:')!==0) return Promise.resolve('');
    var blob=blobFrom(dataUrl); var path=name||('m_'+Date.now().toString(36));
    return fetch(URL+'/storage/v1/object/campaign-media/'+path,{ method:'POST', headers:headers({'Content-Type':blob.type,'x-upsert':'true'}), body:blob }).then(function(r){
      if(!r.ok) return r.text().then(function(t){ throw new Error(t||'upload failed'); });
      return URL+'/storage/v1/object/public/campaign-media/'+path;
    });
  }
  function save(c){
    var row=rowFrom(c);
    return fetch(URL+'/rest/v1/campaigns?on_conflict=id',{ method:'POST', headers:headers({'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=representation'}), body:JSON.stringify(row) }).then(function(r){
      return r.text().then(function(t){ if(!r.ok) throw new Error(t||'save failed'); try{ return JSON.parse(t); }catch(e){ return t; } });
    });
  }
  function update(id, patch){
    return fetch(URL+'/rest/v1/campaigns?id=eq.'+encodeURIComponent(id),{ method:'PATCH', headers:headers({'Content-Type':'application/json','Prefer':'return=minimal'}), body:JSON.stringify(patch) }).then(function(r){
      return r.text().then(function(t){ if(!r.ok) throw new Error(t||'update failed'); return t; });
    });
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
        return fetch(URL+'/rest/v1/gifts?campaign_id=eq.'+encodeURIComponent(row.id)+'&select=id,donor,amount,note',{headers:headers()}).then(function(gr){
          return gr.json().then(function(gifts){
            if(!gr.ok||!Array.isArray(gifts)||!gifts.length) return campFrom(row);
            var media=Array.isArray(row.media)?row.media.slice():[];
            var have={};
            media.forEach(function(m){ if(m&&m.type==='gift'&&m.id) have[m.id]=1; });
            var missing=gifts.filter(function(g){ return g&&g.id&&!have[g.id]; });
            if(!missing.length) return campFrom(row);
            missing.forEach(function(g){
              media.unshift({type:'gift',donor:g.donor||'Anonymous',amount:Number(g.amount)||0,id:g.id,note:g.note||''});
            });
            var extra=missing.reduce(function(s,g){ return s+(Number(g.amount)||0); },0);
            row.media=media;
            row.raised=(Number(row.raised)||0)+extra;
            row.donations=(Number(row.donations)||0)+missing.length;
            return update(row.id,{media:media,raised:row.raised,donations:row.donations}).catch(function(){}).then(function(){ return campFrom(row); });
          });
        }).catch(function(){ return campFrom(row); });
      });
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
    return update(id, {status:'deleted'}).catch(function(){
      return fetch(URL+'/rest/v1/campaigns?id=eq.'+encodeURIComponent(id),{ method:'DELETE', headers:headers({'Prefer':'return=minimal'}) });
    });
  }
  function publishDonors(id, donors){
    var list=(donors||[]).slice(0,40).map(function(d){ return {name:d.name||d.donor||'Anonymous', amount:Number(d.amount)||0, note:d.note||'', giftId:d.giftId||d.id||'', time:d.time||''}; });
    return fetch(URL+'/storage/v1/object/campaign-media/donors/'+encodeURIComponent(id)+'.json',{ method:'POST', headers:headers({'Content-Type':'application/json','x-upsert':'true'}), body:JSON.stringify(list) });
  }
  function loadDonors(id){
    return fetch(URL+'/storage/v1/object/public/campaign-media/donors/'+encodeURIComponent(id)+'.json?t='+Date.now(),{cache:'no-store'}).then(function(r){
      if(!r.ok) return [];
      return r.json().then(function(data){ return Array.isArray(data)?data:[]; }).catch(function(){ return []; });
    }).catch(function(){ return []; });
  }
  function upsertProfile(p){
    if(!p||!p.email) return Promise.reject(new Error('email required'));
    var row={ email:String(p.email).toLowerCase().trim(), name:p.name||'', whatsapp:p.whatsapp||'', avatar_url:p.avatar_url||p.avatar||'', is_admin:!!(p.is_admin||p.isAdmin), updated_at:new Date().toISOString() };
    if(p.created_at) row.created_at=p.created_at;
    return fetch(URL+'/rest/v1/profiles?on_conflict=email',{ method:'POST', headers:headers({'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=representation'}), body:JSON.stringify(row) }).then(function(r){
      return r.text().then(function(t){ if(!r.ok) throw new Error(t||'profile save failed'); try{ return JSON.parse(t); }catch(e){ return row; } });
    });
  }
  function listProfiles(){
    return fetch(URL+'/rest/v1/profiles?select=*&order=created_at.desc',{headers:headers()}).then(function(r){
      return r.json().then(function(data){
        if(!r.ok) throw new Error((data&&data.message)||'list profiles failed');
        return (data||[]).map(function(x){ return { email:x.email, name:x.name||'', whatsapp:x.whatsapp||'', avatar:x.avatar_url||'', avatar_url:x.avatar_url||'', isAdmin:!!x.is_admin, verified:true, created:x.created_at?Date.parse(x.created_at):0, id:'p_'+String(x.email||'').replace(/[^a-z0-9]/gi,'_') }; });
      });
    });
  }
  function getProfile(email){
    email=String(email||'').toLowerCase().trim();
    if(!email) return Promise.resolve(null);
    return fetch(URL+'/rest/v1/profiles?email=eq.'+encodeURIComponent(email)+'&select=*&limit=1',{headers:headers()}).then(function(r){
      return r.json().then(function(data){
        if(!r.ok||!data||!data[0]) return null;
        var x=data[0];
        return { email:x.email, name:x.name||'', whatsapp:x.whatsapp||'', avatar:x.avatar_url||'', avatar_url:x.avatar_url||'', isAdmin:!!x.is_admin, verified:true, created:x.created_at?Date.parse(x.created_at):0 };
      });
    }).catch(function(){ return null; });
  }
  function deleteProfile(email){
    email=String(email||'').toLowerCase().trim();
    if(!email) return Promise.reject(new Error('email required'));
    return fetch(URL+'/rest/v1/profiles?email=eq.'+encodeURIComponent(email),{ method:'DELETE', headers:headers({'Prefer':'return=minimal'}) }).then(function(r){
      return r.text().then(function(t){ if(!r.ok) throw new Error(t||'delete failed'); return true; });
    });
  }
  function authSignup(email, password, name){
    email=String(email||'').toLowerCase().trim();
    return fetch(URL+'/auth/v1/signup',{ method:'POST', headers:headers({'Content-Type':'application/json'}), body:JSON.stringify({email:email, password:password, data:{name:name||''}}) }).then(function(r){
      return r.json().then(function(data){ if(!r.ok) throw new Error((data&&(data.error_description||data.msg||data.message))||'signup failed'); return data; });
    });
  }
  function authLogin(email, password){
    email=String(email||'').toLowerCase().trim();
    return fetch(URL+'/auth/v1/token?grant_type=password',{ method:'POST', headers:headers({'Content-Type':'application/json'}), body:JSON.stringify({email:email, password:password}) }).then(function(r){
      return r.json().then(function(data){ if(!r.ok) throw new Error((data&&(data.error_description||data.msg||data.message))||'login failed'); return data; });
    });
  }
  function putJson(path, data){
    return fetch(URL+'/storage/v1/object/campaign-media/'+path,{ method:'POST', headers:headers({'Content-Type':'application/json','x-upsert':'true'}), body:JSON.stringify(data) }).then(function(r){
      return r.text().then(function(txt){ if(!r.ok) throw new Error(txt||'storage write failed'); return data; });
    });
  }
  function getJson(path){
    return fetch(URL+'/storage/v1/object/public/campaign-media/'+path+'?t='+Date.now(),{cache:'no-store'}).then(function(r){
      if(!r.ok) return null;
      return r.json().catch(function(){ return null; });
    }).catch(function(){ return null; });
  }
  function listGifts(){
    return fetch(URL+'/rest/v1/gifts?select=*&order=created_at.desc',{headers:headers()}).then(function(r){
      return r.json().then(function(data){ return Array.isArray(data)?data.map(function(g){ return {id:g.id,campaignId:g.campaign_id,title:g.title||'',ownerEmail:g.owner_email||'',donor:g.donor||'Anonymous',amount:Number(g.amount)||0,note:g.note||'',at:g.created_at?Date.parse(g.created_at):Date.now()}; }):[]; });
    }).catch(function(){ return []; });
  }
  function addGift(payload){
    var row={ id:payload.id||('g_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)), campaign_id:payload.campaignId||payload.campaign_id||'', title:payload.title||'', owner_email:String(payload.ownerEmail||payload.owner_email||'').toLowerCase(), donor:payload.donor||payload.name||'Anonymous', amount:Number(payload.amount)||0, note:payload.note||'' };
    return fetch(URL+'/rest/v1/gifts',{ method:'POST', headers:headers({'Content-Type':'application/json','Prefer':'return=representation'}), body:JSON.stringify(row) }).then(function(r){
      return r.json().then(function(data){
        if(!r.ok) throw new Error((data&&data.message)||'gift save failed');
        var saved=Array.isArray(data)?data[0]:data;
        if(!saved||!saved.campaign_id) return saved;
        // Also update campaign raised + media gift entry so public page sees it immediately
        return fetch(URL+'/rest/v1/campaigns?id=eq.'+encodeURIComponent(saved.campaign_id)+'&select=media,raised,donations',{headers:headers()}).then(function(r2){
          return r2.json().then(function(data2){
            if(!r2.ok||!data2||!data2[0]) return saved;
            var rec=data2[0];
            var media=Array.isArray(rec.media)?rec.media.slice():[];
            media=media.filter(function(m){ return !(m&&m.type==='gift'&&m.id===saved.id); });
            media.unshift({type:'gift',donor:saved.donor,amount:saved.amount,id:saved.id,note:saved.note||''});
            var raised=(Number(rec.raised)||0)+Number(saved.amount||0);
            var donations=(Number(rec.donations)||0)+1;
            return update(saved.campaign_id,{media:media,raised:raised,donations:donations}).then(function(){ return saved; });
          });
        }).catch(function(){ return saved; });
      });
    });
  }
  function listWithdrawals(){
    return fetch(URL+'/rest/v1/withdrawals?select=*&order=created_at.desc',{headers:headers()}).then(function(r){
      return r.json().then(function(data){ return Array.isArray(data)?data.map(function(w){ return {id:w.id,email:w.email||'',amount:Number(w.amount)||0,method:w.method||'',address:w.address||'',receiverName:w.receiver_name||'',status:w.status||'pending',reason:w.reason||'',at:w.created_at?Date.parse(w.created_at):Date.now()}; }):[]; });
    }).catch(function(){ return []; });
  }
  function saveWithdrawals(list){ return putJson('withdrawals/all.json', Array.isArray(list)?list:[]); }
  function requestWithdrawal(payload){
    var row={ id:payload.id||('w_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)), email:String(payload.email||'').toLowerCase().trim(), amount:Number(payload.amount)||0, method:payload.method||'usdt', address:payload.address||payload.details||'', receiver_name:payload.receiverName||payload.receiver||'', status:payload.status||'pending' };
    return fetch(URL+'/rest/v1/withdrawals',{ method:'POST', headers:headers({'Content-Type':'application/json','Prefer':'return=representation'}), body:JSON.stringify(row) }).then(function(r){
      return r.json().then(function(data){ if(!r.ok) throw new Error((data&&data.message)||'withdrawal save failed'); return Array.isArray(data)?data[0]:data; });
    });
  }
  function processWithdrawal(id, status, reason){
    status=String(status||'approved').toLowerCase();
    if(status==='completed') status='paid';
    var patch={status:status, reason:String(reason||'').trim(), processed_at:new Date().toISOString()};
    if(status==='rejected'){
      return fetch(URL+'/rest/v1/withdrawals?id=eq.'+encodeURIComponent(id),{ method:'DELETE', headers:headers({'Prefer':'return=minimal'}) }).then(function(r){ if(!r.ok) throw new Error('delete failed'); return {id:id,status:'rejected'}; });
    }
    return fetch(URL+'/rest/v1/withdrawals?id=eq.'+encodeURIComponent(id),{ method:'PATCH', headers:headers({'Content-Type':'application/json','Prefer':'return=representation'}), body:JSON.stringify(patch) }).then(function(r){
      return r.json().then(function(data){ if(!r.ok) throw new Error((data&&data.message)||'update failed'); return Array.isArray(data)?data[0]:data; });
    });
  }
  w.HFDB={url:URL, save:save, update:update, remove:remove, list:list, one:one, upload:upload, campFrom:campFrom, rowFrom:rowFrom, findOwner:findOwner, publishDonors:publishDonors, loadDonors:loadDonors, upsertProfile:upsertProfile, listProfiles:listProfiles, getProfile:getProfile, deleteProfile:deleteProfile, authSignup:authSignup, authLogin:authLogin, listGifts:listGifts, addGift:addGift, listWithdrawals:listWithdrawals, requestWithdrawal:requestWithdrawal, processWithdrawal:processWithdrawal, saveWithdrawals:saveWithdrawals};
})(window);
