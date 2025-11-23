import React, { useState } from 'react';
import { FileText, Database, Server, Layout } from 'lucide-react';

const RealEstateSystemCode = () => {
  const [activeTab, setActiveTab] = useState('structure');

  const files = {
    structure: {
      title: "Project Structure",
      content: `real-estate-system/
├── public/
│   ├── index.html
│   ├── extra.html
│   ├── admin.html
│   ├── field.html
│   ├── login.html
│   ├── main.js
│   ├── admin.js
│   ├── field.js
│   └── styles.css
├── routes/
│   ├── appointmentRoutes.js
│   ├── adminRoutes.js
│   └── fieldRoutes.js
├── models/
│   ├── Appointment.js
│   └── User.js
├── middleware/
│   └── auth.js
├── server.js
├── package.json
└── .env`
    },
    packageJson: {
      title: "package.json",
      content: `{
  "name": "real-estate-system",
  "version": "1.0.0",
  "description": "Real Estate Appointment and Documentation System",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "express-session": "^1.17.3",
    "connect-mongo": "^5.0.0",
    "mongoose": "^8.0.0",
    "dotenv": "^16.3.1",
    "bcrypt": "^5.1.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}`
    },
    env: {
      title: ".env",
      content: `PORT=3000
MONGODB_URI=mongodb://localhost:27017/real-estate-system
SESSION_SECRET=your-secret-key-change-this-in-production`
    },
    serverJs: {
      title: "server.js",
      content: `require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const path = require('path');

const appointmentRoutes = require('./routes/appointmentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const fieldRoutes = require('./routes/fieldRoutes');

const app = express();

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    ttl: 24 * 60 * 60 // 1 day
  }),
  cookie: {
    maxAge: 24 * 60 * 60 * 1000 // 1 day
  }
}));

// Routes
app.use('/api/appointments', appointmentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/field', fieldRoutes);

// Serve HTML pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/extra', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'extra.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/admin/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/field/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'field.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(\`Server running on http://localhost:\${PORT}\`);
});`
    },
    authMiddleware: {
      title: "middleware/auth.js",
      content: `function auth(role) {
  return function (req, res, next) {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (role && req.session.user.role !== role) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}

module.exports = auth;`
    },
    appointmentModel: {
      title: "models/Appointment.js",
      content: `const mongoose = require('mongoose');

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

module.exports = mongoose.model('Appointment', appointmentSchema);`
    },
    userModel: {
      title: "models/User.js",
      content: `const mongoose = require('mongoose');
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

userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

userSchema.methods.comparePassword = async function(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);`
    },
    appointmentRoutes: {
      title: "routes/appointmentRoutes.js",
      content: `const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');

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
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;`
    },
    adminRoutes: {
      title: "routes/adminRoutes.js",
      content: `const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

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
    res.json(appointment);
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

module.exports = router;`
    },
    fieldRoutes: {
      title: "routes/fieldRoutes.js",
      content: `const express = require('express');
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

module.exports = router;`
    },
    indexHtml: {
      title: "public/index.html",
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Book Appointment - Real Estate</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="container">
    <div class="card">
      <h1>Book Your Property Visit</h1>
      <p class="subtitle">Enter your basic details to get started</p>
      
      <form id="basicForm">
        <div class="form-group">
          <label for="name">Your Name *</label>
          <input type="text" id="name" name="name" required>
        </div>
        
        <div class="form-group">
          <label for="phone">Phone Number *</label>
          <input type="tel" id="phone" name="phone" required pattern="[0-9]{10}">
        </div>
        
        <button type="submit" class="btn btn-primary">Continue</button>
      </form>
      
      <div id="message" class="message"></div>
    </div>
  </div>
  
  <script src="main.js"></script>
</body>
</html>`
    },
    extraHtml: {
      title: "public/extra.html",
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Additional Details - Real Estate</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="container">
    <div class="card">
      <h1>Additional Details (Optional)</h1>
      <p class="subtitle">Our team will contact you shortly on WhatsApp or call.<br>
      You may fill these optional details to speed up the process.</p>
      
      <form id="extraForm">
        <div class="form-section">
          <h3>Owner Details</h3>
          <div class="form-group">
            <label for="ownerName">Owner Name</label>
            <input type="text" id="ownerName" name="ownerName">
          </div>
          <div class="form-group">
            <label for="ownerPhone">Owner Phone</label>
            <input type="tel" id="ownerPhone" name="ownerPhone" pattern="[0-9]{10}">
          </div>
        </div>
        
        <div class="form-section">
          <h3>Tenant Details</h3>
          <div class="form-group">
            <label for="tenantName">Tenant Name</label>
            <input type="text" id="tenantName" name="tenantName">
          </div>
          <div class="form-group">
            <label for="tenantPhone">Tenant Phone</label>
            <input type="tel" id="tenantPhone" name="tenantPhone" pattern="[0-9]{10}">
          </div>
        </div>
        
        <div class="form-section">
          <h3>Property Details</h3>
          <div class="form-group">
            <label for="flatNo">Flat Number</label>
            <input type="text" id="flatNo" name="flatNo">
          </div>
          <div class="form-group">
            <label for="building">Building</label>
            <input type="text" id="building" name="building">
          </div>
          <div class="form-group">
            <label for="rentAmount">Rent Amount</label>
            <input type="number" id="rentAmount" name="rentAmount">
          </div>
          <div class="form-group">
            <label for="durationMonths">Duration (months)</label>
            <input type="number" id="durationMonths" name="durationMonths">
          </div>
          <div class="form-group">
            <label for="preferredDate">Preferred Visit Date</label>
            <input type="date" id="preferredDate" name="preferredDate">
          </div>
        </div>
        
        <div class="form-section">
          <h3>Payment Option</h3>
          <div class="radio-group">
            <label>
              <input type="radio" name="paymentOption" value="online" checked>
              Online Pay Before Visit
            </label>
            <label>
              <input type="radio" name="paymentOption" value="pay_at_visit">
              Pay at Home / Pay at Visit
            </label>
          </div>
        </div>
        
        <div class="btn-group">
          <button type="submit" class="btn btn-primary">Submit Details</button>
          <button type="button" class="btn btn-secondary" onclick="skip()">Skip</button>
        </div>
      </form>
      
      <div id="message" class="message"></div>
    </div>
  </div>
  
  <script src="main.js"></script>
</body>
</html>`
    },
    loginHtml: {
      title: "public/login.html",
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Staff Login - Real Estate</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="container">
    <div class="card">
      <h1>Staff Login</h1>
      
      <div class="tabs">
        <button class="tab active" onclick="switchTab('backend')">Backend Staff</button>
        <button class="tab" onclick="switchTab('field')">Field Staff</button>
      </div>
      
      <form id="loginForm">
        <div class="form-group">
          <label for="username">Username</label>
          <input type="text" id="username" name="username" required>
        </div>
        
        <div class="form-group">
          <label for="password">Password</label>
          <input type="password" id="password" name="password" required>
        </div>
        
        <button type="submit" class="btn btn-primary">Login</button>
      </form>
      
      <div id="message" class="message"></div>
    </div>
  </div>
  
  <script>
    let currentRole = 'backend';
    
    function switchTab(role) {
      currentRole = role;
      document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
      event.target.classList.add('active');
    }
    
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const data = Object.fromEntries(formData);
      
      try {
        const res = await fetch(\`/api/\${currentRole}/login\`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        
        const result = await res.json();
        
        if (res.ok) {
          window.location.href = \`/\${currentRole}/dashboard\`;
        } else {
          document.getElementById('message').textContent = result.error;
          document.getElementById('message').className = 'message error';
        }
      } catch (error) {
        document.getElementById('message').textContent = 'Login failed';
        document.getElementById('message').className = 'message error';
      }
    });
  </script>
</body>
</html>`
    },
    adminHtml: {
      title: "public/admin.html",
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Backend Dashboard - Real Estate</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="dashboard">
    <header>
      <h1>Backend Staff Dashboard</h1>
      <button class="btn btn-secondary" onclick="logout()">Logout</button>
    </header>
    
    <div class="dashboard-content">
      <div id="visitsList"></div>
    </div>
    
    <!-- Complete Visit Modal -->
    <div id="completeModal" class="modal">
      <div class="modal-content">
        <span class="close" onclick="closeCompleteModal()">&times;</span>
        <h2>Complete Visit</h2>
        <form id="completeForm">
          <input type="hidden" id="completeId">
          
          <div class="form-group">
            <label>Documents Collected</label>
            <textarea id="documents" rows="4" placeholder="List documents collected..."></textarea>
          </div>
          
          <div id="paymentSection" class="form-group" style="display:none;">
            <label>
              <input type="checkbox" id="paymentCollected">
              Payment Collected
            </label>
          </div>
          
          <button type="submit" class="btn btn-primary">Mark Visit Complete</button>
        </form>
      </div>
    </div>
  </div>
  
  <script src="field.js"></script>
</body>
</html>">Logout</button>
    </header>
    
    <div class="dashboard-content">
      <div id="appointmentsList"></div>
    </div>
    
    <!-- Edit Modal -->
    <div id="editModal" class="modal">
      <div class="modal-content">
        <span class="close" onclick="closeEditModal()">&times;</span>
        <h2>Edit Appointment</h2>
        <form id="editForm">
          <input type="hidden" id="editId">
          
          <div class="form-group">
            <label>Owner Name</label>
            <input type="text" id="editOwnerName">
          </div>
          <div class="form-group">
            <label>Owner Phone</label>
            <input type="tel" id="editOwnerPhone">
          </div>
          <div class="form-group">
            <label>Tenant Name</label>
            <input type="text" id="editTenantName">
          </div>
          <div class="form-group">
            <label>Tenant Phone</label>
            <input type="tel" id="editTenantPhone">
          </div>
          <div class="form-group">
            <label>Flat No</label>
            <input type="text" id="editFlatNo">
          </div>
          <div class="form-group">
            <label>Building</label>
            <input type="text" id="editBuilding">
          </div>
          <div class="form-group">
            <label>Rent Amount</label>
            <input type="number" id="editRentAmount">
          </div>
          <div class="form-group">
            <label>Duration (months)</label>
            <input type="number" id="editDurationMonths">
          </div>
          <div class="form-group">
            <label>Payment Option</label>
            <select id="editPaymentOption">
              <option value="online">Online Pay Before Visit</option>
              <option value="pay_at_visit">Pay at Visit</option>
            </select>
          </div>
          
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </form>
      </div>
    </div>
    
    <!-- Assign Modal -->
    <div id="assignModal" class="modal">
      <div class="modal-content">
        <span class="close" onclick="closeAssignModal()">&times;</span>
        <h2>Assign Visit</h2>
        <form id="assignForm">
          <input type="hidden" id="assignId">
          
          <div class="form-group">
            <label>Field Staff</label>
            <select id="fieldStaffSelect" required></select>
          </div>
          <div class="form-group">
            <label>Visit Date & Time</label>
            <input type="datetime-local" id="visitDate" required>
          </div>
          
          <button type="submit" class="btn btn-primary">Assign Visit</button>
        </form>
      </div>
    </div>
    
    <!-- Complete Modal -->
    <div id="completeModal" class="modal">
      <div class="modal-content">
        <span class="close" onclick="closeCompleteModal()">&times;</span>
        <h2>Complete Documentation</h2>
        <form id="completeForm">
          <input type="hidden" id="completeId">
          
          <div class="form-group">
            <label>Biometric Reference Number</label>
            <input type="text" id="biometricRefNumber" required>
          </div>
          
          <button type="submit" class="btn btn-primary">Mark Complete</button>
        </form>
      </div>
    </div>
  </div>
  
  <script src="admin.js"></script>
</body>
</html>`
    },
    mainJs: {
      title: "public/main.js",
      content: `// Page 1 - Basic Form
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
      const res = await fetch(\`/api/appointments/update/\${appointmentId}\`, {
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
  msgEl.className = \`message \${type}\`;
}`
    },
    adminJs: {
      title: "public/admin.js",
      content: `let appointments = [];
let fieldStaff = [];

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
  
  container.innerHTML = appointments.map(apt => \`
    <div class="appointment-card">
      <div class="appointment-header">
        <h3>\${apt.name}</h3>
        <span class="status-badge status-\${apt.status.toLowerCase()}">\${getStatusLabel(apt.status)}</span>
      </div>
      
      <div class="appointment-details">
        <p><strong>Phone:</strong> \${apt.phone}</p>
        \${apt.ownerName ? \`<p><strong>Owner:</strong> \${apt.ownerName} - \${apt.ownerPhone || 'N/A'}</p>\` : ''}
        \${apt.tenantName ? \`<p><strong>Tenant:</strong> \${apt.tenantName} - \${apt.tenantPhone || 'N/A'}</p>\` : ''}
        \${apt.flatNo ? \`<p><strong>Address:</strong> \${apt.flatNo}, \${apt.building || ''}</p>\` : ''}
        \${apt.rentAmount ? \`<p><strong>Rent:</strong> ₹\${apt.rentAmount} for \${apt.durationMonths} months</p>\` : ''}
        <p><strong>Payment:</strong> \${apt.paymentOption === 'online' ? 'Online' : 'At Visit'}
          \${apt.paymentReceived ? ' ✅ Paid' : ' ⏳ Pending'}</p>
        \${apt.assignedTo ? \`<p><strong>Assigned to:</strong> \${apt.assignedTo.username}</p>\` : ''}
        \${apt.biometricRefNumber ? \`<p><strong>BRN:</strong> \${apt.biometricRefNumber}</p>\` : ''}
        <p><strong>Details filled by:</strong> \${apt.detailsFilledBy}</p>
      </div>
      
      <div class="appointment-actions">
        \${apt.status !== 'DOCS_COMPLETE' ? \`
          <button class="btn btn-small" onclick="openEditModal('\${apt._id}')">Edit</button>
        \` : ''}
        
        \${apt.paymentOption === 'online' && !apt.paymentReceived ? \`
          <button class="btn btn-small btn-success" onclick="markPaid('\${apt._id}')">Mark Paid</button>
        \` : ''}
        
        \${apt.status === 'READY' && apt.paymentReceived ? \`
          <button class="btn btn-small btn-primary" onclick="openAssignModal('\${apt._id}')">Assign Visit</button>
        \` : ''}
        
        \${apt.status === 'VISIT_COMPLETE' ? \`
          <button class="btn btn-small btn-primary" onclick="openCompleteModal('\${apt._id}')">Complete Docs</button>
        \` : ''}
      </div>
    </div>
  \`).join('');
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
    const res = await fetch(\`/api/admin/appointments/\${id}\`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (res.ok) {
      closeEditModal();
      await loadAppointments();
    }
  } catch (error) {
    alert('Update failed');
  }
});

// Mark payment
async function markPaid(id) {
  try {
    const res = await fetch(\`/api/admin/appointments/\${id}/payment\`, {
      method: 'POST'
    });
    
    if (res.ok) {
      await loadAppointments();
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
    \`<option value="\${staff._id}">\${staff.username} (Daily: \${staff.dailyCount}, Total: \${staff.totalCount})</option>\`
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
    const res = await fetch(\`/api/admin/appointments/\${id}/assign\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    const result = await res.json();
    
    if (res.ok) {
      closeAssignModal();
      await loadAppointments();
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
    const res = await fetch(\`/api/admin/appointments/\${id}/complete\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (res.ok) {
      closeCompleteModal();
      await loadAppointments();
    }
  } catch (error) {
    alert('Completion failed');
  }
});

async function logout() {
  await fetch('/api/admin/logout', { method: 'POST' });
  window.location.href = '/login';
}

// Initialize
checkAuth();
loadData();`
    },
    fieldJs: {
      title: "public/field.js",
      content: `let visits = [];

// Check authentication
async function checkAuth() {
  try {
    const res = await fetch('/api/field/check');
    if (!res.ok) {
      window.location.href = '/login';
    }
  } catch (error) {
    window.location.href = '/login';
  }
}

// Load visits
async function loadVisits() {
  try {
    const res = await fetch('/api/field/visits');
    visits = await res.json();
    renderVisits();
  } catch (error) {
    console.error('Failed to load visits:', error);
  }
}

function renderVisits() {
  const container = document.getElementById('visitsList');
  
  if (visits.length === 0) {
    container.innerHTML = '<p>No visits assigned yet.</p>';
    return;
  }
  
  container.innerHTML = visits.map(visit => \`
    <div class="appointment-card">
      <div class="appointment-header">
        <h3>\${visit.name}</h3>
        <span class="status-badge status-\${visit.status.toLowerCase()}">\${getStatusLabel(visit.status)}</span>
      </div>
      
      <div class="appointment-details">
        <p><strong>Phone:</strong> \${visit.phone}</p>
        <p><strong>Owner:</strong> \${visit.ownerName} - \${visit.ownerPhone}</p>
        <p><strong>Tenant:</strong> \${visit.tenantName} - \${visit.tenantPhone}</p>
        <p><strong>Address:</strong> \${visit.flatNo}, \${visit.building}</p>
        <p><strong>Rent:</strong> ₹\${visit.rentAmount} for \${visit.durationMonths} months</p>
        <p><strong>Visit Time:</strong> \${new Date(visit.preferredDate).toLocaleString()}</p>
        <p><strong>Payment:</strong> \${visit.paymentOption === 'online' ? 'Online (Already Paid ✅)' : 'Collect at Visit 💰'}</p>
      </div>
      
      <div class="appointment-actions">
        \${visit.status === 'VISIT_ASSIGNED' ? \`
          <button class="btn btn-primary" onclick="openCompleteModal('\${visit._id}', '\${visit.paymentOption}')">Complete Visit</button>
        \` : ''}
        \${visit.status === 'VISIT_COMPLETE' ? \`
          <p class="success-msg">✅ Visit completed. Backend processing documents.</p>
        \` : ''}
      </div>
    </div>
  \`).join('');
}

function getStatusLabel(status) {
  const labels = {
    'VISIT_ASSIGNED': '📋 Pending Visit',
    'VISIT_COMPLETE': '✅ Completed',
    'DOCS_COMPLETE': '🟨 Docs Complete'
  };
  return labels[status] || status;
}

function openCompleteModal(id, paymentOption) {
  document.getElementById('completeId').value = id;
  
  if (paymentOption === 'pay_at_visit') {
    document.getElementById('paymentSection').style.display = 'block';
  } else {
    document.getElementById('paymentSection').style.display = 'none';
  }
  
  document.getElementById('completeModal').style.display = 'block';
}

function closeCompleteModal() {
  document.getElementById('completeModal').style.display = 'none';
}

document.getElementById('completeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('completeId').value;
  
  const data = {
    documents: document.getElementById('documents').value,
    paymentCollected: document.getElementById('paymentCollected').checked
  };
  
  try {
    const res = await fetch(\`/api/field/visits/\${id}/complete\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (res.ok) {
      closeCompleteModal();
      await loadVisits();
    }
  } catch (error) {
    alert('Failed to complete visit');
  }
});

async function logout() {
  await fetch('/api/field/logout', { method: 'POST' });
  window.location.href = '/login';
}

// Initialize
checkAuth();
loadVisits();
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Field Staff Dashboard - Real Estate</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="dashboard">
    <header>
      <h1>Field Staff Dashboard</h1>
      <button class="btn btn-secondary" onclick="logout()