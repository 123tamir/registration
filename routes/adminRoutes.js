const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');
const { broadcastToUser } = require('./sseRoutes');
const { sendNotificationToUser } = require('./notificationRoutes');

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username, role: 'backend' });

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        req.session.user = {
            id: user._id,
            username: user.username,
            role: user.role
        };

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// Check auth
router.get('/check', auth('backend'), (req, res) => {
    res.json({ authenticated: true, user: req.session.user });
});

// Get all appointments
router.get('/appointments', auth('backend'), async (req, res) => {
    try {
        const appointments = await Appointment.find()
            .populate('assignedTo', 'username')
            .sort({ createdAt: -1 });
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update appointment details
router.put('/appointments/:id', auth('backend'), async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        Object.assign(appointment, req.body);
        appointment.detailsFilledBy = 'backend';

        const hasAllDetails = appointment.ownerName && appointment.tenantName &&
            appointment.flatNo && appointment.rentAmount;
        if (hasAllDetails && appointment.status === 'PENDING') {
            appointment.status = 'READY';
        }

        await appointment.save();
        res.json(appointment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get field staff list
router.get('/field-staff', auth('backend'), async (req, res) => {
    try {
        const fieldStaff = await User.find({ role: 'field' }).select('username dailyCount totalCount');
        res.json(fieldStaff);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Assign visit to field staff
router.post('/appointments/:id/assign', auth('backend'), async (req, res) => {
    try {
        const { fieldStaffId, visitDate } = req.body;
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (appointment.paymentOption === 'online' && !appointment.paymentReceived) {
            return res.status(400).json({ error: 'Payment not received yet' });
        }

        appointment.assignedTo = fieldStaffId;
        appointment.preferredDate = visitDate;
        appointment.status = 'VISIT_ASSIGNED';

        await appointment.save();

        const populatedAppointment = await Appointment.findById(appointment._id).populate('assignedTo', 'username');

        // Notify field staff in real-time
        broadcastToUser(fieldStaffId, {
            type: 'visit_assigned',
            message: `New visit assigned: ${appointment.name}`,
            appointment: populatedAppointment
        });

        // Send push notification to field staff
        await sendNotificationToUser(fieldStaffId, {
            title: 'New Visit Assigned',
            body: `Visit to ${appointment.flatNo}, ${appointment.building} on ${new Date(visitDate).toLocaleString()}`,
            icon: '/icon.png',
            badge: '/badge.png',
            data: { appointmentId: appointment._id }
        });

        res.json(populatedAppointment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Mark payment received
router.post('/appointments/:id/payment', auth('backend'), async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        appointment.paymentReceived = true;
        await appointment.save();
        res.json(appointment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Complete documentation
router.post('/appointments/:id/complete', auth('backend'), async (req, res) => {
    try {
        const { biometricRefNumber } = req.body;
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        appointment.biometricRefNumber = biometricRefNumber;
        appointment.status = 'DOCS_COMPLETE';

        await appointment.save();

        // Increment backend staff daily count
        const user = await User.findById(req.session.user.id);
        user.dailyCount += 1;
        user.totalCount += 1;
        await user.save();

        res.json(appointment);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;