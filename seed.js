require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Appointment = require('./models/Appointment');

// MongoDB connection
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ MongoDB connected successfully');
        return true;
    } catch (error) {
        console.error('❌ MongoDB connection error:', error.message);
        return false;
    }
};

// Clear all existing data
const clearDatabase = async () => {
    try {
        await User.deleteMany({});
        await Appointment.deleteMany({});
        console.log('🗑️  All existing data cleared');
    } catch (error) {
        console.error('❌ Error clearing database:', error.message);
        throw error;
    }
};

// Seed users
const seedUsers = async () => {
    try {
        // Create users one by one to trigger password hashing
        const adminUser = new User({
            username: 'admin',
            password: 'admin123',
            role: 'backend',
            dailyCount: 0,
            totalCount: 0
        });
        await adminUser.save();

        const fieldUser = new User({
            username: 'field',
            password: 'field123',
            role: 'field',
            dailyCount: 0,
            totalCount: 0
        });
        await fieldUser.save();

        console.log(`✅ 2 users created`);
        return [adminUser, fieldUser];
    } catch (error) {
        console.error('❌ Error seeding users:', error.message);
        throw error;
    }
};

// Seed sample appointments
const seedAppointments = async (users) => {
    try {
        const fieldStaff = users.find(u => u.role === 'field');

        const appointments = [
            {
                name: 'Rajesh Kumar',
                phone: '9876543210',
                ownerName: 'Amit Sharma',
                ownerPhone: '9876543211',
                tenantName: 'Rajesh Kumar',
                tenantPhone: '9876543210',
                flatNo: '301',
                building: 'Sunrise Apartments',
                rentAmount: 15000,
                durationMonths: 11,
                preferredDate: new Date('2024-12-15'),
                paymentOption: 'online',
                detailsFilledBy: 'customer',
                status: 'READY',
                paymentReceived: true
            },
            {
                name: 'Priya Patel',
                phone: '9876543220',
                ownerName: 'Vijay Singh',
                ownerPhone: '9876543221',
                tenantName: 'Priya Patel',
                tenantPhone: '9876543220',
                flatNo: '102',
                building: 'Green Valley',
                rentAmount: 12000,
                durationMonths: 11,
                preferredDate: new Date('2024-12-20'),
                paymentOption: 'pay_at_visit',
                detailsFilledBy: 'customer',
                status: 'VISIT_ASSIGNED',
                paymentReceived: false,
                assignedTo: fieldStaff._id
            },
            {
                name: 'Suresh Reddy',
                phone: '9876543230',
                ownerName: 'Lakshmi Reddy',
                ownerPhone: '9876543231',
                tenantName: 'Suresh Reddy',
                tenantPhone: '9876543230',
                flatNo: '205',
                building: 'Pearl Residency',
                rentAmount: 18000,
                durationMonths: 11,
                preferredDate: new Date('2024-12-10'),
                paymentOption: 'online',
                detailsFilledBy: 'backend',
                status: 'VISIT_COMPLETE',
                paymentReceived: true,
                assignedTo: fieldStaff._id,
                documents: ['Aadhar Card', 'PAN Card', 'Passport Photo']
            },
            {
                name: 'Deepak Joshi',
                phone: '9876543260',
                detailsFilledBy: 'none',
                status: 'PENDING',
                paymentOption: 'pay_at_visit',
                paymentReceived: false
            }
        ];

        const createdAppointments = await Appointment.insertMany(appointments);
        console.log(`✅ ${createdAppointments.length} appointments created`);
        return createdAppointments;
    } catch (error) {
        console.error('❌ Error seeding appointments:', error.message);
        throw error;
    }
};

// Main seed function
const seedDatabase = async () => {
    console.log('🌱 Starting database seeding process...\n');

    // Connect to database
    const connected = await connectDB();
    if (!connected) {
        console.error('❌ Failed to connect to database. Exiting...');
        process.exit(1);
    }

    try {
        // Clear existing data
        await clearDatabase();
        console.log('');

        // Seed users
        const users = await seedUsers();
        console.log('');

        // Seed appointments
        await seedAppointments(users);
        console.log('');

        console.log('✅ Database seeding completed successfully!');
        console.log('\n📋 Summary:');
        console.log(`   - Backend Staff: admin (password: admin123)`);
        console.log(`   - Field Staff: field (password: field123)`);
        console.log(`   - Appointments: 4 appointments with different statuses`);
        console.log('\n🚀 You can now start the server with: npm start');
        console.log('🌐 Login at: http://localhost:3000/login');

    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
        console.error(error);
    } finally {
        // Close database connection
        await mongoose.connection.close();
        console.log('\n🔌 Database connection closed');
        process.exit(0);
    }
};

// Run the seeding
seedDatabase();
// ```

// ## Key Changes Made:

// 1. **Users are created individually** using `new User()` and `.save()` instead of `insertMany()` - this ensures the `pre('save')` hook runs and passwords get hashed
// 2. **Better error logging** to see what's failing
// 3. **Fixed dates** to be in the future

// ## To Run:

// 1. Make sure MongoDB is running
// 2. Make sure your `.env` file has the correct MongoDB URI:
// ```
//    MONGODB_URI=mongodb://localhost:27017/real-estate-system