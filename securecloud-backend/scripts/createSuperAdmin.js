/**
 * Super Admin Seed Script
 * Creates the initial Super Admin account for SecureCloud
 * Safe to run multiple times - will not overwrite existing Super Admin
 * 
 * Usage: npm run create:superadmin
 * Requires SUPERADMIN_PASSWORD environment variable
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Configuration constants
const SUPERADMIN_USERNAME = 'admin98345';
const SUPERADMIN_EMAIL = 'admin98345@securecloud.local'; // Internal email for identification

/**
 * Validate environment configuration
 */
function validateConfig() {
  const password = process.env.SUPERADMIN_PASSWORD;
  
  if (!password) {
    console.error('❌ ERROR: SUPERADMIN_PASSWORD environment variable is not set');
    console.error('   Please add SUPERADMIN_PASSWORD to your .env file');
    console.error('   Example: SUPERADMIN_PASSWORD=YourSecurePassword123!');
    return false;
  }
  
  if (password.length < 8) {
    console.error('❌ ERROR: SUPERADMIN_PASSWORD must be at least 8 characters');
    return false;
  }
  
  // Check password strength
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
    console.error('❌ ERROR: SUPERADMIN_PASSWORD must contain:');
    console.error('   - At least one uppercase letter');
    console.error('   - At least one lowercase letter');
    console.error('   - At least one number');
    console.error('   - At least one special character (!@#$%^&*...)');
    return false;
  }
  
  // Validate MongoDB URI
  if (!process.env.MONGODB_URI) {
    console.error('❌ ERROR: MONGODB_URI environment variable is not set');
    return false;
  }
  
  console.log('✅ Configuration validated');
  return true;
}

/**
 * Connect to MongoDB
 */
async function connectDB() {
  try {
    const uri = process.env.MONGODB_URI;
    await mongoose.connect(uri, {
      retryWrites: false,
    });
    console.log('✅ MongoDB connected:', mongoose.connection.host);
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    return false;
  }
}

/**
 * Define User schema inline to avoid model compilation issues
 */
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin', 'superadmin'], default: 'user' },
  isActive: { type: Boolean, default: true },
  isBlocked: { type: Boolean, default: false },
  blockedAt: { type: Date, default: null },
  blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  blockReason: { type: String, trim: true, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  mustChangePassword: { type: Boolean, default: false },
  storageLimit: { type: Number, default: 300 * 1024 * 1024 },
  storageUsed: { type: Number, default: 0 },
  additionalStorage: { type: Number, default: 0 },
  profilePicture: { type: String, trim: true, default: null },
  lastSeen: { type: Date, default: Date.now },
  lastLogin: { type: Date, default: null },
  isOnline: { type: Boolean, default: false },
  activeSessions: [],
  resetToken: { type: String, select: false },
  resetTokenExpiry: { type: Date, select: false },
  passwordHistory: { type: [String], default: [], select: false },
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Use or create model
const User = mongoose.models.User || mongoose.model('User', userSchema);

/**
 * Create or verify Super Admin account
 */
async function createSuperAdmin() {
  const password = process.env.SUPERADMIN_PASSWORD;
  
  try {
    // Check if Super Admin already exists
    const existingSuperAdmin = await User.findOne({ 
      $or: [
        { email: SUPERADMIN_EMAIL },
        { name: SUPERADMIN_USERNAME }
      ],
      role: 'superadmin'
    }).select('+password');
    
    if (existingSuperAdmin) {
      console.log('\n📋 Super Admin account already exists:');
      console.log(`   Username: ${existingSuperAdmin.name}`);
      console.log(`   Email: ${existingSuperAdmin.email}`);
      console.log(`   Role: ${existingSuperAdmin.role}`);
      console.log(`   Status: ${existingSuperAdmin.isActive ? 'Active' : 'Inactive'}`);
      console.log(`   Blocked: ${existingSuperAdmin.isBlocked ? 'Yes' : 'No'}`);
      console.log(`   Created: ${existingSuperAdmin.createdAt}`);
      console.log(`   Created By: ${existingSuperAdmin.createdBy || 'None (Root)'}`);
      console.log(`   Must Change Password: ${existingSuperAdmin.mustChangePassword ? 'Yes' : 'No'}`);
      
      // Verify password is set (should always be true)
      if (!existingSuperAdmin.password) {
        console.log('\n⚠️  WARNING: Super Admin has no password set!');
        console.log('   This should not happen. Please investigate.');
        return false;
      }
      
      console.log('\n✅ Super Admin account verified - no changes made');
      return true;
    }
    
    // Check if username or email is taken by non-superadmin
    const conflictingUser = await User.findOne({
      $or: [
        { email: SUPERADMIN_EMAIL },
        { name: SUPERADMIN_USERNAME }
      ],
      role: { $ne: 'superadmin' }
    });
    
    if (conflictingUser) {
      console.error(`\n❌ ERROR: Username or email already exists with different role:`);
      console.error(`   Existing user: ${conflictingUser.name} (${conflictingUser.email})`);
      console.error(`   Role: ${conflictingUser.role}`);
      console.error(`   Cannot create Super Admin with conflicting credentials.`);
      return false;
    }
    
    // Create Super Admin
    console.log('\n🔐 Creating Super Admin account...');
    
    const superAdmin = new User({
      name: SUPERADMIN_USERNAME,
      email: SUPERADMIN_EMAIL,
      password: password, // Will be hashed by pre-save hook
      role: 'superadmin',
      isActive: true,
      isBlocked: false,
      createdBy: null, // Root super admin has no creator
      mustChangePassword: false, // Super admin uses env password
      storageLimit: 300 * 1024 * 1024,
      storageUsed: 0,
      additionalStorage: 0,
    });
    
    await superAdmin.save();
    
    console.log('\n✅ Super Admin account created successfully!');
    console.log(`   Username: ${SUPERADMIN_USERNAME}`);
    console.log(`   Email: ${SUPERADMIN_EMAIL}`);
    console.log(`   Role: superadmin`);
    console.log(`   Status: Active`);
    console.log(`   Password: [HIDDEN - stored as bcrypt hash]`);
    console.log(`   Created By: None (Root)`);
    console.log(`   Must Change Password: No`);
    
    return true;
    
  } catch (error) {
    if (error.code === 11000) {
      console.error('\n❌ ERROR: Duplicate key error - Super Admin may already exist');
      console.error('   Try running the script again to verify');
    } else {
      console.error('\n❌ ERROR: Failed to create Super Admin:', error.message);
    }
    return false;
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║         SecureCloud Super Admin Seed Script                 ║');
  console.log('╚══════════════════════════════════════════════════════════════╝\n');
  
  // Validate configuration
  if (!validateConfig()) {
    process.exit(1);
  }
  
  // Connect to database
  if (!await connectDB()) {
    process.exit(1);
  }
  
  // Create/verify Super Admin
  const success = await createSuperAdmin();
  
  // Close connection
  await mongoose.connection.close();
  console.log('\n🔌 Database connection closed');
  
  if (success) {
    console.log('\n✨ Script completed successfully');
    process.exit(0);
  } else {
    console.log('\n💥 Script failed');
    process.exit(1);
  }
}

// Run the script
main().catch(error => {
  console.error('💥 Unexpected error:', error);
  process.exit(1);
});