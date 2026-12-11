const express = require('express');
const {
    retrieveAllItems,
    retrieveCurrentItems,
    retrieveOldItems,
    retrieveItemById,
    getLastViewedItem,
    createItem,
    updateItemById
} = require('../controllers/itemController');

const { verifyToken, verifyUser } = require('../middlewares/authMiddlewares');

const itemRouter = express.Router();

itemRouter.get('/', verifyToken, retrieveAllItems);
itemRouter.get('/current', verifyToken, retrieveCurrentItems);
itemRouter.get('/old', verifyToken, retrieveOldItems);
itemRouter.get('/last-viewed', verifyToken, getLastViewedItem);
itemRouter.get('/:id', verifyToken, retrieveItemById);

// Only a user (seller)
itemRouter.post('/', verifyUser, createItem);
itemRouter.put('/:id', verifyUser, updateItemById);

module.exports = itemRouter;