// ═══════════════════════════════════════════════════════════════
//  product-detail.js  —  full product page with Q&A, compare
// ═══════════════════════════════════════════════════════════════
let _dImg = 0;

register('product', (params={}) => {
  if (!params.slug) { navigate('products'); return; }
  const p = DB.getProducts().find(x=>x.slug===params.slug && x.isActive);
  if (!p) { navigate('products'); return; }
  _dImg = 0;
  DB.addRecentlyViewed(p._id);
  renderDetail(p);
});

function renderDetail(p) {
  const u      = getUser();
  const inWish = (u?.wishlist||[]).includes(p._id);
  const inCart = App.cart.items.some(i=>i.productId===p._id);
  const disc   = pct(p.originalPrice, p.price);
  const specs  = p.specs ? Object.entries(p.specs) : [];
  const qa     = DB.getQA().filter(x=>x.productId===p._id);
  const allP   = DB.getProducts().filter(x=>x.isActive && x.category===p.category && x._id!==p._id).slice(0,4);

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px 0">
      <div class="container">

        <!-- Breadcrumb -->
        <div class="breadcrumb">
          <span onclick="navigate('home')" style="cursor:pointer;color:var(--blue)">Home</span> ›
          <span onclick="navigate('products',{category:'${p.category}'})" style="cursor:pointer;color:var(--blue)">${p.category}</span> ›
          <span>${p.name.slice(0,40)}…</span>
        </div>

        <div class="detail-layout">
          <!-- Image panel -->
          <div class="detail-img-panel">
            <div class="detail-img-main" id="main-img-wrap">
              <img id="d-main-img" src="${p.images?.[0]?.url||''}" alt="${p.name}"
                onerror="this.src='https://placehold.co/400x400/f5f5f5/999?text=No+Image'">
            </div>
            ${p.images?.length>1?`
            <div class="thumb-row">
              ${p.images.map((im,i)=>`
                <div class="thumb${i===0?' active':''}" id="th-${i}" onclick="setDImg(${i},'${p._id}')">
                  <img src="${im.url}" alt="" onerror="this.src='https://placehold.co/60'">
                </div>`).join('')}
            </div>`:''}
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:${p.images?.length>1?'0':'16px'}">
              <button id="d-add-btn" onclick="detailAddCart('${p._id}')" ${!p.countInStock?'disabled':''}
                style="padding:13px 0;background:${!p.countInStock?'#e0e0e0':inCart?'#fff8e1':'#ff9f00'};color:${inCart&&p.countInStock?'#ff9f00':'#fff'};border:${inCart&&p.countInStock?'1.5px solid #ff9f00':'none'};border-radius:4px;font-size:14px;font-weight:800;cursor:${!p.countInStock?'not-allowed':'pointer'}">
                🛒 ${inCart?'GO TO CART':'ADD TO CART'}
              </button>
              <button onclick="detailBuyNow('${p._id}')" ${!p.countInStock?'disabled':''}
                style="padding:13px 0;background:${!p.countInStock?'#e0e0e0':'#fb641b'};color:#fff;border:none;border-radius:4px;font-size:14px;font-weight:800;cursor:${!p.countInStock?'not-allowed':'pointer'}">
                ⚡ BUY NOW
              </button>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
              <button onclick="toggleWishDetail('${p._id}')" id="d-wish-btn"
                style="padding:10px 0;background:none;border:1.5px solid var(--border);border-radius:4px;font-size:13px;font-weight:600;cursor:pointer;color:${inWish?'#ff6161':'#555'}">
                ${inWish?'❤️ WISHLISTED':'🤍 WISHLIST'}
              </button>
              <button onclick="toggleCompare('${p._id}',!App.compareList.includes('${p._id}'));updateCompareBar()"
                style="padding:10px 0;background:none;border:1.5px solid var(--border);border-radius:4px;font-size:13px;font-weight:600;cursor:pointer;color:var(--blue)">
                ⚖️ COMPARE
              </button>
            </div>
          </div>

          <!-- Info panel -->
          <div style="background:#fff;border-radius:4px;padding:28px;box-shadow:var(--shadow)">
            <div style="font-size:12px;color:var(--gray);font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">${p.brand}</div>
            <h1 style="font-size:22px;font-weight:700;margin:0 0 12px;line-height:1.3">${p.name}</h1>

            <!-- Rating row -->
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px;padding-bottom:20px;border-bottom:1px solid #f0f0f0;flex-wrap:wrap">
              <span style="background:#388e3c;color:#fff;font-size:13px;font-weight:700;padding:3px 8px;border-radius:3px">${(p.rating||0).toFixed(1)} ★</span>
              <span style="font-size:14px;color:var(--gray)">${(p.numReviews||0).toLocaleString('en-IN')} ratings</span>
              <span style="color:#ddd">|</span>
              <span style="font-size:13px;color:var(--gray)">${(p.numSold||0).toLocaleString('en-IN')} sold</span>
              ${p.countInStock < 10 && p.countInStock > 0 ? `<span style="background:#fce4ec;color:#c62828;font-size:12px;font-weight:700;padding:2px 8px;border-radius:10px">Only ${p.countInStock} left!</span>` : ''}
            </div>

            <!-- Price block -->
            <div style="margin-bottom:20px">
              <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">
                <span style="font-size:32px;font-weight:900">${fmt(p.price)}</span>
                ${p.originalPrice>p.price?`
                  <span style="font-size:16px;color:var(--gray);text-decoration:line-through">${fmt(p.originalPrice)}</span>
                  <span style="font-size:20px;font-weight:700;color:#388e3c">${disc}% off</span>` : ''}
              </div>
              ${p.originalPrice>p.price?`<p style="font-size:14px;color:#388e3c;font-weight:600;margin-top:4px">You save ${fmt(p.originalPrice-p.price)}! 🎉</p>`:''}
              <p style="font-size:12px;color:var(--gray);margin-top:4px">Inclusive of all taxes</p>
            </div>

            <!-- Offers -->
            <div style="background:#f9f9f9;border-radius:8px;padding:16px 20px;margin-bottom:20px;border-left:3px solid #388e3c">
              <div style="font-weight:700;margin-bottom:10px;font-size:14px;color:#388e3c">🏷️ Available Offers</div>
              ${['Bank Offer: 5% cashback on HDFC Credit Card, up to ₹750. Min txn ₹5000',
                 'No Cost EMI on select cards — 3, 6 or 12 months',
                 'Use coupon WELCOME10 for extra 10% off (max ₹200)',
                 'Buy 2 get 10% off — add eligible items to cart'].map(o=>`
                <div style="display:flex;gap:8px;margin-bottom:6px;font-size:13px">
                  <span style="color:#388e3c;flex-shrink:0">✦</span>${o}
                </div>`).join('')}
            </div>

            ${badgeHtml(p.badge)?`<div style="margin-bottom:16px">${badgeHtml(p.badge)}</div>`:''}

            <!-- Stock -->
            <div style="margin-bottom:16px;display:flex;align-items:center;gap:8px">
              <span style="font-size:14px;font-weight:600;color:${p.countInStock>10?'#388e3c':p.countInStock>0?'#ff9f00':'var(--red)'}">
                ${p.countInStock>10?'✓ In Stock':p.countInStock>0?`⚠ Only ${p.countInStock} left!`:'✗ Out of Stock'}
              </span>
              ${p.countInStock>0?`<span style="font-size:12px;color:var(--gray)">SKU: ${p.sku||p._id.slice(-6).toUpperCase()}</span>`:''}
            </div>

            <!-- Qty selector -->
            ${p.countInStock>0?`
            <div style="margin-bottom:20px;display:flex;align-items:center;gap:12px">
              <span style="font-size:14px;color:#555;font-weight:600">Qty:</span>
              <div class="qty-ctrl">
                <button onclick="chgDQty(-1)">−</button>
                <span id="d-qty">1</span>
                <button onclick="chgDQty(1,${Math.min(p.countInStock,10)})">+</button>
              </div>
              <span style="font-size:12px;color:var(--gray)">(Max 10 per order)</span>
            </div>`:''}

            <!-- Description -->
            <h3 style="font-size:15px;font-weight:700;margin-bottom:10px;color:var(--text)">About this product</h3>
            <p style="font-size:14px;color:#555;line-height:1.8;margin-bottom:20px">${p.description}</p>

            <!-- Specs table -->
            ${specs.length?`
            <h3 style="font-size:15px;font-weight:700;margin-bottom:10px">Specifications</h3>
            <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
              ${specs.map(([k,v],i)=>`
                <tr style="background:${i%2===0?'#f9f9f9':'#fff'}">
                  <td style="font-size:13px;font-weight:600;color:var(--gray);padding:10px 16px;width:35%;border-right:1px solid #f0f0f0">${k}</td>
                  <td style="font-size:13px;padding:10px 16px">${v}</td>
                </tr>`).join('')}
            </table>`:'' }

            <!-- Tags -->
            ${(p.tags||[]).length?`
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${p.tags.map(t=>`<span style="background:#f0f4ff;color:var(--blue);font-size:12px;font-weight:600;padding:4px 12px;border-radius:20px;cursor:pointer" onclick="navigate('products',{search:'${t}'})">#${t}</span>`).join('')}
            </div>`:'' }
          </div>
        </div>

        <!-- Tabs: Reviews / Q&A -->
        <div style="background:#fff;border-radius:4px;box-shadow:var(--shadow);margin-bottom:20px">
          <div style="display:flex;border-bottom:2px solid #f0f0f0">
            <button id="tab-rev" onclick="switchTab('reviews')" style="padding:16px 28px;background:none;border:none;border-bottom:3px solid var(--blue);font-size:14px;font-weight:700;color:var(--blue);cursor:pointer;margin-bottom:-2px">
              Reviews (${(p.reviews||[]).length})
            </button>
            <button id="tab-qa" onclick="switchTab('qa')" style="padding:16px 28px;background:none;border:none;border-bottom:3px solid transparent;font-size:14px;font-weight:700;color:var(--gray);cursor:pointer;margin-bottom:-2px">
              Q&A (${qa.length})
            </button>
          </div>
          <div id="tab-content" style="padding:28px">
            ${reviewsTabHtml(p, u)}
          </div>
        </div>

        <!-- Similar products -->
        ${allP.length?`
        <div class="section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
            <h2 style="font-family:'Playfair Display',serif;font-size:20px;font-weight:800">Similar Products</h2>
          </div>
          <div class="grid-4">${allP.map(productCardHtml).join('')}</div>
        </div>`:''}

      </div>
    </div>`;
}

// ── Tab switching ──────────────────────────────────────────────
function switchTab(tab) {
  const p   = DB.getProducts().find(x=>x._id===App.currentParams?.pid||true);
  const u   = getUser();
  const pid = document.querySelector('.detail-img-panel')?.closest('[data-pid]')?.dataset.pid
    || document.getElementById('d-add-btn')?.getAttribute('onclick')?.match(/'([^']+)'/)?.[1];
  const qa  = DB.getQA();

  // get current product slug from breadcrumb
  const slugEl = document.querySelector('.breadcrumb span:last-child');

  document.getElementById('tab-rev').style.color = tab==='reviews'?'var(--blue)':'var(--gray)';
  document.getElementById('tab-rev').style.borderBottomColor = tab==='reviews'?'var(--blue)':'transparent';
  document.getElementById('tab-qa').style.color  = tab==='qa'?'var(--blue)':'var(--gray)';
  document.getElementById('tab-qa').style.borderBottomColor  = tab==='qa'?'var(--blue)':'transparent';

  // find product from current page state
  const allP   = DB.getProducts();
  const curSlug = location.hash || '';
  let curProduct = allP.find(x=>x.slug===App.currentParams?.slug);

  if (!curProduct) return;

  document.getElementById('tab-content').innerHTML = tab==='reviews'
    ? reviewsTabHtml(curProduct, getUser())
    : qaTabHtml(curProduct, getUser());
}

function reviewsTabHtml(p, u) {
  const reviews = p.reviews||[];
  const avgRating = reviews.length ? reviews.reduce((s,r)=>s+r.rating,0)/reviews.length : 0;
  const dist = [5,4,3,2,1].map(n=>({ n, count: reviews.filter(r=>r.rating===n).length }));

  return `
    <h2 style="font-size:20px;font-weight:800;margin-bottom:20px">Customer Reviews (${reviews.length})</h2>
    ${reviews.length?`
    <!-- Rating summary -->
    <div style="display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center;margin-bottom:28px;padding:20px;background:#f9f9f9;border-radius:8px">
      <div style="text-align:center">
        <div style="font-size:56px;font-weight:900;color:var(--text);line-height:1">${avgRating.toFixed(1)}</div>
        <div style="color:#ff9f00;font-size:20px">${'★'.repeat(Math.round(avgRating))}${'☆'.repeat(5-Math.round(avgRating))}</div>
        <div style="font-size:12px;color:var(--gray);margin-top:4px">${reviews.length} reviews</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${dist.map(d=>{
          const w = reviews.length ? Math.round((d.count/reviews.length)*100) : 0;
          return `<div style="display:flex;align-items:center;gap:10px;font-size:13px">
            <span style="color:#ff9f00;width:30px">${d.n}★</span>
            <div style="flex:1;height:8px;background:#e0e0e0;border-radius:4px;overflow:hidden">
              <div style="width:${w}%;height:100%;background:#ff9f00;border-radius:4px"></div>
            </div>
            <span style="color:var(--gray);width:30px">${d.count}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`:'<p style="color:var(--gray);margin-bottom:20px">No reviews yet — be the first to review!</p>'}

    <!-- Review list -->
    <div id="review-list">
      ${reviews.slice(0,5).map(r=>`
        <div style="padding:16px 0;border-bottom:1px solid #f0f0f0">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;flex-wrap:wrap;gap:8px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="width:36px;height:36px;border-radius:50%;background:var(--blue);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">${r.name?.[0]?.toUpperCase()}</div>
              <div>
                <div style="font-weight:700;font-size:14px">${r.name}</div>
                <div style="font-size:12px;color:var(--gray)">${timeAgo(r.createdAt)}</div>
              </div>
            </div>
            <span style="background:#388e3c;color:#fff;font-size:12px;font-weight:700;padding:3px 8px;border-radius:3px">${r.rating} ★</span>
          </div>
          <p style="font-size:14px;color:#555;line-height:1.6">${r.comment}</p>
          <div style="display:flex;gap:16px;margin-top:8px">
            <button onclick="markHelpful(this)" style="background:none;border:1px solid var(--border);color:var(--gray);padding:4px 12px;border-radius:4px;font-size:12px;cursor:pointer">👍 Helpful (${r.helpful||0})</button>
          </div>
        </div>`).join('')}
    </div>
    ${reviews.length>5?`<button onclick="loadMoreReviews('${p._id}')" style="margin-top:16px;background:none;border:1px solid var(--blue);color:var(--blue);padding:10px 24px;border-radius:4px;font-size:13px;font-weight:700;cursor:pointer">Load More Reviews</button>`:''}

    <!-- Write review form -->
    ${u?`
    <div style="margin-top:24px;background:#f9f9f9;border-radius:8px;padding:24px">
      <h3 style="font-size:15px;font-weight:700;margin-bottom:16px">Write a Review</h3>
      <div class="form-group">
        <label class="lbl">Your Rating</label>
        <div style="display:flex;gap:8px;margin-bottom:4px" id="star-selector">
          ${[1,2,3,4,5].map(n=>`<span style="font-size:28px;cursor:pointer;color:#e0e0e0" onclick="setRevRating(${n})" data-val="${n}">★</span>`).join('')}
        </div>
        <input type="hidden" id="r-rating" value="0">
      </div>
      <div class="form-group">
        <label class="lbl">Review Title</label>
        <input id="r-title" class="inp" placeholder="Summarize your review in one line">
      </div>
      <div class="form-group">
        <textarea id="r-comment" rows="4" class="inp" placeholder="Tell others what you think about this product. Was it worth the price? Is it durable?" style="resize:vertical"></textarea>
      </div>
      <button class="btn btn-blue" onclick="submitReview('${p._id}')">Submit Review</button>
    </div>` : `
    <div style="margin-top:20px;padding:16px;background:#f9f9f9;border-radius:8px;text-align:center">
      <span onclick="navigate('login')" style="color:var(--blue);font-weight:700;font-size:14px;cursor:pointer">Login to write a review</span>
    </div>`}`;
}

function qaTabHtml(p, u) {
  const qa = DB.getQA().filter(x=>x.productId===p._id);
  return `
    <h2 style="font-size:20px;font-weight:800;margin-bottom:20px">Questions & Answers (${qa.length})</h2>
    <div style="margin-bottom:20px">
      ${qa.length?qa.map(item=>`
        <div style="padding:16px 0;border-bottom:1px solid #f0f0f0">
          <div style="display:flex;gap:10px;margin-bottom:10px">
            <span style="background:#e3f2fd;color:var(--blue);font-size:12px;font-weight:700;padding:2px 8px;border-radius:10px;height:fit-content;flex-shrink:0">Q</span>
            <div>
              <p style="font-size:14px;font-weight:600;margin-bottom:4px">${item.question}</p>
              <p style="font-size:12px;color:var(--gray)">Asked by ${item.askedBy} • ${timeAgo(item.createdAt)}</p>
            </div>
          </div>
          ${item.answers?.length?item.answers.map(a=>`
            <div style="display:flex;gap:10px;margin-left:24px;margin-top:8px">
              <span style="background:#e8f5e9;color:#388e3c;font-size:12px;font-weight:700;padding:2px 8px;border-radius:10px;height:fit-content;flex-shrink:0">A</span>
              <div>
                <p style="font-size:14px;color:#555">${a.answer}</p>
                <p style="font-size:12px;color:var(--gray)">by ${a.answeredBy} • ${timeAgo(a.createdAt)}</p>
              </div>
            </div>`).join(''):'<p style="font-size:13px;color:var(--gray);margin-left:24px;margin-top:6px">No answers yet.</p>'}
        </div>`).join(''):`<p style="color:var(--gray)">No questions yet. Be the first to ask!</p>`}
    </div>
    ${u?`
    <div style="background:#f9f9f9;border-radius:8px;padding:20px">
      <h3 style="font-size:15px;font-weight:700;margin-bottom:14px">Ask a Question</h3>
      <div class="form-group">
        <textarea id="qa-question" rows="2" class="inp" placeholder="What would you like to know about this product?" style="resize:vertical"></textarea>
      </div>
      <button class="btn btn-blue" onclick="submitQuestion('${p._id}')">Ask Question</button>
    </div>`:
    `<div style="padding:16px;background:#f9f9f9;border-radius:8px;text-align:center"><span onclick="navigate('login')" style="color:var(--blue);font-weight:700;cursor:pointer">Login to ask a question</span></div>`}`;
}

// ── Actions ────────────────────────────────────────────────────
function setDImg(i, pid) {
  _dImg = i;
  const p = DB.getProducts().find(x=>x._id===pid);
  if (!p) return;
  document.getElementById('d-main-img').src = p.images[i].url;
  document.querySelectorAll('.thumb').forEach((t,ti)=>t.classList.toggle('active',ti===i));
}
function chgDQty(d, max=99) {
  const el = document.getElementById('d-qty');
  if (!el) return;
  el.textContent = Math.min(max, Math.max(1, Number(el.textContent)+d));
}
function detailAddCart(pid) {
  const qty = Number(document.getElementById('d-qty')?.textContent||1);
  const p   = DB.getProducts().find(x=>x._id===pid);
  if (!p) return;
  const existing = App.cart.items.find(i=>i.productId===pid);
  if (existing) {
    if (existing.quantity+qty > p.countInStock) { toast(`Only ${p.countInStock} in stock`,'error'); return; }
    existing.quantity += qty;
  } else {
    App.cart.items.push({ productId:pid, quantity:qty, price:p.price, name:p.name, image:p.images?.[0]?.url||'', slug:p.slug, brand:p.brand });
  }
  saveCart();
  toast('Added to cart! 🛒','success');
  const btn = document.getElementById('d-add-btn');
  if (btn) { btn.style.background='#fff8e1'; btn.style.color='#ff9f00'; btn.style.border='1.5px solid #ff9f00'; btn.textContent='🛒 GO TO CART'; }
}
function detailBuyNow(pid) { detailAddCart(pid); navigate('cart'); }
function toggleWishDetail(pid) {
  const u = getUser();
  if (!u) { toast('Please login first','info'); return; }
  const users = DB.getUsers(), user = users.find(x=>x._id===u._id);
  const idx   = (user.wishlist||[]).indexOf(pid);
  if (idx>-1) { user.wishlist.splice(idx,1); } else { user.wishlist.push(pid); }
  DB.saveUsers(users); saveSession(user);
  const inWish = user.wishlist.includes(pid);
  const btn = document.getElementById('d-wish-btn');
  if (btn) { btn.style.color=inWish?'#ff6161':'#555'; btn.innerHTML=inWish?'❤️ WISHLISTED':'🤍 WISHLIST'; }
  toast(inWish?'Added to wishlist!':'Removed from wishlist','success');
}
function setRevRating(n) {
  document.getElementById('r-rating').value = n;
  document.querySelectorAll('#star-selector span').forEach((s,i)=>{
    s.style.color = i<n?'#ff9f00':'#e0e0e0';
  });
}
function markHelpful(btn) {
  const match = btn.textContent.match(/\((\d+)\)/);
  const cur   = match ? parseInt(match[1]) : 0;
  btn.textContent = `👍 Helpful (${cur+1})`;
  btn.disabled = true;
}
function submitReview(pid) {
  const u       = getUser();
  if (!u) { toast('Please login','info'); return; }
  const rating  = Number(document.getElementById('r-rating')?.value||0);
  const comment = document.getElementById('r-comment')?.value?.trim();
  if (!rating)  { toast('Please select a rating','error'); return; }
  if (!comment) { toast('Please write a comment','error'); return; }
  const products = DB.getProducts();
  const p = products.find(x=>x._id===pid);
  if (!p) return;
  if ((p.reviews||[]).some(r=>r.userId===u._id)) { toast('You already reviewed this product','error'); return; }
  p.reviews = p.reviews||[];
  p.reviews.push({ userId:u._id, name:u.name, rating, comment, helpful:0, createdAt:new Date().toISOString() });
  p.numReviews = p.reviews.length;
  p.rating = p.reviews.reduce((s,r)=>s+r.rating,0)/p.reviews.length;
  DB.saveProducts(products);
  DB.addNotification(u._id, `Your review for "${p.name}" was submitted successfully!`, 'success');
  toast('Review submitted! ⭐','success');
  renderDetail(p);
}
function submitQuestion(pid) {
  const u    = getUser();
  if (!u) { toast('Please login','info'); return; }
  const qTxt = document.getElementById('qa-question')?.value?.trim();
  if (!qTxt) { toast('Please enter your question','error'); return; }
  const qa = DB.getQA();
  qa.push({ _id:DB.uid(), productId:pid, question:qTxt, askedBy:u.name, userId:u._id, answers:[], createdAt:new Date().toISOString() });
  DB.saveQA(qa);
  toast('Question submitted!','success');
  const p = DB.getProducts().find(x=>x._id===pid);
  if (p) renderDetail(p);
}
function loadMoreReviews(pid) {
  const p = DB.getProducts().find(x=>x._id===pid);
  if (!p) return;
  const list = document.getElementById('review-list');
  const extra = (p.reviews||[]).slice(5,10).map(r=>`
    <div style="padding:16px 0;border-bottom:1px solid #f0f0f0">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span style="font-weight:700">${r.name}</span>
        <span style="background:#388e3c;color:#fff;font-size:11px;font-weight:700;padding:2px 6px;border-radius:3px">${r.rating} ★</span>
      </div>
      <p style="font-size:14px;color:#555">${r.comment}</p>
    </div>`).join('');
  list.innerHTML += extra;
  event.target.remove();
}
