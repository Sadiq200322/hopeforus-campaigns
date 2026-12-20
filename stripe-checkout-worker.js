const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Stripe-Signature'};
function json(d,s=200){return new Response(JSON.stringify(d),{status:s,headers:{'Content-Type':'application/json',...cors}})}
async function stripeForm(secret,path,params){
  const body=new URLSearchParams();
  for(const [k,v] of Object.entries(params)){if(v!=null)body.append(k,String(v))}
  const res=await fetch('https://api.stripe.com/v1'+path,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/x-www-form-urlencoded'},body});
  const data=await res.json();
  if(!res.ok)throw new Error((data.error&&data.error.message)||'Stripe error');
  return data;
}
async function createCheckout(env,p){
  const secret=env.STRIPE_SECRET_KEY;if(!secret)throw new Error('STRIPE_SECRET_KEY not configured');
  const amount=Number(p.amount);if(!amount||amount<1)throw new Error('Invalid amount');if(amount>3000)throw new Error('Amount exceeds maximum');
  const email=String(p.email||'').trim();if(!email)throw new Error('Email required');
  const name=String(p.name||'Anonymous').trim()||'Anonymous';
  const phone=String(p.phone||'').trim();
  const campaignId=String(p.campaign_id||'').trim();
  const campaignTitle=String(p.campaign_title||'HopeForUs').trim();
  const cents=Math.round(amount*100);
  const params={
    mode:'payment',
    success_url:p.success_url||'https://hopeforus.help/?donated=1',
    cancel_url:p.cancel_url||'https://hopeforus.help/',
    customer_email:email,
    client_reference_id:campaignId||undefined,
    'line_items[0][price_data][currency]':(p.currency||'usd').toLowerCase(),
    'line_items[0][price_data][product_data][name]':'Donation – '+campaignTitle.slice(0,80),
    'line_items[0][price_data][unit_amount]':String(cents),
    'line_items[0][quantity]':'1',
    'metadata[campaign_id]':campaignId,
    'metadata[campaign_title]':campaignTitle.slice(0,400),
    'metadata[donor_name]':name.slice(0,200),
    'metadata[donor_email]':email.slice(0,200),
    'metadata[donor_phone]':phone.slice(0,40),
    'payment_intent_data[metadata][campaign_id]':campaignId,
    'payment_intent_data[metadata][donor_name]':name.slice(0,200),
    'payment_intent_data[metadata][donor_email]':email.slice(0,200)
  };
  const session=await stripeForm(secret,'/checkout/sessions',params);
  return {url:session.url,id:session.id};
}
async function sb(env,path,opt={}){
  const url=(env.SUPABASE_URL||'').replace(/\/$/,'')+path;
  const key=env.SUPABASE_SERVICE_KEY||env.SUPABASE_KEY;
  const res=await fetch(url,{method:opt.method||'GET',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:opt.prefer||'return=representation'},body:opt.body});
  const text=await res.text();let data=null;try{data=text?JSON.parse(text):null}catch(_){data=text}
  return {ok:res.ok,data};
}
async function applyDonation(env,meta,amountDollars){
  const campaignId=(meta.campaign_id||'').trim();
  const donor=(meta.donor_name||'Anonymous').trim()||'Anonymous';
  const email=(meta.donor_email||'').trim();
  const phone=(meta.donor_phone||'').trim();
  const note=email?('email:'+email+(phone?' phone:'+phone:'')):(phone||'');
  if(!campaignId||!(amountDollars>0))return {skipped:true};
  const gift={id:'g_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),campaign_id:campaignId,donor,amount:amountDollars,note,title:meta.campaign_title||''};
  await sb(env,'/rest/v1/gifts',{method:'POST',prefer:'return=minimal',body:JSON.stringify(gift)});
  const q='/rest/v1/campaigns?or=(id.eq.'+encodeURIComponent(campaignId)+',code.eq.'+encodeURIComponent(campaignId)+')&select=id,raised,donations,media&limit=1';
  const found=await sb(env,q);
  const row=Array.isArray(found.data)&&found.data[0];
  if(row&&row.id){
    const raised=(Number(row.raised)||0)+amountDollars;
    const donations=(Number(row.donations)||0)+1;
    let media=row.media;if(typeof media==='string'){try{media=JSON.parse(media)}catch(_){media=[]}}
    if(!Array.isArray(media))media=[];
    media.unshift({type:'gift',donor,amount:amountDollars,note,at:new Date().toISOString()});
    await sb(env,'/rest/v1/campaigns?id=eq.'+encodeURIComponent(row.id),{method:'PATCH',prefer:'return=minimal',body:JSON.stringify({raised,donations,media})});
  }
  return {ok:true};
}
async function handleWebhook(request,env){
  const whsec=env.STRIPE_WEBHOOK_SECRET;
  const raw=await request.text();
  const sig=request.headers.get('Stripe-Signature')||'';
  if(whsec&&!sig)return json({error:'missing signature'},400);
  let event;try{event=JSON.parse(raw)}catch(_){return json({error:'invalid json'},400)}
  if(event.type==='checkout.session.completed'){
    const session=event.data&&event.data.object;
    if(session){
      const amount=(Number(session.amount_total)||0)/100;
      const meta=session.metadata||{};
      if(!meta.campaign_id&&session.client_reference_id)meta.campaign_id=session.client_reference_id;
      if(!meta.donor_email&&session.customer_email)meta.donor_email=session.customer_email;
      await applyDonation(env,meta,amount);
    }
  }
  return json({received:true});
}
export default {
  async fetch(request,env){
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
    const url=new URL(request.url);
    const path=url.pathname.replace(/\/$/,'')||'/';
    if(path==='/health'||path==='/')return json({ok:true,service:'hopeforus-stripe',hasSecret:Boolean(env.STRIPE_SECRET_KEY)});
    if(path==='/create-checkout'&&request.method==='POST'){
      try{return json(await createCheckout(env,await request.json()))}
      catch(e){return json({error:e.message||'failed'},400)}
    }
    if(path==='/webhook'&&request.method==='POST')return handleWebhook(request,env);
    return json({error:'not found'},404);
  }
};
