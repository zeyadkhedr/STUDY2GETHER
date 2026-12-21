const mongoose = require('mongoose');
require('dotenv').config();

const cleanup = async () => {
    try {
        // Connect to MongoDB
        const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/whiteboard';
        console.log('Connecting to MongoDB at:', uri);
        
        await mongoose.connect(uri, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });

        // Drop all collections
        const collections = await mongoose.connection.db.listCollections().toArray();
        for (const collection of collections) {
            await mongoose.connection.db.collection(collection.name).drop();
            console.log(`Dropped collection: ${collection.name}`);
        }

        console.log('Database cleanup completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error during cleanup:', error);
        process.exit(1);
    }
};

cleanup(); 