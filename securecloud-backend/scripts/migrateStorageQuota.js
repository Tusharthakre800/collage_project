/**
 * Migration script to add storage quota fields to existing users
 * Run with: node scripts/migrateStorageQuota.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const DEFAULT_STORAGE_LIMIT = 300 * 1024 * 1024; // 300 MB in bytes

async function migrate() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find users without storageLimit or storageUsed fields
    const users = await User.find({
      $or: [
        { storageLimit: { $exists: false } },
        { storageUsed: { $exists: false } },
        { storageLimit: null },
        { storageUsed: null },
      ],
    });

    console.log(`Found ${users.length} users to migrate`);

    if (users.length === 0) {
      console.log('No users need migration');
      return;
    }

    // Update each user
    for (const user of users) {
      user.storageLimit = DEFAULT_STORAGE_LIMIT;
      user.storageUsed = 0;
      await user.save();
      console.log(`Migrated user: ${user.email} (${user._id})`);
    }

    console.log('Migration completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

migrate();