const jwt = require('jsonwebtoken');
const { db } = require('../db');

const verifyToken = async (req, res, next) => {
    const token = req.cookies.jwt;
    if (!token) return res.status(401).json({ message: "Not logged in" });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const [users] = await db.query("SELECT IS_ACTIVE FROM USERS WHERE ID = ?", [decoded.id]);
        
        if (users.length === 0 || users[0].IS_ACTIVE === 0) {
            return res.status(401).json({ message: "Account is inactive" });
        }
        
        req.user = decoded; 
        next(); 
    } catch (err) {
        return res.status(401).json({ message: "Invalid token" });
    }
};

module.exports = { verifyToken };