// ═══════════════════════════════════════════════════════════════
//  extra-pages.js  — Flash Sale · Compare · Coupons ·
//                    Notifications · Order Tracking
// ═══════════════════════════════════════════════════════════════

// ════════ FLASH SALE PAGE ═════════════════════════════════════
register('flash-sale', () => {
  const sales    = DB.getFlashSales();
  const products = DB.getProducts().filter(p=>p.isActive);
  const active   = sales.filter(fs=>fs.endTime>Date.now()).map(fs=>{
    const p = products.find(x=>x._id===fs.productId);
    return p ? { ...p, flashPrice:fs.discountedPrice, flashEndTime:fs.endTime, flashStock:fs.stock, fsId:fs._id } : null;
  }).filter(Boolean);

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container">
        <div style="background:linear-gradient(135deg,#b71c1c,#d32f2f);border-radius:8px;padding:24px 28px;margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px">
          <div>
            <h1 style="font-family:'Playfair Display',serif;font-size:32px;font-weight:900;color:#fff;margin:0 0 4px">⚡ Flash Sale</h1>
            <p style="color:rgba(255,255,255,.8);font-size:14px;margin:0">Limited time deals — grab them before they're gone!</p>
          </div>
          <div style="background:rgba(255,255,255,.1);border-radius:8px;padding:12px 20px;text-align:center">
            <div style="font-size:11px;color:rgba(255,255,255,.7);font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Today's Flash Sale Ends In</div>
            <div id="main-flash-timer" style="font-size:24px;font-weight:900;color:#ffe500;font-family:monospace">--:--:--</div>
          </div>
        </div>

        ${!active.length ? `
          <div class="empty"><div class="empty-icon">⚡</div><h2>No Active Flash Sales</h2><p style="color:var(--gray)">Check back later for amazing deals!</p></div>` : `
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
            ${active.map(p => {
              const disc = pct(p.price, p.flashPrice);
              return `
                <div style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:var(--shadow);border:2px solid #d32f2f;position:relative">
                  <div style="background:linear-gradient(135deg,#b71c1c,#d32f2f);padding:6px 12px;display:flex;justify-content:space-between;align-items:center">
                    <span style="background:#ffe500;color:#b71c1c;font-size:11px;font-weight:900;padding:2px 8px;border-radius:3px">⚡ FLASH ${disc}% OFF</span>
                    <span id="fs-timer-${p._id}" style="font-size:11px;color:#fff;font-weight:700;font-family:monospace">--:--</span>
                  </div>
                  <div onclick="navigate('product',{slug:'${p.slug}'})" style="cursor:pointer;height:180px;overflow:hidden;background:#f5f5f5">
                    <img src="${p.images?.[0]?.url}" style="width:100%;height:100%;object-fit:cover" onerror="this.src='https://placehold.co/300x180'">
                  </div>
                  <div style="padding:14px">
                    <div style="font-size:12px;color:var(--gray);font-weight:600;text-transform:uppercase;margin-bottom:4px">${p.brand}</div>
                    <div style="font-size:14px;font-weight:600;margin-bottom:8px;cursor:pointer" onclick="navigate('product',{slug:'${p.slug}'})">${p.name}</div>
                    <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:8px">
                      <span style="font-size:22px;font-weight:900;color:#d32f2f">${fmt(p.flashPrice)}</span>
                      <span style="font-size:13px;color:var(--gray);text-decoration:line-through">${fmt(p.price)}</span>
                    </div>
                    <div style="margin-bottom:10px">
                      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--gray);margin-bottom:4px">
                        <span>Stock: ${p.flashStock} left</span>
                        <span>${Math.max(0,100-Math.round((p.flashStock/20)*100))}% sold</span>
                      </div>
                      <div style="height:6px;background:#e0e0e0;border-radius:3px;overflow:hidden">
                        <div style="width:${Math.min(100,Math.round((p.flashStock/20)*100))}%;height:100%;background:#d32f2f;border-radius:3px"></div>
                      </div>
                    </div>
                    <button onclick="addToCart('${p._id}',event)" style="width:100%;padding:10px 0;background:#d32f2f;color:#fff;border:none;border-radius:4px;font-size:13px;font-weight:700;cursor:pointer">
                      🛒 ADD TO CART
                    </button>
                  </div>
                </div>`;
            }).join('')}
          </div>`}
      </div>
    </div>`;

  // Start all timers
  const maxEnd = active.length ? Math.min(...active.map(p=>p.flashEndTime)) : Date.now();
  const mainT  = document.getElementById('main-flash-timer');
  if (mainT) {
    (function tick() {
      const left = maxEnd - Date.now();
      if (left<=0) { mainT.textContent='ENDED'; return; }
      const h=String(Math.floor(left/3600000)).padStart(2,'0');
      const m=String(Math.floor((left%3600000)/60000)).padStart(2,'0');
      const s=String(Math.floor((left%60000)/1000)).padStart(2,'0');
      mainT.textContent=`${h}:${m}:${s}`;
      if(document.contains(mainT)) setTimeout(tick,1000);
    })();
  }
  active.forEach(p=>{
    const el = document.getElementById(`fs-timer-${p._id}`);
    if (!el) return;
    (function tick() {
      const left = p.flashEndTime - Date.now();
      if (left<=0) { el.textContent='ENDED'; return; }
      const m=String(Math.floor(left/60000)).padStart(2,'0');
      const s=String(Math.floor((left%60000)/1000)).padStart(2,'0');
      el.textContent=`${m}:${s}`;
      if(document.contains(el)) setTimeout(tick,1000);
    })();
  });
});

// ════════ COMPARE PRODUCTS ════════════════════════════════════
register('compare', () => {
  const products = DB.getProducts().filter(p=>p.isActive);
  const items    = App.compareList.map(id=>products.find(p=>p._id===id)).filter(Boolean);

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container">
        <div class="section">
          <h2 style="font-size:22px;font-weight:800;margin-bottom:20px">⚖️ Product Comparison</h2>
          ${!items.length?`
            <div class="empty">
              <div class="empty-icon">⚖️</div>
              <h2>No Products to Compare</h2>
              <p style="color:var(--gray);margin-bottom:20px">Browse products and click "Compare" to add them here.</p>
              <button class="btn btn-blue" onclick="navigate('products')">Browse Products</button>
            </div>` : `
            <div style="overflow-x:auto">
              <table style="min-width:600px">
                <thead>
                  <tr>
                    <th style="width:160px;background:#f9f9f9">Feature</th>
                    ${items.map(p=>`<th style="text-align:center">
                      <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
                        <img src="${p.images?.[0]?.url}" style="width:80px;height:80px;object-fit:cover;border-radius:8px" onerror="this.src='https://placehold.co/80'">
                        <span style="font-size:13px;font-weight:700;max-width:150px;text-align:center">${p.name}</span>
                        <button onclick="toggleCompare('${p._id}',false);navigate('compare')" style="font-size:11px;color:var(--red);background:none;border:1px solid var(--red);padding:3px 10px;border-radius:10px;cursor:pointer">Remove</button>
                      </div>
                    </th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  <tr><td style="font-weight:600;color:var(--gray)">Price</td>${items.map(p=>`<td style="text-align:center;font-weight:800;font-size:16px">${fmt(p.price)}</td>`).join('')}</tr>
                  <tr><td style="font-weight:600;color:var(--gray)">Brand</td>${items.map(p=>`<td style="text-align:center">${p.brand}</td>`).join('')}</tr>
                  <tr><td style="font-weight:600;color:var(--gray)">Category</td>${items.map(p=>`<td style="text-align:center">${p.category}</td>`).join('')}</tr>
                  <tr><td style="font-weight:600;color:var(--gray)">Rating</td>${items.map(p=>`<td style="text-align:center"><span style="background:#388e3c;color:#fff;font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px">${(p.rating||0).toFixed(1)} ★</span></td>`).join('')}</tr>
                  <tr><td style="font-weight:600;color:var(--gray)">Reviews</td>${items.map(p=>`<td style="text-align:center">${(p.numReviews||0).toLocaleString('en-IN')}</td>`).join('')}</tr>
                  <tr><td style="font-weight:600;color:var(--gray)">Stock</td>${items.map(p=>`<td style="text-align:center;color:${p.countInStock>0?'#388e3c':'var(--red)'}">${p.countInStock>0?p.countInStock+' units':'Out of Stock'}</td>`).join('')}</tr>
                  ${Object.keys(items[0]?.specs||{}).map(key=>`
                    <tr><td style="font-weight:600;color:var(--gray)">${key}</td>${items.map(p=>`<td style="text-align:center;font-size:13px">${p.specs?.[key]||'—'}</td>`).join('')}</tr>`).join('')}
                  <tr><td></td>${items.map(p=>`<td style="text-align:center;padding:16px">
                    <button onclick="addToCart('${p._id}',event)" style="padding:9px 18px;background:var(--yellow);color:#fff;border:none;border-radius:4px;font-size:13px;font-weight:700;cursor:pointer">Add to Cart</button>
                  </td>`).join('')}</tr>
                </tbody>
              </table>
            </div>`}
        </div>
      </div>
    </div>`;
});

// ════════ COUPONS PAGE ════════════════════════════════════════
register('coupons', () => {
  const coupons = DB.getCoupons().filter(c=>c.isActive);
  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container" style="max-width:800px">
        <div class="section"><h2 style="font-size:20px;font-weight:800;margin:0">🎟️ Available Coupons</h2></div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${coupons.map(c=>`
            <div style="background:#fff;border-radius:8px;padding:20px 24px;box-shadow:var(--shadow);display:flex;align-items:center;gap:20px;border:2px dashed #e0e0e0;position:relative;overflow:hidden">
              <div style="position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--blue)"></div>
              <div style="width:80px;height:80px;border-radius:50%;background:#e3f2fd;display:flex;align-items:center;justify-content:center;flex-shrink:0">
                <span style="font-size:32px">${c.type==='percentage'?'%':'₹'}</span>
              </div>
              <div style="flex:1">
                <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:6px">
                  <span style="font-family:monospace;font-size:18px;font-weight:900;color:var(--blue);background:#e3f2fd;padding:4px 12px;border-radius:4px;letter-spacing:1px">${c.code}</span>
                  <span style="background:#e8f5e9;color:#388e3c;font-size:12px;font-weight:700;padding:2px 10px;border-radius:10px">Active</span>
                </div>
                <p style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:4px">${c.description}</p>
                <p style="font-size:12px;color:var(--gray)">Min order: ${fmt(c.minOrderAmount)} • ${c.type==='percentage'?`Up to ${fmt(c.maxDiscountAmount)} off`:`Flat ${fmt(c.value)} off`}</p>
              </div>
              <button onclick="copyCoupon('${c.code}')" style="background:var(--blue);color:#fff;border:none;padding:10px 20px;border-radius:4px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap">
                Copy Code
              </button>
            </div>`).join('')}
        </div>
        <div class="section" style="margin-top:16px">
          <h3 style="font-size:16px;font-weight:700;margin-bottom:16px">Redeem a Coupon Code</h3>
          <div style="display:flex;gap:8px">
            <input id="redeem-inp" class="inp" placeholder="Enter coupon code" style="flex:1;text-transform:uppercase;font-weight:700;letter-spacing:1px;font-family:monospace">
            <button class="btn btn-blue" onclick="validateCoupon()">Validate</button>
          </div>
          <div id="coupon-result" style="margin-top:12px"></div>
        </div>
      </div>
    </div>`;
});

function copyCoupon(code) {
  navigator.clipboard?.writeText(code).then(()=>toast(`Copied "${code}" to clipboard! 📋`,'success')).catch(()=>{
    toast(`Coupon code: ${code} — Copy it manually`,'info',5000);
  });
}

function validateCoupon() {
  const code    = document.getElementById('redeem-inp')?.value?.trim().toUpperCase();
  const resultEl = document.getElementById('coupon-result');
  if (!code) return;
  const c = DB.getCoupons().find(x=>x.code===code);
  if (!c) {
    resultEl.innerHTML = `<div style="background:#fce4ec;color:#c62828;padding:12px 16px;border-radius:6px;font-size:14px;font-weight:600">❌ Invalid coupon code</div>`;
    return;
  }
  if (!c.isActive) {
    resultEl.innerHTML = `<div style="background:#fff3e0;color:#e65100;padding:12px 16px;border-radius:6px;font-size:14px;font-weight:600">⚠️ This coupon is no longer active</div>`;
    return;
  }
  resultEl.innerHTML = `
    <div style="background:#e8f5e9;color:#2e7d32;padding:16px;border-radius:6px">
      <div style="font-size:15px;font-weight:700;margin-bottom:4px">✅ Valid Coupon!</div>
      <div style="font-size:13px">${c.description}</div>
      <div style="font-size:12px;margin-top:4px;color:#388e3c">Min order: ${fmt(c.minOrderAmount)}</div>
      <button onclick="navigate('cart')" class="btn btn-green" style="margin-top:12px;padding:8px 20px;font-size:13px">Apply at Cart →</button>
    </div>`;
}

// ════════ NOTIFICATIONS ═══════════════════════════════════════
register('notifications', () => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  let notifs = DB.getNotifications().filter(x=>x.userId===u._id).reverse();
  // Mark all as read
  const all = DB.getNotifications();
  all.forEach(n=>{ if(n.userId===u._id) n.read=true; });
  DB.saveNotifications(all);

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container" style="max-width:700px">
        <div class="section">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <h2 style="font-size:20px;font-weight:800;margin:0">🔔 Notifications</h2>
            ${notifs.length?`<button onclick="clearNotifications()" style="background:none;border:1px solid var(--border);color:var(--gray);padding:6px 14px;border-radius:4px;font-size:13px;cursor:pointer">Clear All</button>`:''}
          </div>
        </div>
        ${!notifs.length?`
          <div class="empty"><div class="empty-icon">🔔</div><h3>No notifications yet</h3><p style="color:var(--gray)">We'll notify you about your orders and offers!</p></div>` :
          notifs.map(n=>`
            <div style="background:#fff;border-radius:4px;padding:16px 20px;margin-bottom:8px;box-shadow:var(--shadow);display:flex;gap:14px;align-items:flex-start">
              <div style="width:40px;height:40px;border-radius:50%;background:${n.type==='success'?'#e8f5e9':n.type==='error'?'#fce4ec':'#e3f2fd'};display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">
                ${n.type==='success'?'✅':n.type==='error'?'❌':'ℹ️'}
              </div>
              <div style="flex:1">
                <p style="font-size:14px;color:var(--text);margin-bottom:4px">${n.msg}</p>
                <p style="font-size:12px;color:var(--gray)">${timeAgo(n.createdAt)}</p>
              </div>
            </div>`).join('')}
      </div>
    </div>`;
});

function clearNotifications() {
  const u = getUser();
  const all = DB.getNotifications().filter(n=>n.userId!==u._id);
  DB.saveNotifications(all);
  navigate('notifications');
}

// ════════ ORDER TRACKING ══════════════════════════════════════
register('track-order', (params={}) => {
  const u = getUser();
  if (!u) { navigate('login'); return; }
  const order = params.orderId ? DB.getOrders().find(o=>o._id===params.orderId) : null;

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container" style="max-width:700px">
        <div class="section"><h2 style="font-size:20px;font-weight:800;margin:0">📦 Track Your Order</h2></div>

        ${!params.orderId?`
        <div class="section">
          <label class="lbl">Enter Order ID</label>
          <div style="display:flex;gap:8px">
            <input id="track-inp" class="inp" placeholder="e.g. _abc123def" style="flex:1">
            <button class="btn btn-blue" onclick="trackOrder()">Track</button>
          </div>
        </div>` : ''}

        ${order ? renderTrackingDetail(order) : params.orderId ? `
        <div class="section" style="text-align:center;padding:40px">
          <div style="font-size:48px;margin-bottom:16px">🔍</div>
          <h3>Order not found</h3><p style="color:var(--gray)">Please check your order ID</p>
        </div>` : ''}
      </div>
    </div>`;
});

function renderTrackingDetail(o) {
  const STEPS   = ['Pending','Confirmed','Processing','Shipped','Delivered'];
  const curIdx  = STEPS.indexOf(o.orderStatus);
  const isCancelled = o.orderStatus === 'Cancelled';
  return `
    <div class="section">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:24px">
        <div>
          <div style="font-size:12px;color:var(--gray)">Order ID</div>
          <div style="font-size:15px;font-weight:700;color:var(--blue)">${o._id}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:12px;color:var(--gray)">Placed on</div>
          <div style="font-size:14px;font-weight:600">${new Date(o.createdAt).toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'})}</div>
        </div>
      </div>

      ${isCancelled?`
      <div style="background:#fce4ec;border-radius:8px;padding:20px;text-align:center;margin-bottom:24px">
        <div style="font-size:40px;margin-bottom:8px">❌</div>
        <h3 style="color:#c62828">Order Cancelled</h3>
        <p style="color:#c62828;font-size:13px">This order has been cancelled.</p>
      </div>` : `
      <!-- Progress bar -->
      <div style="position:relative;margin-bottom:32px;padding-top:8px">
        <div style="display:flex;justify-content:space-between;position:relative;z-index:1">
          ${STEPS.map((step,i)=>`
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;flex:1">
              <div style="width:32px;height:32px;border-radius:50%;background:${i<=curIdx?'#388e3c':'#e0e0e0'};display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:700;position:relative;z-index:2">
                ${i<curIdx?'✓':i===curIdx?'●':i+1}
              </div>
              <span style="font-size:11px;font-weight:${i<=curIdx?700:400};color:${i<=curIdx?'#388e3c':'var(--gray)'};text-align:center">${step}</span>
            </div>`).join('')}
        </div>
        <div style="position:absolute;top:24px;left:10%;right:10%;height:3px;background:#e0e0e0;z-index:0">
          <div style="height:100%;background:#388e3c;transition:width .5s;width:${curIdx<0?0:Math.min(100,(curIdx/(STEPS.length-1))*100)}%"></div>
        </div>
      </div>`}

      <!-- Items -->
      <div style="border-top:1px solid #f0f0f0;padding-top:16px">
        ${(o.items||[]).map(item=>`
          <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">
            <img src="${item.image}" style="width:56px;height:56px;object-fit:cover;border-radius:6px;background:#f5f5f5" onerror="this.src='https://placehold.co/56'">
            <div style="flex:1">
              <div style="font-size:14px;font-weight:600">${item.name}</div>
              <div style="font-size:13px;color:var(--gray)">Qty: ${item.quantity} × ${fmt(item.price)}</div>
            </div>
            <div style="font-size:14px;font-weight:700">${fmt(item.price*item.quantity)}</div>
          </div>`).join('')}
      </div>

      <div style="border-top:1px solid #f0f0f0;padding-top:14px;margin-top:4px">
        <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:800">
          <span>Order Total</span><span>${fmt(o.totalPrice)}</span>
        </div>
      </div>

      <!-- Shipping address -->
      <div style="margin-top:16px;padding:14px;background:#f9f9f9;border-radius:8px">
        <div style="font-size:13px;font-weight:700;margin-bottom:6px">📍 Delivery Address</div>
        <div style="font-size:13px;color:#555">${o.shippingAddress?.street}, ${o.shippingAddress?.city}, ${o.shippingAddress?.state} - ${o.shippingAddress?.pincode}</div>
      </div>
    </div>`;
}

function trackOrder() {
  const id = document.getElementById('track-inp')?.value?.trim();
  if (!id) { toast('Please enter an order ID','error'); return; }
  navigate('track-order', { orderId: id });
}
