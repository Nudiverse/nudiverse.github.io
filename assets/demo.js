/* Demo mode: answers the booking screens from this browser. Example data only. No payment, email or server. */
(() => {
  'use strict';
  if (!window.NUDIVERSE_CONFIG?.demo) return;
  const KEY = 'nudiverse-demo-1', RATE = 1500;
  const real = window.fetch.bind(window);
  const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const sid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const day = offset => { const d = new Date(Date.now() + offset * 864e5); return new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'}).format(d); };
  function london(date, time) {
    const guess = new Date(date + 'T' + time + ':00Z');
    const shown = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(guess).split(':');
    const [h, m] = time.split(':');
    return new Date(guess - ((+shown[0] * 60 + +shown[1]) - (+h * 60 + +m)) * 6e4).toISOString();
  }
  const categories = [['massage', 'Massage'], ['waxing-grooming', 'Waxing & grooming'], ['skin-body-care', 'Skin & body care'], ['beauty', 'Beauty'], ['movement', 'Yoga & movement'], ['spa-sauna', 'Spa & sauna'], ['mindfulness', 'Mindfulness'], ['wellness-coaching', 'Wellness coaching']].map(([id, name]) => ({id, name}));
  const people = {customer: 'customer@example.com', provider: 'provider@example.com', operator: 'operator@example.com'};

  function seed() {
    const provider = (n, name, city, bio, email, status = 'approved') => ({id: sid(100 + n), name, city, bio, email, status, legal_name: name, business_address: 'Example address, ' + city, qualifications: 'Example qualification reference', insurance: 'Example insurance reference', licensing: 'Example licensing reference', website: '', commission_bps: RATE, charges_enabled: status === 'approved', payouts_enabled: status === 'approved', account_id: status === 'approved' ? 'demo' : ''});
    const providers = [
      provider(1, 'Harbour Studio (example)', 'Brighton', 'An example studio offering massage and body care by appointment.', people.provider),
      provider(2, 'Cedar Room (example)', 'Bristol', 'An example sauna and bathing venue with small, hosted sessions.', 'cedar@example.com'),
      provider(3, 'Open Air Yoga (example)', 'London', 'An example movement teacher running small classes and online sessions.', 'yoga@example.com'),
      provider(4, 'The Quiet Hour (example)', 'Manchester', 'An example practice for guided relaxation, coaching and beauty appointments.', 'quiet@example.com'),
      provider(5, 'Meadow Therapies (example)', 'York', 'An example application waiting for the operator to review it.', 'meadow@example.com', 'pending')
    ];
    const service = (n, p, category, title, price, duration, setting, description, clothing, status = 'published') => ({id: sid(200 + n), provider: sid(100 + p), category, title, price: price * 100, duration, setting, description, clothing, status, location: setting === 'online' ? 'Online. Joining details are sent after booking.' : 'Example address, ' + providers[p - 1].city, boundaries: 'Professional and non-sexual. Treatment areas are agreed first, and you can stop at any time.'});
    const services = [
      service(1, 1, 'massage', 'Relaxation massage', 65, 60, 'studio', 'A calm full-body massage with time to talk through pressure and preferences first.', 'The practitioner stays clothed. You choose how much to undress, and draping is offered throughout.'),
      service(2, 1, 'skin-body-care', 'Back and shoulder scrub', 48, 45, 'studio', 'A gentle exfoliating treatment for the back and shoulders, finished with moisturiser.', 'The practitioner stays clothed. Your lower body stays covered.'),
      service(3, 2, 'spa-sauna', 'Clothing-optional sauna session', 22, 90, 'retreat', 'A hosted wood-fired sauna session for up to eight people, with cold water and a rest area.', 'Clothing is optional in the sauna. Bring a towel to sit on and a robe for shared areas.'),
      service(4, 2, 'spa-sauna', 'First sauna, with a host', 30, 75, 'retreat', 'A slower session for first-time visitors, with an introduction before you go in.', 'Clothing is optional. Your host explains where to change and when to cover up.'),
      service(5, 3, 'movement', 'Naturist yoga, small group', 18, 60, 'studio', 'A steady class for mixed abilities, limited to ten people.', 'Participants may practise nude or clothed. The teacher demonstrates and does not adjust by touch.'),
      service(6, 3, 'movement', 'Online mobility session', 35, 45, 'online', 'A one-to-one session to build comfortable movement at home.', 'Clothed session. Cameras are optional.'),
      service(7, 4, 'mindfulness', 'Guided relaxation', 28, 45, 'studio', 'A quiet seated or lying session with simple breathing and body awareness.', 'Clothing is optional and blankets are provided.'),
      service(8, 4, 'wellness-coaching', 'Body confidence coaching', 55, 60, 'online', 'A practical conversation about feeling more at ease before a first naturist visit.', 'Clothed session.'),
      service(9, 4, 'beauty', 'Manicure', 32, 45, 'studio', 'Shaping, cuticle care and polish in a private room.', 'Clothed appointment.'),
      service(10, 1, 'waxing-grooming', 'Leg waxing', 38, 45, 'studio', 'Half or full leg waxing with aftercare advice.', 'The practitioner stays clothed. Only the treatment area is uncovered.'),
      service(11, 2, 'spa-sauna', 'Evening sauna and stretch', 26, 90, 'retreat', 'An example service waiting for the operator to review it.', 'Clothing is optional in the sauna.', 'pending')
    ];
    const booking = (n, s, offset, email, status) => { const x = services[s - 1], starts = london(day(offset), '11:00'); return {id: sid(300 + n), service: x.id, email, starts, ends: new Date(+new Date(starts) + x.duration * 6e4).toISOString(), price: x.price, fee: x.price * RATE / 1e4, status, messages: []}; };
    const bookings = [booking(1, 1, -9, people.customer, 'paid'), booking(2, 3, -4, 'guest@example.com', 'completed'), booking(3, 2, 6, 'guest@example.com', 'paid')];
    const listing = (n, name, kind, location, plan, review, email, description) => ({id: sid(400 + n), name, kind, location, plan, review, email, website: 'https://example.com', description, policies: 'Example visitor policies. Non-sexual, with clear consent and photography rules.', paidUntil: review === 'approved' ? Math.floor(Date.now() / 1000) + 300 * 86400 : null});
    return {
      user: null, tokens: {}, providers, services, bookings, extraSlots: [], closed: [],
      reviews: [{id: sid(501), service: sid(203), rating: 5, body: 'Example review: the host explained everything before we went in.', status: 'published'}, {id: sid(502), service: sid(201), rating: 4, body: 'Example review waiting for the operator to publish or reject it.', status: 'pending'}],
      reports: [{id: sid(601), reason: 'Example report: the address in my confirmation was unclear.', booking_id: sid(302), provider_id: sid(102)}],
      listings: [listing(1, 'Pine Clearing Camp (example)', 'stay', 'Dorset, United Kingdom', 'featured', 'approved', 'camp@example.com', 'An example campsite listing, showing where a paid stay appears.'), listing(2, 'Cedar Room (example)', 'wellness', 'Bristol, United Kingdom', 'standard', 'approved', 'cedar@example.com', 'An example venue listing, showing where a paid wellness venue appears.'), listing(3, 'Orchard House (example)', 'stay', 'Kent, United Kingdom', 'standard', 'pending', people.provider, 'An example profile waiting for the operator to review it.')]
    };
  }
  let memory;
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.providers) return s; } catch {} return memory || (memory = seed()); }
  function save(s) { memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

  class Problem extends Error { constructor(status, text) { super(text); this.status = status; } }
  const need = s => { if (!s.user) throw new Problem(401, 'Sign in to continue.'); return s.user; };
  const boss = s => { if (need(s) !== people.operator) throw new Problem(403, 'Operator access is required.'); };
  const find = (list, id, label) => { const x = list.find(v => v.id === id); if (!x) throw new Problem(404, label + ' not found.'); return x; };
  const providerOf = (s, service) => s.providers.find(p => p.id === service.provider);
  const live = (s, x) => x.status === 'published' && providerOf(s, x)?.status === 'approved';
  const taken = (s, id) => s.closed.includes(id) || s.bookings.some(b => b.slot === id && ['reserved', 'paid', 'completed'].includes(b.status));
  function slots(s, service) {
    const made = [], n = parseInt(service.id.slice(-4), 10);
    if (service.id.startsWith('00000000-') && service.status === 'published')
      for (let d = 1; d <= 21; d++) if ((d + n) % 3) for (const t of n % 2 ? ['10:00', '13:00', '16:00'] : ['11:00', '14:00', '18:00']) { const starts = london(day(d), t); made.push({id: service.id + '_' + starts, service: service.id, starts}); }
    return made.concat(s.extraSlots.filter(x => x.service === service.id)).filter(x => !taken(s, x.id) && new Date(x.starts) > new Date()).sort((a, b) => a.starts.localeCompare(b.starts));
  }
  const card = (s, x) => ({id: x.id, category: x.category, title: x.title, description: x.description, price: x.price, duration: x.duration, setting: x.setting, provider_id: x.provider, provider_name: providerOf(s, x).name, city: providerOf(s, x).city});

  function handle(path, query, data, s) {
    const part = path.split('/'), post = data !== null;
    if (path === 'config') return {categories, authEnabled: true, paymentsEnabled: true, listingsEnabled: true, commissionBps: RATE, operator: 'Demo operator', operatorAddress: 'Example address'};
    if (path === 'session') return {user: s.user ? {email: s.user, csrf: 'demo', admin: s.user === people.operator} : null};
    if (path === 'auth/request') { const token = uid(); s.tokens[token] = data.email.trim().toLowerCase(); setTimeout(() => { location.hash = 'token=' + token; }, 50); return {message: 'Demo: no email is sent. Use the button below to sign in.'}; }
    if (path === 'auth/verify') { if (!s.tokens[data.token]) throw new Problem(400, 'This link has expired. Request another.'); s.user = s.tokens[data.token]; delete s.tokens[data.token]; return {signedIn: true}; }
    if (path === 'auth/logout') { s.user = null; return {signedOut: true}; }
    if (path === 'services') {
      const q = (query.get('q') || '').toLowerCase(), all = s.services.filter(x => live(s, x));
      const found = all.filter(x => { const c = card(s, x); return (!q || [c.title, c.description, c.provider_name, c.city].join(' ').toLowerCase().includes(q)) && ['category', 'city', 'setting'].every(k => !query.get(k) || c[k] === query.get(k)) && (!query.get('maxPrice') || c.price <= +query.get('maxPrice')) && (!query.get('date') || slots(s, x).some(t => new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(t.starts)) === query.get('date'))); }).map(x => card(s, x));
      const sort = query.get('sort'); found.sort((a, b) => sort === 'price' ? a.price - b.price : sort === 'duration' ? a.duration - b.duration : a.provider_name.localeCompare(b.provider_name));
      return {services: found, cities: [...new Set(all.map(x => providerOf(s, x).city))].sort()};
    }
    if (part[0] === 'services') { const x = find(s.services, part[1], 'Service'); if (!live(s, x)) throw new Problem(404, 'Service not found.'); const p = providerOf(s, x); return {service: {...card(s, x), location: x.location, clothing: x.clothing, boundaries: x.boundaries, bio: p.bio, legalName: p.legal_name, businessAddress: p.business_address, website: p.website}, slots: slots(s, x), bookable: true, reviews: s.reviews.filter(r => r.service === x.id && r.status === 'published')}; }
    if (path === 'provider' || part[0] === 'provider') {
      const user = need(s), mine = s.providers.find(p => p.email === user), owned = mine ? s.services.filter(x => x.provider === mine.id) : [];
      if (path === 'provider' && !post) return {provider: mine || null, services: owned, slots: owned.flatMap(x => slots(s, x).slice(0, 6).map(t => ({...t, title: x.title, status: 'available'}))).sort((a, b) => a.starts.localeCompare(b.starts))};
      if (path === 'provider') { if (mine) throw new Problem(409, 'You already have a provider profile.'); s.providers.push({...data, id: uid(), email: user, status: 'pending', commission_bps: RATE, charges_enabled: false, payouts_enabled: false, account_id: ''}); return {saved: true}; }
      if (!mine) throw new Problem(403, 'Create your provider profile first.');
      if (path === 'provider/services') { s.services.push({...data, id: uid(), provider: mine.id, status: 'pending'}); return {saved: true}; }
      if (path === 'provider/slots') { find(owned, data.service, 'Service'); let added = 0; for (const d of data.dates) for (const t of data.times) { if (!/^\d{4}-\d\d-\d\d$/.test(d) || !/^\d\d:\d\d$/.test(t)) throw new Problem(400, 'Use dates like 2027-01-10 and times like 10:00.'); const starts = london(d, t); if (new Date(starts) < new Date()) throw new Problem(400, 'Choose times in the future.'); s.extraSlots.push({id: uid(), service: data.service, starts}); added++; } if (!added) throw new Problem(400, 'Add at least one date and time.'); return {added}; }
      if (part[1] === 'services') { find(owned, part[2], 'Service').status = 'archived'; return {saved: true}; }
      if (part[1] === 'slots') { s.closed.push(decodeURIComponent(part[2])); return {saved: true}; }
      Object.assign(mine, {charges_enabled: true, payouts_enabled: true, account_id: 'demo'}); return {chargesEnabled: true, payoutsEnabled: true};
    }
    if (part[0] === 'bookings') {
      const user = need(s);
      const view = b => { const x = s.services.find(v => v.id === b.service), p = providerOf(s, x), providerView = p.email === user, own = b.email === user, future = new Date(b.starts) > new Date(); return {...b, title: x.title, provider_name: p.name, location: x.location, clothing: x.clothing, boundaries: x.boundaries, providerView, canPay: own && b.status === 'reserved', canCancel: (own || providerView) && future && ['reserved', 'paid'].includes(b.status), canReview: own && !future && ['paid', 'completed'].includes(b.status) && !s.reviews.some(r => r.booking === b.id), canMessage: ['paid', 'completed'].includes(b.status), messages: b.messages.map(m => ({...m, own: m.from === user, sender: m.from === p.email ? p.name : 'Customer'}))}; };
      const visible = s.bookings.filter(b => b.email === user || providerOf(s, s.services.find(v => v.id === b.service)).email === user);
      if (path === 'bookings' && !post) return {bookings: visible.map(view).sort((a, b) => b.starts.localeCompare(a.starts))};
      if (path === 'bookings') { const x = s.services.find(v => slots(s, v).some(t => t.id === data.slot)); if (!x || !live(s, x)) throw new Problem(409, 'That time is no longer available. Choose another.'); const t = slots(s, x).find(v => v.id === data.slot); const b = {id: uid(), slot: t.id, service: x.id, email: user, starts: t.starts, ends: new Date(+new Date(t.starts) + x.duration * 6e4).toISOString(), price: x.price, fee: Math.round(x.price * RATE / 1e4), status: 'reserved', messages: []}; s.bookings.push(b); return {url: 'https://checkout.stripe.com/demo?booking=' + b.id}; }
      const b = find(user === people.operator ? s.bookings : visible, part[1], 'Appointment');
      if (part[2] === 'checkout') return {url: 'https://checkout.stripe.com/demo?booking=' + b.id};
      if (part[2] === 'messages') { b.messages.push({from: user, body: data.body, created: new Date().toISOString()}); return {saved: true}; }
      if (part[2] === 'cancel' || part[2] === 'refund') { b.status = b.status === 'reserved' ? 'cancelled' : 'refunded'; return {status: b.status}; }
      b.status = 'completed'; return {status: b.status};
    }
    if (path === 'reports') { need(s); s.reports.push({id: uid(), reason: data.reason, booking_id: data.booking || null, provider_id: data.provider || null}); return {saved: true}; }
    if (path === 'reviews') { const user = need(s), b = s.bookings.find(v => v.id === data.booking && v.email === user && ['paid', 'completed'].includes(v.status) && new Date(v.starts) < new Date()); if (!b) throw new Problem(403, 'You can review your own past paid appointments.'); s.reviews.push({id: uid(), booking: b.id, service: b.service, rating: data.rating, body: data.body, status: 'pending'}); return {saved: true}; }
    if (path === 'listings') return {listings: s.listings.filter(l => l.review === 'approved' && l.paidUntil).sort((a, b) => (b.plan === 'featured') - (a.plan === 'featured'))};
    if (part[0] === 'listing-studio') {
      const user = need(s), mine = s.listings.filter(l => l.email === user);
      if (!part[1]) return {listings: mine, checkoutEnabled: true};
      if (part[1] === 'save') { const old = data.id && mine.find(l => l.id === data.id); if (old) Object.assign(old, data, {review: 'pending'}); else s.listings.push({...data, id: uid(), email: user, review: 'pending', paidUntil: null}); return {review: 'pending'}; }
      return {url: 'https://checkout.stripe.com/demo?listing=' + find(mine.filter(l => l.review === 'approved'), data.id, 'Approved listing').id};
    }
    if (part[0] === 'operator') {
      boss(s);
      if (path === 'operator') {
        const paid = s.bookings.filter(b => ['paid', 'completed'].includes(b.status)), back = s.bookings.filter(b => b.status === 'refunded'), sum = (l, k) => l.reduce((n, b) => n + b[k], 0);
        return {metrics: {paidBookings: paid.length, bookingValue: sum(paid, 'price'), grossCommission: sum(paid, 'fee'), customerRefunds: sum(back, 'price'), refundedCommission: sum(back, 'fee'), disputedBookings: 0, failedEmails: 0, pendingEvents: 0, workerLastRun: Math.floor(Date.now() / 1000)}, attention: [], providers: s.providers, services: s.services.map(x => ({...x, provider_name: providerOf(s, x).name})), reports: s.reports, reviews: s.reviews.filter(r => r.status === 'pending').map(r => ({...r, title: s.services.find(x => x.id === r.service).title}))};
      }
      const list = part[1];
      if (list === 'listings') { if (!post) return {listings: s.listings}; if (data.action === 'approve' && !data.reviewed) throw new Problem(400, 'Confirm that you have reviewed this listing.'); find(s.listings, data.id, 'Listing').review = data.action === 'approve' ? 'approved' : 'rejected'; return {saved: true}; }
      if (list === 'providers') { find(s.providers, data.id, 'Provider').status = data.action === 'approve' ? 'approved' : 'suspended'; return {saved: true}; }
      if (list === 'services') { find(s.services, data.id, 'Service').status = data.action === 'approve' ? 'published' : 'rejected'; return {saved: true}; }
      if (list === 'reports') { s.reports = s.reports.filter(r => r.id !== data.id); return {saved: true}; }
      if (list === 'reviews') { find(s.reviews, data.id, 'Review').status = data.action === 'publish' ? 'published' : 'rejected'; return {saved: true}; }
      return {saved: true};
    }
    throw new Problem(404, 'Not found.');
  }

  window.fetch = async (input, init = {}) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return real(input, init);
    const s = load();
    try {
      const result = handle(url.pathname.slice(5), url.searchParams, init.method === 'POST' ? JSON.parse(init.body || '{}') : null, s);
      save(s);
      return new Response(JSON.stringify(result), {status: 200, headers: {'Content-Type': 'application/json'}});
    } catch (error) {
      if (!(error instanceof Problem)) throw error;
      return new Response(JSON.stringify({error: error.message}), {status: error.status, headers: {'Content-Type': 'application/json'}});
    }
  };

  document.addEventListener('nudiverse:marketplace-redirect', event => {
    event.preventDefault();
    location.href = 'demo-checkout.html' + new URL(event.detail.url).search;
  });

  const box = document.querySelector('#demo-checkout');
  if (box) {
    const s = load(), query = new URLSearchParams(location.search);
    const b = s.bookings.find(x => x.id === query.get('booking') && x.status === 'reserved'), l = s.listings.find(x => x.id === query.get('listing') && x.review === 'approved');
    const title = box.querySelector('h2'), detail = box.querySelector('[data-detail]'), pay = box.querySelector('button');
    if (b || l) {
      const x = b && s.services.find(v => v.id === b.service);
      const price = b ? b.price : l.plan === 'featured' ? 19900 : 9900;
      title.textContent = b ? x.title : l.name;
      detail.textContent = b ? providerOf(s, x).name + ' · ' + new Intl.DateTimeFormat('en-GB', {dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/London'}).format(new Date(b.starts)) : 'Annual listing for 365 days';
      pay.textContent = 'Pay £' + (price / 100).toFixed(2) + ' (demo)';
      pay.hidden = false;
      pay.addEventListener('click', () => { const now = load(); if (b) now.bookings.find(v => v.id === b.id).status = 'paid'; else { const y = now.listings.find(v => v.id === l.id); y.paidUntil = Math.max(y.paidUntil || 0, Math.floor(Date.now() / 1000)) + 365 * 86400; } save(now); location.href = b ? 'bookings.html' : 'listing-studio.html'; });
    }
  }

  const bar = document.createElement('aside');
  bar.className = 'demo-bar';
  bar.setAttribute('aria-label', 'Demo controls');
  const text = document.createElement('p');
  text.textContent = 'Demo site. Example providers, bookings and payments are made up. Nothing is charged.';
  const views = document.createElement('div');
  const label = document.createElement('span');
  label.textContent = 'View as';
  views.append(label);
  const current = load().user;
  for (const [name, email, page] of [['Customer', people.customer, 'bookings.html'], ['Provider', people.provider, 'provider.html'], ['Operator', people.operator, 'operator.html']]) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = name; button.setAttribute('aria-pressed', String(current === email));
    button.addEventListener('click', () => { const s = load(); s.user = email; save(s); location.href = page; });
    views.append(button);
  }
  const reset = document.createElement('button');
  reset.type = 'button'; reset.textContent = 'Reset demo';
  reset.addEventListener('click', () => { save(seed()); location.href = 'index.html'; });
  views.append(reset);
  bar.append(text, views);
  document.querySelector('.skip').after(bar);
})();
