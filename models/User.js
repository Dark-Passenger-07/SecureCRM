// Schema: Module 1 (Database & Configuration)
// Password hook and matchPassword: Module 2 (Authentication)
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true, // creates a unique index in MongoDB
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // left out of every query unless asked for with .select('+password')
    },
    role: { type: String, enum: ['admin', 'staff'], default: 'staff' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ---------- Module 2: Authentication ----------

// Runs before every save. Replaces the typed password with a bcrypt hash.
userSchema.pre('save', async function () {
  // Skip when the password did not change (for example on a role change),
  // otherwise the stored hash would be hashed again and login would break.
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10); // random salt, cost factor 10
  this.password = await bcrypt.hash(this.password, salt);
});

// Compares a typed password with the stored hash.
userSchema.methods.matchPassword = function (typedPassword) {
  return bcrypt.compare(typedPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
