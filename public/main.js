// Page 1 - Basic Form
if (document.getElementById('basicForm')) {
    document.getElementById('basicForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        try {
            const res = await fetch('/api/appointments/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await res.json();

            if (res.ok) {
                sessionStorage.setItem('appointmentId', result.appointmentId);
                window.location.href = '/extra';
            } else {
                showMessage(result.error, 'error');
            }
        } catch (error) {
            showMessage('Submission failed', 'error');
        }
    });
}

// Page 2 - Extra Details Form
if (document.getElementById('extraForm')) {
    const appointmentId = sessionStorage.getItem('appointmentId');

    if (!appointmentId) {
        window.location.href = '/';
    }

    document.getElementById('extraForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        try {
            const res = await fetch(`/api/appointments/update/${appointmentId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await res.json();

            if (res.ok) {
                sessionStorage.removeItem('appointmentId');
                showMessage('Thank you! We will contact you soon.', 'success');
                setTimeout(() => window.location.href = '/', 2000);
            } else {
                showMessage(result.error, 'error');
            }
        } catch (error) {
            showMessage('Submission failed', 'error');
        }
    });
}

function skip() {
    sessionStorage.removeItem('appointmentId');
    alert('Thank you! We will contact you soon.');
    window.location.href = '/';
}

function showMessage(text, type) {
    const msgEl = document.getElementById('message');
    msgEl.textContent = text;
    msgEl.className = `message ${type}`;
}