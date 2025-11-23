const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username, role: 'field' });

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
router.get('/check', auth('field'), (req, res) => {
    res.json({ authenticated: true, user: req.session.user });
});

// Get assigned visits
router.get('/visits', auth('field'), async (req, res) => {
    try {
        const visits = await Appointment.find({
            assignedTo: req.session.user.id
        }).sort({ preferredDate: 1 });
        res.json(visits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Complete visit
router.post('/visits/:id/complete', auth('field'), async (req, res) => {
    try {
        const { documents, paymentCollected } = req.body;
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        if (appointment.paymentOption === 'pay_at_visit') {
            appointment.paymentReceived = paymentCollected;
        }

        if (documents) {
            appointment.documents = documents;
        }

        appointment.status = 'VISIT_COMPLETE';
        await appointment.save();

        // Increment field staff daily count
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