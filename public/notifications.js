// Request notification permission and subscribe
async function initializeNotifications() {
    try {
        // Check if notifications are supported
        if (!('Notification' in window)) {
            console.log('This browser does not support notifications');
            return;
        }

        // Request permission
        const permission = await Notification.requestPermission();

        if (permission !== 'granted') {
            console.log('Notification permission denied');
            return;
        }

        // Register service worker
        const registration = await navigator.serviceWorker.register('/notification-worker.js');
        console.log('Service Worker registered');

        // Get VAPID public key
        const response = await fetch('/api/notifications/vapid-public-key');
        const { publicKey } = await response.json();

        // Subscribe to push notifications
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey)
        });

        // Send subscription to server
        await fetch('/api/notifications/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription })
        });

        console.log('✅ Push notifications enabled');
    } catch (error) {
        console.error('Error initializing notifications:', error);
    }
}

// Convert VAPID key
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

// Show browser notification
function showBrowserNotification(title, options) {
    if (Notification.permission === 'granted') {
        new Notification(title, options);
    }
}

// Initialize SSE connection for real-time updates
function initializeSSE(onMessage) {
    const eventSource = new EventSource('/api/sse/stream');

    eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log('SSE message:', data);

        if (onMessage) {
            onMessage(data);
        }

        // Show browser notification for important events
        if (data.type === 'new_appointment' || data.type === 'visit_assigned') {
            showBrowserNotification(data.message, {
                body: 'Click to view details',
                icon: '/icon.png'
            });
        }
    };

    eventSource.onerror = (error) => {
        console.error('SSE error:', error);
        // Reconnect after 5 seconds
        setTimeout(() => initializeSSE(onMessage), 5000);
    };

    return eventSource;
}