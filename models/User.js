const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
        type: String,
        enum: ['backend', 'field'],
        required: true
    },
    dailyCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    lastResetDate: { type: Date, default: Date.now }
});

// Fix: Remove 'next' parameter and just return the promise
userSchema.pre('save', async function () {
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 10);
    }
});

userSchema.methods.comparePassword = async function (password) {
    return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);