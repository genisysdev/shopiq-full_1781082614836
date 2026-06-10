// ═══════════════════════════════════════════════════════════════
//  pages.js  —  Cart · Checkout · Orders · Wishlist · Profile
// ═══════════════════════════════════════════════════════════════

// ════════════ CART ════════════════════════════════════════════
register('cart', () => { loadCart(); renderCart(); });

function renderCart() {
  const { items, coupon, discountAmount } = App.cart;
  const app = document.getElementById('app');
  if (!items?.length) {
    app.innerHTML = `<div style="background:var(--bg);min-height:80vh;display:flex;align-items:center;justify-content:center">
      <div class="empty"><div class="empty-icon">🛒</div><h2>Your cart is empty!</h2><p style="color:var(--gray);margin:8px 0 24px">Add items to it now.</p>
        <button class="btn btn-blue" onclick="navigate('products')">Shop Now</button></div></div>`; return;
  }
  const { subtotal, shipping, total } = calcPrices(items, discountAmount||0);
  app.innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container">
        <div class="cart-layout">
          <div>
            <div style="background:#fff;border-radius:4px;padding:18px 24px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;box-shadow:var(--shadow)">
              <h2 style="font-size:18px;font-weight:700;margin:0">My Cart (${items.reduce((s,i)=>s+i.quantity,0)} items)</h2>
              <button class="btn btn-outline" style="padding:6px 14px;font-size:13px" onclick="clearFullCart()">Clear Cart</button>
            </div>
            ${items.map(item=>{
              const prod = DB.getProducts().find(p=>p._id===item.productId)||{};
              return `
              <div class="cart-item">
                <img src="${item.image||prod.images?.[0]?.url||'https://via.placeholder.com/96'}" alt="${item.name}" onclick="navigate('product',{slug:'${item.slug}'})" style="cursor:pointer" onerror="this.src='https://via.placeholder.com/96'">
                <div style="flex:1">
                  <div style="font-size:11px;color:var(--gray);font-weight:600;text-transform:uppercase;margin-bottom:4px">${item.brand||''}</div>
                  <div style="font-size:15px;font-weight:600;margin-bottom:8px;cursor:pointer" onclick="navigate('product',{slug:'${item.slug}'})">${item.name}</div>
                  <div style="display:flex;align-items:center;gap:16px">
                    <div class="qty-ctrl">
                      <button onclick="cartSetQty('${item.productId}',${item.quantity-1})">−</button>
                      <span>${item.quantity}</span>
                      <button onclick="cartSetQty('${item.productId}',${item.quantity+1})">+</button>
                    </div>
                    <button onclick="cartRemove('${item.productId}')" style="background:none;border:none;color:var(--gray);cursor:pointer;font-size:13px">🗑️ Remove</button>
                  </div>
                </div>
                <div style="font-size:18px;font-weight:800;flex-shrink:0">${fmt(item.price*item.quantity)}</div>
              </div>`}).join('')}
          </div>
          <div style="height:fit-content">
            <!-- Coupon -->
            <div class="price-box" style="margin-bottom:12px">
              <div style="font-size:14px;font-weight:700;margin-bottom:14px">🏷️ Apply Coupon</div>
              <div id="coupon-area">${couponAreaHtml(coupon,discountAmount)}</div>
              <div style="font-size:11px;color:var(--gray);margin-top:8px">Try: WELCOME10 · FLAT200 · SAVE500 · TECH15</div>
            </div>
            <!-- Price summary -->
            <div class="price-box">
              <h3 style="font-size:13px;font-weight:700;color:var(--gray);text-transform:uppercase;letter-spacing:.5px;margin:0 0 16px">Price Details</h3>
              ${[['Price',fmt(subtotal)],['Discount',(discountAmount||0)>0?`−${fmt(discountAmount)}`:'−₹0'],['Delivery',shipping===0?'FREE':fmt(shipping)]].map(([l,v])=>`
                <div class="price-row"><span style="color:#555">${l}</span><span style="font-weight:600;color:${l==='Discount'&&(discountAmount||0)>0?'#388e3c':'var(--text)'}">${v}</span></div>`).join('')}
              <div class="price-total"><span>Total Amount</span><span>${fmt(total)}</span></div>
              ${(discountAmount||0)>0?`<p style="font-size:13px;color:#388e3c;font-weight:600;margin:10px 0 0">🎉 You save ${fmt(discountAmount)}!</p>`:''}
              <button class="btn btn-orange" style="width:100%;margin-top:20px;padding:15px 0;font-size:16px;font-weight:800;letter-spacing:.5px" onclick="navigate('checkout')">PLACE ORDER</button>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

function couponAreaHtml(coupon, disc) {
  if (coupon) return `
    <div style="display:flex;justify-content:space-between;align-items:center;background:#e8f5e9;padding:10px 14px;border-radius:4px">
      <div><div style="font-size:13px;font-weight:700;color:#388e3c">✓ ${coupon.code}</div><div style="font-size:12px;color:#388e3c">Saving ${fmt(disc)}</div></div>
      <button onclick="removeCoupon()" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:13px;font-weight:600">Remove</button>
    </div>`;
  return `<div style="display:flex;gap:8px">
    <input id="coupon-inp" class="inp" placeholder="Enter coupon code" style="flex:1;text-transform:uppercase">
    <button class="btn btn-blue" style="padding:0 16px;white-space:nowrap" onclick="applyCoupon()">Apply</button>
  </div>`;
}

function cartSetQty(pid, qty) {
  if (qty <= 0) { cartRemove(pid); return; }
  const p = DB.getProducts().find(x=>x._id===pid);
  if (p && qty > p.countInStock) { toast(`Only ${p.countInStock} available`,'error'); return; }
  const item = App.cart.items.find(i=>i.productId===pid);
  if (item) { item.quantity = qty; saveCart(); renderCart(); }
}
function cartRemove(pid) { App.cart.items = App.cart.items.filter(i=>i.productId!==pid); saveCart(); renderCart(); }
function clearFullCart() { App.cart = { items:[], coupon:null, discountAmount:0 }; saveCart(); renderCart(); }

function applyCoupon() {
  const code    = document.getElementById('coupon-inp')?.value?.trim().toUpperCase();
  if (!code) return;
  const u       = getUser();
  const coupons = DB.getCoupons();
  const c       = coupons.find(x=>x.code===code&&x.isActive&&new Date(x.expiresAt)>new Date());
  if (!c) { toast('Invalid or expired coupon','error'); return; }
  const { subtotal } = calcPrices(App.cart.items, 0);
  if (subtotal < c.minOrderAmount) { toast(`Minimum order ${fmt(c.minOrderAmount)} required`,'error'); return; }
  let disc = c.type==='percentage' ? (subtotal*c.value/100) : c.value;
  if (c.maxDiscountAmount) disc = Math.min(disc, c.maxDiscountAmount);
  disc = Math.round(disc);
  App.cart.coupon         = { code:c.code, description:c.description };
  App.cart.discountAmount = disc;
  saveCart();
  toast(`Coupon applied! You save ${fmt(disc)} 🎉`,'success');
  renderCart();
}
function removeCoupon() { App.cart.coupon=null; App.cart.discountAmount=0; saveCart(); renderCart(); }

// ════════════ CHECKOUT ════════════════════════════════════════
let _coStep=1, _coAddr={}, _coPay='upi';

register('checkout', () => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  if (!App.cart.items?.length) { navigate('cart'); return; }
  _coStep=1; _coAddr={...u.address||{}}; _coPay='upi';
  renderCheckout();
});

function renderCheckout() {
  const { items, coupon, discountAmount } = App.cart;
  const { subtotal, shipping, total }     = calcPrices(items, discountAmount||0);
  const STEPS = ['Delivery Address','Payment Method','Confirmation'];
  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div style="max-width:1100px;margin:0 auto;padding:0 16px;display:grid;grid-template-columns:1fr 360px;gap:16px">
        <div>
          <div class="section" style="margin-bottom:12px">
            <div class="stepper">
              ${STEPS.map((s,i)=>`
                <div style="display:flex;align-items:center;gap:10px">
                  <div class="step-dot" style="background:${_coStep>i+1?'#388e3c':_coStep===i+1?'var(--blue)':'#e0e0e0'}">${_coStep>i+1?'✓':i+1}</div>
                  <span class="step-label" style="color:${_coStep===i+1?'var(--blue)':_coStep>i+1?'#388e3c':'var(--gray)'}">${s}</span>
                </div>
                ${i<2?`<div class="step-line" style="background:${_coStep>i+1?'#388e3c':'#e0e0e0'}"></div>`:''}`).join('')}
            </div>
          </div>

          ${_coStep===1?`
          <div class="section">
            <h3 style="font-size:16px;font-weight:700;margin-bottom:20px">Delivery Address</h3>
            <div class="grid-2" style="gap:14px">
              ${[['street','Street Address'],['city','City'],['state','State'],['pincode','Pincode']].map(([f,l])=>`
                <div><label class="lbl">${l}</label>
                <input class="inp" id="co-${f}" value="${_coAddr[f]||''}" oninput="_coAddr['${f}']=this.value"></div>`).join('')}
            </div>
            <button class="btn btn-blue" style="margin-top:20px;padding:13px 40px" onclick="coNext()">DELIVER HERE</button>
          </div>`:''}

          ${_coStep===2?`
          <div class="section">
            <h3 style="font-size:16px;font-weight:700;margin-bottom:20px">Payment Method</h3>
            ${[{id:'upi',l:'UPI',s:'PhonePe, GPay, Paytm',e:'📱'},{id:'card',l:'Credit / Debit Card',s:'Visa, Mastercard, RuPay',e:'💳'},{id:'netbanking',l:'Net Banking',s:'All major banks',e:'🏦'},{id:'cod',l:'Cash on Delivery',s:'Pay when delivered',e:'💵'}].map(o=>`
              <label onclick="setPay('${o.id}')" style="display:flex;align-items:center;gap:16px;padding:14px 20px;border:1.5px solid ${_coPay===o.id?'var(--blue)':'var(--border)'};border-radius:4px;margin-bottom:10px;cursor:pointer;background:${_coPay===o.id?'#f0f4ff':'#fff'}">
                <input type="radio" name="pay" ${_coPay===o.id?'checked':''} style="accent-color:var(--blue)">
                <span style="font-size:22px">${o.e}</span>
                <div><div style="font-size:14px;font-weight:600">${o.l}</div><div style="font-size:12px;color:var(--gray)">${o.s}</div></div>
              </label>`).join('')}
            <button id="co-confirm" class="btn btn-orange" style="margin-top:10px;padding:13px 40px;font-size:15px;font-weight:800" onclick="coConfirm()">
              CONFIRM ORDER — ${fmt(total)}
            </button>
          </div>`:''}

          ${_coStep===3?`
          <div class="section" style="text-align:center;padding:60px 40px">
            <div style="width:80px;height:80px;background:#e8f5e9;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;font-size:36px">✓</div>
            <h2 style="font-family:'Playfair Display',serif;font-size:28px;font-weight:900;margin-bottom:8px">Order Placed! 🎉</h2>
            <p style="color:var(--gray);font-size:15px">Your order has been placed successfully. Redirecting to orders…</p>
          </div>`:''}
        </div>

        <div class="price-box" style="height:fit-content">
          <h3 style="font-size:13px;font-weight:700;color:var(--gray);text-transform:uppercase;letter-spacing:.5px;margin:0 0 16px">Order Summary</h3>
          <div style="max-height:280px;overflow-y:auto;margin-bottom:16px">
            ${items.map(item=>`
              <div style="display:flex;gap:12px;margin-bottom:14px">
                <img src="${item.image||'https://via.placeholder.com/56'}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:4px;flex-shrink:0" onerror="this.src='https://via.placeholder.com/56'">
                <div style="flex:1"><div style="font-size:13px;font-weight:600;line-height:1.3">${item.name}</div><div style="font-size:12px;color:var(--gray)">Qty: ${item.quantity}</div><div style="font-size:14px;font-weight:700">${fmt(item.price*item.quantity)}</div></div>
              </div>`).join('')}
          </div>
          <div style="border-top:1px dashed var(--border);padding-top:14px">
            ${[['Subtotal',fmt(subtotal)],['Discount',(discountAmount||0)>0?`−${fmt(discountAmount)}`:'−₹0'],['Delivery',shipping===0?'FREE':fmt(shipping)]].map(([l,v])=>`
              <div class="price-row" style="font-size:13px"><span style="color:#555">${l}</span><span>${v}</span></div>`).join('')}
            <div class="price-total" style="font-size:16px"><span>Total</span><span>${fmt(total)}</span></div>
          </div>
        </div>
      </div>
    </div>`;
}

function coNext() {
  if (!_coAddr.street||!_coAddr.city||!_coAddr.pincode) { toast('Please fill delivery address','error'); return; }
  _coStep=2; renderCheckout();
}
function setPay(m) { _coPay=m; renderCheckout(); }

function coConfirm() {
  const btn = document.getElementById('co-confirm');
  if (btn) { btn.textContent='Processing…'; btn.disabled=true; }
  const u = getUser();
  const { items, coupon, discountAmount } = App.cart;
  const { subtotal, shipping, total }     = calcPrices(items, discountAmount||0);

  // Decrement stock
  const products = DB.getProducts();
  for (const item of items) {
    const p = products.find(x=>x._id===item.productId);
    if (p) { p.countInStock = Math.max(0, p.countInStock-item.quantity); p.numSold = (p.numSold||0)+item.quantity; }
  }
  DB.saveProducts(products);

  // Save order
  const orders = DB.getOrders();
  const order = {
    _id: DB.uid(), userId: u._id, userName: u.name, userEmail: u.email,
    items: items.map(i=>({...i, productId:i.productId})),
    shippingAddress: { ..._coAddr, country:'India' },
    paymentMethod: _coPay, couponCode: coupon?.code||null,
    subtotal, shippingPrice:shipping, taxPrice:0, discountAmount:discountAmount||0, totalPrice:total,
    orderStatus:'Pending', paymentStatus: _coPay==='cod'?'Pending':'Paid',
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  orders.push(order);
  DB.saveOrders(orders);

  // Clear cart
  App.cart = { items:[], coupon:null, discountAmount:0 };
  saveCart();

  _coStep=3; renderCheckout();
  toast('Order placed! 🎉','success');
  setTimeout(()=>navigate('orders'), 3000);
}

// ════════════ ORDERS ════════════════════════════════════════
register('orders', () => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  const orders = DB.getOrders().filter(o=>o.userId===u._id).reverse();
  const app = document.getElementById('app');
  app.innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="w900">
        <div class="section"><h2 style="font-size:18px;font-weight:700;margin:0">My Orders (${orders.length})</h2></div>
        ${!orders.length?`<div class="empty"><div class="empty-icon">📦</div><h3 style="margin-bottom:8px">No orders yet</h3><button class="btn btn-blue" onclick="navigate('products')">Start Shopping</button></div>`
        :orders.map(o=>`
          <div class="section" style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid #f0f0f0;flex-wrap:wrap;gap:8px">
              <div><span style="font-size:13px;color:var(--gray)">Order ID: </span><span style="font-size:13px;font-weight:700;color:var(--blue)">${o._id}</span></div>
              <div style="display:flex;gap:8px">${chip(o.orderStatus)}${chip(o.paymentStatus)}</div>
            </div>
            ${(o.items||[]).slice(0,2).map(item=>`
              <div style="display:flex;gap:16px;align-items:center;margin-bottom:10px">
                <img src="${item.image||'https://via.placeholder.com/56'}" alt="${item.name}" style="width:56px;height:56px;object-fit:cover;border-radius:4px" onerror="this.src='https://via.placeholder.com/56'">
                <div style="flex:1"><div style="font-size:14px;font-weight:600">${item.name}</div><div style="font-size:13px;color:var(--gray)">Qty: ${item.quantity} × ${fmt(item.price)}</div></div>
              </div>`).join('')}
            ${o.items?.length>2?`<p style="font-size:12px;color:var(--gray);margin-bottom:10px">+${o.items.length-2} more items</p>`:''}
            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid #f0f0f0">
              <span style="font-size:12px;color:var(--gray)">${new Date(o.createdAt).toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'})}</span>
              <span style="font-size:16px;font-weight:800">Total: ${fmt(o.totalPrice)}</span>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
});

// ════════════ WISHLIST ═══════════════════════════════════════
register('wishlist', () => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  const all       = DB.getProducts().filter(p=>p.isActive);
  const wishlisted = all.filter(p=>(u.wishlist||[]).includes(p._id));
  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container">
        <div class="section"><h2 style="font-size:18px;font-weight:700;margin:0">My Wishlist (${wishlisted.length} items)</h2></div>
        ${!wishlisted.length?`<div class="empty"><div class="empty-icon">💝</div><h3>Your wishlist is empty</h3><button class="btn btn-blue" style="margin-top:16px" onclick="navigate('products')">Browse Products</button></div>`
        :`<div class="grid-4">${wishlisted.map(productCardHtml).join('')}</div>`}
      </div>
    </div>`;
});

// ════════════ PROFILE ════════════════════════════════════════
let _profEdit=false;

register('profile', () => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  _profEdit=false;
  renderProfile(u);
});

function renderProfile(u) {
  const orders = DB.getOrders().filter(o=>o.userId===u._id);
  const addr   = u.address||{};
  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="w900">
        <div class="section" style="margin-bottom:16px">
          <div style="display:flex;align-items:center;gap:20px;margin-bottom:28px;padding-bottom:28px;border-bottom:1px solid #f0f0f0;flex-wrap:wrap">
            <div style="width:72px;height:72px;border-radius:50%;background:var(--blue);color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:900;flex-shrink:0">${u.name?.[0]?.toUpperCase()}</div>
            <div>
              <h2 style="font-size:20px;font-weight:800;margin:0 0 4px">${u.name}</h2>
              <p style="font-size:14px;color:var(--gray);margin:0 0 6px">${u.email}</p>
              <span style="background:${u.role==='admin'?'#ede7f6':'#e3f2fd'};color:${u.role==='admin'?'#4527a0':'#1565c0'};font-size:11px;font-weight:700;padding:2px 8px;border-radius:10px">${u.role}</span>
            </div>
            <button onclick="toggleProfEdit()" style="margin-left:auto;display:flex;align-items:center;gap:8px;padding:10px 20px;background:${_profEdit?'#f0f0f0':'var(--blue)'};color:${_profEdit?'#555':'#fff'};border:none;border-radius:4px;font-size:13px;font-weight:700;cursor:pointer">
              ✏️ ${_profEdit?'Cancel':'Edit Profile'}
            </button>
          </div>
          <div class="grid-2" style="gap:14px">
            ${[['name','Full Name',u.name||''],['phone','Phone',u.phone||''],['street','Street',addr.street||''],['city','City',addr.city||''],['state','State',addr.state||''],['pincode','Pincode',addr.pincode||'']].map(([f,l,v])=>`
              <div>
                <label class="lbl">${l}</label>
                <input id="pf-${f}" class="inp" value="${v}" ${!_profEdit?'disabled':''} style="background:${_profEdit?'#fff':'#f9f9f9'};border:1px solid ${_profEdit?'var(--blue)':'var(--border)'}">
              </div>`).join('')}
          </div>
          ${_profEdit?`<button class="btn btn-green" style="margin-top:20px" onclick="saveProf()">✓ Save Changes</button>`:''}
        </div>
        <div class="grid-3col">
          ${[{e:'📦',l:'My Orders',s:`${orders.length} orders`,to:'orders',c:'var(--blue)'},{e:'💝',l:'Wishlist',s:`${(u.wishlist||[]).length} items`,to:'wishlist',c:'var(--red)'},{e:'🎟️',l:'Coupons',s:'4 available',to:'',c:'#388e3c'}].map(item=>`
            <div style="background:#fff;border-radius:4px;padding:20px;box-shadow:var(--shadow);display:flex;align-items:center;gap:14px">
              <div style="width:44px;height:44px;background:${item.c}22;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:22px">${item.e}</div>
              <div>
                ${item.to?`<div onclick="navigate('${item.to}')" style="font-size:14px;font-weight:700;cursor:pointer">${item.l}</div>`:`<div style="font-size:14px;font-weight:700">${item.l}</div>`}
                <div style="font-size:12px;color:var(--gray)">${item.s}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </div>`;
}

function toggleProfEdit() { _profEdit=!_profEdit; renderProfile(getUser()); }

function saveProf() {
  const g = id => document.getElementById(id)?.value||'';
  const u   = getUser();
  const users = DB.getUsers();
  const user  = users.find(x=>x._id===u._id);
  if (!user) return;
  user.name  = g('pf-name');
  user.phone = g('pf-phone');
  user.address = { street:g('pf-street'), city:g('pf-city'), state:g('pf-state'), pincode:g('pf-pincode'), country:'India' };
  DB.saveUsers(users);
  saveSession(user);
  renderHeader();
  _profEdit=false;
  renderProfile(user);
  toast('Profile updated! ✅','success');
}

// ════════ ORDER DETAIL (linked from orders page) ══════════════
register('order-detail', (params={}) => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  const order = DB.getOrders().find(o=>o._id===params.orderId);
  if (!order || (order.userId!==u._id && u.role!=='admin')) { navigate('orders'); return; }

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container" style="max-width:800px">
        <div class="breadcrumb">
          <span onclick="navigate('orders')" style="cursor:pointer;color:var(--blue)">My Orders</span> › Order Details
        </div>

        <div class="section" style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
            <div>
              <h2 style="font-size:18px;font-weight:800;margin:0 0 4px">Order #${order._id.slice(-8).toUpperCase()}</h2>
              <p style="font-size:13px;color:var(--gray);margin:0">Placed on ${new Date(order.createdAt).toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'})}</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              ${chip(order.orderStatus)} ${chip(order.paymentStatus)}
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 320px;gap:16px;align-items:start">
          <div>
            <!-- Items -->
            <div class="section">
              <h3 style="font-size:15px;font-weight:700;margin-bottom:16px">Order Items</h3>
              ${(order.items||[]).map(item=>`
                <div style="display:flex;gap:16px;padding:12px 0;border-bottom:1px solid #f5f5f5;cursor:pointer" onclick="navigate('product',{slug:'${item.slug||''}' })">
                  <img src="${item.image}" style="width:72px;height:72px;object-fit:cover;border-radius:6px;background:#f5f5f5;flex-shrink:0" onerror="this.src='https://placehold.co/72'">
                  <div style="flex:1">
                    <div style="font-size:14px;font-weight:600;margin-bottom:4px">${item.name}</div>
                    <div style="font-size:13px;color:var(--gray)">Qty: ${item.quantity} × ${fmt(item.price)}</div>
                    <div style="font-size:14px;font-weight:700;color:var(--text);margin-top:4px">${fmt(item.price*item.quantity)}</div>
                  </div>
                </div>`).join('')}
            </div>

            <!-- Shipping Address -->
            <div class="section">
              <h3 style="font-size:15px;font-weight:700;margin-bottom:12px">📍 Delivery Address</h3>
              <p style="font-size:14px;color:#555;line-height:1.8">
                ${order.shippingAddress?.street}<br>
                ${order.shippingAddress?.city}, ${order.shippingAddress?.state}<br>
                ${order.shippingAddress?.pincode}, ${order.shippingAddress?.country||'India'}
              </p>
            </div>

            <!-- Payment -->
            <div class="section">
              <h3 style="font-size:15px;font-weight:700;margin-bottom:12px">💳 Payment Information</h3>
              <div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:8px">
                <span style="color:var(--gray)">Payment Method</span>
                <span style="font-weight:600;text-transform:capitalize">${order.paymentMethod}</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:14px">
                <span style="color:var(--gray)">Payment Status</span>
                ${chip(order.paymentStatus)}
              </div>
              ${order.couponCode?`
              <div style="display:flex;justify-content:space-between;font-size:14px;margin-top:8px">
                <span style="color:var(--gray)">Coupon Applied</span>
                <span style="font-family:monospace;font-weight:700;color:var(--blue)">${order.couponCode}</span>
              </div>`:''}
            </div>
          </div>

          <!-- Price Summary -->
          <div class="price-box">
            <h3 style="font-size:13px;font-weight:700;color:var(--gray);text-transform:uppercase;letter-spacing:.5px;margin:0 0 16px">Price Details</h3>
            ${[['Subtotal',fmt(order.subtotal||order.totalPrice)],['Delivery',order.shippingPrice===0?'FREE':fmt(order.shippingPrice||0)],['Discount',order.discountAmount>0?`−${fmt(order.discountAmount)}`:'−₹0']].map(([l,v])=>`
              <div class="price-row"><span style="color:#555">${l}</span><span style="font-weight:600">${v}</span></div>`).join('')}
            <div class="price-total"><span>Total Paid</span><span>${fmt(order.totalPrice)}</span></div>
            <button onclick="navigate('track-order',{orderId:'${order._id}'})" class="btn btn-blue" style="width:100%;margin-top:16px;padding:11px 0">
              📦 Track Order
            </button>
            ${order.orderStatus==='Delivered'?`
            <button onclick="reorderItems('${order._id}')" class="btn btn-outline" style="width:100%;margin-top:10px;padding:11px 0">
              🔄 Reorder
            </button>`:''}
          </div>
        </div>
      </div>
    </div>`;
});

function reorderItems(orderId) {
  const order = DB.getOrders().find(o=>o._id===orderId);
  if (!order) return;
  const products = DB.getProducts();
  let added = 0;
  order.items.forEach(item=>{
    const p = products.find(x=>x._id===item.productId);
    if (!p || !p.countInStock) return;
    const existing = App.cart.items.find(i=>i.productId===item.productId);
    if (existing) existing.quantity = Math.min(p.countInStock, existing.quantity+item.quantity);
    else App.cart.items.push({ productId:item.productId, quantity:item.quantity, price:p.price, name:p.name, image:p.images?.[0]?.url||'', slug:p.slug, brand:p.brand });
    added++;
  });
  saveCart();
  if (added) { toast(`${added} item(s) added to cart! 🛒`,'success'); navigate('cart'); }
  else toast('No items available to reorder','error');
}
