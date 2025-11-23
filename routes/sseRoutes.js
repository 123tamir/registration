const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Store active SSE connections
const connections = new Map();

// SSE endpoint for real-time updates
router.get('/stream', auth(), (req, res) => {
    const userId = req.session.user.id;
    const role = req.session.user.role;

    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Store connection
    const connectionKey = `${userId}-${Date.now()}`;
    connections.set(connectionKey, { userId, role, res });

    console.log(`SSE connection established for user ${userId} (${role})`);

    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: 'connected', message: 'Connected to real-time updates' })}\n\n`);

    // Heartbeat to keep connection alive
    const heartbeat = setInterval(() => {
        res.write(`: heartbeat\n\n`);
    }, 30000);

    // Clean up on close
    req.on('close', () => {
        clearInterval(heartbeat);
        connections.delete(connectionKey);
        console.log(`SSE connection closed for user ${userId}`);
    });
});

// Function to broadcast update to specific role
function broadcastToRole(role, data) {
    connections.forEach(({ role: userRole, res }) => {
        if (userRole === role) {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
    });
}

// Function to broadcast to specific user
function broadcastToUser(userId, data) {
    connections.forEach(({ userId: connUserId, res }) => {
        if (connUserId.toString() === userId.toString()) {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
    });
}

// Function to broadcast to all
function broadcastToAll(data) {
    connections.forEach(({ res }) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    });
}

module.exports = { router, broadcastToRole, broadcastToUser, broadcastToAll };