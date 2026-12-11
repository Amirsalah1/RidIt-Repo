const express = require('express');
const { retrieveAllUsers, retrieveUserById, deleteUserById, restoreUserById } = require('../controllers/userController');
const { verifyAdmin } = require('../middlewares/authMiddlewares');

const router = express.Router();

// Every user route is for admins only
router.use(verifyAdmin);

router.get('/', retrieveAllUsers);
router.get('/:id', retrieveUserById);
router.delete('/:id', deleteUserById);
router.put('/:id/restore', restoreUserById);

module.exports = router;