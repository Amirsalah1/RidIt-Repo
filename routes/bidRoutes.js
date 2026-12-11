const express = require('express');
const { placeBid, retrieveBidsOfItem, retrieveMyBids, retrieveBidDetails 
    } = require('../controllers/bidController');
const { verifyToken, verifyAdmin, verifyBidder 
    } = require('../middlewares/authMiddlewares');

const router = express.Router();

// Fixed words (/mine, /details) must come BEFORE /item/:itemId
router.get('/mine', verifyBidder, retrieveMyBids);
router.get('/details', verifyAdmin, retrieveBidDetails);
router.get('/item/:itemId', verifyToken, retrieveBidsOfItem);
router.post('/', verifyBidder, placeBid);

module.exports = router;