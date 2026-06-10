// ═══════════════════════════════════════════════════════════════
//  products.js
// ═══════════════════════════════════════════════════════════════
let PF = { category:'', search:'', sort:'popular', minPrice:'', maxPrice:'', minRating:'', page:1 };
let _pd = null; // price debounce

register('products', (params={}) => {
  // Reset filters on fresh navigation with new params
  if (params.category !== undefined) PF.category = params.category || '';
  if (params.search    !== undefined) PF.search   = params.search   || '';
  if (params.category !== undefined || params.search !== undefined) PF.page = 1;

  document.getElementById('app').innerHTML = `
    <div style="background:var(--bg);min-height:100vh;padding:16px">
      <div class="filter-wrap" style="max-width:1200px;margin:0 auto">
        <div id="filter-panel"></div>
        <div>
          <div id="toolbar"></div>
          <div id="prod-grid"></div>
          <div id="prod-pag"></div>
        </div>
      </div>
    </div>`;
  renderFilters();
  renderProducts();
});

function renderFilters() {
  const fp = document.getElementById('filter-panel');
  if (!fp) return;
  fp.innerHTML = `
    <div class="filter-sidebar">
      <div style="font-weight:700;font-size:14px;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #f0f0f0;display:flex;justify-content:space-between;align-items:center">
        🔽 FILTERS
        <button onclick="clearFilters()" style="font-size:11px;color:var(--blue);background:none;border:none;cursor:pointer;font-weight:700">Clear All</button>
      </div>

      <!-- Category -->
      <div style="margin-bottom:20px">
        <div class="filter-sec-title">Category</div>
        ${CATS.map(c => {
          const val = c==='All'?'':c;
          const on  = PF.category===val;
          return `<div class="radio-row" style="color:${on?'var(--blue)':'#444'};font-weight:${on?700:400}" onclick="setFilter('category','${val}')">
            <span class="radio-dot${on?' on':''}"></span>${c}
          </div>`;
        }).join('')}
      </div>

      <!-- Price -->
      <div style="margin-bottom:20px;border-top:1px solid #f0f0f0;padding-top:16px">
        <div class="filter-sec-title">Price Range</div>
        <div class="grid-2" style="gap:8px">
          <input class="inp" type="number" min="0" placeholder="Min ₹" value="${PF.minPrice}"
            oninput="debouncedPrice('min',this.value)">
          <input class="inp" type="number" min="0" placeholder="Max ₹" value="${PF.maxPrice}"
            oninput="debouncedPrice('max',this.value)">
        </div>
        ${PF.minPrice||PF.maxPrice?`<div style="font-size:11px;color:#388e3c;margin-top:6px;font-weight:600">₹${PF.minPrice?Number(PF.minPrice).toLocaleString('en-IN'):'0'} – ₹${PF.maxPrice?Number(PF.maxPrice).toLocaleString('en-IN'):'∞'}</div>`:''}
      </div>

      <!-- Rating -->
      <div style="border-top:1px solid #f0f0f0;padding-top:16px">
        <div class="filter-sec-title">Min Rating</div>
        ${[{l:'4★ & above',v:'4'},{l:'3★ & above',v:'3'},{l:'2★ & above',v:'2'},{l:'All Ratings',v:''}].map(r=>`
          <div class="radio-row" style="color:${PF.minRating===r.v?'var(--blue)':'#444'};font-weight:${PF.minRating===r.v?700:400}" onclick="setFilter('minRating','${r.v}')">
            <span class="radio-dot${PF.minRating===r.v?' on':''}"></span>
            <span style="color:${r.v?'#ff9f00':'#555'}">${r.l}</span>
          </div>`).join('')}
      </div>
    </div>`;
}

const SORT_OPTS = [['popular','Popularity'],['newest','Newest First'],['price_asc','Price: Low → High'],['price_desc','Price: High → Low'],['rating','Top Rated'],['discount','Best Discount']];

function renderProducts() {
  const toolbar = document.getElementById('toolbar');
  const grid    = document.getElementById('prod-grid');
  const pag     = document.getElementById('prod-pag');
  if (!toolbar||!grid) return;

  // Filter
  let all = DB.getProducts().filter(p=>p.isActive);
  if (PF.category) all = all.filter(p=>p.category===PF.category);
  if (PF.search)   all = all.filter(p=>`${p.name} ${p.brand} ${p.description}`.toLowerCase().includes(PF.search.toLowerCase()));
  if (PF.minPrice) all = all.filter(p=>p.price>=Number(PF.minPrice));
  if (PF.maxPrice) all = all.filter(p=>p.price<=Number(PF.maxPrice));
  if (PF.minRating)all = all.filter(p=>(p.rating||0)>=Number(PF.minRating));

  // Sort
  const sorts = { popular:(a,b)=>b.numSold-a.numSold, newest:(a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0), price_asc:(a,b)=>a.price-b.price, price_desc:(a,b)=>b.price-a.price, rating:(a,b)=>b.rating-a.rating, discount:(a,b)=>b.discount-a.discount };
  all.sort(sorts[PF.sort]||sorts.popular);

  const total   = all.length;
  const perPage = 12;
  const pages   = Math.ceil(total/perPage)||1;
  PF.page       = Math.min(PF.page, pages);
  const items   = all.slice((PF.page-1)*perPage, PF.page*perPage);

  // Toolbar
  toolbar.innerHTML = `
    <div style="background:#fff;border-radius:4px;padding:12px 20px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;box-shadow:var(--shadow)">
      <div style="font-size:14px;color:var(--gray);display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        Showing <strong style="color:var(--text)">${items.length}</strong> of <strong style="color:var(--text)">${total}</strong>
        ${PF.category?`<span style="background:#e3f2fd;color:var(--blue);font-size:12px;font-weight:700;padding:2px 10px;border-radius:12px">${PF.category}</span>`:''}
        ${PF.search?`<span style="background:#fff8e1;color:#f57f17;font-size:12px;font-weight:700;padding:2px 10px;border-radius:12px">"${PF.search}"</span>`:''}
      </div>
      <select style="padding:7px 12px;border:1px solid var(--border);border-radius:4px;font-size:13px;outline:none;cursor:pointer" onchange="setFilter('sort',this.value)">
        ${SORT_OPTS.map(([v,l])=>`<option value="${v}"${PF.sort===v?' selected':''}>${l}</option>`).join('')}
      </select>
    </div>`;

  if (!items.length) {
    grid.innerHTML = `<div class="empty"><div class="empty-icon">🔍</div><h2 style="margin-bottom:8px">No products found</h2><p style="color:var(--gray);margin-bottom:20px">Try adjusting your filters</p><button class="btn btn-blue" onclick="clearFilters()">Clear Filters</button></div>`;
  } else {
    grid.innerHTML = `<div class="grid-3">${items.map(productCardHtml).join('')}</div>`;
  }

  pag.innerHTML = pages>1 ? `<div class="pagination">${Array.from({length:pages},(_,i)=>i+1).map(n=>`<button class="page-btn${PF.page===n?' active':''}" onclick="setFilter('page',${n})">${n}</button>`).join('')}</div>` : '';
}

function setFilter(key, val) {
  PF[key] = val;
  if (key !== 'page') PF.page = 1;
  renderFilters();
  renderProducts();
}

function debouncedPrice(field, val) {
  clearTimeout(_pd);
  _pd = setTimeout(() => { PF[field==='min'?'minPrice':'maxPrice']=val; PF.page=1; renderFilters(); renderProducts(); }, 500);
}

function clearFilters() {
  PF = { ...PF, category:'', search:'', sort:'popular', minPrice:'', maxPrice:'', minRating:'', page:1 };
  renderFilters();
  renderProducts();
}
