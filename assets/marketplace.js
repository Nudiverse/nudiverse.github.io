/* Same-origin service marketplace. Prices and commissions are calculated by the server. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=pence=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(pence/100);
  const date=value=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/London'}).format(new Date(value));
  let config=null, session=null, catalogueRequest=0;
  const message=(selector,value)=>{const el=$(selector);if(el)el.textContent=value;};
  const show=(selector,visible)=>{const el=$(selector);if(el)el.hidden=!visible;};
  function fields(form){const data={};for(const [key,value] of new FormData(form))data[key]=value;for(const el of form.querySelectorAll('input[type=checkbox]'))data[el.name]=el.checked;return data;}
  async function api(path,data){
    const headers={Accept:'application/json'};if(data){headers['Content-Type']='application/json';if(session)headers['X-CSRF-Token']=session.csrf;}
    const response=await fetch(new URL('api/'+path,location.origin+'/'),{method:data?'POST':'GET',headers,credentials:'same-origin',body:data?JSON.stringify(data):undefined,cache:'no-store'});
    let result;try{result=await response.json();}catch{throw new Error('The marketplace service is unavailable. Please try again later.');}
    if(!response.ok)throw new Error(result.error||'The request could not be completed.');return result;
  }
  function redirect(url){
    const parsed=new URL(url);
    if(parsed.protocol!=='https:'||!['checkout.stripe.com','connect.stripe.com','dashboard.stripe.com'].includes(parsed.hostname))throw new Error('The payment destination could not be verified.');
    const event=new CustomEvent('nudiverse:marketplace-redirect',{cancelable:true,detail:{url}});
    if(document.dispatchEvent(event))location.href=url;
  }
  function bind(id,status,handler){const form=$('#'+id);if(!form)return;form.addEventListener('submit',async event=>{event.preventDefault();if(!form.reportValidity())return;const data=fields(form),controls=form.querySelector('[data-market-controls]');if(controls?.disabled)return;controls.disabled=true;message(status,'Working…');try{await handler(data,form);}catch(error){message(status,error.message);}finally{controls.disabled=false;}});}
  function enable(){
    $$('[data-market-controls]').forEach(el=>{
      const login=el.closest('#market-login');const filter=el.classList.contains('market-filters');
      el.disabled=filter?false:login?!config.authEnabled:!session;
      for(const control of el.querySelectorAll('input,select,textarea,button'))control.disabled=el.disabled;
    });
    $$('[data-market-button]').forEach(el=>el.disabled=!session);
    $$('[data-market-auth-required]').forEach(el=>el.hidden=!!session);
    $$('[data-commission-rate]').forEach(el=>el.textContent=(config.commissionBps/100)+'%');
    $$('[data-operator-details]').forEach(el=>el.textContent=[config.operator,config.operatorAddress].filter(Boolean).join(', ')||'Marketplace activation pending');
    $$('[data-market-runtime]').forEach(el=>el.textContent=config.paymentsEnabled?'':config.authEnabled?'Provider applications are open. Paid appointments are not available yet.':'Marketplace accounts and bookings are being prepared. Use the contact form to ask about joining as a provider.');
  }
  function empty(text,link='provider.html',label='Become a provider ↗'){return '<div class="empty"><h3>'+esc(text)+'</h3><p>Only reviewed, published services appear in this collection.</p><a class="button" href="'+esc(link)+'">'+esc(label)+'</a></div>';}
  async function catalogue(){
    if(!$('#market-services'))return;
    const params=new URLSearchParams();for(const key of ['category','city','setting','date','maxPrice','sort'])if($('#market-'+key).value)params.set(key,$('#market-'+key).value);
    if($('#market-search').value.trim())params.set('q',$('#market-search').value.trim());
    const request=++catalogueRequest,result=await api('services?'+params);
    if(request!==catalogueRequest)return;
    $('#market-services').innerHTML=result.services.map(s=>'<article class="card market-service-card"><div class="service-art"><span class="eyebrow">'+esc(config.categories.find(c=>c.id===s.category)?.name||s.category)+'</span><strong>'+esc(s.title)+'</strong><span>'+esc(s.provider_name)+' · '+esc(s.city)+'</span></div><div class="card-content"><h3><a href="wellness-service.html?id='+s.id+'">'+esc(s.title)+'</a></h3><p>'+esc(s.description)+'</p><div class="service-price-line"><strong>'+money(s.price)+'</strong><span>'+s.duration+' minutes · '+esc(s.setting)+'</span></div><div class="card-foot"><a href="wellness-service.html?id='+s.id+'">See details & times ↗</a></div></div></article>').join('')||empty('No appointments match yet.','directory.html?facility=Massage%20%26%20treatments','Explore wellness venues ↗');
    message('#market-count',result.services.length+' published '+(result.services.length===1?'service':'services'));
    const city=$('#market-city'),previous=city.value;city.innerHTML='<option value="">Anywhere in the UK</option>'+result.cities.map(c=>'<option>'+esc(c)+'</option>').join('');city.value=previous;
    try{history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():''));}catch{}
  }
  async function account(){
    if(!$('#account-auth'))return;
    show('#account-auth',!session);show('#account-signed-in',!!session);message('#account-email',session?.email||'');show('#operator-link',!!session?.admin);
  }
  async function provider(){
    if(!$('#provider-create')||!session)return;
    const result=await api('provider');show('#provider-create',!result.provider);show('#provider-dashboard',!!result.provider);
    if(!result.provider)return;
    const p=result.provider;message('#provider-name',p.name);message('#provider-state',p.status+' · '+(p.charges_enabled&&p.payouts_enabled?'Payments and payouts enabled':'Payment setup incomplete')+' · '+(p.commission_bps/100)+'% agreed commission');
    $('#provider-connect').disabled=p.status!=='approved';$('#provider-refresh').disabled=p.status!=='approved';$('#provider-payouts').disabled=!p.account_id;
    $('#provider-services').innerHTML=result.services.map(s=>'<article class="market-row"><div><h3>'+esc(s.title)+'</h3><p>'+money(s.price)+' · '+s.duration+' minutes · '+esc(s.status)+'</p></div><button class="button outline" data-archive-service="'+s.id+'" '+(s.status==='archived'?'disabled':'')+'>Archive service</button></article>').join('')||'<p>Add your first service below. Services are reviewed before publication.</p>';
    $('#provider-slot-service').innerHTML='<option value="">Choose a service</option>'+result.services.filter(s=>s.status!=='archived').map(s=>'<option value="'+s.id+'">'+esc(s.title)+'</option>').join('');
    $('#provider-slots').innerHTML=result.slots.map(s=>'<article class="market-row"><div><strong>'+esc(s.title)+'</strong><p>'+date(s.starts)+' · '+esc(s.status)+'</p></div>'+(s.status==='available'?'<button class="button outline" data-close-slot="'+s.id+'">Remove time</button>':'')+'</article>').join('')||'<p>No upcoming availability yet.</p>';
  }
  async function service(){
    if(!$('#service-detail'))return;
    const id=new URLSearchParams(location.search).get('id');if(!/^[a-f0-9-]{36}$/.test(id||'')){show('#service-missing',true);return;}
    try{
      const result=await api('services/'+id),s=result.service;show('#service-detail',true);
      for(const [key,value] of Object.entries({'provider':s.provider_name+' · '+s.city,'title':s.title,'description':s.description,'location':s.location,'clothing':s.clothing,'boundaries':s.boundaries,'bio':s.bio,'price':money(s.price),'duration':s.duration+' minutes · '+s.setting,'trader':s.legalName+' · '+s.businessAddress}))message('#service-'+key,value);
      if(s.website){$('#service-website').href=s.website;$('#service-website').hidden=false;}
      $('#service-signin').href='account.html?next='+encodeURIComponent('wellness-service.html?id='+s.id);
      $('#service-report-link').href='bookings.html?provider='+s.provider_id;
      const drawTimes=()=>{const chosen=$('#booking-day').value;const slots=result.slots.filter(slot=>!chosen||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(slot.starts))===chosen);$('#booking-slot').innerHTML='<option value="">'+(slots.length?'Choose an appointment':'No times on this day')+'</option>'+slots.map(slot=>'<option value="'+slot.id+'">'+date(slot.starts)+'</option>').join('');};
      $('#booking-day').addEventListener('change',drawTimes);drawTimes();
      $('#market-booking').querySelector('[data-market-controls]').disabled=!session||!result.bookable||!result.slots.length;
      if(!result.bookable)message('#booking-status','This provider is not taking marketplace payments yet.');else if(!result.slots.length)message('#booking-status','No appointment times are currently available.');
      $('#service-reviews').innerHTML=result.reviews.map(r=>'<article class="market-row"><div><strong>'+r.rating+' out of 5</strong><p>'+esc(r.body)+'</p><small>Linked to a paid booking</small></div></article>').join('')||'<p>No published customer reviews yet.</p>';
      document.title=s.title+' | Nudiverse';
    }catch(error){message('#booking-status',error.message);show('#service-missing',true);}
  }
  function thread(b){
    if(!b.canMessage)return '';
    const recipient=b.providerView?'the customer for this appointment':b.provider_name;
    return '<details class="appointment-messages"><summary>Messages for this appointment</summary><div class="message-history">'+b.messages.map(m=>'<article><strong>'+esc(m.sender)+(m.own?' · You':'')+'</strong><small>'+date(m.created)+'</small><p>'+esc(m.body)+'</p></article>').join('')+'</div><form method="post" data-local-form data-booking-message="'+b.id+'" data-message-id="'+crypto.randomUUID()+'"><label>Your message<textarea name="body" required minlength="10" maxlength="2000" rows="4"></textarea></label><p class="small muted">Keep medical history and sensitive personal details out of appointment messages. Your email address is private.</p><label class="message-agreement"><input type="checkbox" name="acknowledgeRecipient" required><span>Send this message to '+esc(recipient)+' for this appointment.</span></label><button type="submit" class="button">Send private message</button><p class="status" role="status"></p></form></details>';
  }
  async function bookings(clearMessage=null){
    if(!$('#market-bookings')||!session)return;
    if(!clearMessage&&$('#market-bookings form:focus-within'))return;
    const result=await api('bookings');
    const drafts=new Map([...$$('[data-booking-message]')].map(f=>[f.dataset.bookingMessage,{body:f.dataset.bookingMessage===clearMessage?'':f.elements.body.value,agreement:f.dataset.bookingMessage===clearMessage?false:f.elements.acknowledgeRecipient.checked,id:f.dataset.bookingMessage===clearMessage?crypto.randomUUID():f.dataset.messageId,open:f.closest('details').open}]));
    $('#market-bookings').innerHTML=result.bookings.map(b=>'<article class="appointment-card"><div class="eyebrow">'+esc(b.status)+(b.providerView?' · Provider view':'')+'</div><h2>'+esc(b.title)+'</h2><p>'+esc(b.provider_name)+' · '+date(b.starts)+'</p><p>'+money(b.price)+(b.providerView?' · Platform commission '+money(b.fee):'')+'</p><details><summary>Appointment details</summary><p>'+esc(b.location)+'</p><p>'+esc(b.clothing)+'</p><p>'+esc(b.boundaries)+'</p>'+'<p class="small muted">Reference: '+b.id+'</p></details><div class="form-actions">'+(b.canPay?'<button class="button" data-booking-action="checkout" data-id="'+b.id+'">Continue payment ↗</button>':'')+(b.canCancel?'<button class="button outline" data-booking-action="cancel" data-id="'+b.id+'">Cancel appointment</button>':'')+(b.providerView&&b.status==='paid'&&new Date(b.ends)<new Date()?'<button class="button outline" data-booking-action="complete" data-id="'+b.id+'">Mark attended appointment complete</button>':'')+(b.canReview?'<button class="button outline" data-review-booking="'+b.id+'">Write a review</button>':'')+'<button class="text-link" data-report-booking="'+b.id+'">Report an issue</button></div>'+thread(b)+'</article>').join('')||'<div class="empty"><h2>Your next possibility starts here.</h2><p>You have no marketplace appointments yet.</p><a class="button" href="marketplace.html">Explore wellness ↗</a></div>';
    for(const form of $$('[data-booking-message]')){const draft=drafts.get(form.dataset.bookingMessage);if(draft){form.elements.body.value=draft.body;form.elements.acknowledgeRecipient.checked=draft.agreement;form.dataset.messageId=draft.id;form.closest('details').open=draft.open;}}
    show('#booking-feedback',true);
  }
  async function operator(){
    if(!$('#operator-dashboard')||!session)return;
    if(!session.admin){message('[data-market-runtime]','This account does not have operator access.');return;}
    const result=await api('operator');show('#operator-dashboard',true);const m=result.metrics;
    $('#operator-metrics').innerHTML=[['Paid bookings',m.paidBookings],['Booking value',money(m.bookingValue)],['Gross commission',money(m.grossCommission)],['Customer refunds',money(m.customerRefunds)],['Confirmed commission refunds',money(m.refundedCommission)],['Disputed bookings',m.disputedBookings]].map(([label,value])=>'<article><span>'+label+'</span><strong>'+value+'</strong></article>').join('');
    if(m.failedEmails)message('#operator-status',m.failedEmails+' email messages need attention. Correct the email service settings, then retry the failed queue.');
    show('#operator-email-retry',!!m.failedEmails);
    message('#operator-worker',m.workerLastRun?'Background work last ran '+date(new Date(m.workerLastRun*1000).toISOString())+'. '+m.pendingEvents+' payment events await reconciliation.':'Background work has not reported a completed run yet.');
    $('#operator-attention').innerHTML=(result.attention||[]).map(b=>'<article class="market-row"><div><h3>'+esc(b.title)+'</h3><p>'+esc(b.status)+' · Reference: '+esc(b.id)+'</p><p>Payment reference: '+esc(b.payment_id||'Checkout not confirmed')+'</p></div></article>').join('')||'<p>No payment exceptions currently recorded.</p>';
    $('#operator-providers').innerHTML=result.providers.map(p=>'<article class="operator-card"><h3>'+esc(p.name)+'</h3><p>'+esc(p.legal_name)+' · '+esc(p.city)+' · '+esc(p.email)+' · '+esc(p.status)+'</p><details><summary>Review the application evidence</summary><p>'+esc(p.bio)+'</p><h4>Qualifications</h4><p>'+esc(p.qualifications)+'</p><h4>Insurance</h4><p>'+esc(p.insurance)+'</p><h4>Local licensing</h4><p>'+esc(p.licensing)+'</p><p>'+esc(p.business_address)+'</p></details><form method="post" data-local-form data-operator-form="providers" data-id="'+p.id+'"><div class="checklist"><label><input type="checkbox" name="qualificationsChecked" required> Relevant qualifications and scope checked</label><label><input type="checkbox" name="insuranceChecked" required> Insurance evidence checked</label><label><input type="checkbox" name="licensingChecked" required> Licensing position checked</label></div><button class="button" type="submit">Approve provider</button></form><button class="button outline" data-suspend-provider="'+p.id+'" '+(p.status==='suspended'?'disabled':'')+'>Suspend provider</button></article>').join('')||'<p>No applications yet.</p>';
    $('#operator-services').innerHTML=result.services.filter(s=>s.status==='pending').map(s=>'<article class="operator-card"><h3>'+esc(s.title)+'</h3><p>'+esc(s.provider_name)+' · '+money(s.price)+' · '+s.duration+' minutes</p><p>'+esc(s.description)+'</p><p>'+esc(s.location)+'</p><p>'+esc(s.clothing)+'</p><p>'+esc(s.boundaries)+'</p><form method="post" data-local-form data-operator-form="services" data-id="'+s.id+'"><label><input type="checkbox" name="reviewed" required> Description, scope, price and arrangements reviewed</label><div class="form-actions"><button class="button" type="submit">Publish service</button><button class="button outline" type="button" data-reject-service="'+s.id+'">Reject service</button></div></form></article>').join('')||'<p>No services awaiting review.</p>';
    $('#operator-reports').innerHTML=result.reports.map(r=>'<article class="operator-card"><h3>Report '+esc(r.id)+'</h3><p>'+esc(r.reason)+'</p><p>Booking: '+esc(r.booking_id||'None')+' · Provider: '+esc(r.provider_id||'None')+'</p><div class="form-actions">'+(r.booking_id?'<button class="button outline" data-booking-action="refund" data-id="'+esc(r.booking_id)+'">Request full refund</button>':'')+'<button class="button outline" data-close-report="'+r.id+'">Close reviewed report</button></div></article>').join('')||'<p>No open reports.</p>';
    $('#operator-reviews').innerHTML=result.reviews.map(r=>'<article class="operator-card"><h3>'+esc(r.title)+' · '+r.rating+'/5</h3><p>'+esc(r.body)+'</p><button class="button" data-review-action="publish" data-id="'+r.id+'">Publish review</button><button class="button outline" data-review-action="reject" data-id="'+r.id+'">Reject review</button></article>').join('')||'<p>No reviews awaiting moderation.</p>';
  }
  async function refreshSession(){session=(await api('session')).user;enable();}
  function offerSignin(){
      const token=new URLSearchParams(location.hash.slice(1)).get('token');
      if(token&&$('#account-status')){
        history.replaceState(null,'',location.pathname+location.search);
        $('#verify-signin')?.remove();
        const button=document.createElement('button');button.className='button';button.id='verify-signin';button.textContent='Continue to sign in';$('#account-status').before(button);
        button.addEventListener('click',async()=>{button.disabled=true;try{await api('auth/verify',{token});await refreshSession();await account();button.remove();message('#account-status','You’re signed in.');const next=new URLSearchParams(location.search).get('next');if(next){const parsed=new URL(next,location.href);if(parsed.origin===location.origin&&['/provider.html','/wellness-service.html','/bookings.html','/provider','/wellness-service','/bookings','/listing-studio.html','/listing-studio'].includes(parsed.pathname))location.href=parsed.href;}}catch(error){message('#account-status',error.message);button.disabled=false;}});
      }
  }
  window.addEventListener('hashchange',()=>{if(config)offerSignin();});
  async function boot(){
    if(!window.NUDIVERSE_CONFIG?.marketplaceApiEnabled){
      $$('[data-market-runtime]').forEach(el=>el.textContent='Marketplace bookings and accounts are not active on this static preview. Use the contact form to ask about joining as a provider.');
      $$('[data-market-controls]').forEach(el=>{el.disabled=true;for(const control of el.querySelectorAll('input,select,textarea,button'))control.disabled=true;});
      return;
    }
    try{
      config=await api('config');await refreshSession();
      if($('#market-category')){
        const params=new URLSearchParams(location.search),initial=params.get('category')||$('.market-catalog').dataset.marketDefault;
        if(config.categories.some(c=>c.id===initial))$('#market-category').value=initial;
        $('#market-search').value=(params.get('q')||'').slice(0,100);$('#market-setting').value=params.get('setting')||'';for(const key of ['date','maxPrice','sort'])if($('#market-'+key))$('#market-'+key).value=params.get(key)||(key==='sort'?'name':'');
        let timer;$('#market-search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>catalogue().catch(e=>message('#market-count',e.message)),250);});
        for(const id of ['category','city','setting','date','maxPrice','sort'])$('#market-'+id).addEventListener('change',()=>catalogue().catch(e=>message('#market-count',e.message)));
        await catalogue();if([...$('#market-city').options].some(o=>o.value===params.get('city'))){$('#market-city').value=params.get('city');await catalogue();}
      }
      bind('market-login','#market-login-status',async data=>{const result=await api('auth/request',data);message('#market-login-status',result.message);});
      offerSignin();
      $('#market-logout')?.addEventListener('click',async()=>{try{await api('auth/logout',{});await refreshSession();await account();}catch(error){message('#account-status',error.message);}});
      bind('provider-profile','#provider-profile-status',async data=>{await api('provider',data);message('#provider-profile-status','Application received for review. You can now add services.');await provider();});
      bind('provider-service','#provider-service-status',async(data,form)=>{const price=Number(data.price);if(!Number.isFinite(price))throw new Error('Enter a valid price.');data.price=Math.round(price*100);data.duration=Number(data.duration);await api('provider/services',data);form.reset();message('#provider-service-status','Service submitted for review.');await provider();});
      bind('provider-slot-form','#provider-slot-status',async(data,form)=>{data.dates=data.dates.split(',').map(v=>v.trim()).filter(Boolean);data.times=data.times.split(',').map(v=>v.trim()).filter(Boolean);const result=await api('provider/slots',data);message('#provider-slot-status',result.added+' appointment times published.');await provider();});
      for(const [id,path] of [['provider-connect','connect'],['provider-refresh','connect/refresh'],['provider-payouts','payouts']])$('#'+id)?.addEventListener('click',async event=>{event.target.disabled=true;try{const result=await api('provider/'+path,{});if(result.url)redirect(result.url);else{message('#provider-connect-status',result.chargesEnabled&&result.payoutsEnabled?'Payment setup is complete.':'Stripe still needs information. Continue payment onboarding.');await provider();}}catch(error){message('#provider-connect-status',error.message);}finally{event.target.disabled=false;}});
      bind('market-booking','#booking-status',async data=>{const result=await api('bookings',data);if(result.url)redirect(result.url);else if(result.paid)location.href='bookings.html';});
      bind('market-report','#report-status',async(data,form)=>{await api('reports',data);form.reset();message('#report-status','Report received for review.');});
      bind('market-review','#review-status',async(data,form)=>{data.rating=Number(data.rating);await api('reviews',data);form.reset();message('#review-status','Review submitted for moderation.');});
      document.addEventListener('submit',async event=>{
        const messageForm=event.target.closest('[data-booking-message]');
        if(messageForm){
          event.preventDefault();if(!messageForm.reportValidity())return;const button=messageForm.querySelector('button'),status=messageForm.querySelector('.status');button.disabled=true;
          try{await api('bookings/'+messageForm.dataset.bookingMessage+'/messages',{...fields(messageForm),messageId:messageForm.dataset.messageId});await bookings(messageForm.dataset.bookingMessage);message('#bookings-status','Your message was sent to the other party for this appointment.');}catch(error){status.textContent=error.message;}finally{button.disabled=false;}return;
        }
        const form=event.target.closest('[data-operator-form]');if(!form)return;event.preventDefault();if(!form.reportValidity())return;const button=form.querySelector('button');button.disabled=true;
        try{await api('operator/'+form.dataset.operatorForm,{...fields(form),id:form.dataset.id,action:'approve'});message('#operator-status','Review decision saved.');await operator();}catch(error){message('#operator-status',error.message);}finally{button.disabled=false;}
      });
      document.addEventListener('click',async event=>{
        const b=event.target.closest('button');if(!b)return;
        let target=null,data={};
        if(b.dataset.archiveService)target='provider/services/'+b.dataset.archiveService+'/archive';
        if(b.dataset.closeSlot)target='provider/slots/'+b.dataset.closeSlot+'/close';
        if(b.dataset.suspendProvider){target='operator/providers';data={id:b.dataset.suspendProvider,action:'suspend'};}
        if(b.dataset.rejectService){target='operator/services';data={id:b.dataset.rejectService,action:'reject',reviewed:true};}
        if(b.id==='operator-email-retry')target='operator/email-retry';
        if(b.dataset.closeReport){target='operator/reports';data={id:b.dataset.closeReport};}
        if(b.dataset.reviewAction){target='operator/reviews';data={id:b.dataset.id,action:b.dataset.reviewAction};}
        if(b.dataset.bookingAction)target='bookings/'+b.dataset.id+'/'+b.dataset.bookingAction;
        if(b.dataset.reportBooking){$('#market-report [name=booking]').value=b.dataset.reportBooking;$('#market-report').scrollIntoView();return;}
        if(b.dataset.reviewBooking){$('#market-review [name=booking]').value=b.dataset.reviewBooking;$('#market-review').closest('details').open=true;$('#market-review').scrollIntoView();return;}
        if(!target)return;b.disabled=true;
        const status=$('#operator-status')?'#operator-status':$('#bookings-status')?'#bookings-status':'#provider-availability-status';
        try{const result=await api(target,data);if(result.url)redirect(result.url);else{message(status,result.status==='refund_pending'?'Refund requested. Confirmation is pending.':'Saved.');await provider();await bookings();await operator();}}catch(error){message(status,error.message);}finally{b.disabled=false;}
      });
      await account();await provider();await service();await bookings();await operator();
      if($('#provider-dashboard')&&session&&new URLSearchParams(location.search).get('stripe')==='return')$('#provider-refresh').click();
      if($('#market-report')){const params=new URLSearchParams(location.search);if(/^[a-f0-9-]{36}$/.test(params.get('provider')||''))$('#market-report [name=provider]').value=params.get('provider');}
      if($('#market-bookings')&&session)setInterval(()=>bookings().catch(e=>message('#bookings-status',e.message)),15000);
    }catch(error){$$('[data-market-runtime]').forEach(el=>el.textContent=error.message);}
  }
  boot();
})();
