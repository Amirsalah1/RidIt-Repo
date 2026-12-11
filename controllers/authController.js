const bcrypt = require('bcrypt');
const { db } = require('../db');
const dotenv = require('dotenv');
const { 
    sanitizeInput,
    cleanText,
    validateRequired,
    validateEmail,
    validatePassword
} = require('../utils/validators');
const signToken = require('../utils/signToken');

dotenv.config();

const cookieOptions = {
    httpOnly: true,
    secure: false, //  the cookie will be sent over HTTP
    sameSite: 'lax',
    maxAge: 60 * 60 * 1000 // 1 hour
};

// 1. Register a new user
const registerUser = async (req, res) => {
    const { username, email, password, role } = req.body;

    // 1. Validate inputs (using the doctor's helper functions)
    const emailError = validateEmail(email);
    if (emailError) return res.status(400).json({ message: emailError });

    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ message: passwordError });

    if (role !== 'user' && role !== 'bidder') return res.status(400).json({ message: "Role must be user or bidder" });

    try {
        // Hash the password (scramble it)
        const hashedPassword = await bcrypt.hash(password, 12);
        
        // Save to MySQL database
        const [result] = await db.query(
            "INSERT INTO USERS (USERNAME, EMAIL, PASSWORD, ROLE) VALUES (?, ?, ?, ?)",
            [cleanText(username), email, hashedPassword, role]
        );
        
        // Create the JWT token and save it in a cookie
        const token = signToken(result.insertId, role);
        res.cookie('jwt', token, cookieOptions);
        
        return res.status(201).json({ message: "User registered successfully" });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: "Email already exists" });
        return res.status(500).json({ message: "Database error" });
    }
};

// 2. Login an existing user
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const [users] = await db.query("SELECT * FROM USERS WHERE EMAIL = ?", [email]);
        if (users.length === 0) return res.status(401).json({ message: "Invalid email or password" });

        const user = users[0];
        
        // Compare the typed password with the hashed one in the database
        const isMatch = await bcrypt.compare(password, user.PASSWORD);
        if (!isMatch) return res.status(401).json({ message: "Invalid email or password" });
        
        // Check if user is soft-deleted
        if (user.IS_ACTIVE === 0) return res.status(403).json({ message: "Account deactivated" });

        // Create token and cookie
        const token = signToken(user.ID, user.ROLE);
        res.cookie('jwt', token, cookieOptions);
        return res.status(200).json({ message: "User logged in successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

const logoutUser = (req, res) => {
    res.clearCookie('jwt', {
        httpOnly: true,
        secure: false, // Set to true in production
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: 'User logged out successfully'
    });
};

const getMe = async (req, res) => {
    try {
        const [users] = await db.query(
            "SELECT ID, USERNAME, EMAIL, ROLE FROM USERS WHERE ID = ?",
            [req.user.id]
        );

        return res.status(200).json({
            user: users[0]
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Database error'
        });
    }
};

const updateMe = async (req, res) => {
    const { username, password } = req.body;

    if (username === undefined && password === undefined) {
        return res.status(400).json({ message: 'Send a username or a password to update' });
    }

    try {
        if (username !== undefined) {
            const cleanUsername = cleanText(username);
            if (!cleanUsername) {
                return res.status(400).json({ message: 'Username cannot be empty' });
            }
            await db.query("UPDATE USERS SET USERNAME = ? WHERE ID = ?", [cleanUsername, req.user.id]);
        }

        if (password !== undefined) {
            const passwordError = validatePassword(password);
            if (passwordError) {
                return res.status(400).json({ message: passwordError });
            }

            // A new password must be hashed too
            const hashedPassword = await bcrypt.hash(password, 12);
            await db.query("UPDATE USERS SET PASSWORD = ? WHERE ID = ?", [hashedPassword, req.user.id]);
        }

        return res.status(200).json({ message: 'Account updated successfully' });
    } catch (error) {
        return res.status(500).json({ message: 'Database error' });
    }
};

module.exports = { 
    registerUser,
    loginUser,
    logoutUser,
    getMe,
    updateMe
    };