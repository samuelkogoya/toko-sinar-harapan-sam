/* ================================================================
   app.js — Logika Aplikasi Utama
   Toko Sinar Harapan — Sistem Informasi Penjualan
   ================================================================ */

/* ============================================================
   UTILS
   ============================================================ */
const Utils = {
  formatRupiah(amount) {
    if (amount === null || amount === undefined || isNaN(amount)) return 'Rp0';
    return 'Rp' + Number(amount).toLocaleString('id-ID');
  },

  formatDate(str) {
    if (!str) return '-';
    const d = new Date(str + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
  },

  today() {
    return new Date().toISOString().split('T')[0];
  },

  stockStatus(stock) {
    if (stock < 5)   return { label: 'Perlu Restock', cls: 'badge-danger'  };
    if (stock <= 10) return { label: 'Menipis',       cls: 'badge-warning' };
    return                   { label: 'Aman',          cls: 'badge-success' };
  },

  stockColor(stock) {
    if (stock < 5)   return 'var(--danger-light)';
    if (stock <= 10) return 'var(--warning-light)';
    return                  'var(--success-light)';
  },

  esc(str) {
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(String(str ?? '')));
    return d.innerHTML;
  },

  debounce(fn, ms) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  },

  /** Greeting berdasarkan jam */
  greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat Pagi';
    if (h < 15) return 'Selamat Siang';
    if (h < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  }
};

/* ============================================================
   APP — Router, Modal, Toast, Animasi, Cetak
   ============================================================ */
const App = {
  currentPage: 'dashboard',
  charts: {},

  /* ---- INIT ---- */
  async init() {
    const loadText = document.getElementById('loading-text');
    const messages = [
      'Memuat sql.js WebAssembly…',
      'Inisialisasi database SQLite…',
      'Memuat data produk…',
      'Menyiapkan antarmuka…'
    ];
    let mi = 0;
    const msgInterval = setInterval(() => {
      mi = (mi + 1) % messages.length;
      if (loadText) loadText.textContent = messages[mi];
    }, 600);

    try {
      if (loadText) loadText.textContent = messages[0];
      await DB.init();
      clearInterval(msgInterval);
      if (loadText) loadText.textContent = '✅ Database siap!';
    } catch (e) {
      clearInterval(msgInterval);
      console.error('DB init error:', e);
      if (loadText) loadText.textContent = '❌ Error: ' + e.message;
      await new Promise(r => setTimeout(r, 2500));
    }

    this._setupNav();
    this._setupAuth();
    this._setupModal();
    this._setupMobileMenu();
    this._updateDate();
    setInterval(() => this._updateDate(), 60000);

    await new Promise(r => setTimeout(r, 500));
    const ls  = document.getElementById('loading-screen');
    const app = document.getElementById('app');
    const loginScreen = document.getElementById('login-screen');
    
    ls.classList.add('fade-out');
    
    const isLoggedIn = localStorage.getItem('tmj_logged_in') === 'true';
    
    setTimeout(() => {
      ls.style.display  = 'none';
      if (isLoggedIn) {
        app.style.display = 'flex';
        this.navigateTo('dashboard');
      } else {
        loginScreen.style.display = 'flex';
      }
    }, 650);
  },

  /* ---- AUTHENTICATION ---- */
  _setupAuth() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', e => {
        e.preventDefault();
        const user = document.getElementById('login-user').value;
        const pass = document.getElementById('login-pass').value;
        
        if (user === 'admin' && pass === 'admin123') {
          localStorage.setItem('tmj_logged_in', 'true');
          document.getElementById('login-screen').style.display = 'none';
          document.getElementById('app').style.display = 'flex';
          this.navigateTo('dashboard');
          this.showToast('Login berhasil! Selamat datang, Admin.', 'success');
        } else {
          this.showToast('Username atau password salah!', 'error');
        }
      });
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('tmj_logged_in');
        document.getElementById('app').style.display = 'none';
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('login-form').reset();
        this.showToast('Anda telah logout.', 'info');
      });
    }
  },

  _updateDate() {
    const el = document.getElementById('topbar-date');
    if (el) {
      el.textContent = new Date().toLocaleDateString('id-ID', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    }
  },

  /* ---- ANIMATED COUNTER ---- */
  animateCount(el, target, isRupiah = false, duration = 1100) {
    if (!el || isNaN(target) || target === 0) return;
    const start   = Date.now();
    const step    = () => {
      const elapsed  = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const ease     = 1 - Math.pow(1 - progress, 3);
      const current  = Math.floor(ease * target);
      if (el) {
        el.textContent = isRupiah
          ? 'Rp' + current.toLocaleString('id-ID')
          : current.toLocaleString('id-ID');
      }
      if (progress < 1) requestAnimationFrame(step);
      else if (el) {
        el.textContent = isRupiah
          ? 'Rp' + target.toLocaleString('id-ID')
          : target.toLocaleString('id-ID');
      }
    };
    requestAnimationFrame(step);
  },

  /* ---- PRINT ---- */
  printReport() {
    window.print();
  },

  /* ---- NAVIGATION ---- */
  _setupNav() {
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        this.navigateTo(link.dataset.page);
        document.getElementById('sidebar').classList.remove('open');
        document.querySelector('.sidebar-overlay').classList.remove('active');
      });
    });
  },

  navigateTo(page) {
    this.currentPage = page;

    document.querySelectorAll('.nav-link').forEach(l =>
      l.classList.toggle('active', l.dataset.page === page)
    );

    const titles = {
      dashboard:   'Dashboard',
      products:    'Data Produk',
      transaction: 'Tambah Transaksi',
      history:     'Riwayat Transaksi',
      report:      'Laporan Penjualan',
      restock:     'Restock (DSS)',
      charts:      'Grafik (BI)'
    };
    const bc = document.getElementById('breadcrumb-current');
    if (bc) bc.textContent = titles[page] || page;

    // Hancurkan chart lama
    Object.keys(this.charts).forEach(k => {
      if (this.charts[k]) { this.charts[k].destroy(); delete this.charts[k]; }
    });

    const container = document.getElementById('page-container');
    container.innerHTML = '';
    void container.offsetWidth; // force reflow for animation
    container.className = 'page-anim';

    const renderMap = {
      dashboard:   () => Pages.dashboard.render(),
      products:    () => Pages.products.render(),
      transaction: () => Pages.transaction.render(),
      history:     () => Pages.history.render(),
      report:      () => Pages.report.render(),
      restock:     () => Pages.restock.render(),
      charts:      () => Pages.charts.render()
    };
    if (renderMap[page]) renderMap[page]();
    else container.innerHTML = `<div class="empty-state"><span class="empty-icon">🔍</span><p class="empty-title">Halaman tidak ditemukan</p></div>`;

    this._updateRestockBadge();
    window.scrollTo(0, 0);
  },

  _updateRestockBadge() {
    const low   = DB.getLowStockProducts();
    const badge = document.getElementById('restock-badge');
    if (!badge) return;
    if (low.length > 0) {
      badge.textContent   = low.length;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  },

  /* ---- MODAL ---- */
  _setupModal() {
    document.getElementById('modal-close-btn').addEventListener('click', () => this.hideModal());
    document.getElementById('modal-overlay').addEventListener('click', e => {
      if (e.target === document.getElementById('modal-overlay')) this.hideModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.hideModal(); });
  },

  showModal(title, bodyHTML, footerHTML = '') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML    = bodyHTML;
    document.getElementById('modal-footer').innerHTML  = footerHTML;
    document.getElementById('modal-overlay').classList.add('active');
  },

  hideModal() {
    document.getElementById('modal-overlay').classList.remove('active');
    setTimeout(() => {
      document.getElementById('modal-body').innerHTML   = '';
      document.getElementById('modal-footer').innerHTML = '';
    }, 250);
  },

  /* ---- TOAST ---- */
  showToast(msg, type = 'success') {
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${Utils.esc(msg)}</span>`;
    document.getElementById('toast-container').appendChild(toast);
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 350);
    }, 3800);
  },

  /* ---- MOBILE MENU ---- */
  _setupMobileMenu() {
    const burger  = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    burger.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('active');
    });
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  }
};

/* ============================================================
   PAGES
   ============================================================ */
const Pages = {

  /* ==========================================================
     DASHBOARD
     ========================================================== */
  dashboard: {
    render() {
      const stats = DB.getFullStats();
      const top5  = DB.getTopProducts(5);

      document.getElementById('page-container').innerHTML = `
        <!-- Welcome Banner -->
        <div class="welcome-banner">
          <div class="welcome-text">
            <h2>${Utils.greeting()}, Pemilik Toko! 👋</h2>
            <p>Berikut ringkasan kondisi Toko Sinar Harapan hari ini, ${new Date().toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}</p>
          </div>
          <span class="welcome-emoji">🏪</span>
        </div>

        <div class="page-header">
          <h1>📊 Dashboard</h1>
          <p>Ringkasan performa penjualan Toko Sinar Harapan</p>
        </div>

        <!-- STAT CARDS -->
        <div class="stats-grid">
          <div class="stat-card" style="--card-grad:var(--grad-primary);--card-glow:rgba(99,102,241,0.1)">
            <div class="stat-card-header">
              <span class="stat-card-label">Total Produk</span>
              <div class="stat-card-icon">📦</div>
            </div>
            <div class="stat-card-value" id="sc-products">${stats.totalProducts}</div>
            <div class="stat-card-sub">Jenis produk tersedia</div>
          </div>

          <div class="stat-card" style="--card-grad:var(--grad-accent);--card-glow:rgba(34,211,238,0.1)">
            <div class="stat-card-header">
              <span class="stat-card-label">Total Transaksi</span>
              <div class="stat-card-icon">🛒</div>
            </div>
            <div class="stat-card-value" id="sc-transactions">${stats.totalTransactions}</div>
            <div class="stat-card-sub">Transaksi tercatat</div>
          </div>

          <div class="stat-card" style="--card-grad:var(--grad-success);--card-glow:rgba(16,185,129,0.1)">
            <div class="stat-card-header">
              <span class="stat-card-label">Total Pendapatan</span>
              <div class="stat-card-icon">💰</div>
            </div>
            <div class="stat-card-value" id="sc-revenue" style="font-size:1.15rem">${Utils.formatRupiah(stats.totalRevenue)}</div>
            <div class="stat-card-sub">Total seluruh penjualan</div>
          </div>

          <div class="stat-card" style="--card-grad:var(--grad-warning);--card-glow:rgba(245,158,11,0.1)">
            <div class="stat-card-header">
              <span class="stat-card-label">Barang Terjual</span>
              <div class="stat-card-icon">📊</div>
            </div>
            <div class="stat-card-value" id="sc-items">${stats.totalItemsSold}</div>
            <div class="stat-card-sub">Unit terjual keseluruhan</div>
          </div>

          <div class="stat-card" style="--card-grad:var(--grad-pink);--card-glow:rgba(236,72,153,0.1)">
            <div class="stat-card-header">
              <span class="stat-card-label">Produk Terlaris</span>
              <div class="stat-card-icon">🏆</div>
            </div>
            <div class="stat-card-value" style="font-size:${stats.topProduct ? '0.9rem' : '1.65rem'};line-height:1.3">
              ${stats.topProduct ? Utils.esc(stats.topProduct.product_name) : '—'}
            </div>
            <div class="stat-card-sub">${stats.topProduct ? stats.topProduct.total_quantity + ' unit terjual' : 'Belum ada data'}</div>
          </div>

          <div class="stat-card" style="--card-grad:var(--grad-danger);--card-glow:rgba(239,68,68,0.1)">
            <div class="stat-card-header">
              <span class="stat-card-label">Stok Kritis</span>
              <div class="stat-card-icon">⚠️</div>
            </div>
            <div class="stat-card-value" id="sc-lowstock"
              style="${stats.lowStockProducts.length > 0 ? 'color:var(--danger-light)' : 'color:var(--success-light)'}">
              ${stats.lowStockProducts.length}
            </div>
            <div class="stat-card-sub">Produk perlu segera di-restock</div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div style="display:flex;gap:0.75rem;margin-bottom:1.5rem;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="App.navigateTo('transaction')">
            🛒 Buat Transaksi Baru
          </button>
          <button class="btn btn-secondary" onclick="App.navigateTo('report')">
            📈 Lihat Laporan
          </button>
          <button class="btn btn-secondary" onclick="App.navigateTo('charts')">
            📉 Lihat Grafik
          </button>
          ${stats.lowStockProducts.length > 0 ? `
            <button class="btn btn-warning" onclick="App.navigateTo('restock')">
              ⚠️ Cek Restock (${stats.lowStockProducts.length})
            </button>
          ` : ''}
        </div>

        <!-- BOTTOM GRID -->
        <div class="dashboard-grid">
          <!-- Top 5 Produk -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">🏆 Top 5 Produk Terlaris</span>
              <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('report')">Lihat Lengkap</button>
            </div>
            <div class="card-body" style="padding-top:0.25rem;padding-bottom:0.25rem">
              ${top5.length === 0
                ? '<div class="empty-state"><span class="empty-icon">📊</span><p class="empty-title">Belum Ada Data</p><p class="empty-text">Mulai tambah transaksi untuk melihat produk terlaris</p></div>'
                : top5.map((p, i) => {
                    const numClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
                    return `
                    <div class="rank-item">
                      <div class="rank-num ${numClass}">${i + 1}</div>
                      <div class="rank-name" title="${Utils.esc(p.product_name)}">${Utils.esc(p.product_name)}</div>
                      <div class="rank-val"><strong style="color:var(--primary-light)">${p.total_quantity}</strong> unit &nbsp;·&nbsp; ${Utils.formatRupiah(p.total_sales)}</div>
                    </div>
                  `}).join('')
              }
            </div>
          </div>

          <!-- Stok Rendah -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">⚠️ Peringatan Stok Rendah</span>
              <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('restock')">Restock</button>
            </div>
            <div class="card-body" style="padding-top:0.25rem;padding-bottom:0.25rem">
              ${stats.lowStockProducts.length === 0
                ? '<div class="empty-state"><span class="empty-icon">✅</span><p class="empty-title" style="color:var(--success-light)">Semua Stok Aman</p><p class="empty-text">Tidak ada produk yang perlu di-restock</p></div>'
                : stats.lowStockProducts.map(p => `
                  <div class="alert-item">
                    <div>
                      <div class="alert-name">${Utils.esc(p.product_name)}</div>
                      <div class="alert-cat">${Utils.esc(p.category)} · Kode: ${Utils.esc(p.product_code)}</div>
                    </div>
                    <span class="badge badge-danger">Stok: ${p.stock}</span>
                  </div>
                `).join('')
              }
            </div>
          </div>
        </div>
      `;

      // Animated counters (dipanggil setelah render)
      setTimeout(() => {
        App.animateCount(document.getElementById('sc-products'),     stats.totalProducts);
        App.animateCount(document.getElementById('sc-transactions'),  stats.totalTransactions);
        App.animateCount(document.getElementById('sc-items'),         stats.totalItemsSold);
        // Revenue: hanya angka
        const revEl = document.getElementById('sc-revenue');
        if (revEl) App.animateCount(revEl, stats.totalRevenue, true);
        const lsEl  = document.getElementById('sc-lowstock');
        if (lsEl)  App.animateCount(lsEl, stats.lowStockProducts.length);
      }, 100);
    }
  },

  /* ==========================================================
     PRODUCTS
     ========================================================== */
  products: {
    _search: '',
    _category: '',

    render() {
      const categories = DB.getCategories();
      document.getElementById('page-container').innerHTML = `
        <div class="page-header">
          <h1>📦 Data Produk</h1>
          <p>Kelola daftar produk Toko Sinar Harapan — tambah, edit, dan hapus produk</p>
        </div>

        <div class="toolbar">
          <div class="search-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input type="text" id="prod-search" placeholder="Cari nama atau kode produk…"
                   value="${Utils.esc(this._search)}">
          </div>
          <select id="prod-cat" style="max-width:175px">
            <option value="">Semua Kategori</option>
            ${categories.map(c =>
              `<option value="${Utils.esc(c)}" ${this._category === c ? 'selected' : ''}>${Utils.esc(c)}</option>`
            ).join('')}
          </select>
          <button class="btn btn-primary" onclick="Pages.products.openAddModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Tambah Produk
          </button>
        </div>

        <div class="card">
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th><th>Kode</th><th>Nama Produk</th><th>Kategori</th>
                  <th>Harga</th><th>Stok</th><th>Status</th><th style="text-align:center">Aksi</th>
                </tr>
              </thead>
              <tbody id="prod-tbody"></tbody>
            </table>
          </div>
          <div id="prod-info" style="padding:0.625rem 1.25rem;font-size:0.78rem;color:var(--text-muted);border-top:1px solid var(--border)"></div>
        </div>
      `;

      document.getElementById('prod-search').addEventListener('input', Utils.debounce(e => {
        this._search = e.target.value; this._renderTable();
      }, 300));
      document.getElementById('prod-cat').addEventListener('change', e => {
        this._category = e.target.value; this._renderTable();
      });
      this._renderTable();
    },

    _renderTable() {
      const products = DB.getProducts(this._search, this._category);
      const tbody    = document.getElementById('prod-tbody');
      const info     = document.getElementById('prod-info');
      if (!tbody) return;

      if (info) info.textContent = `Menampilkan ${products.length} produk`;

      if (!products.length) {
        tbody.innerHTML = `<tr><td colspan="8" class="table-empty">
          <span class="empty-icon">🔍</span><br>
          Tidak ada produk yang cocok dengan pencarian
        </td></tr>`;
        return;
      }

      tbody.innerHTML = products.map((p, idx) => {
        const st = Utils.stockStatus(p.stock);
        const sc = Utils.stockColor(p.stock);
        return `
          <tr>
            <td style="color:var(--text-muted)">${idx + 1}</td>
            <td><span class="badge badge-neutral">${Utils.esc(p.product_code)}</span></td>
            <td style="color:var(--text-primary);font-weight:600">${Utils.esc(p.product_name)}</td>
            <td><span class="badge badge-info">${Utils.esc(p.category)}</span></td>
            <td style="font-weight:600;color:var(--success-light)">${Utils.formatRupiah(p.price)}</td>
            <td>
              <span style="font-weight:800;font-size:1rem;color:${sc}">${p.stock}</span>
              <span style="color:var(--text-muted);font-size:0.72rem"> unit</span>
            </td>
            <td><span class="badge ${st.cls}">${st.label}</span></td>
            <td style="text-align:center">
              <div class="btn-group" style="justify-content:center">
                <button class="btn btn-sm btn-secondary"
                  onclick="Pages.products.openEditModal(${p.id})" title="Edit">✏️ Edit</button>
                <button class="btn btn-sm btn-danger"
                  onclick="Pages.products.confirmDelete(${p.id}, '${Utils.esc(p.product_name).replace(/'/g,"&#39;")}')"
                  title="Hapus">🗑️</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    },

    _formHTML(p = null) {
      const cats = ['Minuman', 'Makanan', 'Alat Tulis', 'Kebersihan', 'Elektronik', 'Lainnya'];
      return `
        <div class="form-row">
          <div class="form-group">
            <label>Kode Produk *</label>
            <input type="text" id="f-code" placeholder="Contoh: P011"
                   value="${p ? Utils.esc(p.product_code) : ''}">
          </div>
          <div class="form-group">
            <label>Kategori *</label>
            <select id="f-cat">
              <option value="">-- Pilih Kategori --</option>
              ${cats.map(c =>
                `<option value="${c}" ${p && p.category === c ? 'selected' : ''}>${c}</option>`
              ).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Nama Produk *</label>
          <input type="text" id="f-name" placeholder="Masukkan nama produk"
                 value="${p ? Utils.esc(p.product_name) : ''}">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Harga Satuan (Rp) *</label>
            <input type="number" id="f-price" placeholder="5000" min="0"
                   value="${p ? p.price : ''}">
            <p class="form-hint">Contoh: 5000 = Rp5.000</p>
          </div>
          <div class="form-group">
            <label>Stok Awal *</label>
            <input type="number" id="f-stock" placeholder="10" min="0"
                   value="${p ? p.stock : ''}">
            <p class="form-hint">Jumlah unit yang tersedia</p>
          </div>
        </div>
        <div id="f-err" style="display:none" class="form-error"></div>
      `;
    },

    _getFormData() {
      return {
        product_code: (document.getElementById('f-code')?.value  || '').trim(),
        product_name: (document.getElementById('f-name')?.value  || '').trim(),
        category:      document.getElementById('f-cat')?.value   || '',
        price:         parseInt(document.getElementById('f-price')?.value) || 0,
        stock:         parseInt(document.getElementById('f-stock')?.value) || 0
      };
    },

    _validate(d) {
      if (!d.product_code) return 'Kode produk tidak boleh kosong';
      if (!d.product_name) return 'Nama produk tidak boleh kosong';
      if (!d.category)     return 'Pilih kategori produk terlebih dahulu';
      if (d.price < 0)     return 'Harga tidak boleh negatif';
      if (d.stock < 0)     return 'Stok tidak boleh negatif';
      return null;
    },

    _showErr(msg) {
      const el = document.getElementById('f-err');
      if (el) { el.textContent = msg; el.style.display = 'block'; }
    },

    openAddModal() {
      App.showModal('➕ Tambah Produk Baru', this._formHTML(), `
        <button class="btn btn-secondary" onclick="App.hideModal()">Batal</button>
        <button class="btn btn-primary" onclick="Pages.products.handleAdd()">
          💾 Simpan Produk
        </button>
      `);
      setTimeout(() => document.getElementById('f-code')?.focus(), 100);
    },

    openEditModal(id) {
      const p = DB.getProductById(id);
      if (!p) { App.showToast('Produk tidak ditemukan', 'error'); return; }
      App.showModal('✏️ Edit Produk', this._formHTML(p), `
        <button class="btn btn-secondary" onclick="App.hideModal()">Batal</button>
        <button class="btn btn-primary"   onclick="Pages.products.handleEdit(${id})">
          💾 Simpan Perubahan
        </button>
      `);
    },

    handleAdd() {
      const d   = this._getFormData();
      const err = this._validate(d);
      if (err) { this._showErr(err); return; }
      try {
        DB.addProduct(d);
        App.hideModal();
        App.showToast(`✅ Produk "${d.product_name}" berhasil ditambahkan!`, 'success');
        this._renderTable();
        App._updateRestockBadge();
      } catch (e) { this._showErr(e.message); }
    },

    handleEdit(id) {
      const d   = this._getFormData();
      const err = this._validate(d);
      if (err) { this._showErr(err); return; }
      try {
        DB.updateProduct(id, d);
        App.hideModal();
        App.showToast(`✅ Produk "${d.product_name}" berhasil diperbarui!`, 'success');
        this._renderTable();
        App._updateRestockBadge();
      } catch (e) { this._showErr(e.message); }
    },

    confirmDelete(id, name) {
      App.showModal('🗑️ Konfirmasi Hapus', `
        <div style="text-align:center;padding:0.5rem 0">
          <div style="font-size:3.5rem;margin-bottom:1rem">🗑️</div>
          <p style="font-weight:700;color:var(--text-primary);font-size:1rem;margin-bottom:0.5rem">
            Hapus produk ini?
          </p>
          <p style="color:var(--primary-light);font-weight:600;margin-bottom:0.875rem">${Utils.esc(name)}</p>
          <div class="info-box info-box-danger" style="text-align:left;margin-bottom:0">
            ⚠️ Produk yang sudah memiliki riwayat transaksi tidak dapat dihapus.
            Tindakan ini tidak dapat dibatalkan.
          </div>
        </div>
      `, `
        <button class="btn btn-secondary" onclick="App.hideModal()">Batal</button>
        <button class="btn btn-danger"    onclick="Pages.products.handleDelete(${id})">Ya, Hapus Produk</button>
      `);
    },

    handleDelete(id) {
      const p = DB.getProductById(id);
      const name = p ? p.product_name : 'produk';
      try {
        DB.deleteProduct(id);
        App.hideModal();
        App.showToast(`Produk "${name}" berhasil dihapus`, 'success');
        this._renderTable();
        App._updateRestockBadge();
      } catch (e) {
        App.hideModal();
        App.showToast(e.message, 'error');
      }
    }
  },

  /* ==========================================================
     TRANSACTION (TPS)
     ========================================================== */
  transaction: {
    render() {
      const products = DB.getProducts();
      document.getElementById('page-container').innerHTML = `
        <div class="page-header">
          <h1>🛒 Tambah Transaksi Baru</h1>
          <p>Transaction Processing System (TPS) — Pencatatan transaksi penjualan</p>
        </div>

        <div class="txn-layout">
          <!-- LEFT: Form -->
          <div>
            <div class="card">
              <div class="card-header">
                <span class="card-title">📝 Form Transaksi Penjualan</span>
                <span class="badge badge-info">TPS</span>
              </div>
              <div class="card-body">
                <div class="form-group">
                  <label>📅 Tanggal Transaksi</label>
                  <input type="date" id="t-date" value="${Utils.today()}">
                </div>

                <div class="form-group">
                  <label>🛍️ Pilih Produk</label>
                  <select id="t-product" onchange="Pages.transaction.onProductChange()">
                    <option value="">-- Pilih produk yang dijual --</option>
                    ${products.map(p => `
                      <option value="${p.id}"
                        data-price="${p.price}"
                        data-stock="${p.stock}"
                        data-name="${Utils.esc(p.product_name)}">
                        ${Utils.esc(p.product_name)} — ${Utils.formatRupiah(p.price)}
                        ${p.stock < 5 ? ' ⚠️ (Stok rendah)' : ''}
                      </option>
                    `).join('')}
                  </select>
                </div>

                <!-- Info Produk Terpilih -->
                <div id="t-prod-info" style="display:none" class="info-box info-box-primary">
                  <div style="display:flex;justify-content:space-between;margin-bottom:0.4rem">
                    <span>💰 Harga Satuan:</span>
                    <strong id="t-price-lbl" style="color:var(--primary-light)">Rp0</strong>
                  </div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:0.5rem">
                    <span>📦 Stok Tersedia:</span>
                    <strong id="t-stock-lbl">0 unit</strong>
                  </div>
                  <!-- Visual stok bar -->
                  <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:0.25rem">
                    Indikator Stok:
                  </div>
                  <div class="stock-bar-wrapper">
                    <div class="stock-bar-fill" id="t-stock-bar" style="width:100%;background:var(--success)"></div>
                  </div>
                </div>

                <div class="form-group" style="display:none" id="t-price-group">
                  <label>💵 Harga Satuan (otomatis)</label>
                  <input type="number" id="t-price" value="0" readonly min="0">
                  <p class="form-hint">Terisi otomatis dari data produk</p>
                </div>

                <div class="form-group">
                  <label>🔢 Jumlah Pembelian</label>
                  <input type="number" id="t-qty" placeholder="Masukkan jumlah unit" min="1"
                         oninput="Pages.transaction.onQtyChange()">
                </div>

                <div id="t-stock-warn" style="display:none" class="form-error"></div>

                <div class="form-group">
                  <label>💳 Total Harga (otomatis)</label>
                  <div class="total-display" id="t-total">Rp0</div>
                </div>

                <div id="t-err" style="display:none" class="form-error" style="margin-bottom:0.75rem"></div>

                <button class="btn btn-primary" id="t-submit" style="width:100%;padding:0.75rem"
                        onclick="Pages.transaction.handleSubmit()">
                  💾 Simpan Transaksi
                </button>
              </div>
            </div>
          </div>

          <!-- RIGHT: Info + Recent -->
          <div style="display:flex;flex-direction:column;gap:1.25rem">
            <div class="card">
              <div class="card-header"><span class="card-title">📋 Petunjuk Pengisian</span></div>
              <div class="card-body">
                <ol style="color:var(--text-secondary);font-size:0.845rem;line-height:2.2;padding-left:1.25rem">
                  <li>Pilih <strong>tanggal</strong> transaksi</li>
                  <li>Pilih <strong>produk</strong> yang akan dijual</li>
                  <li>Harga dan stok tampil <strong>otomatis</strong></li>
                  <li>Isi <strong>jumlah</strong> yang dibeli</li>
                  <li>Total harga <strong>dihitung otomatis</strong></li>
                  <li>Klik tombol <strong>Simpan Transaksi</strong></li>
                </ol>
                <div class="info-box info-box-warning" style="margin-top:0.5rem;margin-bottom:0;font-size:0.8rem">
                  ⚠️ Stok akan <strong>berkurang otomatis</strong> saat transaksi berhasil disimpan
                </div>
              </div>
            </div>

            <div class="card" style="flex:1">
              <div class="card-header">
                <span class="card-title">⏱️ 5 Transaksi Terakhir</span>
                <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('history')">Lihat Semua</button>
              </div>
              <div id="t-recent">${this._recentHTML()}</div>
            </div>
          </div>
        </div>
      `;
    },

    _recentHTML() {
      const txns = DB.getTransactions().slice(0, 5);
      if (!txns.length) return `<div class="empty-state" style="padding:1.5rem">
        <span class="empty-icon" style="font-size:2rem">📋</span>
        <p class="empty-text">Belum ada transaksi</p>
      </div>`;
      return txns.map(t => `
        <div class="recent-txn-item">
          <div>
            <div style="color:var(--text-primary);font-weight:600">${Utils.esc(t.product_name)}</div>
            <div style="color:var(--text-muted);font-size:0.75rem">${t.transaction_date} · ${t.quantity} unit</div>
          </div>
          <div style="color:var(--success-light);font-weight:700">${Utils.formatRupiah(t.total_price)}</div>
        </div>
      `).join('');
    },

    onProductChange() {
      const sel    = document.getElementById('t-product');
      const opt    = sel.options[sel.selectedIndex];
      const price  = parseInt(opt?.dataset?.price)  || 0;
      const stock  = parseInt(opt?.dataset?.stock)  || 0;
      const infoBox    = document.getElementById('t-prod-info');
      const priceGroup = document.getElementById('t-price-group');

      document.getElementById('t-price').value           = price;
      document.getElementById('t-qty').value             = '';
      document.getElementById('t-total').textContent     = 'Rp0';
      document.getElementById('t-stock-warn').style.display = 'none';
      document.getElementById('t-err').style.display    = 'none';

      const submitBtn = document.getElementById('t-submit');
      if (submitBtn) submitBtn.disabled = false;

      if (sel.value) {
        infoBox.style.display    = 'block';
        priceGroup.style.display = 'block';
        document.getElementById('t-price-lbl').textContent = Utils.formatRupiah(price);
        document.getElementById('t-stock-lbl').textContent = stock + ' unit';

        // Update stok bar
        const bar     = document.getElementById('t-stock-bar');
        const pct     = Math.min((stock / 30) * 100, 100);
        const barColor = stock < 5 ? 'var(--danger)' : stock <= 10 ? 'var(--warning)' : 'var(--success)';
        if (bar) { bar.style.width = pct + '%'; bar.style.backgroundColor = barColor; }
      } else {
        infoBox.style.display    = 'none';
        priceGroup.style.display = 'none';
      }
    },

    onQtyChange() {
      const qty   = parseInt(document.getElementById('t-qty').value)   || 0;
      const price = parseInt(document.getElementById('t-price').value) || 0;
      const sel   = document.getElementById('t-product');
      const stock = parseInt(sel?.options[sel?.selectedIndex]?.dataset?.stock) || 0;
      const warn  = document.getElementById('t-stock-warn');
      const btn   = document.getElementById('t-submit');

      document.getElementById('t-total').textContent = Utils.formatRupiah(qty * price);

      if (sel.value && qty > 0 && qty > stock) {
        warn.textContent    = `❌ Stok tidak mencukupi! Tersedia: ${stock} unit, diminta: ${qty} unit`;
        warn.style.display  = 'block';
        if (btn) btn.disabled = true;
      } else {
        warn.style.display  = 'none';
        if (btn) btn.disabled = false;
      }
    },

    handleSubmit() {
      const date      = document.getElementById('t-date').value;
      const productId = parseInt(document.getElementById('t-product').value) || 0;
      const price     = parseInt(document.getElementById('t-price').value)   || 0;
      const qty       = parseInt(document.getElementById('t-qty').value)     || 0;
      const errEl     = document.getElementById('t-err');

      errEl.style.display = 'none';

      const checks = [
        [!date,       'Tanggal transaksi tidak boleh kosong'],
        [!productId,  'Pilih produk terlebih dahulu'],
        [qty <= 0,    'Jumlah pembelian harus lebih dari 0 unit'],
        [price <= 0,  'Harga produk tidak valid']
      ];

      for (const [cond, msg] of checks) {
        if (cond) { errEl.textContent = msg; errEl.style.display = 'block'; return; }
      }

      try {
        DB.addTransaction({ transaction_date: date, product_id: productId, quantity: qty, price, total_price: price * qty });
        App.showToast(`🎉 Transaksi berhasil disimpan! Total: ${Utils.formatRupiah(price * qty)}`, 'success');
        App._updateRestockBadge();
        // Reset form
        this.render();
      } catch (e) {
        errEl.textContent  = '❌ ' + e.message;
        errEl.style.display = 'block';
        App.showToast(e.message, 'error');
      }
    }
  },

  /* ==========================================================
     HISTORY
     ========================================================== */
  history: {
    _f: { search: '', dateFrom: '', dateTo: '' },

    render() {
      document.getElementById('page-container').innerHTML = `
        <div class="page-header">
          <h1>📋 Riwayat Transaksi</h1>
          <p>Daftar semua transaksi penjualan yang pernah dicatat di sistem</p>
        </div>

        <div class="toolbar">
          <div class="search-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input type="text" id="h-search" placeholder="Cari nama produk…"
                   value="${Utils.esc(this._f.search)}">
          </div>
          <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap">
            <span style="font-size:0.78rem;color:var(--text-muted)">Tanggal:</span>
            <input type="date" id="h-from" value="${this._f.dateFrom}"
                   style="width:auto;min-width:135px" title="Dari tanggal">
            <span style="color:var(--text-muted)">s/d</span>
            <input type="date" id="h-to" value="${this._f.dateTo}"
                   style="width:auto;min-width:135px" title="Sampai tanggal">
            <button class="btn btn-sm btn-secondary" onclick="Pages.history.reset()">↺ Reset</button>
          </div>
          <button class="btn btn-success" onclick="Pages.history.exportCSV()">📥 Export CSV</button>
        </div>

        <div class="card">
          <div class="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th><th>ID</th><th>Tanggal</th><th>Nama Produk</th>
                  <th>Kategori</th><th>Harga Satuan</th>
                  <th style="text-align:center">Jumlah</th><th>Total Harga</th>
                </tr>
              </thead>
              <tbody id="h-tbody"></tbody>
            </table>
          </div>
          <div id="h-summary"
               style="padding:0.75rem 1.25rem;border-top:1px solid var(--border);
                      font-size:0.82rem;display:flex;gap:1.5rem;flex-wrap:wrap;color:var(--text-muted)">
          </div>
        </div>
      `;

      document.getElementById('h-search').addEventListener('input', Utils.debounce(e => {
        this._f.search = e.target.value; this._renderTable();
      }, 300));
      document.getElementById('h-from').addEventListener('change', e => {
        this._f.dateFrom = e.target.value; this._renderTable();
      });
      document.getElementById('h-to').addEventListener('change', e => {
        this._f.dateTo = e.target.value; this._renderTable();
      });
      this._renderTable();
    },

    _renderTable() {
      const txns  = DB.getTransactions(this._f);
      const tbody = document.getElementById('h-tbody');
      const sumEl = document.getElementById('h-summary');
      if (!tbody) return;

      if (!txns.length) {
        tbody.innerHTML = `<tr><td colspan="8" class="table-empty">
          <span class="empty-icon">📋</span><br>Tidak ada transaksi yang cocok dengan filter
        </td></tr>`;
        if (sumEl) sumEl.innerHTML = '';
        return;
      }

      tbody.innerHTML = txns.map((t, i) => `
        <tr>
          <td style="color:var(--text-muted)">${i + 1}</td>
          <td><span class="badge badge-neutral">#${t.id}</span></td>
          <td style="white-space:nowrap">${t.transaction_date}</td>
          <td style="color:var(--text-primary);font-weight:600">${Utils.esc(t.product_name)}</td>
          <td><span class="badge badge-info">${Utils.esc(t.category)}</span></td>
          <td>${Utils.formatRupiah(t.price)}</td>
          <td style="text-align:center">
            <span style="font-weight:700;color:var(--primary-light)">${t.quantity}</span>
          </td>
          <td style="color:var(--success-light);font-weight:700">${Utils.formatRupiah(t.total_price)}</td>
        </tr>
      `).join('');

      if (sumEl) {
        const rev = txns.reduce((s, t) => s + t.total_price, 0);
        const qty = txns.reduce((s, t) => s + t.quantity,    0);
        sumEl.innerHTML = `
          <span>📊 ${txns.length} transaksi</span>
          <span>📦 ${qty} unit terjual</span>
          <span style="color:var(--success-light);font-weight:700">💰 Total: ${Utils.formatRupiah(rev)}</span>
        `;
      }
    },

    reset() {
      this._f = { search: '', dateFrom: '', dateTo: '' };
      const s = document.getElementById('h-search');
      const f = document.getElementById('h-from');
      const t = document.getElementById('h-to');
      if (s) s.value = '';
      if (f) f.value = '';
      if (t) t.value = '';
      this._renderTable();
    },

    exportCSV() {
      const txns = DB.getTransactions(this._f);
      if (!txns.length) { App.showToast('Tidak ada data untuk diekspor', 'warning'); return; }
      const hdrs = ['No', 'ID', 'Tanggal', 'Nama Produk', 'Kategori', 'Harga Satuan', 'Jumlah', 'Total Harga'];
      const rows = txns.map((t, i) =>
        [i+1, t.id, t.transaction_date, t.product_name, t.category, t.price, t.quantity, t.total_price]
      );
      this._downloadCSV('riwayat_transaksi', hdrs, rows);
      App.showToast(`📥 ${txns.length} transaksi berhasil diekspor ke CSV`, 'success');
    },

    _downloadCSV(name, hdrs, rows) {
      const csv  = [hdrs, ...rows]
        .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = `${name}_${Utils.today()}.csv`;
      a.click(); URL.revokeObjectURL(url);
    }
  },

  /* ==========================================================
     REPORT (MIS)
     ========================================================== */
  report: {
    render() {
      const stats     = DB.getFullStats();
      const byProduct = DB.getSalesByProduct();
      const byDate    = DB.getSalesByDate();
      const maxQty    = byProduct.length ? Math.max(...byProduct.map(p => p.total_quantity)) : 1;

      document.getElementById('page-container').innerHTML = `
        <div class="page-header">
          <h1>📈 Laporan Penjualan</h1>
          <p>Management Information System (MIS) — Analisis data penjualan Toko Sinar Harapan</p>
        </div>

        <!-- Summary Boxes -->
        <div class="summary-row">
          <div class="summary-box" style="--box-color:var(--success)">
            <div class="summary-val" style="color:var(--success-light)">${Utils.formatRupiah(stats.totalRevenue)}</div>
            <div class="summary-label">Total Pendapatan</div>
          </div>
          <div class="summary-box" style="--box-color:var(--primary)">
            <div class="summary-val" style="color:var(--primary-light)">${stats.totalTransactions}</div>
            <div class="summary-label">Jumlah Transaksi</div>
          </div>
          <div class="summary-box" style="--box-color:var(--warning)">
            <div class="summary-val" style="color:var(--warning-light)">${stats.totalItemsSold}</div>
            <div class="summary-label">Barang Terjual</div>
          </div>
          <div class="summary-box" style="--box-color:#ec4899">
            <div class="summary-val" style="font-size:0.95rem;color:#f472b6">
              ${stats.topProduct ? Utils.esc(stats.topProduct.product_name) : '—'}
            </div>
            <div class="summary-label">Produk Terlaris</div>
          </div>
          <div class="summary-box" style="--box-color:var(--accent)">
            <div class="summary-val" style="color:#67e8f9">${stats.totalProducts}</div>
            <div class="summary-label">Jenis Produk</div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div style="display:flex;gap:0.75rem;margin-bottom:1.25rem;flex-wrap:wrap">
          <button class="btn btn-info no-print" onclick="App.printReport()">
            🖨️ Cetak Laporan
          </button>
          <button class="btn btn-success no-print" onclick="Pages.report.exportCSV()">
            📥 Export CSV
          </button>
          <button class="btn btn-secondary no-print" onclick="App.navigateTo('charts')">
            📉 Lihat Grafik
          </button>
        </div>

        <!-- Tabel Penjualan per Produk -->
        <div class="card" style="margin-bottom:1.25rem">
          <div class="card-header">
            <span class="card-title">📊 Laporan Penjualan per Produk</span>
            <span class="badge badge-info">Query F &amp; G</span>
          </div>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr><th>No</th><th>Nama Produk</th><th>Jml Terjual</th>
                    <th>Total Penjualan</th><th style="min-width:160px">Persentase</th></tr>
              </thead>
              <tbody>
                ${!byProduct.length
                  ? '<tr><td colspan="5" class="table-empty">Belum ada data penjualan</td></tr>'
                  : byProduct.map((p, i) => {
                      const pct = Math.round((p.total_quantity / maxQty) * 100);
                      return `
                      <tr>
                        <td style="color:var(--text-muted)">${i + 1}</td>
                        <td style="color:var(--text-primary);font-weight:600">${Utils.esc(p.product_name)}</td>
                        <td>
                          <strong style="color:var(--primary-light);font-size:1rem">${p.total_quantity}</strong>
                          <span style="color:var(--text-muted)"> unit</span>
                        </td>
                        <td style="color:var(--success-light);font-weight:700">${Utils.formatRupiah(p.total_sales)}</td>
                        <td>
                          <div style="display:flex;align-items:center;gap:0.5rem">
                            <div class="prog-bar" style="flex:1">
                              <div class="prog-fill" style="width:${pct}%"></div>
                            </div>
                            <span style="font-size:0.72rem;color:var(--text-muted);width:32px">${pct}%</span>
                          </div>
                        </td>
                      </tr>
                    `}).join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Tabel Penjualan per Tanggal -->
        <div class="card" style="margin-bottom:1.25rem">
          <div class="card-header">
            <span class="card-title">📅 Laporan Penjualan per Tanggal</span>
            <span class="badge badge-info">Query I</span>
          </div>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr><th>No</th><th>Tanggal</th><th>Unit Terjual</th><th>Pendapatan Harian</th></tr>
              </thead>
              <tbody>
                ${!byDate.length
                  ? '<tr><td colspan="4" class="table-empty">Belum ada data transaksi</td></tr>'
                  : byDate.map((d, i) => `
                    <tr>
                      <td style="color:var(--text-muted)">${i + 1}</td>
                      <td style="font-weight:500">${d.transaction_date}</td>
                      <td><strong style="color:var(--primary-light)">${d.total_qty}</strong> unit</td>
                      <td style="color:var(--success-light);font-weight:700">${Utils.formatRupiah(d.daily_sales)}</td>
                    </tr>
                  `).join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Kesimpulan -->
        <div class="conclusion-box">
          <h3>📝 Kesimpulan & Analisis Data</h3>
          <ol>${this._conclusions(stats, byProduct)}</ol>
        </div>
      `;
    },

    _conclusions(stats, byProduct) {
      const items = [];

      if (stats.topProduct) {
        items.push(`Produk <strong style="color:var(--primary-light)">${Utils.esc(stats.topProduct.product_name)}</strong> merupakan produk terlaris dengan total penjualan <strong>${stats.topProduct.total_quantity} unit</strong>.`);
      }

      items.push(`Total pendapatan toko mencapai <strong style="color:var(--success-light)">${Utils.formatRupiah(stats.totalRevenue)}</strong> dari <strong>${stats.totalTransactions} transaksi</strong> dengan total <strong>${stats.totalItemsSold} unit</strong> barang terjual.`);

      if (stats.lowStockProducts.length > 0) {
        const names = stats.lowStockProducts.map(p => Utils.esc(p.product_name)).join(', ');
        items.push(`⚠️ Sebanyak <strong style="color:var(--danger-light)">${stats.lowStockProducts.length} produk</strong> memiliki stok di bawah 5 unit: <em>${names}</em>. Disarankan untuk segera melakukan restock.`);
      } else {
        items.push(`✅ Semua produk memiliki stok yang cukup (di atas batas minimum). Tidak ada produk yang perlu segera di-restock.`);
      }

      if (byProduct.length > 1) {
        const least = byProduct[byProduct.length - 1];
        items.push(`Produk dengan penjualan terendah adalah <strong>${Utils.esc(least.product_name)}</strong> (${least.total_quantity} unit, ${Utils.formatRupiah(least.total_sales)}). Perlu evaluasi strategi pemasaran untuk produk ini.`);
      }

      items.push(`Untuk meningkatkan penjualan, disarankan pemilik toko memastikan ketersediaan stok produk-produk terlaris, serta mempertimbangkan promosi untuk produk yang penjualannya masih rendah.`);

      return items.map(c => `<li style="line-height:1.8;margin-bottom:0.5rem">${c}</li>`).join('');
    },

    exportCSV() {
      const byProduct = DB.getSalesByProduct();
      if (!byProduct.length) { App.showToast('Tidak ada data untuk diekspor', 'warning'); return; }
      const hdrs = ['No', 'Nama Produk', 'Jumlah Terjual', 'Total Penjualan (Rp)'];
      const rows = byProduct.map((p, i) => [i+1, p.product_name, p.total_quantity, p.total_sales]);
      const csv  = [hdrs, ...rows]
        .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a'); a.href = url;
      a.download = `laporan_penjualan_${Utils.today()}.csv`; a.click();
      URL.revokeObjectURL(url);
      App.showToast('📥 Laporan berhasil diekspor ke CSV', 'success');
    }
  },

  /* ==========================================================
     RESTOCK (DSS)
     ========================================================== */
  restock: {
    render() {
      const all      = DB.getProducts();
      const critical = DB.getLowStockProducts(); // stok < 5
      const low      = all.filter(p => p.stock >= 5 && p.stock <= 10);
      const safe     = all.filter(p => p.stock > 10);

      document.getElementById('page-container').innerHTML = `
        <div class="page-header">
          <h1>⚠️ Manajemen Restock</h1>
          <p>Decision Support System (DSS) — Rekomendasi pengisian stok produk</p>
        </div>

        <!-- Stat Overview -->
        <div class="stats-grid" style="margin-bottom:1.25rem">
          <div class="stat-card" style="--card-grad:var(--grad-success)">
            <div class="stat-card-header">
              <span class="stat-card-label">Stok Aman</span>
              <div class="stat-card-icon">✅</div>
            </div>
            <div class="stat-card-value" style="color:var(--success-light)">${safe.length}</div>
            <div class="stat-card-sub">Produk stok &gt; 10 unit</div>
          </div>
          <div class="stat-card" style="--card-grad:var(--grad-warning)">
            <div class="stat-card-header">
              <span class="stat-card-label">Stok Menipis</span>
              <div class="stat-card-icon">⚡</div>
            </div>
            <div class="stat-card-value" style="color:var(--warning-light)">${low.length}</div>
            <div class="stat-card-sub">Produk stok 5–10 unit</div>
          </div>
          <div class="stat-card" style="--card-grad:var(--grad-danger)">
            <div class="stat-card-header">
              <span class="stat-card-label">Perlu Restock</span>
              <div class="stat-card-icon">🚨</div>
            </div>
            <div class="stat-card-value" style="${critical.length > 0 ? 'color:var(--danger-light)' : 'color:var(--success-light)'}">${critical.length}</div>
            <div class="stat-card-sub">Produk stok &lt; 5 unit</div>
          </div>
        </div>

        <!-- Kritis -->
        ${critical.length > 0 ? `
          <div class="card" style="margin-bottom:1.25rem;border-color:rgba(239,68,68,0.3)">
            <div class="card-header" style="background:rgba(239,68,68,0.07)">
              <span class="card-title">🚨 Produk Harus Di-Restock Segera</span>
              <span class="badge badge-danger">${critical.length} produk</span>
            </div>
            <div class="table-wrapper">
              <table>
                <thead>
                  <tr><th>Kode</th><th>Nama Produk</th><th>Kategori</th>
                      <th>Stok Saat Ini</th><th>Status</th><th>Rekomendasi Restock</th></tr>
                </thead>
                <tbody>
                  ${critical.map(p => `
                    <tr>
                      <td><span class="badge badge-neutral">${Utils.esc(p.product_code)}</span></td>
                      <td style="color:var(--text-primary);font-weight:700">${Utils.esc(p.product_name)}</td>
                      <td>${Utils.esc(p.category)}</td>
                      <td>
                        <span style="color:var(--danger-light);font-size:1.2rem;font-weight:800">${p.stock}</span>
                        <span style="color:var(--text-muted);font-size:0.75rem"> unit</span>
                      </td>
                      <td><span class="badge badge-danger">⚠️ Kritis</span></td>
                      <td style="color:var(--warning-light);font-weight:500">
                        Tambah minimal <strong>${Math.max(20 - p.stock, 10)} unit</strong>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : `
          <div class="card" style="margin-bottom:1.25rem;border-color:rgba(16,185,129,0.25)">
            <div class="card-body">
              <div class="empty-state">
                <span class="empty-icon">✅</span>
                <p class="empty-title" style="color:var(--success-light)">Semua Stok Aman!</p>
                <p class="empty-text">Tidak ada produk yang perlu di-restock saat ini</p>
              </div>
            </div>
          </div>
        `}

        <!-- Menipis -->
        ${low.length > 0 ? `
          <div class="card" style="margin-bottom:1.25rem;border-color:rgba(245,158,11,0.25)">
            <div class="card-header" style="background:rgba(245,158,11,0.05)">
              <span class="card-title">⚡ Produk Stok Menipis (Perlu Diperhatikan)</span>
              <span class="badge badge-warning">${low.length} produk</span>
            </div>
            <div class="table-wrapper">
              <table>
                <thead>
                  <tr><th>Kode</th><th>Nama Produk</th><th>Kategori</th>
                      <th>Stok</th><th>Status</th></tr>
                </thead>
                <tbody>
                  ${low.map(p => `
                    <tr>
                      <td><span class="badge badge-neutral">${Utils.esc(p.product_code)}</span></td>
                      <td style="color:var(--text-primary);font-weight:600">${Utils.esc(p.product_name)}</td>
                      <td>${Utils.esc(p.category)}</td>
                      <td><span style="color:var(--warning-light);font-weight:700">${p.stock}</span> unit</td>
                      <td><span class="badge badge-warning">Menipis</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}

        <!-- Semua Produk -->
        <div class="card" style="margin-bottom:1.25rem">
          <div class="card-header"><span class="card-title">📦 Status Stok Seluruh Produk</span></div>
          <div class="table-wrapper">
            <table>
              <thead>
                <tr><th>No</th><th>Kode</th><th>Nama Produk</th><th>Kategori</th>
                    <th>Harga</th><th>Stok</th><th>Status</th></tr>
              </thead>
              <tbody>
                ${all.map((p, i) => {
                  const st = Utils.stockStatus(p.stock);
                  const sc = Utils.stockColor(p.stock);
                  return `
                    <tr>
                      <td style="color:var(--text-muted)">${i+1}</td>
                      <td><span class="badge badge-neutral">${Utils.esc(p.product_code)}</span></td>
                      <td style="color:var(--text-primary);font-weight:500">${Utils.esc(p.product_name)}</td>
                      <td>${Utils.esc(p.category)}</td>
                      <td>${Utils.formatRupiah(p.price)}</td>
                      <td><span style="font-weight:800;font-size:1.05rem;color:${sc}">${p.stock}</span></td>
                      <td><span class="badge ${st.cls}">${st.label}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="dss-info">
          <h4>💡 Tentang Fitur Restock — Decision Support System (DSS)</h4>
          <p>
            Halaman ini mengimplementasikan konsep <strong>Decision Support System (DSS)</strong> dalam Manajemen Informasi.
            Sistem secara otomatis menganalisis data stok dan memberikan rekomendasi keputusan restock kepada pemilik toko.
            <br><br>
            <strong>Kriteria DSS:</strong>
            🔴 <strong>Kritis</strong> = Stok &lt; 5 unit (harus segera restock) &nbsp;|&nbsp;
            🟡 <strong>Menipis</strong> = Stok 5–10 unit (perlu diperhatikan) &nbsp;|&nbsp;
            🟢 <strong>Aman</strong> = Stok &gt; 10 unit
          </p>
        </div>
      `;
    }
  },

  /* ==========================================================
     CHARTS (Business Intelligence)
     ========================================================== */
  charts: {
    render() {
      document.getElementById('page-container').innerHTML = `
        <div class="page-header">
          <h1>📉 Grafik Analitik</h1>
          <p>Business Intelligence (BI) — Visualisasi data penjualan untuk analisis dan pengambilan keputusan</p>
        </div>

        <div class="charts-grid">
          <div class="chart-card">
            <div class="chart-card-header">
              <div class="chart-card-title">📊 Unit Terjual per Produk</div>
              <div class="chart-card-sub">Bar Chart · Berdasarkan jumlah unit</div>
            </div>
            <div class="chart-body" style="height:280px">
              <canvas id="ch-qty"></canvas>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-card-header">
              <div class="chart-card-title">💰 Pendapatan per Produk</div>
              <div class="chart-card-sub">Bar Chart · Berdasarkan total Rupiah</div>
            </div>
            <div class="chart-body" style="height:280px">
              <canvas id="ch-rev"></canvas>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-card-header">
              <div class="chart-card-title">📈 Tren Penjualan Harian</div>
              <div class="chart-card-sub">Line Chart · Pendapatan per tanggal</div>
            </div>
            <div class="chart-body" style="height:280px">
              <canvas id="ch-daily"></canvas>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-card-header">
              <div class="chart-card-title">🥧 Distribusi Kategori</div>
              <div class="chart-card-sub">Doughnut Chart · Penjualan per kategori</div>
            </div>
            <div class="chart-body" style="height:280px">
              <canvas id="ch-cat"></canvas>
            </div>
          </div>
        </div>
      `;

      // Delay lebih panjang supaya canvas pasti sudah di-render
      setTimeout(() => this._draw(), 220);
    },

    _draw() {
      const byProd = DB.getSalesByProduct();
      const byDate = DB.getSalesByDate();
      const byCat  = DB.getSalesByCategory();

      // Warna-warna vivid
      const COLORS = [
        { bg: 'rgba(99,102,241,0.75)',  border: '#6366f1' },
        { bg: 'rgba(139,92,246,0.75)', border: '#8b5cf6' },
        { bg: 'rgba(34,211,238,0.75)', border: '#22d3ee' },
        { bg: 'rgba(16,185,129,0.75)', border: '#10b981' },
        { bg: 'rgba(245,158,11,0.75)', border: '#f59e0b' },
        { bg: 'rgba(239,68,68,0.75)',  border: '#ef4444' },
        { bg: 'rgba(236,72,153,0.75)', border: '#ec4899' },
        { bg: 'rgba(59,130,246,0.75)', border: '#3b82f6' },
        { bg: 'rgba(20,184,166,0.75)', border: '#14b8a6' },
        { bg: 'rgba(249,115,22,0.75)', border: '#f97316' }
      ];

      const tooltipStyle = {
        backgroundColor: '#13132b',
        titleColor: '#f1f5f9', bodyColor: '#94a3b8',
        borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1,
        padding: 12, cornerRadius: 10
      };

      const axisStyle = {
        x: { ticks: { color: '#64748b', font: { family: 'Inter', size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: { ticks: { color: '#64748b', font: { family: 'Inter', size: 10 } }, grid: { color: 'rgba(255,255,255,0.06)' }, beginAtZero: true }
      };

      // Singkat nama produk
      const shortName = (n) => n.replace(' 600ml','').replace(' Sachet','').replace(' Cokelat','').replace(' Instan','');

      /* Chart 1 — Qty per produk */
      const c1 = document.getElementById('ch-qty');
      if (c1 && byProd.length) {
        App.charts.c1 = new Chart(c1, {
          type: 'bar',
          data: {
            labels: byProd.map(p => shortName(p.product_name)),
            datasets: [{
              label: 'Unit Terjual',
              data: byProd.map(p => p.total_quantity),
              backgroundColor: byProd.map((_, i) => COLORS[i % COLORS.length].bg),
              borderColor:     byProd.map((_, i) => COLORS[i % COLORS.length].border),
              borderWidth: 2, borderRadius: 6, borderSkipped: false
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { ...tooltipStyle, callbacks: { label: ctx => ` ${ctx.parsed.y} unit` } }
            },
            scales: axisStyle,
            animation: { duration: 900, easing: 'easeOutQuart' }
          }
        });
      }

      /* Chart 2 — Revenue per produk */
      const c2 = document.getElementById('ch-rev');
      if (c2 && byProd.length) {
        App.charts.c2 = new Chart(c2, {
          type: 'bar',
          data: {
            labels: byProd.map(p => shortName(p.product_name)),
            datasets: [{
              label: 'Total Penjualan',
              data: byProd.map(p => p.total_sales),
              backgroundColor: byProd.map((_, i) => COLORS[(i + 2) % COLORS.length].bg),
              borderColor:     byProd.map((_, i) => COLORS[(i + 2) % COLORS.length].border),
              borderWidth: 2, borderRadius: 6, borderSkipped: false
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { ...tooltipStyle, callbacks: { label: ctx => ' Rp' + ctx.parsed.y.toLocaleString('id-ID') } }
            },
            scales: { ...axisStyle, y: { ...axisStyle.y, ticks: { ...axisStyle.y.ticks, callback: v => 'Rp' + (v/1000) + 'K' } } },
            animation: { duration: 900, easing: 'easeOutQuart' }
          }
        });
      }

      /* Chart 3 — Daily trend */
      const c3 = document.getElementById('ch-daily');
      if (c3 && byDate.length) {
        App.charts.c3 = new Chart(c3, {
          type: 'line',
          data: {
            labels: byDate.map(d => d.transaction_date),
            datasets: [{
              label: 'Pendapatan Harian',
              data: byDate.map(d => d.daily_sales),
              borderColor: '#6366f1',
              backgroundColor: 'rgba(99,102,241,0.12)',
              borderWidth: 2.5, fill: true, tension: 0.4,
              pointBackgroundColor: '#6366f1',
              pointBorderColor: '#fff', pointBorderWidth: 2,
              pointRadius: 5, pointHoverRadius: 7
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
              legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 } } },
              tooltip: { ...tooltipStyle, callbacks: { label: ctx => ' Rp' + ctx.parsed.y.toLocaleString('id-ID') } }
            },
            scales: { ...axisStyle, y: { ...axisStyle.y, ticks: { ...axisStyle.y.ticks, callback: v => 'Rp' + (v/1000) + 'K' } } },
            animation: { duration: 1000, easing: 'easeOutQuart' }
          }
        });
      }

      /* Chart 4 — Category doughnut */
      const c4 = document.getElementById('ch-cat');
      if (c4 && byCat.length) {
        const catColors = ['#6366f1','#22d3ee','#10b981','#f59e0b','#ef4444','#ec4899'];
        App.charts.c4 = new Chart(c4, {
          type: 'doughnut',
          data: {
            labels: byCat.map(c => c.category),
            datasets: [{
              data: byCat.map(c => c.total_sales),
              backgroundColor: catColors.map(c => c + 'cc'),
              borderColor:     catColors,
              borderWidth: 2.5, hoverOffset: 10
            }]
          },
          options: {
            responsive: true, maintainAspectRatio: false, cutout: '60%',
            plugins: {
              legend: {
                position: 'bottom',
                labels: { color: '#94a3b8', padding: 16, font: { family: 'Inter', size: 11 }, usePointStyle: true }
              },
              tooltip: {
                ...tooltipStyle,
                callbacks: { label: ctx => ` ${ctx.label}: Rp${ctx.parsed.toLocaleString('id-ID')} (${Math.round(ctx.parsed / byCat.reduce((a,b) => a+b.total_sales, 0) * 100)}%)` }
              }
            },
            animation: { animateRotate: true, duration: 1000 }
          }
        });
      }

      // Fallback jika tidak ada data
      if (!byProd.length) {
        ['ch-qty','ch-rev','ch-daily','ch-cat'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.parentElement.innerHTML = `<div class="empty-state" style="padding:2rem">
            <span class="empty-icon">📊</span>
            <p class="empty-title">Belum ada data</p>
            <p class="empty-text">Tambah transaksi untuk melihat grafik</p>
          </div>`;
        });
      }
    }
  }
};

/* ============================================================
   BOOT — Mulai saat DOM siap
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  App.init().catch(err => {
    console.error('Fatal startup error:', err);
    const el = document.getElementById('loading-text');
    if (el) el.textContent = '❌ Gagal memuat: ' + err.message;
  });
});
