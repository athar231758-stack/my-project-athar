// --- API Configuration ---
const API_URL = '/api';

// --- State Management ---
let products = [];
let orders = [];
let leads = [];

const getToken = () => localStorage.getItem('atcon_token');

const apiFetch = async (endpoint, options = {}) => {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
    if (response.status === 401 || response.status === 403) { checkAuth(); return null; }
    return response.json();
};

const checkAuth = () => {
    const token = getToken();
    if (!token) {
        Swal.fire({
            title: 'Admin Login',
            html: '<input type="text" id="login-username" class="swal2-input" placeholder="User"><input type="password" id="login-password" class="swal2-input" placeholder="Pass">',
            confirmButtonText: 'Sign In', background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00',
            preConfirm: () => {
                const u = Swal.getPopup().querySelector('#login-username').value;
                const p = Swal.getPopup().querySelector('#login-password').value;
                if (!u || !p) Swal.showValidationMessage(`Details missing`);
                return { username: u, password: p };
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                const data = await fetch(`${API_URL}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result.value) }).then(res => res.json());
                if (data.token) { localStorage.setItem('atcon_token', data.token); initDashboard(); }
                else { Swal.fire({ icon: 'error', title: 'Fail', background: '#1a1d24', color: '#fff' }).then(checkAuth); }
            }
        });
    } else { initDashboard(); }
};

// --- CRUD & Loading ---
const loadProducts = async () => { products = await apiFetch('/products') || []; renderProducts(); };
const loadLeads = async () => { leads = await apiFetch('/leads') || []; renderLeads(); renderDashboardWidgets(); };
const loadOrders = async () => { orders = await apiFetch('/orders') || []; renderOrders(); };

const deleteProduct = async (id) => { if (await confirm('Delete product?')) { await apiFetch(`/products/${id}`, { method: 'DELETE' }); loadProducts(); } };
const updateOrderStatus = async (id, s) => {
    const { value: ns } = await Swal.fire({ title: 'Status', input: 'select', inputOptions: { 'Processing': 'Processing', 'In Transit': 'In Transit', 'Delivered': 'Delivered' }, inputValue: s, background: '#1a1d24', color: '#fff' });
    if (ns) { await apiFetch(`/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status: ns, statusClass: ns === 'Delivered' ? 'completed' : 'pending' }) }); loadOrders(); }
};
const deleteOrder = async (id) => { if (await confirm('Delete order?')) { await apiFetch(`/orders/${id}`, { method: 'DELETE' }); loadOrders(); } };

const updateLeadStatus = async (id, s) => {
    const { value: ns } = await Swal.fire({ title: 'Lead Status', input: 'select', inputOptions: { 'New': 'New', 'Contacted': 'Contacted', 'Archived': 'Archived' }, inputValue: s, background: '#1a1d24', color: '#fff' });
    if (ns) { await apiFetch(`/leads/${id}`, { method: 'PUT', body: JSON.stringify({ status: ns }) }); loadLeads(); }
};
const deleteLead = async (id) => { if (await confirm('Delete lead?')) { await apiFetch(`/leads/${id}`, { method: 'DELETE' }); loadLeads(); } };

const confirm = async (txt) => (await Swal.fire({ title: txt, showCancelButton: true, background: '#1a1d24', color: '#fff', confirmButtonColor: '#ff6b00' })).isConfirmed;

// --- Rendering ---
const renderProducts = () => {
    const body = document.getElementById('product-table-body'); if (!body) return; body.innerHTML = '';
    document.getElementById('stat-products')?.setAttribute('data-target', products.length);
    products.forEach(p => body.innerHTML += `<tr><td><div class="product-cell"><span>${p.name}</span></div></td><td>${p.category}</td><td>${p.price}</td><td><span class="status-badge ${p.stockClass}">${p.stock}</span></td><td><a href="#" class="edit-btn" data-id="${p.id}"><i data-lucide="edit" style="width:16px;"></i></a> <a href="#" class="delete-btn" data-id="${p.id}"><i data-lucide="trash-2" style="width:16px; color:#ef4444;"></i></a></td></tr>`);
    lucide.createIcons();
    body.querySelectorAll('.delete-btn').forEach(b => b.onclick = () => deleteProduct(b.dataset.id));
};

const renderOrders = () => {
    const body = document.getElementById('orders-table-body'); if (!body) return; body.innerHTML = '';
    orders.forEach(o => body.innerHTML += `<tr><td>${o.id}</td><td>${o.customer}</td><td>${o.items}</td><td>${o.total}</td><td><span class="status-badge ${o.statusClass}">${o.status}</span></td><td><a href="#" class="o-s" data-id="${o.id}" data-s="${o.status}"><i data-lucide="edit-3" style="width:16px;"></i></a> <a href="#" class="o-d" data-id="${o.id}"><i data-lucide="trash-2" style="width:16px; color:#ef4444;"></i></a></td></tr>`);
    lucide.createIcons();
    body.querySelectorAll('.o-s').forEach(b => b.onclick = () => updateOrderStatus(b.dataset.id, b.dataset.s));
    body.querySelectorAll('.o-d').forEach(b => b.onclick = () => deleteOrder(b.dataset.id));
};

const renderLeads = () => {
    const body = document.getElementById('customers-table-body'); if (!body) return; body.innerHTML = '';
    leads.slice().reverse().forEach(l => {
        body.innerHTML += `<tr><td>${l.date}</td><td><strong>${l.name}</strong></td><td>${l.email}</td><td>${l.details}</td><td><span class="status-badge ${l.status === 'New' ? 'pending' : 'completed'}">${l.status}</span></td><td><a href="#" class="l-s" data-id="${l.id}" data-s="${l.status}"><i data-lucide="check-circle" style="width:16px;"></i></a> <a href="#" class="l-d" data-id="${l.id}"><i data-lucide="trash-2" style="width:16px; color:#ef4444;"></i></a></td></tr>`;
    });
    lucide.createIcons();
    body.querySelectorAll('.l-s').forEach(b => b.onclick = () => updateLeadStatus(b.dataset.id, b.dataset.s));
    body.querySelectorAll('.l-d').forEach(b => b.onclick = () => deleteLead(b.dataset.id));
};

const renderDashboardWidgets = () => {
    const body = document.getElementById('dashboard-leads-body'); if (!body) return; body.innerHTML = '';
    leads.slice().reverse().slice(0, 4).forEach(l => body.innerHTML += `<tr><td><div style="color:#fff;">${l.name}</div><div style="font-size:0.8rem;">${l.date}</div></td><td style="text-align:right;"><span class="status-badge ${l.status === 'New' ? 'pending' : 'completed'}">${l.status}</span></td></tr>`);
};

// --- Charts ---
const renderAnalyticsChart = () => {
    const ctx = document.getElementById('leadsAnalyticsChart')?.getContext('2d');
    if (!ctx) return;
    new Chart(ctx, { type: 'bar', data: { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], datasets: [{ label: 'Leads Received', data: [3, 5, 2, 8, 4, 3, 6], backgroundColor: '#ff6b00', borderRadius: 5 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: 'rgba(255,255,255,0.05)' } } } } });
};

const initDashboard = async () => {
    await Promise.all([loadProducts(), loadLeads(), loadOrders()]);
    document.querySelectorAll('.counter').forEach(c => {
        const t = +c.dataset.target || 0; let curr = 0;
        const up = () => { curr = Math.min(t, curr + Math.max(1, t / 30)); c.innerText = (c.innerText.includes('$') ? '$' : '') + Math.floor(curr).toLocaleString(); if (curr < t) setTimeout(up, 20); };
        up();
    });
    // Render main dashboard chart
    const dctx = document.getElementById('revenueChart')?.getContext('2d');
    if (dctx) new Chart(dctx, { type: 'line', data: { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], datasets: [{ label: 'Revenue', data: [42000, 58000, 50000, 85000, 72000, 95000], borderColor: '#ff6b00', tension: 0.4 }] }, options: { responsive: true, maintainAspectRatio: false } });
};

document.addEventListener("DOMContentLoaded", () => {
    checkAuth();
    document.querySelectorAll('.admin-nav a').forEach(link => {
        link.onclick = (e) => {
            if (link.getAttribute('href') === 'index.html') return;
            e.preventDefault();
            document.querySelectorAll('.admin-nav a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            document.querySelectorAll('.admin-view').forEach(v => v.style.display = 'none');
            const t = link.innerText.trim();
            if (t === "Dashboard") document.getElementById('dashboard-section').style.display = 'block';
            else if (t === "Products") document.getElementById('products-section').style.display = 'block';
            else if (t === "Orders") document.getElementById('orders-section').style.display = 'block';
            else if (t === "Customers") { loadLeads(); document.getElementById('customers-section').style.display = 'block'; }
            else if (t === "Analytics") { document.getElementById('analytics-section').style.display = 'block'; renderAnalyticsChart(); }
            else if (t === "Settings") document.getElementById('settings-section').style.display = 'block';
        };
    });
});
