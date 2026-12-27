import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db';
import User from '../models/User';
import { UserRole } from '../config/constants';

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'IssueFlow Admin';

  if (!email || !password || password.length < 12) {
    throw new Error('Admin email and a password of at least 12 characters are required');
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await connectDB(process.env.MONGO_URI);

  const existing = await User.findOne({ email });

  if (existing) {
    throw new Error('An account with this email already exists');
  }

  await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: UserRole.ADMIN
  });

  console.log('Admin account created successfully');
}

seedAdmin()
  .catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
