const express = require('express');
const router = express.Router();
const webpush = require('web-push');
const Subscription = require('../models/Subscription');
const auth = require('../middleware/auth');

// Configure web-push
webpush.setVapidDetails(
    process.env.VAPID_EMAIL,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);

// Get VAPID public key
router.get('/vapid-public-key', (req, res) => {
    res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
});

// Subscribe to push notifications
router.post('/subscribe', auth(), async (req, res) => {
    try {
        const { subscription } = req.body;

        await Subscription.findOneAndUpdate(
            { userId: req.session.user.id, endpoint: subscription.endpoint },
            {
                userId: req.session.user.id,
                endpoint: subscription.endpoint,
                keys: subscription.keys
            },
            { upsert: true, new: true }
        );

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Send notification to specific user
async function sendNotificationToUser(userId, payload) {
    try {
        const subscriptions = await Subscription.find({ userId });

        const notifications = subscriptions.map(sub => {
            return webpush.sendNotification({
                endpoint: sub.endpoint,
                keys: {
                    p256dh: sub.keys.p256dh,
                    auth: sub.keys.auth
                }
            }, JSON.stringify(payload)).catch(err => {
                console.error('Error sending notification:', err);
                // If subscription is invalid, remove it
                if (err.statusCode === 410) {
                    return Subscription.deleteOne({ _id: sub._id });
                }
            });
        });

        await Promise.all(notifications);
    } catch (error) {
        console.error('Error sending notifications:', error);
    }
}

module.exports = { router, sendNotificationToUser };