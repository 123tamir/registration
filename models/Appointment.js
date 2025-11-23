const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
    name: { type: String, required: true },
    phone: { type: String, required: true },

    ownerName: String,
    ownerPhone: String,
    tenantName: String,
    tenantPhone: String,

    flatNo: String,
    building: String,
    rentAmount: Number,
    durationMonths: Number,

    preferredDate: Date,
    paymentOption: {
        type: String,
        enum: ['online', 'pay_at_visit'],
        default: 'pay_at_visit'
    },

    detailsFilledBy: {
        type: String,
        enum: ['none', 'customer', 'backend'],
        default: 'none'
    },

    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: {
        type: String,
        enum: ['PENDING', 'PARTIAL', 'READY', 'VISIT_ASSIGNED', 'VISIT_COMPLETE', 'DOCS_COMPLETE'],
        default: 'PENDING'
    },

    paymentReceived: { type: Boolean, default: false },
    biometricRefNumber: String,
    documents: [String],

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Appointment', appointmentSchema);