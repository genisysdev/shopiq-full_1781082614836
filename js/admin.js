// ═══════════════════════════════════════════════════════════════
//  admin.js  —  Dashboard · Orders · Products · Users
// ═══════════════════════════════════════════════════════════════

const TRANSITIONS = {
  Pending:['Confirmed','Cancelled'], Confirmed:['Processing','Cancelled'],
  Processing:['Shipped','Cancelled'], Shipped:['Delivered'],
  Delivered:[], Cancelled:[], Refunded:[],
};

function adminWrap(content, active) {
  return `
    <div class="admin-wrap">
      <aside class="admin-sidebar">
        <div class="sidebar-logo">
          <div style="font-family:'Playfair Display',serif;font-size:22px;font-weight:900"><span style="color:#fff">shop</span><span style="color:#ffe500">IQ</span></div>
          <div style="font-size:11px;color:#666;margin-top:2px">Admin Panel</div>
        </div>
        ${[['admin','📊','Dashboard'],['admin-products','📦','Products'],['admin-orders','🚚','Orders'],['admin-users','👥','Users']].map(([p,e,l])=>`
          <button class="sidebar-link${active===p?' active':''}" onclick="navigate('${p}')">${e} ${l}</button>`).join('')}
      </aside>
      <main class="admin-main">${content}</main>
    </div>`;
}

// ── Dashboard ─────────────────────────────────────────────────
register('admin', () => {
  if (getUser()?.role!=='admin') { navigate('home'); return; }
  const products = DB.getProducts().filter(p=>p.isActive);
  const orders   = DB.getOrders();
  const users    = DB.getUsers().filter(u=>u.role==='customer');
  const revenue  = orders.filter(o=>o.paymentStatus==='Paid').reduce((s,o)=>s+o.totalPrice,0);
  const recent   = [...orders].reverse().slice(0,10);

  document.getElementById('app').innerHTML = adminWrap(`
    <h1 style="font-size:24px;font-weight:800;margin-bottom:24px">Dashboard</h1>
    <div class="stat-grid">
      ${[
        {l:'Total Revenue',v:`₹${(revenue/100000).toFixed(1)}L`,e:'💰',bg:'#e3f2fd'},
        {l:'Total Orders', v:orders.length.toLocaleString(),     e:'📦',bg:'#e8f5e9'},
        {l:'Products',     v:products.length.toString(),         e:'🛍️',bg:'#fff8e1'},
        {l:'Customers',    v:users.length.toLocaleString(),      e:'👥',bg:'#fce4ec'},
      ].map(c=>`
        <div class="stat-card">
          <div style="display:flex;justify-content:space-between;margin-bottom:12px">
            <span style="font-size:13px;color:var(--gray);font-weight:600">${c.l}</span>
            <div style="width:40px;height:40px;background:${c.bg};border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:20px">${c.e}</div>
          </div>
          <div style="font-size:28px;font-weight:900">${c.v}</div>
        </div>`).join('')}
    </div>
    <div style="background:#fff;border-radius:8px;padding:24px;box-shadow:0 1px 4px rgba(0,0,0,.08)">
      <h3 style="font-size:16px;font-weight:700;margin-bottom:20px">Recent Orders</h3>
      <div style="overflow-x:auto">
        <table>
          <thead><tr>${['Order ID','Customer','Amount','Status','Date'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${recent.map(o=>`
              <tr>
                <td style="font-weight:700;color:var(--blue);font-size:12px">${o._id.slice(-8).toUpperCase()}</td>
                <td>${o.userName||'—'}</td>
                <td style="font-weight:700">${fmt(o.totalPrice)}</td>
                <td>${chip(o.orderStatus)}</td>
                <td style="color:var(--gray)">${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`, 'admin');
});

// ── Admin Orders ──────────────────────────────────────────────
let _aoStatus='', _aoPage=1;

register('admin-orders', () => {
  if (getUser()?.role!=='admin') { navigate('home'); return; }
  let orders = DB.getOrders().reverse();
  if (_aoStatus) orders = orders.filter(o=>o.orderStatus===_aoStatus);
  const perPage=20, pages=Math.ceil(orders.length/perPage)||1;
  _aoPage = Math.min(_aoPage, pages);
  const shown = orders.slice((_aoPage-1)*perPage, _aoPage*perPage);

  document.getElementById('app').innerHTML = adminWrap(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px">
      <h1 style="font-size:24px;font-weight:800;margin:0">Orders (${orders.length})</h1>
      <select style="padding:9px 14px;border:1px solid var(--border);border-radius:4px;font-size:13px;outline:none;cursor:pointer" onchange="aoFilter(this.value)">
        <option value="">All Statuses</option>
        ${Object.keys(TRANSITIONS).map(s=>`<option value="${s}"${_aoStatus===s?' selected':''}>${s}</option>`).join('')}
      </select>
    </div>
    <div style="background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.08);overflow-x:auto">
      <table>
        <thead><tr>${['Order ID','Customer','Total','Status','Payment','Actions','Date'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${shown.map(o=>`
            <tr>
              <td style="font-weight:700;color:var(--blue);font-size:12px">${o._id.slice(-8).toUpperCase()}</td>
              <td><div style="font-weight:600">${o.userName||'—'}</div><div style="font-size:12px;color:var(--gray)">${o.userEmail||''}</div></td>
              <td style="font-weight:700">${fmt(o.totalPrice)}</td>
              <td>${chip(o.orderStatus)}</td>
              <td>${chip(o.paymentStatus)}</td>
              <td>
                ${(TRANSITIONS[o.orderStatus]||[]).length?`
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${(TRANSITIONS[o.orderStatus]||[]).map(s=>`<button onclick="aoUpdateStatus('${o._id}','${s}')" style="padding:5px 10px;background:#f0f4ff;color:var(--blue);border:1px solid var(--blue);border-radius:4px;font-size:11px;font-weight:700;cursor:pointer">${s}</button>`).join('')}
                  </div>` : `<span style="font-size:12px;color:var(--gray)">—</span>`}
              </td>
              <td style="color:var(--gray)">${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    ${pages>1?`<div class="pagination" style="margin-top:20px">${Array.from({length:pages},(_,i)=>i+1).map(n=>`<button class="page-btn${_aoPage===n?' active':''}" onclick="aoPage(${n})">${n}</button>`).join('')}</div>`:''}
  `, 'admin-orders');
});

function aoFilter(v) { _aoStatus=v; _aoPage=1; navigate('admin-orders'); }
function aoPage(n)   { _aoPage=n; navigate('admin-orders'); }
function aoUpdateStatus(id, status) {
  const orders = DB.getOrders();
  const o = orders.find(x=>x._id===id);
  if (!o) return;
  if (!(TRANSITIONS[o.orderStatus]||[]).includes(status)) { toast('Invalid transition','error'); return; }
  o.orderStatus = status;
  if (status==='Delivered') { o.deliveredAt=new Date().toISOString(); o.paymentStatus='Paid'; }
  o.updatedAt = new Date().toISOString();
  DB.saveOrders(orders);
  toast(`Status → ${status} ✅`,'success');
  navigate('admin-orders');
}

// ── Admin Products ────────────────────────────────────────────
register('admin-products', () => {
  if (getUser()?.role!=='admin') { navigate('home'); return; }
  const products = DB.getProducts();
  document.getElementById('app').innerHTML = adminWrap(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <h1 style="font-size:24px;font-weight:800;margin:0">Products (${products.filter(p=>p.isActive).length})</h1>
      <button class="btn btn-blue" onclick="openProdModal(null)">+ Add Product</button>
    </div>
    <div style="background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.08);overflow-x:auto">
      <table>
        <thead><tr>${['Product','Category','Price','Stock','Rating','Actions'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${products.filter(p=>p.isActive).map(p=>`
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:12px">
                  <img src="${p.images?.[0]?.url||'https://via.placeholder.com/48'}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:4px;flex-shrink:0" onerror="this.src='https://via.placeholder.com/48'">
                  <div><div style="font-size:14px;font-weight:600">${p.name}</div><div style="font-size:12px;color:var(--gray)">${p.brand}</div></div>
                </div>
              </td>
              <td style="color:#555">${p.category}</td>
              <td><div style="font-weight:700">${fmt(p.price)}</div>${p.originalPrice>p.price?`<div style="font-size:11px;color:#388e3c">${pct(p.originalPrice,p.price)}% off</div>`:''}</td>
              <td style="font-weight:700;color:${p.countInStock===0?'var(--red)':p.countInStock<10?'var(--yellow)':'#388e3c'}">${p.countInStock===0?'Out of Stock':p.countInStock}</td>
              <td><span style="background:#388e3c;color:#fff;font-size:11px;font-weight:700;padding:2px 6px;border-radius:3px">${(p.rating||0).toFixed(1)} ★</span></td>
              <td>
                <div style="display:flex;gap:8px">
                  <button onclick='openProdModal(${JSON.stringify({...p,specs:undefined,reviews:undefined}).replace(/'/g,"&#39;")})' style="padding:7px 12px;background:#e3f2fd;color:var(--blue);border:none;border-radius:4px;font-size:12px;font-weight:700;cursor:pointer">✏️ Edit</button>
                  <button onclick="delProd('${p._id}')" style="padding:7px 12px;background:#fce4ec;color:var(--red);border:none;border-radius:4px;font-size:12px;font-weight:700;cursor:pointer">🗑️ Delete</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <!-- Modal -->
    <div class="modal-bg" id="prod-modal">
      <div class="modal">
        <div class="modal-header">
          <h3 id="pm-title" style="font-size:18px;font-weight:700">Add Product</h3>
          <button class="modal-close" onclick="closeProdModal()">✕</button>
        </div>
        <div id="pm-body"></div>
      </div>
    </div>
  `, 'admin-products');
});

function openProdModal(p) {
  document.getElementById('pm-title').textContent = p?'Edit Product':'Add Product';
  document.getElementById('pm-body').innerHTML = `
    <div class="grid-2" style="gap:14px">
      ${[['pm-name','Name','text',p?.name||''],['pm-brand','Brand','text',p?.brand||''],['pm-price','Price ₹','number',p?.price||''],['pm-orig','Original Price ₹','number',p?.originalPrice||''],['pm-stock','Stock','number',p?.countInStock||0],['pm-sku','SKU','text',p?.sku||'']].map(([id,lbl,type,val])=>`
        <div><label class="lbl">${lbl}</label><input id="${id}" type="${type}" class="inp" value="${val}"></div>`).join('')}
    </div>
    <div class="form-group" style="margin-top:14px">
      <label class="lbl">Category</label>
      <select id="pm-cat" class="inp">
        ${['Electronics','Fashion','Home & Kitchen','Sports','Books','Beauty','Toys'].map(c=>`<option value="${c}"${p?.category===c?' selected':''}>${c}</option>`).join('')}
      </select>
    </div>
    <div class="form-group"><label class="lbl">Description</label>
      <textarea id="pm-desc" rows="3" class="inp" style="resize:vertical">${p?.description||''}</textarea></div>
    <div class="form-group"><label class="lbl">Image URL</label>
      <input id="pm-img" class="inp" value="${p?.images?.[0]?.url||''}"></div>
    <div class="form-group"><label class="lbl">Badge (e.g. Best Seller, Hot Deal)</label>
      <input id="pm-badge" class="inp" value="${p?.badge||''}"></div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px">
      <input type="checkbox" id="pm-feat" ${p?.isFeatured?'checked':''}>
      <label for="pm-feat" style="font-size:14px;cursor:pointer">Featured Product</label>
    </div>
    <button class="btn btn-blue" onclick="saveProd('${p?._id||''}')">
      ${p?._id?'Update Product':'Create Product'}
    </button>`;
  document.getElementById('prod-modal').classList.add('open');
}
function closeProdModal() { document.getElementById('prod-modal')?.classList.remove('open'); }

function saveProd(id) {
  const g = i => document.getElementById(i)?.value;
  const name = g('pm-name')?.trim();
  if (!name) { toast('Product name required','error'); return; }
  const products = DB.getProducts();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  const payload = {
    name, brand:g('pm-brand'), category:g('pm-cat'),
    price:Number(g('pm-price')), originalPrice:Number(g('pm-orig')),
    countInStock:Number(g('pm-stock')), sku:g('pm-sku'),
    description:g('pm-desc'), badge:g('pm-badge'),
    isFeatured:document.getElementById('pm-feat').checked,
    images:[{url:g('pm-img')||'https://via.placeholder.com/300',alt:name}],
    isActive:true, rating:0, numReviews:0, numSold:0, reviews:[],
  };
  if (id) {
    const idx = products.findIndex(p=>p._id===id);
    if (idx>-1) { products[idx] = { ...products[idx], ...payload, slug:products[idx].slug }; }
  } else {
    payload._id  = DB.uid();
    payload.slug = slug + '-' + DB.uid().slice(1,5);
    payload.createdAt = new Date().toISOString();
    products.push(payload);
  }
  DB.saveProducts(products);
  closeProdModal();
  toast(id?'Product updated!':'Product created!','success');
  navigate('admin-products');
}

function delProd(id) {
  if (!confirm('Delete this product?')) return;
  const products = DB.getProducts();
  const idx = products.findIndex(p=>p._id===id);
  if (idx>-1) { products[idx].isActive=false; DB.saveProducts(products); }
  toast('Product deleted','success');
  navigate('admin-products');
}

// ── Admin Users ───────────────────────────────────────────────
register('admin-users', () => {
  if (getUser()?.role!=='admin') { navigate('home'); return; }
  const me    = getUser();
  const users = DB.getUsers();
  document.getElementById('app').innerHTML = adminWrap(`
    <h1 style="font-size:24px;font-weight:800;margin-bottom:24px">Users (${users.length})</h1>
    <div style="background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.08);overflow-x:auto">
      <table>
        <thead><tr>${['User','Email','Role','Status','Joined','Actions'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${users.map(u=>`
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:12px">
                  <div style="width:36px;height:36px;border-radius:50%;background:var(--blue);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex-shrink:0">${u.name?.[0]?.toUpperCase()}</div>
                  <div><div style="font-size:14px;font-weight:600">${u.name}</div><div style="font-size:12px;color:var(--gray)">${u.phone||'—'}</div></div>
                </div>
              </td>
              <td style="color:#555">${u.email}</td>
              <td><span style="background:${u.role==='admin'?'#ede7f6':'#e3f2fd'};color:${u.role==='admin'?'#4527a0':'#1565c0'};font-size:11px;font-weight:700;padding:3px 8px;border-radius:10px">${u.role}</span></td>
              <td><span style="background:${u.isActive?'#e8f5e9':'#fce4ec'};color:${u.isActive?'#2e7d32':'#c62828'};font-size:12px;font-weight:700;padding:3px 10px;border-radius:12px">${u.isActive?'Active':'Inactive'}</span></td>
              <td style="color:var(--gray)">${new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
              <td>${u.role!=='admin'&&u._id!==me._id?`<button onclick="toggleUser('${u._id}')" style="padding:7px 14px;background:${u.isActive?'#fce4ec':'#e8f5e9'};color:${u.isActive?'var(--red)':'#388e3c'};border:none;border-radius:4px;font-size:12px;font-weight:700;cursor:pointer">${u.isActive?'Deactivate':'Activate'}</button>`:''}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `, 'admin-users');
});

function toggleUser(id) {
  const users = DB.getUsers();
  const u = users.find(x=>x._id===id);
  if (!u) return;
  u.isActive = !u.isActive;
  DB.saveUsers(users);
  toast(`User ${u.isActive?'activated':'deactivated'}`,'success');
  navigate('admin-users');
}

// ════════ ADMIN COUPONS ═══════════════════════════════════════
register('admin-coupons', () => {
  if (getUser()?.role!=='admin') { navigate('home'); return; }
  const coupons = DB.getCoupons();

  document.getElementById('app').innerHTML = adminWrap(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <h1 style="font-size:24px;font-weight:800;margin:0">Coupons (${coupons.length})</h1>
      <button class="btn btn-blue" onclick="openCouponModal(null)">+ Add Coupon</button>
    </div>
    <div style="background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.08);overflow-x:auto">
      <table>
        <thead><tr>${['Code','Type','Value','Min Order','Usage','Status','Actions'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${coupons.map(c=>`
            <tr>
              <td style="font-family:monospace;font-weight:700;color:var(--blue);font-size:13px">${c.code}</td>
              <td>${c.type}</td>
              <td style="font-weight:700">${c.type==='percentage'?c.value+'%':fmt(c.value)}</td>
              <td>${fmt(c.minOrderAmount)}</td>
              <td>${c.usedCount||0}${c.usageLimit?' / '+c.usageLimit:' / ∞'}</td>
              <td><span style="background:${c.isActive?'#e8f5e9':'#fce4ec'};color:${c.isActive?'#2e7d32':'#c62828'};font-size:11px;font-weight:700;padding:3px 10px;border-radius:12px">${c.isActive?'Active':'Inactive'}</span></td>
              <td>
                <div style="display:flex;gap:8px">
                  <button onclick="toggleCoupon('${c._id}')" style="padding:6px 12px;background:${c.isActive?'#fce4ec':'#e8f5e9'};color:${c.isActive?'var(--red)':'#388e3c'};border:none;border-radius:4px;font-size:12px;font-weight:700;cursor:pointer">${c.isActive?'Disable':'Enable'}</button>
                  <button onclick="deleteCoupon('${c._id}')" style="padding:6px 12px;background:#fce4ec;color:var(--red);border:none;border-radius:4px;font-size:12px;font-weight:700;cursor:pointer">Delete</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <!-- Add Coupon Modal -->
    <div class="modal-bg" id="coupon-modal">
      <div class="modal" style="max-width:520px">
        <div class="modal-header">
          <h3 style="font-size:18px;font-weight:700">Add Coupon</h3>
          <button class="modal-close" onclick="closeCouponModal()">✕</button>
        </div>
        <div id="coupon-form"></div>
      </div>
    </div>
  `, 'admin-coupons');
});

function openCouponModal() {
  document.getElementById('coupon-form').innerHTML = `
    <div class="form-group"><label class="lbl">Coupon Code</label>
      <input id="cf-code" class="inp" placeholder="e.g. SUMMER20" style="text-transform:uppercase;font-family:monospace;font-weight:700"></div>
    <div class="form-group"><label class="lbl">Description</label>
      <input id="cf-desc" class="inp" placeholder="Short description"></div>
    <div class="grid-2" style="gap:14px">
      <div><label class="lbl">Type</label>
        <select id="cf-type" class="inp"><option value="percentage">Percentage (%)</option><option value="fixed">Fixed (₹)</option></select></div>
      <div><label class="lbl">Value</label>
        <input id="cf-value" type="number" class="inp" placeholder="10 or 200"></div>
    </div>
    <div class="grid-2" style="gap:14px">
      <div><label class="lbl">Min Order (₹)</label>
        <input id="cf-min" type="number" class="inp" value="500"></div>
      <div><label class="lbl">Max Discount (₹)</label>
        <input id="cf-max" type="number" class="inp" placeholder="Leave blank = unlimited"></div>
    </div>
    <div class="form-group"><label class="lbl">Expiry Date</label>
      <input id="cf-expiry" type="date" class="inp" value="2099-12-31"></div>
    <button class="btn btn-blue" onclick="saveCoupon()">Create Coupon</button>`;
  document.getElementById('coupon-modal').classList.add('open');
}
function closeCouponModal() { document.getElementById('coupon-modal')?.classList.remove('open'); }

function saveCoupon() {
  const code = document.getElementById('cf-code')?.value?.trim().toUpperCase();
  if (!code) { toast('Coupon code required','error'); return; }
  const coupons = DB.getCoupons();
  if (coupons.find(c=>c.code===code)) { toast('Coupon code already exists','error'); return; }
  const newC = {
    _id: DB.uid(), code,
    description: document.getElementById('cf-desc')?.value||code,
    type: document.getElementById('cf-type')?.value||'percentage',
    value: Number(document.getElementById('cf-value')?.value||0),
    minOrderAmount: Number(document.getElementById('cf-min')?.value||0),
    maxDiscountAmount: Number(document.getElementById('cf-max')?.value||9999999),
    isActive: true, usedCount: 0,
    expiresAt: document.getElementById('cf-expiry')?.value||'2099-12-31',
  };
  coupons.push(newC);
  DB.saveCoupons(coupons);
  closeCouponModal();
  toast('Coupon created!','success');
  navigate('admin-coupons');
}

function toggleCoupon(id) {
  const coupons = DB.getCoupons();
  const c = coupons.find(x=>x._id===id);
  if (!c) return;
  c.isActive = !c.isActive;
  DB.saveCoupons(coupons);
  toast(`Coupon ${c.isActive?'enabled':'disabled'}`,'success');
  navigate('admin-coupons');
}

function deleteCoupon(id) {
  if (!confirm('Delete this coupon?')) return;
  DB.saveCoupons(DB.getCoupons().filter(c=>c._id!==id));
  toast('Coupon deleted','success');
  navigate('admin-coupons');
}

// ════════ ADMIN FLASH SALES ═══════════════════════════════════
register('admin-flash', () => {
  if (getUser()?.role!=='admin') { navigate('home'); return; }
  const sales    = DB.getFlashSales();
  const products = DB.getProducts().filter(p=>p.isActive);

  document.getElementById('app').innerHTML = adminWrap(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <h1 style="font-size:24px;font-weight:800;margin:0">⚡ Flash Sales</h1>
      <button class="btn btn-blue" onclick="openFlashModal()">+ Add Flash Sale</button>
    </div>
    <div style="background:#fff;border-radius:8px;box-shadow:0 1px 4px rgba(0,0,0,.08);overflow-x:auto">
      <table>
        <thead><tr>${['Product','Flash Price','Original','Discount','Stock','Ends At','Status'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
        <tbody>
          ${sales.map(fs=>{
            const p    = products.find(x=>x._id===fs.productId);
            const disc = p ? pct(p.price, fs.discountedPrice) : 0;
            const ended = fs.endTime <= Date.now();
            return `<tr>
              <td><div style="display:flex;align-items:center;gap:10px">
                ${p?`<img src="${p.images?.[0]?.url}" style="width:40px;height:40px;object-fit:cover;border-radius:4px"><span style="font-size:13px;font-weight:600">${p.name.slice(0,28)}…</span>`:'Unknown Product'}
              </div></td>
              <td style="font-weight:700;color:var(--red)">${fmt(fs.discountedPrice)}</td>
              <td style="text-decoration:line-through;color:var(--gray)">${p?fmt(p.price):'—'}</td>
              <td><span style="background:#fce4ec;color:var(--red);font-size:12px;font-weight:700;padding:2px 8px;border-radius:10px">${disc}% off</span></td>
              <td>${fs.stock}</td>
              <td style="font-size:12px;color:var(--gray)">${new Date(fs.endTime).toLocaleString('en-IN')}</td>
              <td><span style="background:${ended?'#f5f5f5':'#e8f5e9'};color:${ended?'#616161':'#2e7d32'};font-size:11px;font-weight:700;padding:3px 10px;border-radius:12px">${ended?'Ended':'Active'}</span></td>
            </tr>`;}).join('')}
        </tbody>
      </table>
    </div>
    <div class="modal-bg" id="flash-modal">
      <div class="modal" style="max-width:480px">
        <div class="modal-header"><h3 style="font-size:18px;font-weight:700">Add Flash Sale</h3><button class="modal-close" onclick="document.getElementById('flash-modal').classList.remove('open')">✕</button></div>
        <div id="flash-form"></div>
      </div>
    </div>
  `, 'admin-flash');
});

function openFlashModal() {
  const products = DB.getProducts().filter(p=>p.isActive);
  document.getElementById('flash-form').innerHTML = `
    <div class="form-group"><label class="lbl">Product</label>
      <select id="ff-pid" class="inp">${products.map(p=>`<option value="${p._id}">${p.name} (${fmt(p.price)})</option>`).join('')}</select></div>
    <div class="form-group"><label class="lbl">Flash Price (₹)</label>
      <input id="ff-price" type="number" class="inp" placeholder="Discounted price"></div>
    <div class="form-group"><label class="lbl">Flash Stock</label>
      <input id="ff-stock" type="number" class="inp" value="20" placeholder="Units available for flash sale"></div>
    <div class="form-group"><label class="lbl">Duration (hours)</label>
      <input id="ff-hours" type="number" class="inp" value="6" placeholder="How many hours"></div>
    <button class="btn btn-blue" onclick="saveFlashSale()">Create Flash Sale</button>`;
  document.getElementById('flash-modal').classList.add('open');
}
function saveFlashSale() {
  const pid   = document.getElementById('ff-pid')?.value;
  const price = Number(document.getElementById('ff-price')?.value);
  const stock = Number(document.getElementById('ff-stock')?.value);
  const hours = Number(document.getElementById('ff-hours')?.value||6);
  if (!pid||!price||!stock) { toast('All fields required','error'); return; }
  const sales = DB.getFlashSales();
  sales.push({ _id:DB.uid(), productId:pid, discountedPrice:price, originalPrice:price, endTime:Date.now()+(hours*3600000), stock });
  DB.saveFlashSales(sales);
  document.getElementById('flash-modal').classList.remove('open');
  toast('Flash sale created!','success');
  navigate('admin-flash');
}
