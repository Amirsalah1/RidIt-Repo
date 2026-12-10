const bcrypt = require('bcrypt');
const { db } = require('../db');
const { isValidEmail, isStrongPassword, cleanText } = require('../utils/validators');
const signToken = require('../utils/signToken');

// 1. Register a new user
const registerUser = async (req, res) => {
    const { username, email, password, role } = req.body;

    // Validate inputs
    if (!isValidEmail(email)) return res.status(400).json({ message: "Invalid email format" });
    if (!isStrongPassword(password)) return res.status(400).json({ message: "Password is too weak" });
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
        res.cookie('jwt', token, { httpOnly: true, maxAge: 3600000 }); // 1 hour
        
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
        res.cookie('jwt', token, { httpOnly: true, maxAge: 3600000 });
        
        return res.status(200).json({ message: "User logged in successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = { registerUser, loginUser };