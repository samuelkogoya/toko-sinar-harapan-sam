/* ================================================================
   db.js — Database Layer (SQLite via sql.js)
   Toko Sinar Harapan — Sistem Informasi Penjualan
   ================================================================ */

const DB = {
  instance: null,
  SQL: null,

  /* --------------------------------------------------------
     INIT
     -------------------------------------------------------- */
  async init() {
    this.SQL = await initSqlJs({
      locateFile: file =>
        `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/${file}`
    });

    const saved = localStorage.getItem('toko_maju_jaya_db_v2');
    if (saved) {
      try {
        const uint8 = new Uint8Array(JSON.parse(saved));
        this.instance = new this.SQL.Database(uint8);
        // Sanity check
        this.instance.exec("SELECT 1 FROM products LIMIT 1");
        console.log('[DB] Loaded from localStorage');
      } catch (e) {
        console.warn('[DB] Corrupt save, recreating...', e);
        localStorage.removeItem('toko_maju_jaya_db_v2');
        this._createFresh();
      }
    } else {
      this._createFresh();
    }
  },

  _createFresh() {
    this.instance = new this.SQL.Database();
    this._createTables();
    this._insertDummyData();
    this.save();
    console.log('[DB] Fresh database created with dummy data');
  },

  /* --------------------------------------------------------
     SAVE
     -------------------------------------------------------- */
  save() {
    try {
      const data = this.instance.export();
      localStorage.setItem('toko_maju_jaya_db_v2', JSON.stringify(Array.from(data)));
    } catch (e) {
      console.error('[DB] Save failed:', e);
    }
  },

  /* --------------------------------------------------------
     RESET  (hapus semua data, isi ulang dummy)
     -------------------------------------------------------- */
  reset() {
    localStorage.removeItem('toko_maju_jaya_db_v2');
    this.instance.run('DROP TABLE IF EXISTS transactions');
    this.instance.run('DROP TABLE IF EXISTS products');
    this._createTables();
    this._insertDummyData();
    this.save();
  },

  /* --------------------------------------------------------
     CREATE TABLES
     -------------------------------------------------------- */
  _createTables() {
    this.instance.run(`
      CREATE TABLE IF NOT EXISTS products (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        product_code TEXT    NOT NULL UNIQUE,
        product_name TEXT    NOT NULL,
        category     TEXT    NOT NULL,
        price        INTEGER NOT NULL,
        stock        INTEGER NOT NULL DEFAULT 0
      )
    `);

    this.instance.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_date TEXT    NOT NULL,
        product_id       INTEGER NOT NULL,
        quantity         INTEGER NOT NULL,
        price            INTEGER NOT NULL,
        total_price      INTEGER NOT NULL,
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);
  },

  /* --------------------------------------------------------
     INSERT DUMMY DATA  (sesuai instruksi dosen)
     -------------------------------------------------------- */
  _insertDummyData() {
    // 10 Produk
    this.instance.run(`
      INSERT INTO products (product_code, product_name, category, price, stock) VALUES
      ('P001', 'Air Mineral 600ml', 'Minuman',    5000, 30),
      ('P002', 'Teh Botol',         'Minuman',    7000, 20),
      ('P003', 'Kopi Kaleng',       'Minuman',    9000, 15),
      ('P004', 'Roti Cokelat',      'Makanan',    8000, 18),
      ('P005', 'Biskuit',           'Makanan',   10000, 12),
      ('P006', 'Mi Instan',         'Makanan',    4000, 25),
      ('P007', 'Buku Tulis',        'Alat Tulis', 6000, 10),
      ('P008', 'Pulpen',            'Alat Tulis', 3000,  4),
      ('P009', 'Sabun Mandi',       'Kebersihan', 7500,  3),
      ('P010', 'Sampo Sachet',      'Kebersihan', 2500,  8)
    `);

    // 20 Transaksi
    this.instance.run(`
      INSERT INTO transactions (transaction_date, product_id, quantity, price, total_price) VALUES
      ('2026-05-01', 1, 3, 5000,  15000),
      ('2026-05-01', 4, 2, 8000,  16000),
      ('2026-05-02', 2, 2, 7000,  14000),
      ('2026-05-02', 6, 5, 4000,  20000),
      ('2026-05-03', 1, 4, 5000,  20000),
      ('2026-05-03', 7, 2, 6000,  12000),
      ('2026-05-04', 3, 2, 9000,  18000),
      ('2026-05-04', 5, 3, 10000, 30000),
      ('2026-05-05', 4, 3, 8000,  24000),
      ('2026-05-05', 8, 2, 3000,   6000),
      ('2026-05-06', 1, 5, 5000,  25000),
      ('2026-05-06', 6, 4, 4000,  16000),
      ('2026-05-07', 2, 3, 7000,  21000),
      ('2026-05-07', 9, 2, 7500,  15000),
      ('2026-05-08',10, 4, 2500,  10000),
      ('2026-05-08', 3, 3, 9000,  27000),
      ('2026-05-09', 5, 2, 10000, 20000),
      ('2026-05-09', 7, 3, 6000,  18000),
      ('2026-05-10', 1, 2, 5000,  10000),
      ('2026-05-10', 4, 4, 8000,  32000)
    `);
  },

  /* --------------------------------------------------------
     QUERY HELPERS
     -------------------------------------------------------- */
  query(sql, params = []) {
    if (params.length === 0) {
      const res = this.instance.exec(sql);
      if (!res.length) return [];
      const { columns, values } = res[0];
      return values.map(row => {
        const obj = {};
        columns.forEach((col, i) => { obj[col] = row[i]; });
        return obj;
      });
    }
    const stmt = this.instance.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  },

  queryOne(sql, params = []) {
    const rows = this.query(sql, params);
    return rows.length ? rows[0] : null;
  },

  /* --------------------------------------------------------
     PRODUCTS — CRUD
     -------------------------------------------------------- */
  getProducts(search = '', category = '') {
    let sql = 'SELECT * FROM products';
    const cond = [], params = [];
    if (search)   { cond.push('(product_name LIKE ? OR product_code LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    if (category) { cond.push('category = ?'); params.push(category); }
    if (cond.length) sql += ' WHERE ' + cond.join(' AND ');
    sql += ' ORDER BY id ASC';
    return this.query(sql, params);
  },

  getProductById(id) {
    return this.queryOne('SELECT * FROM products WHERE id = ?', [id]);
  },

  addProduct(data) {
    const dup = this.queryOne('SELECT id FROM products WHERE product_code = ?', [data.product_code]);
    if (dup) throw new Error(`Kode produk "${data.product_code}" sudah digunakan oleh produk lain`);
    this.instance.run(
      'INSERT INTO products (product_code, product_name, category, price, stock) VALUES (?,?,?,?,?)',
      [data.product_code, data.product_name, data.category, data.price, data.stock]
    );
    this.save();
  },

  updateProduct(id, data) {
    const dup = this.queryOne('SELECT id FROM products WHERE product_code = ? AND id != ?', [data.product_code, id]);
    if (dup) throw new Error(`Kode produk "${data.product_code}" sudah digunakan oleh produk lain`);
    this.instance.run(
      'UPDATE products SET product_code=?, product_name=?, category=?, price=?, stock=? WHERE id=?',
      [data.product_code, data.product_name, data.category, data.price, data.stock, id]
    );
    this.save();
  },

  deleteProduct(id) {
    const txnCount = this.queryOne('SELECT COUNT(*) AS cnt FROM transactions WHERE product_id = ?', [id])?.cnt || 0;
    if (txnCount > 0) {
      throw new Error(`Produk tidak dapat dihapus karena memiliki ${txnCount} riwayat transaksi`);
    }
    this.instance.run('DELETE FROM products WHERE id = ?', [id]);
    this.save();
  },

  getCategories() {
    return this.query('SELECT DISTINCT category FROM products ORDER BY category').map(r => r.category);
  },

  /* --------------------------------------------------------
     TRANSACTIONS
     -------------------------------------------------------- */
  getTransactions(filters = {}) {
    let sql = `
      SELECT t.id, t.transaction_date, t.quantity, t.price, t.total_price,
             COALESCE(p.product_name, '[Produk Dihapus]') AS product_name,
             COALESCE(p.product_code, '-')                AS product_code,
             COALESCE(p.category,     '-')                AS category
      FROM transactions t
      LEFT JOIN products p ON t.product_id = p.id
    `;
    const cond = [], params = [];
    if (filters.dateFrom) { cond.push("t.transaction_date >= ?"); params.push(filters.dateFrom); }
    if (filters.dateTo)   { cond.push("t.transaction_date <= ?"); params.push(filters.dateTo);   }
    if (filters.search)   { cond.push("p.product_name LIKE ?");   params.push(`%${filters.search}%`); }
    if (cond.length) sql += ' WHERE ' + cond.join(' AND ');
    sql += ' ORDER BY t.transaction_date DESC, t.id DESC';
    return this.query(sql, params);
  },

  addTransaction(data) {
    const product = this.getProductById(data.product_id);
    if (!product)              throw new Error('Produk tidak ditemukan dalam database');
    if (data.quantity <= 0)    throw new Error('Jumlah pembelian harus lebih dari 0');
    if (data.quantity > product.stock) {
      throw new Error(`Stok tidak mencukupi. Stok tersedia: ${product.stock} unit, diminta: ${data.quantity} unit`);
    }
    this.instance.run(
      'INSERT INTO transactions (transaction_date, product_id, quantity, price, total_price) VALUES (?,?,?,?,?)',
      [data.transaction_date, data.product_id, data.quantity, data.price, data.total_price]
    );
    this.instance.run('UPDATE products SET stock = stock - ? WHERE id = ?', [data.quantity, data.product_id]);
    this.save();
  },

  /* --------------------------------------------------------
     STATS / QUERIES (Query A – I sesuai instruksi dosen)
     -------------------------------------------------------- */

  // A. Jumlah Produk
  getTotalProducts() {
    return this.queryOne('SELECT COUNT(*) AS total_products FROM products')?.total_products || 0;
  },

  // B. Jumlah Transaksi
  getTotalTransactions() {
    return this.queryOne('SELECT COUNT(*) AS total_transactions FROM transactions')?.total_transactions || 0;
  },

  // C. Total Pendapatan
  getTotalRevenue() {
    return this.queryOne('SELECT SUM(total_price) AS total_revenue FROM transactions')?.total_revenue || 0;
  },

  // D. Total Barang Terjual
  getTotalItemsSold() {
    return this.queryOne('SELECT SUM(quantity) AS total_items_sold FROM transactions')?.total_items_sold || 0;
  },

  // F. Penjualan per Produk
  getSalesByProduct() {
    return this.query(`
      SELECT p.product_name,
             SUM(t.quantity)    AS total_quantity,
             SUM(t.total_price) AS total_sales
      FROM transactions t
      JOIN products p ON t.product_id = p.id
      GROUP BY p.id, p.product_name
      ORDER BY total_quantity DESC
    `);
  },

  // G. Produk Terlaris
  getTopProduct() {
    return this.queryOne(`
      SELECT p.product_name, SUM(t.quantity) AS total_quantity
      FROM transactions t
      JOIN products p ON t.product_id = p.id
      GROUP BY p.id, p.product_name
      ORDER BY total_quantity DESC LIMIT 1
    `);
  },

  // Top N Produk
  getTopProducts(limit = 5) {
    return this.query(`
      SELECT p.product_name,
             SUM(t.quantity)    AS total_quantity,
             SUM(t.total_price) AS total_sales
      FROM transactions t
      JOIN products p ON t.product_id = p.id
      GROUP BY p.id, p.product_name
      ORDER BY total_quantity DESC
      LIMIT ${parseInt(limit)}
    `);
  },

  // H. Produk perlu restock (stok < 5)
  getLowStockProducts() {
    return this.query(`
      SELECT product_code, product_name, category, stock
      FROM products WHERE stock < 5 ORDER BY stock ASC
    `);
  },

  // I. Penjualan per Tanggal
  getSalesByDate() {
    return this.query(`
      SELECT transaction_date,
             SUM(total_price) AS daily_sales,
             SUM(quantity)    AS total_qty
      FROM transactions
      GROUP BY transaction_date
      ORDER BY transaction_date ASC
    `);
  },

  // Penjualan per Kategori
  getSalesByCategory() {
    return this.query(`
      SELECT p.category,
             SUM(t.quantity)    AS total_quantity,
             SUM(t.total_price) AS total_sales
      FROM transactions t
      JOIN products p ON t.product_id = p.id
      GROUP BY p.category
      ORDER BY total_sales DESC
    `);
  },

  // Statistik lengkap (semua sekaligus, efisien)
  getFullStats() {
    return {
      totalProducts:    this.getTotalProducts(),
      totalTransactions: this.getTotalTransactions(),
      totalRevenue:     this.getTotalRevenue(),
      totalItemsSold:   this.getTotalItemsSold(),
      topProduct:       this.getTopProduct(),
      lowStockProducts: this.getLowStockProducts()
    };
  }
};
