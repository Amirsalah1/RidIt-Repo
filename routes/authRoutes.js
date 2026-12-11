console.log("AUTH ROUTES LOADED!");

const express = require('express');
const { registerUser, loginUser } = require('../controllers/authController');
const { loginLimiter } = require('../middlewares/limiter');

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);

module.exports = router;