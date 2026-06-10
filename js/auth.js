// ═══════════════════════════════════════════════════════════════
//  auth.js  —  login & register (localStorage-based)
// ═══════════════════════════════════════════════════════════════

register('login', () => {
  if (getUser()) { navigate('home'); return; }
  document.getElementById('app').innerHTML = `
    <div style="min-height:100vh;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px">
      <div class="login-grid">
        <div class="login-left">
          <div style="font-family:'Playfair Display',serif;font-size:36px;font-weight:900;color:#fff;margin-bottom:10px">
            shop<span style="color:#ffe500">IQ</span>
          </div>
          <p style="color:rgba(255,255,255,.85);font-size:16px;line-height:1.7">
            Get access to your Orders, Wishlist and Recommendations
          </p>
          <div style="margin-top:32px;display:flex;flex-direction:column;gap:12px">
            ${['📦 Track your Orders','💝 Manage Wishlist','⚡ Faster Checkout','🎟️ Exclusive Offers'].map(t=>`<span style="color:rgba(255,255,255,.85);font-size:14px">${t}</span>`).join('')}
          </div>
        </div>
        <div style="padding:48px">
          <h2 style="font-size:24px;font-weight:800;margin-bottom:6px">Login</h2>
          <p style="font-size:13px;color:var(--gray);margin-bottom:28px">Welcome back! Sign in to continue.</p>
          <div id="auth-err" style="color:var(--red);font-size:13px;margin-bottom:12px;display:none;background:#fff0f0;padding:10px 12px;border-radius:4px"></div>
          <div class="form-group">
            <label class="lbl">Email Address</label>
            <input type="email" id="l-email" class="inp" placeholder="priya@example.com" required>
          </div>
          <div class="form-group">
            <label class="lbl">Password</label>
            <input type="password" id="l-pw" class="inp" placeholder="Min 6 characters" required
              onkeydown="if(event.key==='Enter') doLogin()">
          </div>
          <button id="l-btn" class="btn btn-orange" style="width:100%;padding:13px 0;font-size:15px;letter-spacing:.5px;margin-bottom:16px" onclick="doLogin()">
            LOGIN
          </button>
          <p style="text-align:center;font-size:13px;color:#555">
            New to ShopIQ? <span onclick="navigate('register')" style="color:var(--blue);font-weight:700;cursor:pointer">Create Account</span>
          </p>
          <div style="margin-top:24px;padding:14px;background:#f9f9f9;border-radius:6px;font-size:12px;color:#555;line-height:2">
            <strong style="color:var(--text)">Demo credentials:</strong><br>
            🔑 Admin: <b>admin@shopiq.com</b> / <b>Admin@1234</b><br>
            👤 Customer: <b>priya@example.com</b> / <b>User@1234</b>
          </div>
        </div>
      </div>
    </div>`;
});

function doLogin() {
  const email = document.getElementById('l-email')?.value?.trim().toLowerCase();
  const pw    = document.getElementById('l-pw')?.value;
  const btn   = document.getElementById('l-btn');
  const err   = document.getElementById('auth-err');
  if (!email || !pw) { showErr(err,'Please fill in all fields'); return; }
  err.style.display = 'none';
  btn.textContent = 'Logging in…'; btn.disabled = true;

  const users = DB.getUsers();
  const user  = users.find(u => u.email === email);

  if (!user) {
    // Auto-register new user
    const newUser = {
      _id: DB.uid(), name: email.split('@')[0], email, password: pw,
      role:'customer', phone:'', isActive:true,
      address:{street:'',city:'',state:'',pincode:'',country:'India'},
      wishlist:[], createdAt: new Date().toISOString()
    };
    users.push(newUser);
    DB.saveUsers(users);
    saveSession(newUser);
    loadCart();
    toast(`Account created! Welcome, ${newUser.name}!`, 'success');
    navigate('home');
    return;
  }
  if (!user.isActive) { showErr(err,'Account is deactivated'); btn.textContent='LOGIN'; btn.disabled=false; return; }
  if (user.password !== pw) { showErr(err,'Invalid email or password'); btn.textContent='LOGIN'; btn.disabled=false; return; }

  saveSession(user);
  loadCart();
  toast(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');
  navigate('home');
}

// ── Register ───────────────────────────────────────────────────
register('register', () => {
  if (getUser()) { navigate('home'); return; }
  document.getElementById('app').innerHTML = `
    <div style="min-height:100vh;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px">
      <div style="background:#fff;border-radius:8px;padding:48px 40px;max-width:480px;width:100%;box-shadow:0 4px 24px rgba(0,0,0,.1)">
        <div style="text-align:center;margin-bottom:32px">
          <div style="font-family:'Playfair Display',serif;font-size:30px;font-weight:900">shop<span style="color:var(--blue)">IQ</span></div>
          <p style="color:var(--gray);margin-top:6px">Create your account</p>
        </div>
        <div id="auth-err" style="color:var(--red);font-size:13px;margin-bottom:12px;display:none;background:#fff0f0;padding:10px 12px;border-radius:4px"></div>
        <div class="form-group"><label class="lbl">Full Name</label>
          <input type="text" id="r-name" class="inp" placeholder="Priya Sharma" required></div>
        <div class="form-group"><label class="lbl">Email</label>
          <input type="email" id="r-email" class="inp" placeholder="priya@example.com" required></div>
        <div class="form-group"><label class="lbl">Password</label>
          <input type="password" id="r-pw" class="inp" placeholder="Min 6 characters" required></div>
        <div class="form-group"><label class="lbl">Confirm Password</label>
          <input type="password" id="r-cpw" class="inp" placeholder="Repeat password" required></div>
        <button id="r-btn" class="btn btn-blue" style="width:100%;padding:13px 0;font-size:15px;margin-bottom:16px" onclick="doRegister()">
          CREATE ACCOUNT
        </button>
        <p style="text-align:center;font-size:13px;color:#555">
          Already have an account? <span onclick="navigate('login')" style="color:var(--blue);font-weight:700;cursor:pointer">Login</span>
        </p>
      </div>
    </div>`;
});

function doRegister() {
  const name  = document.getElementById('r-name')?.value?.trim();
  const email = document.getElementById('r-email')?.value?.trim().toLowerCase();
  const pw    = document.getElementById('r-pw')?.value;
  const cpw   = document.getElementById('r-cpw')?.value;
  const btn   = document.getElementById('r-btn');
  const err   = document.getElementById('auth-err');
  if (!name||!email||!pw) { showErr(err,'Please fill in all fields'); return; }
  if (pw.length < 6)      { showErr(err,'Password must be at least 6 characters'); return; }
  if (pw !== cpw)         { showErr(err,'Passwords do not match'); return; }
  const users = DB.getUsers();
  if (users.find(u => u.email === email)) { showErr(err,'Email already registered'); return; }
  btn.textContent = 'Creating…'; btn.disabled = true;
  const newUser = {
    _id: DB.uid(), name, email, password: pw, role:'customer',
    phone:'', isActive:true,
    address:{street:'',city:'',state:'',pincode:'',country:'India'},
    wishlist:[], createdAt: new Date().toISOString()
  };
  users.push(newUser);
  DB.saveUsers(users);
  saveSession(newUser);
  loadCart();
  toast('Account created! 🎉', 'success');
  navigate('home');
}

function showErr(el, msg) { el.textContent = msg; el.style.display = 'block'; }
