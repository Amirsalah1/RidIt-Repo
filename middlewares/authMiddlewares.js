const jwt = require('jsonwebtoken');
const { db } = require('../db');

// 1) AUTHENTICATION: who are you?  (reads the JWT from the cookie)
const verifyToken = async (req, res, next) => {
    const token = req.cookies.jwt;

    if (!token){
        return res.status(401).json({
            message: "Authentication required: No token provided"
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Soft delete check: a deactivated user must not use an old token
        const [users] = await db.query(
            "SELECT ID, ROLE, IS_ACTIVE FROM USERS WHERE ID = ?",
            [decoded.id]
        );

        if (users.length === 0 || users[0].IS_ACTIVE === 0) {
            return res.status(401).json({
                message: "This account is not active"
            });
        }

        req.user = {
            id: decoded.id,
            role: users[0].ROLE // role from the database, not from the token
        }

        next();

    } catch (error){
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

// 2) AUTHORIZATION: are you allowed?  (admin only)
// Runs verifyToken first, then checks the role.
const verifyAdmin = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role !== 'admin'){
            return res.status(403).json({
                message: "Access denied: admin only"
            });
        }
        next(); // only reached when the user IS an admin
    });
}

// 3) Only a 'user' (the one who offers items) may create items
const verifyUser = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role !== 'user'){
            return res.status(403).json({
                message: "Only a user (seller) can offer items"
            });
        }
        next();
    });
}

// 4) Only a 'bidder' may place bids and see "my bids"
const verifyBidder = (req, res, next) => {
    verifyToken(req, res, () => {
        if (req.user.role !== 'bidder'){
            return res.status(403).json({
                message: "Only a bidder can place bids"
            });
        }
        next();
    });
}

module.exports = {
    verifyToken,
    verifyAdmin,
    verifyUser,
    verifyBidder
}