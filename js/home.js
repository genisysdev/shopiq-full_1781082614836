// ═══════════════════════════════════════════════════════════════
//  home.js  —  Home page with hero, flash sale, categories
// ═══════════════════════════════════════════════════════════════
const BANNERS = [
  { bg:'linear-gradient(135deg,#1a237e,#2874f0)', title:'Big Billion Sale', sub:'Up to 80% off on Electronics', cta:'Shop Electronics', cat:'Electronics', accent:'#ffe500', atc:'#2874f0' },
  { bg:'linear-gradient(135deg,#880e4f,#e91e63)', title:'Fashion Festival', sub:'Trending styles at best prices', cta:'Shop Fashion', cat:'Fashion', accent:'#fff', atc:'#e91e63' },
  { bg:'linear-gradient(135deg,#1b5e20,#43a047)', title:'Home Makeover',    sub:'Transform your home for less', cta:'Shop Home', cat:'Home & Kitchen', accent:'#ffe500', atc:'#2874f0' },
  { bg:'linear-gradient(135deg,#4a148c,#7b1fa2)', title:'Books & Learning', sub:'Bestsellers up to 50% off',     cta:'Shop Books', cat:'Books', accent:'#ffe500', atc:'#4a148c' },
];
let _bi=0, _bt=null;

register('home', () => {
  const all      = DB.getProducts().filter(p=>p.isActive);
  const featured = all.filter(p=>p.isFeatured).slice(0,4);
  const best     = all.filter(p=>p.badge==='Best Seller').slice(0,4);
  const deals    = all.filter(p=>p.badge?.includes('Off')||p.badge==='Hot Deal').slice(0,4);
  const newest   = [...all].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,4);
  const flash    = DB.getFlashSales().filter(fs=>fs.endTime>Date.now());

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh">
      <div id="hero-slot"></div>
      <div class="container">

        ${flash.length ? flashBannerHtml(flash, all) : ''}

        <!-- Category tiles -->
        <div class="section">
          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px">
            ${[{l:'Electronics',e:'📱',c:'#e3f2fd'},{l:'Fashion',e:'👗',c:'#fce4ec'},{l:'Home & Kitchen',e:'🏠',c:'#f3e5f5'},{l:'Sports',e:'⚽',c:'#e8f5e9'},{l:'Books',e:'📚',c:'#fff8e1'},{l:'Beauty',e:'💄',c:'#fce4ec'},{l:'Toys',e:'🧸',c:'#e8f5e9'},{l:'Sports',e:'🏋️',c:'#e3f2fd'}].slice(0,5).map(cat=>`
              <button onclick="navigate('products',{category:'${cat.l}'})"
                style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px;background:${cat.c};border:none;border-radius:8px;cursor:pointer;transition:transform .2s"
                onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                <span style="font-size:32px">${cat.e}</span>
                <span style="font-size:13px;font-weight:700">${cat.l}</span>
              </button>`).join('')}
          </div>
        </div>

        ${homeSectionHtml('🔥 Best Sellers','#ff9f00',best,'View All')}
        ${homeSectionHtml('⚡ Hot Deals','#ff6161',deals,'All Deals')}
        ${homeSectionHtml('🌟 Featured Products','var(--blue)',featured,'All Featured')}
        ${homeSectionHtml('✨ New Arrivals','#7b1fa2',newest,'All New')}

        <!-- Recently Viewed -->
        ${recentlyViewedHtml()}

        <!-- Trust badges -->
        <div class="section">
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
            ${[{e:'🚚',t:'Free Delivery',s:'Orders above ₹499',c:'#e3f2fd'},{e:'↩️',t:'Easy Returns',s:'10-day hassle-free',c:'#fce4ec'},{e:'✅',t:'100% Genuine',s:'Verified products',c:'#e8f5e9'},{e:'⚡',t:'Fast Delivery',s:'Same day available',c:'#fff8e1'}].map(b=>`
              <div style="display:flex;align-items:center;gap:14px;padding:12px;background:${b.c};border-radius:8px">
                <span style="font-size:28px">${b.e}</span>
                <div>
                  <div style="font-size:14px;font-weight:700">${b.t}</div>
                  <div style="font-size:12px;color:var(--gray)">${b.s}</div>
                </div>
              </div>`).join('')}
          </div>
        </div>

        <!-- Newsletter signup -->
        <div class="section" style="background:linear-gradient(135deg,#1a237e,#2874f0);color:#fff;text-align:center;padding:40px 20px">
          <h2 style="font-family:'Playfair Display',serif;font-size:28px;margin-bottom:8px">Get Exclusive Deals!</h2>
          <p style="color:rgba(255,255,255,.85);margin-bottom:24px">Subscribe to our newsletter and get 10% off your first order.</p>
          <div style="display:flex;gap:0;max-width:480px;margin:0 auto">
            <input id="nl-email" type="email" placeholder="Enter your email address"
              style="flex:1;padding:13px 18px;border:none;border-radius:4px 0 0 4px;font-size:14px;outline:none">
            <button onclick="subscribeNewsletter()" style="background:#ffe500;color:#1a237e;border:none;padding:0 24px;border-radius:0 4px 4px 0;font-weight:800;font-size:14px;cursor:pointer">
              Subscribe
            </button>
          </div>
        </div>

      </div>
    </div>`;

  renderHero(featured);
  clearInterval(_bt);
  _bt = setInterval(()=>{ _bi=(_bi+1)%BANNERS.length; renderHero(featured); }, 4500);
});

function flashBannerHtml(flash, all) {
  const items = flash.map(fs => {
    const p = all.find(x=>x._id===fs.productId);
    return p ? { ...p, flashPrice: fs.discountedPrice, flashEndTime: fs.endTime, flashStock: fs.stock } : null;
  }).filter(Boolean);
  if (!items.length) return '';
  return `
    <div class="section" style="background:linear-gradient(135deg,#b71c1c,#d32f2f);border-radius:8px;padding:0;overflow:hidden;margin-bottom:16px">
      <div style="padding:16px 20px;display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:12px">
          <span style="font-size:28px">⚡</span>
          <div>
            <h2 style="color:#fff;font-size:20px;font-weight:900;margin:0">FLASH SALE</h2>
            <p style="color:rgba(255,255,255,.8);font-size:12px;margin:0">Ends today — Limited stock!</p>
          </div>
        </div>
        <button onclick="navigate('flash-sale')" style="background:#ffe500;color:#b71c1c;border:none;padding:8px 20px;border-radius:4px;font-weight:800;font-size:13px;cursor:pointer">See All →</button>
      </div>
      <div style="background:#fff;padding:16px 20px">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
          ${items.slice(0,3).map(p => {
            const disc = pct(p.price, p.flashPrice);
            return `
              <div style="background:#f9f9f9;border-radius:8px;padding:12px;display:flex;gap:12px;align-items:center;cursor:pointer" onclick="navigate('product',{slug:'${p.slug}'})">
                <img src="${p.images?.[0]?.url}" style="width:64px;height:64px;object-fit:cover;border-radius:6px" onerror="this.src='https://placehold.co/64'">
                <div style="flex:1;min-width:0">
                  <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.name}</div>
                  <div style="display:flex;align-items:baseline;gap:6px;margin-top:4px">
                    <span style="font-size:15px;font-weight:800;color:#d32f2f">${fmt(p.flashPrice)}</span>
                    <span style="font-size:11px;color:var(--gray);text-decoration:line-through">${fmt(p.price)}</span>
                  </div>
                  <span style="background:#d32f2f;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:3px">${disc}% OFF</span>
                  <div id="timer-${p._id}" style="font-size:11px;color:#d32f2f;font-weight:700;margin-top:4px"></div>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
}

function homeSectionHtml(title, color, items, linkTxt) {
  if (!items.length) return '';
  return `
    <div class="section">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
        <h2 style="font-family:'Playfair Display',serif;font-size:22px;font-weight:800;color:${color}">${title}</h2>
        <span onclick="navigate('products')" style="color:${color};font-size:13px;font-weight:700;border:1.5px solid ${color};padding:7px 18px;border-radius:4px;cursor:pointer">${linkTxt}</span>
      </div>
      <div class="grid-4">${items.map(productCardHtml).join('')}</div>
    </div>`;
}

function recentlyViewedHtml() {
  const rv       = DB.getRecentlyViewed();
  const products = DB.getProducts().filter(p=>p.isActive);
  const items    = rv.map(id=>products.find(p=>p._id===id)).filter(Boolean).slice(0,4);
  if (!items.length) return '';
  return `
    <div class="section">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
        <h2 style="font-family:'Playfair Display',serif;font-size:20px;font-weight:800">🕒 Recently Viewed</h2>
      </div>
      <div class="grid-4">${items.map(productCardHtml).join('')}</div>
    </div>`;
}

function renderHero(featured) {
  const b    = BANNERS[_bi];
  const img  = featured[_bi%featured.length]?.images?.[0]?.url || '';
  const slot = document.getElementById('hero-slot');
  if (!slot) return;
  slot.innerHTML = `
    <div style="background:${b.bg};padding:40px 0;margin-bottom:16px">
      <div class="container">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:center">
          <div>
            <span style="background:rgba(255,255,255,.15);color:#fff;font-size:11px;font-weight:700;padding:4px 12px;border-radius:20px;letter-spacing:1px;text-transform:uppercase;margin-bottom:12px;display:inline-block">Limited Time</span>
            <h1 style="font-family:'Playfair Display',serif;font-size:46px;font-weight:900;color:#fff;margin:0 0 12px;line-height:1.1">${b.title}</h1>
            <p style="color:rgba(255,255,255,.85);font-size:18px;margin:0 0 28px">${b.sub}</p>
            <button onclick="navigate('products',{category:'${b.cat}'})"
              style="background:${b.accent};color:${b.atc};padding:13px 32px;border:none;border-radius:4px;font-size:15px;font-weight:800;cursor:pointer;box-shadow:0 4px 15px rgba(0,0,0,.2)">
              ${b.cta} →
            </button>
          </div>
          <div style="display:flex;justify-content:center">
            ${img?`<img src="${img}" alt="" style="max-height:240px;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.3)" onerror="this.style.display='none'">`:''}
          </div>
        </div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:20px">
          ${BANNERS.map((_,i)=>`<button style="height:8px;width:${i===_bi?24:8}px;border-radius:4px;background:${i===_bi?'#fff':'rgba(255,255,255,.4)'};border:none;cursor:pointer;transition:all .3s" onclick="setHero(${i})"></button>`).join('')}
        </div>
      </div>
    </div>`;
  // Start flash timers
  DB.getFlashSales().forEach(fs=>{
    const el = document.getElementById(`timer-${fs.productId}`);
    if (el) updateTimer(el, fs.endTime);
  });
}

function setHero(i) {
  _bi=i; clearInterval(_bt);
  const featured = DB.getProducts().filter(p=>p.isFeatured).slice(0,4);
  renderHero(featured);
  _bt = setInterval(()=>{ _bi=(_bi+1)%BANNERS.length; renderHero(featured); }, 4500);
}

function updateTimer(el, endTime) {
  function tick() {
    const left = endTime - Date.now();
    if (left <= 0) { el.textContent='Ended'; return; }
    const h = String(Math.floor(left/3600000)).padStart(2,'0');
    const m = String(Math.floor((left%3600000)/60000)).padStart(2,'0');
    const s = String(Math.floor((left%60000)/1000)).padStart(2,'0');
    el.textContent = `⏰ ${h}:${m}:${s}`;
    if (document.contains(el)) setTimeout(tick, 1000);
  }
  tick();
}

function subscribeNewsletter() {
  const email = document.getElementById('nl-email')?.value?.trim();
  if (!email || !email.includes('@')) { toast('Please enter a valid email', 'error'); return; }
  toast(`Thanks for subscribing! Your 10% coupon: WELCOME10 🎉`, 'success', 5000);
  document.getElementById('nl-email').value = '';
}
