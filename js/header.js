// ═══════════════════════════════════════════════════════════════
//  header.js  —  sticky header, search suggestions, notifications
// ═══════════════════════════════════════════════════════════════

let _searchTimeout = null;

function renderHeader() {
  const u     = getUser();
  const n     = App.cart.items.reduce((s,i) => s + i.quantity, 0);
  const notif = u ? DB.getNotifications().filter(x=>x.userId===u._id&&!x.read).length : 0;

  document.getElementById('header').innerHTML = `
    <div class="header-main">
      <div class="logo" onclick="navigate('home')" title="ShopIQ Home">
        <span class="s1">shop</span><span class="s2">IQ</span>
        <span style="font-size:9px;color:rgba(255,255,255,.55);margin-left:3px">Explore Plus ▾</span>
      </div>

      <div style="flex:1;max-width:620px;position:relative">
        <form class="search-form" onsubmit="doSearch(event)">
          <input id="hdr-search" placeholder="Search for products, brands and more"
            autocomplete="off" oninput="searchSuggest(this.value)" onfocus="searchSuggest(this.value)"
            onblur="setTimeout(()=>hideSuggest(),200)">
          <button type="submit">
            <svg width="20" height="20" fill="none" stroke="#2874f0" stroke-width="2.5" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </button>
        </form>
        <div id="search-suggest" class="search-suggest" style="display:none"></div>
      </div>

      <div class="header-right">

        ${u ? `
        <!-- Notifications -->
        <div style="position:relative;cursor:pointer" onclick="navigate('notifications')" title="Notifications">
          <svg width="22" height="22" fill="none" stroke="#fff" stroke-width="2" viewBox="0 0 24 24">
            <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
          </svg>
          <span id="notif-badge" class="cart-badge" style="display:${notif?'flex':'none'}">${notif}</span>
        </div>` : ''}

        <!-- User menu -->
        <div class="user-menu-wrap" id="umw">
          <button class="user-btn" onclick="toggleDrop()">
            <div class="user-avatar">${u?.name?.[0]?.toUpperCase()||'?'}</div>
            <span>${u ? (u.name||u.email).split(' ')[0] : 'Login'}</span>
            <span style="font-size:10px">▾</span>
          </button>
          <div class="dropdown" id="udd">
            ${!u ? `
              <div style="padding:16px;border-bottom:1px solid #f0f0f0">
                <button class="btn btn-blue" style="width:100%;padding:10px 0" onclick="navigate('login');closeDrop()">Login</button>
                <p style="text-align:center;font-size:13px;margin-top:10px;color:#555">
                  New? <span onclick="navigate('register');closeDrop()" style="color:var(--blue);font-weight:600;cursor:pointer">Register</span>
                </p>
              </div>` : ''}
            <button class="dd-item" onclick="navigate('profile');closeDrop()">👤 My Profile</button>
            <button class="dd-item" onclick="navigate('orders');closeDrop()">📦 My Orders</button>
            <button class="dd-item" onclick="navigate('wishlist');closeDrop()">💝 Wishlist</button>
            <button class="dd-item" onclick="navigate('compare');closeDrop()">⚖️ Compare Products</button>
            <button class="dd-item" onclick="navigate('coupons');closeDrop()">🎟️ My Coupons</button>
            ${u?.role==='admin' ? `<div style="border-top:1px solid #f0f0f0;margin:4px 0"></div>
              <button class="dd-item" onclick="navigate('admin');closeDrop()">⚙️ Admin Panel</button>` : ''}
            ${u ? `<div style="border-top:1px solid #f0f0f0;margin:4px 0"></div>
              <button class="dd-item danger" onclick="doLogout()">🚪 Logout</button>` : ''}
          </div>
        </div>

        <!-- Cart -->
        <div class="cart-link" onclick="navigate('cart')" title="My Cart">
          <svg width="22" height="22" fill="none" stroke="#fff" stroke-width="2" viewBox="0 0 24 24">
            <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
            <line x1="3" y1="6" x2="21" y2="6"/>
            <path d="M16 10a4 4 0 01-8 0"/>
          </svg>
          Cart
          <span class="cart-badge" id="cart-badge" style="display:${n?'flex':'none'}">${n}</span>
        </div>
      </div>
    </div>

    <!-- Category nav bar -->
    <div class="cat-bar">
      ${CATS.map(c => {
        const val = c==='All'?'':c;
        const isActive = App.currentParams?.category===val && App.currentPage==='products';
        return `<button class="cat-btn${isActive?' active':''}" onclick="navigate('products',{category:'${val}'})">${c}</button>`;
      }).join('')}
      <button class="cat-btn" onclick="navigate('flash-sale')" style="color:#ff6161;font-weight:700">⚡ Flash Sale</button>
    </div>`;

  // Close dropdown on outside click
  document.onclick = e => { const w=document.getElementById('umw'); if(w&&!w.contains(e.target)) closeDrop(); };
}

function toggleDrop() { document.getElementById('udd')?.classList.toggle('open'); }
function closeDrop()  { document.getElementById('udd')?.classList.remove('open'); }

function doLogout() {
  endSession();
  loadCart();
  closeDrop();
  toast('Logged out successfully', 'info');
  navigate('login');
}

function doSearch(e) {
  e.preventDefault();
  const q = document.getElementById('hdr-search')?.value?.trim();
  if (q) { hideSuggest(); navigate('products', { search: q }); }
}

// ── Search suggestions ─────────────────────────────────────────
function searchSuggest(val) {
  clearTimeout(_searchTimeout);
  const box = document.getElementById('search-suggest');
  if (!box) return;
  if (!val || val.length < 2) { box.style.display='none'; return; }
  _searchTimeout = setTimeout(() => {
    const q   = val.toLowerCase();
    const all = DB.getProducts().filter(p => p.isActive);
    const matches = all.filter(p =>
      p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) ||
      (p.tags||[]).some(t=>t.toLowerCase().includes(q))
    ).slice(0, 6);

    const catMatches = CATS.filter(c => c.toLowerCase().includes(q) && c !== 'All').slice(0,3);

    if (!matches.length && !catMatches.length) { box.style.display='none'; return; }
    box.innerHTML = `
      ${catMatches.length ? `<div class="suggest-section">CATEGORIES</div>
        ${catMatches.map(c=>`<div class="suggest-item suggest-cat" onclick="navigate('products',{category:'${c}'}); hideSuggest()">
          <span>🏷️</span> ${c}
        </div>`).join('')}` : ''}
      ${matches.length ? `<div class="suggest-section">PRODUCTS</div>
        ${matches.map(p=>`<div class="suggest-item" onclick="navigate('product',{slug:'${p.slug}'}); hideSuggest()">
          <img src="${p.images?.[0]?.url}" onerror="this.src='https://placehold.co/36'">
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.name}</div>
            <div style="font-size:12px;color:var(--gray)">${p.brand} • ${fmt(p.price)}</div>
          </div>
        </div>`).join('')}` : ''}
      <div class="suggest-item" style="border-top:1px solid #f0f0f0;color:var(--blue);font-weight:600;justify-content:center"
        onclick="doSearch({preventDefault:()=>{}}); hideSuggest()">
        Search for "${val}" →
      </div>`;
    box.style.display = 'block';
  }, 200);
}
function hideSuggest() { const b=document.getElementById('search-suggest'); if(b) b.style.display='none'; }
