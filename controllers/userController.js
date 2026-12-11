const { db } = require('../db');
const { isValidId } = require('../utils/validators');

// Retrieve all users 
const retrieveAllUsers = async (req, res) => {
    try {
        const [users] = await db.query("SELECT ID, USERNAME, EMAIL, ROLE, IS_ACTIVE FROM USERS");

        return res.status(200).json({
            status: "success",
            results: users.length,
            data: users
        });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

const retrieveUserById = async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    try {
        const [users] = await db.query(
            "SELECT ID, USERNAME, EMAIL, ROLE, IS_ACTIVE FROM USERS WHERE ID = ?",
            [Number(req.params.id)]
        );

        if (users.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ status: "success", data: users[0] });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// SOFT DELETE
// His items and bids stay in the database.
const deleteUserById = async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    const id = Number(req.params.id);

    if (id === req.user.id) {
        return res.status(400).json({ message: "You cannot delete your own account" });
    }

    try {
        const [result] = await db.query("UPDATE USERS SET IS_ACTIVE = 0 WHERE ID = ?", [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ message: "User deleted (deactivated) successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// Bring a deleted user back
const restoreUserById = async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    try {
        const [result] = await db.query("UPDATE USERS SET IS_ACTIVE = 1 WHERE ID = ?", [Number(req.params.id)]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ message: "User restored successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = {
    retrieveAllUsers,
    retrieveUserById,
    deleteUserById,
    restoreUserById
};
