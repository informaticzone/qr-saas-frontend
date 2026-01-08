// Dashboard JavaScript
const API_URL = 'https://web-production-156a.up.railway.app';
let currentUser = null;
let currentQRId = null;

// Check authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    loadUserData();
    loadDashboardData();
    loadQRCodes();
});

// Load user data
async function loadUserData() {
    try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Unauthorized');
        }
        
        currentUser = await response.json();
        document.getElementById('userName').textContent = currentUser.full_name || currentUser.email;
        document.getElementById('planBadge').textContent = currentUser.subscription_plan.toUpperCase();
        
        // Show admin link if user is admin
        if (currentUser.role === 'admin') {
            document.getElementById('adminLink').style.display = 'inline-block';
        }
        
        // Show upgrade banner for FREE users
        if (currentUser.subscription_plan === 'free') {
            document.getElementById('upgradeBanner').style.display = 'flex';
        }
        
        // Disable dynamic QR checkbox for FREE users
        if (currentUser.subscription_plan === 'free') {
            document.getElementById('qrDynamic').disabled = true;
        }
        
    } catch (error) {
        console.error('Error loading user:', error);
        localStorage.removeItem('token');
        window.location.href = 'login.html';
    }
}

// Load dashboard summary
async function loadDashboardData() {
    try {
        const response = await fetch(`${API_URL}/api/analytics/dashboard/summary`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        document.getElementById('totalQRs').textContent = data.total_qr_codes;
        document.getElementById('totalScans').textContent = data.total_scans;
        document.getElementById('monthScans').textContent = data.scans_this_month;
        document.getElementById('scanLimit').textContent = data.scan_limit;
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Load QR codes
async function loadQRCodes() {
    const qrList = document.getElementById('qrList');
    qrList.innerHTML = '<div class="loading">Caricamento QR code...</div>';
    
    try {
        const response = await fetch(`${API_URL}/api/qr/my-qr-codes`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const qrCodes = await response.json();
        
        if (qrCodes.length === 0) {
            qrList.innerHTML = `
                <div class="empty-state">
                    <h3>Nessun QR code ancora</h3>
                    <p>Crea il tuo primo QR code per iniziare!</p>
                    <button onclick="showCreateModal()" class="btn-primary">Crea Primo QR</button>
                </div>
            `;
            return;
        }
        
        qrList.innerHTML = '';
        qrCodes.forEach(qr => {
            const card = createQRCard(qr);
            qrList.appendChild(card);
        });
        
    } catch (error) {
        console.error('Error loading QR codes:', error);
        qrList.innerHTML = '<div class="error-message">Errore nel caricamento dei QR code</div>';
    }
}

// Create QR card element
function createQRCard(qr) {
    const card = document.createElement('div');
    card.className = 'qr-card';
    
    const status = qr.is_active ? 'active' : 'inactive';
    const statusText = qr.is_active ? 'Attivo' : 'Inattivo';
    
    card.innerHTML = `
        <div class="qr-card-header">
            <div>
                <h3>${qr.title}</h3>
                <div class="qr-card-url">${qr.destination_url}</div>
            </div>
            <span class="qr-status ${status}">${statusText}</span>
        </div>
        
        <div class="qr-card-preview">
            <img src="${API_URL}/static/qr/${qr.short_code}.png" alt="${qr.title}" 
                 onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22200%22><rect width=%22200%22 height=%22200%22 fill=%22%23f0f0f0%22/><text x=%2250%%22 y=%2250%%22 text-anchor=%22middle%22>QR</text></svg>'">
        </div>
        
        <div class="qr-card-stats">
            <div class="qr-stat">
                <div class="qr-stat-value">${qr.total_scans}</div>
                <div class="qr-stat-label">Scansioni</div>
            </div>
            <div class="qr-stat">
                <div class="qr-stat-value">${qr.is_dynamic ? '🔄' : '📍'}</div>
                <div class="qr-stat-label">${qr.is_dynamic ? 'Dinamico' : 'Statico'}</div>
            </div>
        </div>
        
        <div class="qr-card-actions">
            <button onclick="viewQR(${qr.id})">👁️ Vedi</button>
            <button onclick="editQR(${qr.id})">✏️ Modifica</button>
            <button onclick="deleteQR(${qr.id})">🗑️ Elimina</button>
        </div>
    `;
    
    return card;
}

// Show create modal
function showCreateModal() {
    document.getElementById('createModal').classList.add('show');
}

// Close create modal
function closeCreateModal() {
    document.getElementById('createModal').classList.remove('show');
    document.getElementById('createQRForm').reset();
}

// Create QR code
async function createQR(event) {
    event.preventDefault();
    
    const formData = {
        title: document.getElementById('qrTitle').value,
        destination_url: document.getElementById('qrUrl').value,
        foreground_color: document.getElementById('qrFgColor').value,
        background_color: document.getElementById('qrBgColor').value,
        style: document.getElementById('qrStyle').value,
        is_dynamic: document.getElementById('qrDynamic').checked
    };
    
    try {
        const response = await fetch(`${API_URL}/api/qr/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Errore nella creazione');
        }
        
        const newQR = await response.json();
        
        closeCreateModal();
        loadQRCodes();
        loadDashboardData();
        
        alert('QR code creato con successo!');
        
    } catch (error) {
        console.error('Error creating QR:', error);
        alert(error.message || 'Errore nella creazione del QR code');
    }
}

// View QR details
async function viewQR(qrId) {
    currentQRId = qrId;
    
    try {
        const response = await fetch(`${API_URL}/api/qr/${qrId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const qr = await response.json();
        
        document.getElementById('viewTitle').textContent = qr.title;
        document.getElementById('viewQRImage').src = `${API_URL}/static/qr/${qr.short_code}.png`;
        document.getElementById('viewScanUrl').value = qr.scan_url;
        document.getElementById('viewDestUrl').value = qr.destination_url;
        document.getElementById('viewScans').textContent = qr.total_scans;
        document.getElementById('viewDate').textContent = new Date(qr.created_at).toLocaleDateString();
        
        document.getElementById('viewModal').classList.add('show');
        
    } catch (error) {
        console.error('Error loading QR:', error);
        alert('Errore nel caricamento del QR code');
    }
}

// Close view modal
function closeViewModal() {
    document.getElementById('viewModal').classList.remove('show');
    currentQRId = null;
}

// Download QR
async function downloadQR(format) {
    if (!currentQRId) return;
    
    try {
        const response = await fetch(`${API_URL}/api/qr/${currentQRId}/download/${format}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `qrcode.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
    } catch (error) {
        console.error('Error downloading QR:', error);
        alert('Errore nel download');
    }
}

// Copy to clipboard
function copyToClipboard(elementId) {
    const input = document.getElementById(elementId);
    input.select();
    document.execCommand('copy');
    
    // Show feedback
    const btn = event.target;
    const originalText = btn.textContent;
    btn.textContent = '✓';
    setTimeout(() => {
        btn.textContent = originalText;
    }, 2000);
}

// View analytics
function viewAnalytics() {
    if (!currentQRId) return;
    
    if (currentUser.subscription_plan === 'free') {
        alert('Analytics sono disponibili solo con il piano PRO. Passa a PRO per sbloccare le analytics dettagliate!');
        return;
    }
    
    // TODO: Open analytics page/modal
    alert('Analytics dettagliate - Feature in arrivo!');
}

// Edit QR
let currentEditQR = null;

function editQR(qrId) {
    // Find QR data from loaded list
    const qrCards = document.querySelectorAll('.qr-card');
    let qrData = null;
    
    // Get QR data from API
    fetch(`${API_URL}/api/qr/${qrId}`, {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
    })
    .then(response => response.json())
    .then(data => {
        currentEditQR = data;
        
        // Populate form
        document.getElementById('editTitle').value = data.title;
        document.getElementById('editUrl').value = data.destination_url;
        document.getElementById('editActive').checked = data.is_active;
        
        // Disable URL editing for static QR
        const urlInput = document.getElementById('editUrl');
        const urlNote = document.getElementById('editUrlNote');
        
        if (!data.is_dynamic) {
            urlInput.disabled = true;
            urlNote.style.display = 'block';
        } else {
            urlInput.disabled = false;
            urlNote.style.display = 'none';
        }
        
        // Show modal
        document.getElementById('editModal').classList.add('show');
    })
    .catch(error => {
        console.error('Error loading QR:', error);
        alert('Errore nel caricamento del QR code');
    });
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('show');
    currentEditQR = null;
}

async function updateQR(event) {
    event.preventDefault();
    
    if (!currentEditQR) return;
    
    const updateData = {
        title: document.getElementById('editTitle').value,
        is_active: document.getElementById('editActive').checked
    };
    
    // Only include URL if dynamic
    if (currentEditQR.is_dynamic) {
        updateData.destination_url = document.getElementById('editUrl').value;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/qr/${currentEditQR.id}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Errore nell\'aggiornamento');
        }
        
        closeEditModal();
        loadQRCodes();
        alert('QR code aggiornato con successo!');
        
    } catch (error) {
        console.error('Error updating QR:', error);
        alert(error.message);
    }
}

// Delete QR
async function deleteQR(qrId) {
    if (!confirm('Sei sicuro di voler eliminare questo QR code?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/api/qr/${qrId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Errore nell\'eliminazione');
        }
        
        loadQRCodes();
        loadDashboardData();
        
    } catch (error) {
        console.error('Error deleting QR:', error);
        alert('Errore nell\'eliminazione del QR code');
    }
}

// Logout
function logout() {
    localStorage.removeItem('token');
    window.location.href = 'login.html';
}

// Toggle user dropdown menu
function toggleUserMenu() {
    const menu = document.getElementById('userDropdownMenu');
    menu.classList.toggle('show');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const dropdown = document.querySelector('.user-dropdown');
    const menu = document.getElementById('userDropdownMenu');
    
    if (dropdown && !dropdown.contains(event.target)) {
        menu.classList.remove('show');
    }
});

// Close modals on outside click
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('show');
    }
}
