const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const User = require('../models/User');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/whiteboard';
mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => {
        console.error('MongoDB connection error:', err);
        process.exit(1);
    });

// Create admin user
async function createAdmin() {
    try {
        rl.question('Enter admin username: ', async (username) => {
            rl.question('Enter admin email: ', async (email) => {
                rl.question('Enter admin password: ', async (password) => {
                    try {
                        const user = new User({
                            username,
                            email,
                            password,
                            role: 'admin'
                        });
                        
                        await user.save();
                        console.log(`Admin user created successfully: ${username}`);
                        mongoose.disconnect();
                        rl.close();
                    } catch (error) {
                        console.error('Error creating admin:', error);
                        mongoose.disconnect();
                        rl.close();
                    }
                });
            });
        });
    } catch (error) {
        console.error('Error:', error);
        mongoose.disconnect();
        rl.close();
    }
}

createAdmin(); 