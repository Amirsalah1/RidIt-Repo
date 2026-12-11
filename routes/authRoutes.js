console.log("AUTH ROUTES LOADED!");

const express = require('express');
const { registerUser, loginUser, logoutUser, getMe, updateMe 
    } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddlewares');
const { loginLimiter } = require('../middlewares/limiter');

const authRouter = express.Router();

authRouter.post('/register', registerUser);
authRouter.post('/login', loginLimiter, loginUser);
authRouter.post('/logout', logoutUser);
authRouter.get('/me', verifyToken, getMe);
authRouter.put('/me', verifyToken, updateMe);

module.exports = authRouter;