const API_URL = 'https://web-production-156a.up.railway.app';

// Check if user is admin
function checkAdmin() {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('⚠️ Devi effettuare il login come admin');
        window.location.href = 'login.html';
        return;
    }
    
    // Load admin data
    loadStats();
    loadUsers();
}

// Load platform statistics
async function loadStats() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/api/admin/stats`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.status === 403) {
            alert('⚠️ Non hai i permessi di admin');
            window.location.href = 'dashboard.html';
            return;
        }
        
        if (!response.ok) throw new Error('Failed to load stats');
        
        const data = await response.json();
        displayStats(data);
        
    } catch (error) {
        console.error('Error loading stats:', error);
        alert('Errore nel caricamento delle statistiche');
    }
}

// Display statistics
function displayStats(stats) {
    const statsGrid = document.getElementById('statsGrid');
    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-label">Utenti Totali</div>
            <div class="stat-value">${stats.total_users}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Piano Free</div>
            <div class="stat-value">${stats.free_users}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Piano Pro</div>
            <div class="stat-value">${stats.pro_users}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Piano Business</div>
            <div class="stat-value">${stats.business_users}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">QR Codes Totali</div>
            <div class="stat-value">${stats.total_qr_codes}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">QR Attivi</div>
            <div class="stat-value">${stats.active_qr_codes}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Scan Totali</div>
            <div class="stat-value">${stats.total_scans}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Media Scan/QR</div>
            <div class="stat-value">${stats.total_qr_codes > 0 ? Math.round(stats.total_scans / stats.total_qr_codes) : 0}</div>
        </div>
    `;
}

// Load users list
async function loadUsers() {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/api/admin/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to load users');
        
        const data = await response.json();
        displayUsers(data);
        
    } catch (error) {
        console.error('Error loading users:', error);
        alert('Errore nel caricamento degli utenti');
    }
}

// Display users table
function displayUsers(data) {
    const tbody = document.getElementById('usersTableBody');
    
    if (!data.users || data.users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Nessun utente trovato</td></tr>';
        return;
    }
    
    tbody.innerHTML = data.users.map(user => `
        <tr>
            <td>${user.email}</td>
            <td>${user.full_name}</td>
            <td><span class="badge badge-${user.subscription_plan}">${user.subscription_plan.toUpperCase()}</span></td>
            <td><span class="badge badge-${user.role}">${user.role.toUpperCase()}</span></td>
            <td>${user.qr_count}</td>
            <td>${user.total_scans}</td>
            <td>
                <button class="btn btn-edit" onclick="editUser(${user.id})">✏️ Modifica</button>
                ${user.role !== 'admin' ? `<button class="btn btn-delete" onclick="deleteUser(${user.id}, '${user.email}')">🗑️ Elimina</button>` : ''}
            </td>
        </tr>
    `).join('');
}

// Edit user
async function editUser(userId) {
    const token = localStorage.getItem('token');
    
    try {
        // Get user details
        const response = await fetch(`${API_URL}/api/admin/users`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        const user = data.users.find(u => u.id === userId);
        
        if (!user) {
            alert('Utente non trovato');
            return;
        }
        
        // Fill form
        document.getElementById('editUserId').value = user.id;
        document.getElementById('editEmail').value = user.email;
        document.getElementById('editPlan').value = user.subscription_plan;
        document.getElementById('editRole').value = user.role;
        document.getElementById('editVerified').checked = user.is_verified;
        
        // Show modal
        document.getElementById('editModal').style.display = 'block';
        
    } catch (error) {
        console.error('Error loading user:', error);
        alert('Errore nel caricamento dei dati utente');
    }
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Handle edit form submit
document.getElementById('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const token = localStorage.getItem('token');
    const userId = document.getElementById('editUserId').value;
    const plan = document.getElementById('editPlan').value;
    const role = document.getElementById('editRole').value;
    const isVerified = document.getElementById('editVerified').checked;
    
    try {
        const response = await fetch(`${API_URL}/api/admin/users/${userId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                subscription_plan: plan,
                role: role,
                is_verified: isVerified
            })
        });
        
        if (!response.ok) throw new Error('Failed to update user');
        
        alert('✅ Utente aggiornato con successo');
        closeEditModal();
        loadUsers();
        loadStats();
        
    } catch (error) {
        console.error('Error updating user:', error);
        alert('❌ Errore nell\'aggiornamento dell\'utente');
    }
});

// Delete user
async function deleteUser(userId, email) {
    if (!confirm(`⚠️ Sei sicuro di voler eliminare l'utente ${email}?\n\nQuesta azione eliminerà anche tutti i suoi QR code e non può essere annullata.`)) {
        return;
    }
    
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/api/admin/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) throw new Error('Failed to delete user');
        
        alert('✅ Utente eliminato con successo');
        loadUsers();
        loadStats();
        
    } catch (error) {
        console.error('Error deleting user:', error);
        alert('❌ Errore nell\'eliminazione dell\'utente');
    }
}

// Save configuration
function saveConfig() {
    const config = {
        freePlanLimit: document.getElementById('freePlanLimit').value,
        proPlanPrice: document.getElementById('proPlanPrice').value,
        businessPlanPrice: document.getElementById('businessPlanPrice').value,
        siteName: document.getElementById('siteName').value,
        primaryColor: document.getElementById('primaryColor').value,
        supportEmail: document.getElementById('supportEmail').value
    };
    
    // Save to localStorage for now (in production, save to backend)
    localStorage.setItem('siteConfig', JSON.stringify(config));
    alert('✅ Configurazione salvata con successo');
}

// Load saved config
function loadConfig() {
    const savedConfig = localStorage.getItem('siteConfig');
    if (savedConfig) {
        const config = JSON.parse(savedConfig);
        document.getElementById('freePlanLimit').value = config.freePlanLimit || 3;
        document.getElementById('proPlanPrice').value = config.proPlanPrice || 9.99;
        document.getElementById('businessPlanPrice').value = config.businessPlanPrice || 29.99;
        document.getElementById('siteName').value = config.siteName || 'QR Code Generator Pro';
        document.getElementById('primaryColor').value = config.primaryColor || '#667eea';
        document.getElementById('supportEmail').value = config.supportEmail || 'support@qrsaas.com';
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAdmin();
    loadConfig();
});

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('editModal');
    if (event.target === modal) {
        closeEditModal();
    }
}
