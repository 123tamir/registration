let appointments = [];
let fieldStaff = [];
let eventSource = null;

// Add this function near the top
function checkNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        const banner = document.createElement('div');
        banner.className = 'notification-banner';
        banner.innerHTML = `
            <span>📬 Enable notifications to get real-time updates about new appointments</span>
            <button onclick="enableNotifications(this.parentElement)">Enable Notifications</button>
        `;
        document.querySelector('.dashboard-content').prepend(banner);
    }
}

async function enableNotifications(banner) {
    await initializeNotifications();
    banner.remove();
}

// Add connection indicator
function addConnectionIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'realtime-indicator';
    indicator.textContent = 'Live';
    indicator.id = 'connection-indicator';
    document.querySelector('header').appendChild(indicator);
}

// Update initialize function
async function initialize() {
    await checkAuth();
    addConnectionIndicator();
    checkNotificationPermission();
    await loadData();

    // Initialize push notifications
    await initializeNotifications();

    // Initialize SSE for real-time updates
    eventSource = initializeSSE((data) => {
        handleRealtimeUpdate(data);
    });
}

// Check notification permission
function checkNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        const banner = document.createElement('div');
        banner.className = 'notification-banner';
        banner.innerHTML = `
            <span>📬 Enable notifications to get real-time updates about new appointments</span>
            <button onclick="enableNotifications(this.parentElement)">Enable Notifications</button>
        `;
        const content = document.querySelector('.dashboard-content');
        if (content && content.firstChild) {
            content.insertBefore(banner, content.firstChild);
        }
    }
}

async function enableNotifications(banner) {
    await initializeNotifications();
    banner.remove();
}

// Add connection indicator
function addConnectionIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'realtime-indicator';
    indicator.textContent = 'Live';
    indicator.id = 'connection-indicator';
    document.querySelector('header').appendChild(indicator);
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

// Handle real-time updates
function handleRealtimeUpdate(data) {
    console.log('Real-time update:', data);

    switch (data.type) {
        case 'new_appointment':
        case 'appointment_updated':
            playNotificationSound();
            loadAppointments();
            showToast(data.message);
            break;
    }
}

// Check authentication
async function checkAuth() {
    try {
        const res = await fetch('/api/admin/check');
        if (!res.ok) {
            window.location.href = '/login';
        }
    } catch (error) {
        window.location.href = '/login';
    }
}

// Load data
async function loadData() {
    await loadAppointments();
    await loadFieldStaff();
}

async function loadAppointments() {
    try {
        const res = await fetch('/api/admin/appointments');
        appointments = await res.json();
        renderAppointments();
    } catch (error) {
        console.error('Failed to load appointments:', error);
    }
}

async function loadFieldStaff() {
    try {
        const res = await fetch('/api/admin/field-staff');
        fieldStaff = await res.json();
    } catch (error) {
        console.error('Failed to load field staff:', error);
    }
}

function renderAppointments() {
    const container = document.getElementById('appointmentsList');

    if (appointments.length === 0) {
        container.innerHTML = '<p>No appointments yet.</p>';
        return;
    }

    container.innerHTML = appointments.map(apt => `
    <div class="appointment-card">
      <div class="appointment-header">
        <h3>${apt.name}</h3>
        <span class="status-badge status-${apt.status.toLowerCase()}">${getStatusLabel(apt.status)}</span>
      </div>
      
      <div class="appointment-details">
        <p><strong>Phone:</strong> ${apt.phone}</p>
        ${apt.ownerName ? `<p><strong>Owner:</strong> ${apt.ownerName} - ${apt.ownerPhone || 'N/A'}</p>` : ''}
        ${apt.tenantName ? `<p><strong>Tenant:</strong> ${apt.tenantName} - ${apt.tenantPhone || 'N/A'}</p>` : ''}
        ${apt.flatNo ? `<p><strong>Address:</strong> ${apt.flatNo}, ${apt.building || ''}</p>` : ''}
        ${apt.rentAmount ? `<p><strong>Rent:</strong> ₹${apt.rentAmount} for ${apt.durationMonths} months</p>` : ''}
        <p><strong>Payment:</strong> ${apt.paymentOption === 'online' ? 'Online' : 'At Visit'}
          ${apt.paymentReceived ? ' ✅ Paid' : ' ⏳ Pending'}</p>
        ${apt.assignedTo ? `<p><strong>Assigned to:</strong> ${apt.assignedTo.username || 'N/A'}</p>` : ''}
        ${apt.biometricRefNumber ? `<p><strong>BRN:</strong> ${apt.biometricRefNumber}</p>` : ''}
        <p><strong>Details filled by:</strong> ${apt.detailsFilledBy}</p>
      </div>
      
      <div class="appointment-actions">
        ${apt.status !== 'DOCS_COMPLETE' ? `
          <button class="btn btn-small" onclick="openEditModal('${apt._id}')">Edit</button>
        ` : ''}
        
        ${apt.paymentOption === 'online' && !apt.paymentReceived ? `
          <button class="btn btn-small btn-success" onclick="markPaid('${apt._id}')">Mark Paid</button>
        ` : ''}
        
        ${apt.status === 'READY' && apt.paymentReceived ? `
          <button class="btn btn-small btn-primary" onclick="openAssignModal('${apt._id}')">Assign Visit</button>
        ` : ''}
        
        ${apt.status === 'VISIT_COMPLETE' ? `
          <button class="btn btn-small btn-primary" onclick="openCompleteModal('${apt._id}')">Complete Docs</button>
        ` : ''}
      </div>
    </div>
  `).join('');
}

function getStatusLabel(status) {
    const labels = {
        'PENDING': '🟥 Basic Info Only',
        'PARTIAL': '🟧 Partial Info',
        'READY': '🟩 Ready for Visit',
        'VISIT_ASSIGNED': '🟦 Visit Assigned',
        'VISIT_COMPLETE': '🟩 Visit Completed',
        'DOCS_COMPLETE': '🟨 Documentation Complete'
    };
    return labels[status] || status;
}

// Edit appointment
function openEditModal(id) {
    const apt = appointments.find(a => a._id === id);
    document.getElementById('editId').value = id;
    document.getElementById('editOwnerName').value = apt.ownerName || '';
    document.getElementById('editOwnerPhone').value = apt.ownerPhone || '';
    document.getElementById('editTenantName').value = apt.tenantName || '';
    document.getElementById('editTenantPhone').value = apt.tenantPhone || '';
    document.getElementById('editFlatNo').value = apt.flatNo || '';
    document.getElementById('editBuilding').value = apt.building || '';
    document.getElementById('editRentAmount').value = apt.rentAmount || '';
    document.getElementById('editDurationMonths').value = apt.durationMonths || '';
    document.getElementById('editPaymentOption').value = apt.paymentOption;

    document.getElementById('editModal').style.display = 'block';
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

document.getElementById('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editId').value;

    const data = {
        ownerName: document.getElementById('editOwnerName').value,
        ownerPhone: document.getElementById('editOwnerPhone').value,
        tenantName: document.getElementById('editTenantName').value,
        tenantPhone: document.getElementById('editTenantPhone').value,
        flatNo: document.getElementById('editFlatNo').value,
        building: document.getElementById('editBuilding').value,
        rentAmount: document.getElementById('editRentAmount').value,
        durationMonths: document.getElementById('editDurationMonths').value,
        paymentOption: document.getElementById('editPaymentOption').value
    };

    try {
        const res = await fetch(`/api/admin/appointments/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            closeEditModal();
            await loadAppointments();
            showToast('Appointment updated successfully');
        }
    } catch (error) {
        alert('Update failed');
    }
});

// Mark payment
async function markPaid(id) {
    try {
        const res = await fetch(`/api/admin/appointments/${id}/payment`, {
            method: 'POST'
        });

        if (res.ok) {
            await loadAppointments();
            showToast('Payment marked as received');
        }
    } catch (error) {
        alert('Failed to update payment status');
    }
}

// Assign visit
function openAssignModal(id) {
    document.getElementById('assignId').value = id;

    const select = document.getElementById('fieldStaffSelect');
    select.innerHTML = fieldStaff.map(staff =>
        `<option value="${staff._id}">${staff.username} (Daily: ${staff.dailyCount}, Total: ${staff.totalCount})</option>`
    ).join('');

    document.getElementById('assignModal').style.display = 'block';
}

function closeAssignModal() {
    document.getElementById('assignModal').style.display = 'none';
}

document.getElementById('assignForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('assignId').value;

    const data = {
        fieldStaffId: document.getElementById('fieldStaffSelect').value,
        visitDate: document.getElementById('visitDate').value
    };

    try {
        const res = await fetch(`/api/admin/appointments/${id}/assign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (res.ok) {
            closeAssignModal();
            await loadAppointments();
            showToast('Visit assigned successfully');
        } else {
            alert(result.error);
        }
    } catch (error) {
        alert('Assignment failed');
    }
});

// Complete documentation
function openCompleteModal(id) {
    document.getElementById('completeId').value = id;
    document.getElementById('completeModal').style.display = 'block';
}

function closeCompleteModal() {
    document.getElementById('completeModal').style.display = 'none';
}

document.getElementById('completeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('completeId').value;

    const data = {
        biometricRefNumber: document.getElementById('biometricRefNumber').value
    };

    try {
        const res = await fetch(`/api/admin/appointments/${id}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            closeCompleteModal();
            await loadAppointments();
            showToast('Documentation completed successfully');
        }
    } catch (error) {
        alert('Completion failed');
    }
});

async function logout() {
    if (eventSource) {
        eventSource.close();
    }
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.href = '/login';
}

// Initialize everything
async function initialize() {
    await checkAuth();
    addConnectionIndicator();
    checkNotificationPermission();
    await loadData();

    // Initialize push notifications
    await initializeNotifications();

    // Initialize SSE for real-time updates
    eventSource = initializeSSE((data) => {
        handleRealtimeUpdate(data);
    });
}

// Start the application
initialize();