const rateLimit = require('express-rate-limit');

// 1. THE GLOBAL LIMITER (Protects the whole website)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Max 300 requests per 15 mins
  message: { message: 'Too many requests...' }
});

// 2. THE LOGIN LIMITER (Protects only the login page)
const loginLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, 
  message: { message: 'Too many login attempts...' }
});

module.exports = { limiter, loginLimiter };