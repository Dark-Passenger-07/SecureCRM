// Creates one admin and one staff account for testing.
// The emails and passwords come from .env. Usage: npm run seed
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function createAccount(role, email, password) {
  if (!email || !password) {
    console.log(`Skipped ${role}: its email or password is missing in .env`);
    return;
  }
  if (await User.exists({ email: email.toLowerCase() })) {
    console.log(`Skipped ${role}: ${email} already exists`);
    return;
  }
  // User.create runs the pre-save hook, so the password is stored as a hash.
  await User.create({ name: `Test ${role}`, email, password, role });
  console.log(`Created ${role}: ${email}`);
}

async function seed() {
  await connectDB();
  try {
    await createAccount('admin', process.env.TEST_ADMIN_EMAIL, process.env.TEST_ADMIN_PASSWORD);
    await createAccount('staff', process.env.TEST_STAFF_EMAIL, process.env.TEST_STAFF_PASSWORD);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
