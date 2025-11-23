let visits = [];
let eventSource = null;

// Initialize notifications and SSE
async function initialize() {
    await checkAuth();
    await loadVisits();
    
    // Initialize push notifications
    await initializeNotifications();
    
    // Initialize SSE for real-time updates
    eventSource = initializeSSE((data) => {
        handleRealtimeUpdate(data);
    });
}

// Handle real-time updates
function handleRealtimeUpdate(data) {
    console.log('Real-time update:', data);
    
    switch (data.type) {
        case 'visit_assigned':
            // Play sound
            playNotificationSound();
            // Reload visits
            loadVisits();
            // Show toast notification
            showToast(data.message);
            break;
    }
}

// Play notification sound
function playNotificationSound() {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIGGS57OmkTQ0PVKXi8bllHgU2ltLzy3gsBSd1ye7bljUIGGWz6Oiq');
    audio.play().catch(e => console.log('Audio play failed:', e));
}

// Show toast notification
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Check authentication
async function checkAuth() {
    try {
        const res = await fetch('/api/field/check');
        if (!res.ok) {
            window.location.href = '/login';
        }
    } catch (error) {
        window.location.href = '/login';
    }
}

// Load visits
async function loadVisits() {
    try {
        const res = await fetch('/api/field/visits');
        visits = await res.json();
        renderVisits();
    } catch (error) {
        console.error('Failed to load visits:', error);
    }
}

function renderVisits() {
    const container = document.getElementById('visitsList');

    if (visits.length === 0) {
        container.innerHTML = '<p>No visits assigned yet.</p>';
        return;
    }

    container.innerHTML = visits.map(visit => `
    <div class="appointment-card">
      <div class="appointment-header">
        <h3>${visit.name}</h3>
        <span class="status-badge status-${visit.status.toLowerCase()}">${getStatusLabel(visit.status)}</span>
      </div>
      
      <div class="appointment-details">
        <p><strong>Phone:</strong> ${visit.phone}</p>
        <p><strong>Owner:</strong> ${visit.ownerName} - ${visit.ownerPhone}</p>
        <p><strong>Tenant:</strong> ${visit.tenantName} - ${visit.tenantPhone}</p>
        <p><strong>Address:</strong> ${visit.flatNo}, ${visit.building}</p>
        <p><strong>Rent:</strong> ₹${visit.rentAmount} for ${visit.durationMonths} months</p>
        <p><strong>Visit Time:</strong> ${new Date(visit.preferredDate).toLocaleString()}</p>
        <p><strong>Payment:</strong> ${visit.paymentOption === 'online' ? 'Online (Already Paid ✅)' : 'Collect at Visit 💰'}</p>
      </div>
      
      <div class="appointment-actions">
        ${visit.status === 'VISIT_ASSIGNED' ? `
          <button class="btn btn-primary" onclick="openCompleteModal('${visit._id}', '${visit.paymentOption}')">Complete Visit</button>
        ` : ''}
        ${visit.status === 'VISIT_COMPLETE' ? `
          <p class="success-msg">✅ Visit completed. Backend processing documents.</p>
        ` : ''}
      </div>
    </div>
  `).join('');
}

function getStatusLabel(status) {
    const labels = {
        'VISIT_ASSIGNED': '📋 Pending Visit',
        'VISIT_COMPLETE': '✅ Completed',
        'DOCS_COMPLETE': '🟨 Docs Complete'
    };
    return labels[status] || status;
}

function openCompleteModal(id, paymentOption) {
    document.getElementById('completeId').value = id;

    if (paymentOption === 'pay_at_visit') {
        document.getElementById('paymentSection').style.display = 'block';
    } else {
        document.getElementById('paymentSection').style.display = 'none';
    }

    document.getElementById('completeModal').style.display = 'block';
}

function closeCompleteModal() {
    document.getElementById('completeModal').style.display = 'none';
}

document.getElementById('completeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('completeId').value;

    const data = {
        documents: document.getElementById('documents').value,
        paymentCollected: document.getElementById('paymentCollected').checked
    };

    try {
        const res = await fetch(`/api/field/visits/${id}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            closeCompleteModal();
            await loadVisits();
        }
    } catch (error) {
        alert('Failed to complete visit');
    }
});

async function logout() {
    await fetch('/api/field/logout', { method: 'POST' });
    window.location.href = '/login';
}

// // Initialize
// checkAuth();
// loadVisits();
initialize();