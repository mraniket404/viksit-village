const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    
    // Create indexes
    await createIndexes();
    
    return conn;
  } catch (error) {
    console.error(`❌ Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

const createIndexes = async () => {
  try {
    // User indexes
    await mongoose.connection.collection('users').createIndex({ phone: 1 }, { unique: true });
    await mongoose.connection.collection('users').createIndex({ village: 1, role: 1 });
    await mongoose.connection.collection('users').createIndex({ communityPoints: -1 });
    
    // Complaint indexes
    await mongoose.connection.collection('complaints').createIndex({ village: 1, status: 1 });
    await mongoose.connection.collection('complaints').createIndex({ category: 1 });
    await mongoose.connection.collection('complaints').createIndex({ priority: 1 });
    await mongoose.connection.collection('complaints').createIndex({ createdAt: -1 });
    
    // Work indexes
    await mongoose.connection.collection('works').createIndex({ village: 1, status: 1 });
    await mongoose.connection.collection('works').createIndex({ sarpanch: 1 });
    await mongoose.connection.collection('works').createIndex({ 'voting.endDate': 1 });
    
    // Vote indexes
    await mongoose.connection.collection('votes').createIndex({ user: 1, work: 1 }, { unique: true });
    await mongoose.connection.collection('votes').createIndex({ work: 1, voteType: 1 });
    
    // Village indexes
    await mongoose.connection.collection('villages').createIndex({ code: 1 }, { unique: true });
    await mongoose.connection.collection('villages').createIndex({ rating: -1 });
    
    console.log('✅ Database indexes created successfully');
  } catch (error) {
    console.error('❌ Error creating indexes:', error.message);
  }
};

module.exports = connectDB;