// ═══════════════════════════════════════════════════════════════
//  core.js  —  state · router · toast · helpers · cart
// ═══════════════════════════════════════════════════════════════

const App = {
  currentPage:   null,
  currentParams: {},
  cart:  { items: [], coupon: null, discountAmount: 0 },
  routes: {},
  compareList: [],   // product IDs for comparison
};

// ── Session ────────────────────────────────────────────────────
function getUser() {
  try { return JSON.parse(localStorage.getItem('siq_session')); } catch { return null; }
}
function saveSession(u) {
  const safe = { _id:u._id, name:u.name, email:u.email, role:u.role,
                 phone:u.phone, address:u.address, wishlist:u.wishlist||[], isActive:u.isActive };
  localStorage.setItem('siq_session', JSON.stringify(safe));
  return safe;
}
function endSession() { localStorage.removeItem('siq_session'); App.cart = { items:[], coupon:null, discountAmount:0 }; }

// ── Cart persistence ───────────────────────────────────────────
function loadCart() {
  const u   = getUser();
  const key = u ? `siq_cart_${u._id}` : 'siq_cart_guest';
  try { App.cart = JSON.parse(localStorage.getItem(key)) || { items:[], coupon:null, discountAmount:0 }; }
  catch { App.cart = { items:[], coupon:null, discountAmount:0 }; }
}
function saveCart() {
  const u   = getUser();
  const key = u ? `siq_cart_${u._id}` : 'siq_cart_guest';
  localStorage.setItem(key, JSON.stringify(App.cart));
  updateCartBadge();
}

// ── Router ─────────────────────────────────────────────────────
function register(name, fn) { App.routes[name] = fn; }

function navigate(page, params = {}) {
  const u = getUser();
  const guardPrivate = ['checkout','orders','wishlist','profile','notifications'];
  const guardAdmin   = ['admin','admin-products','admin-orders','admin-users','admin-coupons'];
  if (guardPrivate.includes(page) && !u) { navigate('login'); return; }
  if (guardAdmin.includes(page) && u?.role !== 'admin') { navigate('home'); return; }

  App.currentPage   = page;
  App.currentParams = params;
  window.scrollTo(0, 0);

  const noHeader = ['login','register'];
  document.getElementById('header-wrap').style.display = noHeader.includes(page) ? 'none' : 'block';

  document.getElementById('app').innerHTML = '';
  const fn = App.routes[page];
  if (fn) fn(params);
  else document.getElementById('app').innerHTML = `<div class="empty"><div class="empty-icon">🔍</div><h2>Page not found</h2><button class="btn btn-blue" onclick="navigate('home')" style="margin-top:16px">Go Home</button></div>`;
  renderHeader();
}

// ── Toast ──────────────────────────────────────────────────────
function toast(msg, type = 'info', duration = 3500) {
  const c  = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' };
  el.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  c.appendChild(el);
  setTimeout(() => { el.style.opacity='0'; el.style.transform='translateX(110%)'; el.style.transition='all .3s'; setTimeout(()=>el.remove(), 300); }, duration);
}

// ── Loader ─────────────────────────────────────────────────────
let _lc = 0;
function showLoader() { _lc++; document.getElementById('loader').style.display = 'flex'; }
function hideLoader() { _lc = Math.max(0,_lc-1); if (!_lc) document.getElementById('loader').style.display = 'none'; }

// ── Formatting ─────────────────────────────────────────────────
const fmt  = n => '₹' + Number(n||0).toLocaleString('en-IN');
const pct  = (o,c) => o > c ? Math.round(((o-c)/o)*100) : 0;
const CATS = ['All','Electronics','Fashion','Home & Kitchen','Sports','Books','Beauty','Toys'];
const timeAgo = date => {
  const s = Math.floor((new Date() - new Date(date)) / 1000);
  if (s < 60)   return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400)return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
};

// ── Cart badge ─────────────────────────────────────────────────
function updateCartBadge() {
  const b = document.getElementById('cart-badge');
  if (!b) return;
  const n = App.cart.items.reduce((s,i) => s + (i.quantity||0), 0);
  b.textContent = n;
  b.style.display = n ? 'flex' : 'none';
}

// ── Notification badge ─────────────────────────────────────────
function updateNotifBadge() {
  const b = document.getElementById('notif-badge');
  if (!b) return;
  const u = getUser();
  if (!u) { b.style.display='none'; return; }
  const n = DB.getNotifications().filter(x=>x.userId===u._id&&!x.read).length;
  b.textContent = n;
  b.style.display = n ? 'flex' : 'none';
}

// ── Price calc ─────────────────────────────────────────────────
function calcPrices(items, discount = 0) {
  const subtotal = items.reduce((s,i) => s + (i.price||0)*i.quantity, 0);
  const shipping  = subtotal >= 499 ? 0 : 40;
  const total     = Math.max(0, subtotal + shipping - discount);
  return { subtotal, shipping, total };
}

// ── Badge / chip HTML ──────────────────────────────────────────
function badgeHtml(text) {
  if (!text) return '';
  const cls = text.toLowerCase().includes('best')  ? 'badge-bs'
            : text.toLowerCase().includes('hot')   ? 'badge-hot'
            : text.toLowerCase().includes('%') || text.toLowerCase().includes('off') ? 'badge-deal'
            : 'badge-new';
  return `<span class="badge ${cls}">${text}</span>`;
}
function chip(status) {
  const map = { Delivered:'chip-Delivered', Paid:'chip-Paid', Shipped:'chip-Shipped',
                Processing:'chip-Processing', Confirmed:'chip-Confirmed', Pending:'chip-Pending',
                Cancelled:'chip-Cancelled', Failed:'chip-Failed', Refunded:'chip-Paid' };
  return `<span class="chip ${map[status]||'chip-Pending'}">${status}</span>`;
}

// ── Star HTML ──────────────────────────────────────────────────
function starsHtml(rating) {
  const full = Math.round(rating||0);
  return `<span style="color:#ff9f00">${'★'.repeat(full)}${'☆'.repeat(5-full)}</span>`;
}

// ── Product card ───────────────────────────────────────────────
function productCardHtml(p) {
  if (!p) return '';
  const u      = getUser();
  const inCart = App.cart.items.some(i => i.productId === p._id);
  const inWish = (u?.wishlist||[]).includes(p._id);
  const inComp = App.compareList.includes(p._id);
  const disc   = pct(p.originalPrice, p.price);
  const btnCls = !p.countInStock ? 'out' : inCart ? 'in-cart' : 'available';
  const btnTxt = !p.countInStock ? 'OUT OF STOCK' : inCart ? '✓ ADDED' : 'ADD TO CART';
  return `
    <div class="product-card" data-pid="${p._id}">
      <button class="wish-btn" onclick="toggleWishlist('${p._id}',event)" title="${inWish?'Remove from wishlist':'Add to wishlist'}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="${inWish?'#ff6161':'none'}" stroke="${inWish?'#ff6161':'#999'}" stroke-width="2">
          <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
        </svg>
      </button>
      ${disc>=20?`<div class="deal-ribbon">${disc}% OFF</div>`:''}
      <div class="card-img" onclick="navigate('product',{slug:'${p.slug}'})">
        <img src="${p.images?.[0]?.url||'https://via.placeholder.com/300'}" alt="${p.name}" loading="lazy"
          onerror="this.src='https://placehold.co/300x300/f5f5f5/999?text=No+Image'">
      </div>
      <div class="card-body">
        <div class="card-brand">${p.brand}</div>
        <div class="card-name" onclick="navigate('product',{slug:'${p.slug}'})">${p.name}</div>
        <div class="card-rating">
          <span class="rating-badge">${(p.rating||0).toFixed(1)} ★</span>
          <span style="font-size:12px;color:var(--gray)">(${(p.numReviews||0).toLocaleString('en-IN')})</span>
          ${p.numSold>1000?`<span style="font-size:11px;color:var(--gray);margin-left:auto">${(p.numSold/1000).toFixed(1)}k sold</span>`:''}
        </div>
        <div class="card-price">
          <span class="price-curr">${fmt(p.price)}</span>
          ${p.originalPrice>p.price?`<span class="price-orig">${fmt(p.originalPrice)}</span><span class="price-off">${disc}% off</span>`:''}
        </div>
        ${badgeHtml(p.badge)}
      </div>
      <div class="card-footer">
        <button class="btn-add ${btnCls}" onclick="addToCart('${p._id}',event)" ${!p.countInStock?'disabled':''}>${btnTxt}</button>
      </div>
      <div class="card-compare">
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--gray);cursor:pointer;padding:6px 14px">
          <input type="checkbox" ${inComp?'checked':''} onchange="toggleCompare('${p._id}',this.checked)" style="accent-color:var(--blue)">
          Compare
        </label>
      </div>
    </div>`;
}

// ── Add to cart (global) ───────────────────────────────────────
function addToCart(pid, e) {
  if (e) e.stopPropagation();
  const products = DB.getProducts();
  const p = products.find(x => x._id === pid);
  if (!p || !p.countInStock) { toast('Out of stock', 'error'); return; }
  const existing = App.cart.items.find(i => i.productId === pid);
  if (existing) {
    if (existing.quantity >= p.countInStock) { toast(`Only ${p.countInStock} in stock`, 'error'); return; }
    existing.quantity++;
  } else {
    App.cart.items.push({
      productId: pid, quantity: 1, price: p.price,
      name: p.name, image: p.images?.[0]?.url||'',
      slug: p.slug, brand: p.brand
    });
  }
  saveCart();
  toast(`Added to cart! 🛒`, 'success', 2500);
  // Update button text in-place
  document.querySelectorAll(`[data-pid="${pid}"] .btn-add`).forEach(btn => {
    btn.className = 'btn-add in-cart';
    btn.textContent = '✓ ADDED';
  });
}

// ── Toggle wishlist (global) ───────────────────────────────────
function toggleWishlist(pid, e) {
  if (e) e.stopPropagation();
  const u = getUser();
  if (!u) { toast('Please login to save items', 'info'); return; }
  const users = DB.getUsers();
  const user  = users.find(x => x._id === u._id);
  if (!user) return;
  const idx = (user.wishlist||[]).indexOf(pid);
  if (idx > -1) { user.wishlist.splice(idx, 1); toast('Removed from wishlist', 'info'); }
  else           { user.wishlist.push(pid);      toast('Added to wishlist ❤️', 'success'); }
  DB.saveUsers(users);
  saveSession(user);
  const svgEl = e?.currentTarget?.querySelector('svg');
  const inWish = user.wishlist.includes(pid);
  if (svgEl) { svgEl.setAttribute('fill', inWish?'#ff6161':'none'); svgEl.setAttribute('stroke', inWish?'#ff6161':'#999'); }
}

// ── Compare ────────────────────────────────────────────────────
function toggleCompare(pid, checked) {
  if (checked) {
    if (App.compareList.length >= 4) { toast('Max 4 products for comparison', 'error'); return; }
    if (!App.compareList.includes(pid)) App.compareList.push(pid);
  } else {
    App.compareList = App.compareList.filter(id => id !== pid);
  }
  updateCompareBar();
}

function updateCompareBar() {
  let bar = document.getElementById('compare-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'compare-bar';
    bar.className = 'compare-bar';
    document.body.appendChild(bar);
  }
  if (!App.compareList.length) { bar.style.display = 'none'; return; }
  bar.style.display = 'flex';
  const products = DB.getProducts();
  bar.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;flex:1">
      <span style="font-weight:700;font-size:14px">Compare (${App.compareList.length}/4):</span>
      ${App.compareList.map(pid => {
        const p = products.find(x=>x._id===pid);
        return p ? `<div style="display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.15);padding:4px 10px;border-radius:20px;font-size:13px">
          <img src="${p.images?.[0]?.url}" style="width:24px;height:24px;border-radius:50%;object-fit:cover"> ${p.name.slice(0,20)}…
          <button onclick="toggleCompare('${pid}',false);document.querySelector('[data-pid=${pid}] input[type=checkbox]').checked=false" style="background:none;border:none;color:#fff;cursor:pointer;font-size:16px;line-height:1">×</button>
        </div>` : '';
      }).join('')}
    </div>
    <button class="btn" style="background:#ffe500;color:#2874f0;padding:8px 20px;font-size:13px;white-space:nowrap" onclick="navigate('compare')">Compare Now →</button>
    <button onclick="clearCompare()" style="background:none;border:none;color:#fff;cursor:pointer;font-size:13px;text-decoration:underline;white-space:nowrap">Clear All</button>`;
}

function clearCompare() { App.compareList = []; updateCompareBar(); document.querySelectorAll('.card-compare input').forEach(cb=>cb.checked=false); }
