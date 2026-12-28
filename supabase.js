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
    media.forEach(function(m){
      if(!m) return;
      if(m.type==='gift'){ var amt=Number(m.amount)||0; giftSum+=amt; var tm=giftTime(m); giftDonors.push({name:m.donor||m.name||'Anonymous', amount:amt, note:m.note||'', giftId:m.id||'', time:tm||'', at:tm?new Date(tm).toISOString():(m.created_at||'')}); }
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
