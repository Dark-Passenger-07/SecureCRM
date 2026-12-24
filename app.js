// Module 3: Middleware & Security
// Builds the Express app. The order matters: a request passes through these
// steps from top to bottom.
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');
const { customerInteractionRouter, interactionRouter } = require('./routes/interactionRoutes');
const userRoutes = require('./routes/userRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// 1. Security headers, and only our own frontend may call the API from a browser
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5000' }));

// 2. Slow down password guessing: 10 tries per 15 minutes per IP address
const limiterOptions = {
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later' },
};
// Successful logins are not counted, so normal users are not locked out.
app.use('/api/auth/login', rateLimit({ ...limiterOptions, skipSuccessfulRequests: true }));
app.use('/api/auth/register', rateLimit(limiterOptions));

// 3. Read JSON request bodies into req.body
app.use(express.json());

// 4. The simple frontend
app.use(express.static(path.join(__dirname, 'public')));

// 5. API routes
app.use('/api/auth', authRoutes);
app.use('/api/customers/:id/interactions', customerInteractionRouter);
app.use('/api/customers', customerRoutes);
app.use('/api/interactions', interactionRouter);
app.use('/api/users', userRoutes);

// 6. Unknown routes, then errors. These must come last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
