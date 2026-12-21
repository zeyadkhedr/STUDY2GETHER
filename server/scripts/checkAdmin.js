const mongoose = require('mongoose');
const User = require('../src/models/User');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const checkAdmin = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whiteboard', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });

        // Find admin user
        const admin = await User.findOne({ email: 'admin@whiteboard.com' });
        console.log('Admin user:', admin ? 'Found' : 'Not found');

        if (admin) {
            // Verify password
            const isMatch = await bcrypt.compare('admin123', admin.password);
            console.log('Password match:', isMatch ? 'Yes' : 'No');
            console.log('Admin details:', {
                email: admin.email,
                username: admin.username,
                isAdmin: admin.isAdmin
            });
        }

        process.exit(0);
    } catch (error) {
        console.error('Error checking admin:', error);
        process.exit(1);
    }
};

checkAdmin(); 