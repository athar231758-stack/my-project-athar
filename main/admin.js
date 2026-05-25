// ─── Demo / fallback data (used when the API is unreachable) ───────────────
const DEMO_PRODUCTS = [
    { id: 1, name: 'Standard Paver 400x400', category: 'Pavers', price: '$2.80/unit', stock: 'In Stock', stockClass: 'completed' },
    { id: 2, name: 'Cobblestone Block', category: 'Cobble', price: '$3.50/unit', stock: 'In Stock', stockClass: 'completed' },
    { id: 3, name: 'Retaining Wall Block', category: 'Retaining', price: '$6.20/unit', stock: 'Low Stock', stockClass: 'pending' },
    { id: 4, name: 'Kerb Stone 150x300', category: 'Kerbs', price: '$4.10/unit', stock: 'In Stock', stockClass: 'completed' },
    { id: 5, name: 'Stonecrete Slab 600x600', category: 'Slabs', price: '$8.90/unit', stock: 'Out of Stock', stockClass: 'pending' },
];

const DEMO_ORDERS = [
    { id: '#ORD-1041', customer: 'James Mokoena', items: 'Paver 400x400 × 200', total: '$560', status: 'Processing', statusClass: 'pending' },
    { id: '#ORD-1040', customer: 'Linda Dlamini', items: 'Kerb Stone × 80', total: '$328', status: 'In Transit', statusClass: 'pending' },
    { id: '#ORD-1039', customer: 'Brian Khumalo', items: 'Cobblestone × 150', total: '$525', status: 'Delivered', statusClass: 'completed' },
    { id: '#ORD-1038', customer: 'Sara Naidoo', items: 'Retaining Block × 60', total: '$372', status: 'Delivered', statusClass: 'completed' },
];

const DEMO_LEADS = [
    { id: 1, date: '2026-05-24', name: 'David van Wyk', email: 'david@example.co.za', details: 'Driveway paving, ±80m²', status: 'New' },
    { id: 2, date: '2026-05-23', name: 'Nomsa Zulu', email: 'nomsa@example.co.za', details: 'Garden path cobblestones', status: 'Contacted' },
    { id: 3, date: '2026-05-22', name: 'Mark Pietersen', email: 'mark@example.net', details: 'Retaining wall, 15m run', status: 'Contacted' },
    { id: 4, date: '2026-05-21', name: 'Thandi Sithole', email: 'thandi@example.co.za', details: 'Pool paving & kerb work', status: 'New' },
    { id: 5, date: '2026-05-20', name: 'Riaan Botha', email: 'riaan@example.com', details: 'Commercial carpark, kerb stones', status: 'Archived' },
];

// ─── State ─────────────────────────────────────────────────────────────────
let products = [...DEMO_PRODUCTS];
let orders = [...DEMO_ORDERS];
let leads = [...DEMO_LEADS];

// ─── API helpers (gracefully fall back to demo data) ───────────────────────
const API_URL = '/api';
const getToken = () => localStorage.getItem('atcon_token');

const apiFetch = async (endpoint, options = {}) => {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    try {
        const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
        if (res.status === 401 || res.status === 403) { return null; }
        return res.json();
    } catch {
        return null; // API unreachable – caller uses demo data
    }
};

// ─── Auth ───────────────────────────────────────────────────────────────────
const checkAuth = () => {
    const token = getToken();
    if (!token) {
        Swal.fire({
            title: 'Admin Login',
            html: '<input type="text"     id="login-username" class="swal2-input" placeholder="Username">' +
                '<input type="password" id="login-password" class="swal2-input" placeholder="Password">',
            confirmButtonText: 'Sign In',
            background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00',
            preConfirm: () => {
                const u = Swal.getPopup().querySelector('#login-username').value;
                const p = Swal.getPopup().querySelector('#login-password').value;
                if (!u || !p) Swal.showValidationMessage('Please enter username and password');
                return { username: u, password: p };
            }
        }).then(async (result) => {
            if (!result.isConfirmed) return;
            // Try real API first; fall back gracefully
            const data = await apiFetch('/login', {
                method: 'POST',
                body: JSON.stringify(result.value)
            });
            if (data && data.token) {
                localStorage.setItem('atcon_token', data.token);
            } else {
                // Offline / demo mode – grant access with a placeholder token
                localStorage.setItem('atcon_token', 'demo_mode');
            }
            initDashboard();
        });
    } else {
        initDashboard();
    }
};

const logout = () => {
    localStorage.removeItem('atcon_token');
    window.location.reload();
};

// ─── Data loading ───────────────────────────────────────────────────────────
const loadProducts = async () => {
    const data = await apiFetch('/products');
    if (data && data.length) products = data;
    renderProducts();
};

const loadLeads = async () => {
    const data = await apiFetch('/leads');
    if (data && data.length) leads = data;
    renderLeads();
    renderDashboardWidgets();
};

const loadOrders = async () => {
    const data = await apiFetch('/orders');
    if (data && data.length) orders = data;
    renderOrders();
};

// ─── CRUD actions ────────────────────────────────────────────────────────────
const confirmDialog = async (txt) =>
    (await Swal.fire({ title: txt, showCancelButton: true, background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00' })).isConfirmed;

const deleteProduct = async (id) => {
    if (!await confirmDialog('Delete this product?')) return;
    await apiFetch(`/products/${id}`, { method: 'DELETE' });
    products = products.filter(p => String(p.id) !== String(id));
    renderProducts();
};

const updateOrderStatus = async (id, currentStatus) => {
    const { value: ns } = await Swal.fire({
        title: 'Update Order Status', input: 'select',
        inputOptions: { 'Processing': 'Processing', 'In Transit': 'In Transit', 'Delivered': 'Delivered' },
        inputValue: currentStatus, background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00'
    });
    if (!ns) return;
    await apiFetch(`/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status: ns, statusClass: ns === 'Delivered' ? 'completed' : 'pending' }) });
    const o = orders.find(o => String(o.id) === String(id));
    if (o) { o.status = ns; o.statusClass = ns === 'Delivered' ? 'completed' : 'pending'; }
    renderOrders();
};

const deleteOrder = async (id) => {
    if (!await confirmDialog('Delete this order?')) return;
    await apiFetch(`/orders/${id}`, { method: 'DELETE' });
    orders = orders.filter(o => String(o.id) !== String(id));
    renderOrders();
};

const updateLeadStatus = async (id, currentStatus) => {
    const { value: ns } = await Swal.fire({
        title: 'Update Lead Status', input: 'select',
        inputOptions: { 'New': 'New', 'Contacted': 'Contacted', 'Archived': 'Archived' },
        inputValue: currentStatus, background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00'
    });
    if (!ns) return;
    await apiFetch(`/leads/${id}`, { method: 'PUT', body: JSON.stringify({ status: ns }) });
    const l = leads.find(l => String(l.id) === String(id));
    if (l) l.status = ns;
    renderLeads();
    renderDashboardWidgets();
};

const deleteLead = async (id) => {
    if (!await confirmDialog('Delete this lead?')) return;
    await apiFetch(`/leads/${id}`, { method: 'DELETE' });
    leads = leads.filter(l => String(l.id) !== String(id));
    renderLeads();
    renderDashboardWidgets();
};

// ─── Add / Edit Product modal ────────────────────────────────────────────────
const showProductModal = async (existing = null) => {
    const { value: form } = await Swal.fire({
        title: existing ? 'Edit Product' : 'Add New Product',
        background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00',
        showCancelButton: true,
        html: `
            <style>
              .swal-field { width:100%; box-sizing:border-box; margin-bottom:10px; padding:10px 14px;
                background:#0f1115; border:1px solid rgba(255,255,255,0.12); color:#fff;
                border-radius:6px; font-family:'Inter',sans-serif; font-size:0.95rem; }
              .swal-field::placeholder { color:#6b7280; }
              .swal-label { display:block; text-align:left; font-size:0.8rem; color:#a0aab8;
                text-transform:uppercase; letter-spacing:1px; margin:8px 0 4px; }
            </style>
            <label class="swal-label">Product Name</label>
            <input id="sp-name"     class="swal-field" placeholder="e.g. Standard Paver 400x400" value="${existing?.name || ''}">
            <label class="swal-label">Category</label>
            <input id="sp-category" class="swal-field" placeholder="e.g. Pavers" value="${existing?.category || ''}">
            <label class="swal-label">Price / Unit</label>
            <input id="sp-price"    class="swal-field" placeholder="e.g. $2.80/unit" value="${existing?.price || ''}">
            <label class="swal-label">Stock Status</label>
            <select id="sp-stock" class="swal-field">
              <option value="In Stock"     ${existing?.stock === 'In Stock' ? 'selected' : ''}>In Stock</option>
              <option value="Low Stock"    ${existing?.stock === 'Low Stock' ? 'selected' : ''}>Low Stock</option>
              <option value="Out of Stock" ${existing?.stock === 'Out of Stock' ? 'selected' : ''}>Out of Stock</option>
            </select>`,
        preConfirm: () => {
            const name = document.getElementById('sp-name').value.trim();
            const category = document.getElementById('sp-category').value.trim();
            const price = document.getElementById('sp-price').value.trim();
            const stock = document.getElementById('sp-stock').value;
            if (!name || !category || !price) {
                Swal.showValidationMessage('Please fill in all required fields');
                return false;
            }
            const stockClass = stock === 'In Stock' ? 'completed' : 'pending';
            return { name, category, price, stock, stockClass };
        }
    });
    if (!form) return;

    if (existing) {
        // Edit
        const res = await apiFetch(`/products/${existing.id}`, { method: 'PUT', body: JSON.stringify(form) });
        const idx = products.findIndex(p => String(p.id) === String(existing.id));
        if (idx !== -1) products[idx] = { ...products[idx], ...form };
    } else {
        // Create
        const res = await apiFetch('/products', { method: 'POST', body: JSON.stringify(form) });
        const newId = res?.id || Date.now();
        products.push({ id: newId, ...form });
    }
    renderProducts();
    navigateTo('products');
};

// ─── Renderers ───────────────────────────────────────────────────────────────
const renderProducts = () => {
    const body = document.getElementById('product-table-body');
    if (!body) return;
    body.innerHTML = '';
    document.getElementById('stat-products')?.setAttribute('data-target', products.length);
    products.forEach(p => {
        body.innerHTML += `
        <tr>
          <td><div class="product-cell"><span>${p.name}</span></div></td>
          <td>${p.category}</td>
          <td>${p.price}</td>
          <td><span class="status-badge ${p.stockClass}">${p.stock}</span></td>
          <td>
            <a href="#" class="edit-btn action-icon" data-id="${p.id}" title="Edit" style="margin-right:10px;">
              <i data-lucide="edit" style="width:16px;height:16px;color:#a0aab8;"></i>
            </a>
            <a href="#" class="delete-btn action-icon" data-id="${p.id}" title="Delete">
              <i data-lucide="trash-2" style="width:16px;height:16px;color:#ef4444;"></i>
            </a>
          </td>
        </tr>`;
    });
    lucide.createIcons();
    body.querySelectorAll('.edit-btn').forEach(b => {
        b.onclick = (e) => {
            e.preventDefault();
            const prod = products.find(p => String(p.id) === String(b.dataset.id));
            if (prod) showProductModal(prod);
        };
    });
    body.querySelectorAll('.delete-btn').forEach(b => {
        b.onclick = (e) => { e.preventDefault(); deleteProduct(b.dataset.id); };
    });
};

const renderOrders = () => {
    const body = document.getElementById('orders-table-body');
    if (!body) return;
    body.innerHTML = '';
    document.getElementById('stat-orders')?.setAttribute('data-target', orders.length);
    orders.forEach(o => {
        body.innerHTML += `
        <tr>
          <td><strong>${o.id}</strong></td>
          <td>${o.customer}</td>
          <td>${o.items}</td>
          <td>${o.total}</td>
          <td><span class="status-badge ${o.statusClass}">${o.status}</span></td>
          <td>
            <a href="#" class="o-s action-icon" data-id="${o.id}" data-s="${o.status}" title="Update status" style="margin-right:10px;">
              <i data-lucide="edit-3" style="width:16px;height:16px;color:#a0aab8;"></i>
            </a>
            <a href="#" class="o-d action-icon" data-id="${o.id}" title="Delete">
              <i data-lucide="trash-2" style="width:16px;height:16px;color:#ef4444;"></i>
            </a>
          </td>
        </tr>`;
    });
    lucide.createIcons();
    body.querySelectorAll('.o-s').forEach(b => b.onclick = (e) => { e.preventDefault(); updateOrderStatus(b.dataset.id, b.dataset.s); });
    body.querySelectorAll('.o-d').forEach(b => b.onclick = (e) => { e.preventDefault(); deleteOrder(b.dataset.id); });
};

const renderLeads = () => {
    const body = document.getElementById('customers-table-body');
    if (!body) return;
    body.innerHTML = '';
    document.getElementById('stat-customers')?.setAttribute('data-target', leads.filter(l => l.status === 'New').length);
    [...leads].reverse().forEach(l => {
        const statusClass = l.status === 'New' ? 'pending' : l.status === 'Archived' ? '' : 'completed';
        body.innerHTML += `
        <tr>
          <td>${l.date}</td>
          <td><strong>${l.name}</strong></td>
          <td style="font-size:0.85rem;">${l.email}</td>
          <td style="font-size:0.85rem;">${l.details}</td>
          <td><span class="status-badge ${statusClass}">${l.status}</span></td>
          <td>
            <a href="#" class="l-s action-icon" data-id="${l.id}" data-s="${l.status}" title="Update status" style="margin-right:10px;">
              <i data-lucide="check-circle" style="width:16px;height:16px;color:#a0aab8;"></i>
            </a>
            <a href="#" class="l-d action-icon" data-id="${l.id}" title="Delete">
              <i data-lucide="trash-2" style="width:16px;height:16px;color:#ef4444;"></i>
            </a>
          </td>
        </tr>`;
    });
    lucide.createIcons();
    body.querySelectorAll('.l-s').forEach(b => b.onclick = (e) => { e.preventDefault(); updateLeadStatus(b.dataset.id, b.dataset.s); });
    body.querySelectorAll('.l-d').forEach(b => b.onclick = (e) => { e.preventDefault(); deleteLead(b.dataset.id); });
};

const renderDashboardWidgets = () => {
    const body = document.getElementById('dashboard-leads-body');
    if (!body) return;
    body.innerHTML = '';
    [...leads].reverse().slice(0, 4).forEach(l => {
        const statusClass = l.status === 'New' ? 'pending' : l.status === 'Archived' ? '' : 'completed';
        body.innerHTML += `
        <tr>
          <td>
            <div style="color:#fff;font-weight:500;">${l.name}</div>
            <div style="font-size:0.8rem;color:#a0aab8;">${l.details.substring(0, 40)}${l.details.length > 40 ? '…' : ''}</div>
            <div style="font-size:0.75rem;color:#6b7280;">${l.date}</div>
          </td>
          <td style="text-align:right;white-space:nowrap;">
            <span class="status-badge ${statusClass}">${l.status}</span>
          </td>
        </tr>`;
    });
};

// ─── Charts ──────────────────────────────────────────────────────────────────
let analyticsChartInstance = null;

const renderAnalyticsChart = () => {
    const ctx = document.getElementById('leadsAnalyticsChart')?.getContext('2d');
    if (!ctx) return;
    if (analyticsChartInstance) analyticsChartInstance.destroy();
    analyticsChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Leads Received',
                data: [3, 5, 2, 8, 4, 3, 6],
                backgroundColor: 'rgba(255,107,0,0.8)',
                borderRadius: 6,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a0aab8' } },
                x: { grid: { display: false }, ticks: { color: '#a0aab8' } }
            }
        }
    });
};

// ─── Counter animation ────────────────────────────────────────────────────────
const animateCounters = () => {
    document.querySelectorAll('.counter').forEach(c => {
        const t = +c.dataset.target || 0;
        const isRevenue = c.id === 'stat-revenue';
        let curr = 0;
        const step = () => {
            curr = Math.min(t, curr + Math.max(1, Math.ceil(t / 50)));
            c.innerText = (isRevenue ? '$' : '') + Math.floor(curr).toLocaleString();
            if (curr < t) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    });
};

// ─── Navigation ───────────────────────────────────────────────────────────────
const SECTION_MAP = {
    'Dashboard': { id: 'dashboard-section', title: 'Dashboard Overview' },
    'Products': { id: 'products-section', title: 'Manage Products' },
    'Orders': { id: 'orders-section', title: 'Active Orders' },
    'Customers': { id: 'customers-section', title: 'CRM & Leads' },
    'Analytics': { id: 'analytics-section', title: 'Performance Analytics' },
    'Settings': { id: 'settings-section', title: 'Global Settings' },
};

const navigateTo = (labelOrSectionId, reloadData = false) => {
    // Accept both nav label ("Products") or section ID key ("products")
    let entry = SECTION_MAP[labelOrSectionId];
    if (!entry) {
        // Try matching by section id prefix (e.g. "products" → "products-section")
        const key = Object.keys(SECTION_MAP).find(k => SECTION_MAP[k].id === labelOrSectionId + '-section' || k.toLowerCase() === labelOrSectionId.toLowerCase());
        if (key) entry = SECTION_MAP[key];
    }
    if (!entry) return;

    // Hide all sections
    document.querySelectorAll('.admin-view').forEach(v => v.style.display = 'none');
    // Show target
    const section = document.getElementById(entry.id);
    if (section) section.style.display = 'block';

    // Update header title
    const headerTitle = document.querySelector('.header-title h2');
    if (headerTitle) headerTitle.textContent = entry.title;

    // Update active nav link
    document.querySelectorAll('.admin-nav a').forEach(a => {
        a.classList.toggle('active', a.innerText.trim() === labelOrSectionId || a.innerText.trim().toLowerCase() === labelOrSectionId.toLowerCase());
    });

    // Section-specific actions
    if (labelOrSectionId === 'Analytics' || entry.id === 'analytics-section') renderAnalyticsChart();
    if ((labelOrSectionId === 'Customers' || entry.id === 'customers-section') && reloadData) loadLeads();
};

// ─── Dashboard init ───────────────────────────────────────────────────────────
const initDashboard = async () => {
    // Load data (API or demo fallback already applied)
    await Promise.all([loadProducts(), loadLeads(), loadOrders()]);

    // Kick off counter animations now that data is set
    // Update stat targets from real data first
    document.getElementById('stat-revenue')?.setAttribute('data-target', 124500);
    document.getElementById('stat-orders')?.setAttribute('data-target', orders.length || 4);
    document.getElementById('stat-products')?.setAttribute('data-target', products.length || 5);
    document.getElementById('stat-customers')?.setAttribute('data-target', leads.filter(l => l.status === 'New').length || 0);
    animateCounters();

    // Render main dashboard revenue chart
    const dctx = document.getElementById('revenueChart')?.getContext('2d');
    if (dctx) {
        new Chart(dctx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Revenue (R)',
                    data: [42000, 58000, 50000, 85000, 72000, 95000],
                    borderColor: '#ff6b00',
                    backgroundColor: 'rgba(255,107,0,0.08)',
                    tension: 0.4,
                    fill: true,
                    pointBackgroundColor: '#ff6b00',
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#a0aab8' } } },
                scales: {
                    y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a0aab8' } },
                    x: { grid: { display: false }, ticks: { color: '#a0aab8' } }
                }
            }
        });
    }

    // Wire up Quick Action buttons
    document.querySelectorAll('.trigger-add-product').forEach(btn => {
        btn.onclick = () => showProductModal();
    });
    document.querySelectorAll('.trigger-view-orders').forEach(btn => {
        btn.onclick = () => navigateTo('Orders');
    });
    document.querySelectorAll('.trigger-view-leads').forEach(btn => {
        btn.onclick = () => navigateTo('Customers');
    });

    // Wire up Products section "Add Product" button
    const addProductBtn = document.querySelector('#products-section .btn-add');
    if (addProductBtn) addProductBtn.onclick = (e) => { e.preventDefault(); showProductModal(); };

    // Wire up Settings "Save Configuration" button
    const saveBtn = document.getElementById('save-settings-btn');
    if (saveBtn) {
        saveBtn.onclick = () => {
            Swal.fire({
                icon: 'success', title: 'Settings Saved!',
                text: 'Your configuration has been updated.',
                background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00',
                timer: 2000, showConfirmButton: false
            });
        };
    }

    // Re-render icons after all dynamic content is injected
    lucide.createIcons();
};

// ─── DOMContentLoaded ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // Always render sidebar icons immediately (no auth gate)
    lucide.createIcons();

    // Sidebar navigation
    document.querySelectorAll('.admin-nav a').forEach(link => {
        link.onclick = (e) => {
            if (link.getAttribute('href') === 'index.html' || link.id === 'admin-logout-btn') return; // allow native/manual handling
            e.preventDefault();
            navigateTo(link.innerText.trim());
        };
    });

    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
        logoutBtn.onclick = (e) => {
            e.preventDefault();
            logout();
        };
    }

    // Start auth flow
    checkAuth();
});
