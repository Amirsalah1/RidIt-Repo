const express = require('express');
const { 
    retrieveAllItems, 
    retrieveItemById, 
    createItem, 
    updateItemById 
} = require('../controllers/itemController');
const { verifyToken, verifyUser } = require('../middlewares/authMiddlewares');

const router = express.Router();

// Anyone can view items
router.get('/', retrieveAllItems);
router.get('/:id', retrieveItemById);

// ONLY a "user" (seller) can create or update items
router.post('/', verifyUser, createItem);
router.put('/:id', verifyUser, updateItemById);

module.exports = router;