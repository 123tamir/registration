const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const { broadcastToRole } = require('./sseRoutes');
const { sendNotificationToUser } = require('./notificationRoutes');
const User = require('../models/User');

// Create appointment (Page 1 - basic info)
router.post('/create', async (req, res) => {
    try {
        const { name, phone } = req.body;

        const appointment = new Appointment({
            name,
            phone,
            detailsFilledBy: 'none',
            status: 'PENDING'
        });

        await appointment.save();

        // Notify all backend staff in real-time
        broadcastToRole('backend', {
            type: 'new_appointment',
            message: `New appointment from ${name}`,
            appointment: appointment
        });

        // Send push notifications to all backend staff
        const backendUsers = await User.find({ role: 'backend' });
        for (const user of backendUsers) {
            await sendNotificationToUser(user._id, {
                title: 'New Appointment',
                body: `${name} has booked an appointment`,
                icon: '/icon.png',
                badge: '/badge.png',
                data: { appointmentId: appointment._id }
            });
        }

        res.json({ success: true, appointmentId: appointment._id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update appointment (Page 2 - optional details)
router.post('/update/:id', async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        const {
            ownerName, ownerPhone, tenantName, tenantPhone,
            flatNo, building, rentAmount, durationMonths,
            preferredDate, paymentOption
        } = req.body;

        if (ownerName) appointment.ownerName = ownerName;
        if (ownerPhone) appointment.ownerPhone = ownerPhone;
        if (tenantName) appointment.tenantName = tenantName;
        if (tenantPhone) appointment.tenantPhone = tenantPhone;
        if (flatNo) appointment.flatNo = flatNo;
        if (building) appointment.building = building;
        if (rentAmount) appointment.rentAmount = rentAmount;
        if (durationMonths) appointment.durationMonths = durationMonths;
        if (preferredDate) appointment.preferredDate = preferredDate;
        if (paymentOption) appointment.paymentOption = paymentOption;

        // Determine status based on filled fields
        const hasAllDetails = ownerName && tenantName && flatNo && rentAmount;
        if (hasAllDetails) {
            appointment.status = 'READY';
            appointment.detailsFilledBy = 'customer';
        } else if (ownerName || tenantName) {
            appointment.status = 'PARTIAL';
            appointment.detailsFilledBy = 'customer';
        }

        await appointment.save();

        // Notify backend staff of update
        broadcastToRole('backend', {
            type: 'appointment_updated',
            message: `Appointment updated: ${appointment.name}`,
            appointment: appointment
        });

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;