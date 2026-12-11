const { db } = require('../db');
const { isValidId, isPositiveNumber } = require('../utils/validators');
const { isEnded } = require('../utils/dates');

// Place a bid 
const placeBid = async (req, res) => {
    const { itemId, amount } = req.body;

    if (!itemId || !amount) {
        return res.status(400).json({ message: "Please provide itemId and amount" });
    }
    if (!isValidId(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
    }
    if (!isPositiveNumber(amount)) {
        return res.status(400).json({ message: "Amount must be a number greater than 0" });
    }

    try {
        // Check if item exists and isn't ended
        const [items] = await db.query("SELECT START_PRICE, ENDS_AT FROM ITEMS WHERE ID = ?", [Number(itemId)]);
        if (items.length === 0) return res.status(404).json({ message: "Item not found" });

        const item = items[0];
        if (isEnded(item.ENDS_AT)) return res.status(400).json({ message: "This auction has ended" });

        // Find highest bid 
        const [bids] = await db.query("SELECT AMOUNT FROM BIDS WHERE ITEM_ID = ?", [Number(itemId)]);
        let highest = null;
        for (const bid of bids) {
            if (highest === null || Number(bid.AMOUNT) > highest) {
                highest = Number(bid.AMOUNT);
            }
        }

        // Check bid rules
        if (highest === null && Number(amount) < Number(item.START_PRICE)) {
            return res.status(400).json({ message: `The first bid must be at least ${item.START_PRICE}` });
        }
        if (highest !== null && Number(amount) <= highest) {
            return res.status(409).json({ message: `Your bid must be higher than ${highest}` });
        }

        // Save the bid
        const [result] = await db.query(
            "INSERT INTO BIDS (ITEM_ID, BIDDER_ID, AMOUNT) VALUES (?, ?, ?)",
            [Number(itemId), req.user.id, Number(amount)]
        );

        return res.status(201).json({ message: "Bid placed successfully", data: { id: result.insertId, amount: Number(amount) } });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// View all bids for one item
const retrieveBidsOfItem = async (req, res) => {
    if (!isValidId(req.params.itemId)) return res.status(400).json({ message: "Invalid item ID" });

    try {
        const query = `
            SELECT b.ID, b.AMOUNT, b.CREATED_AT, u.USERNAME AS BIDDER
            FROM BIDS b
            INNER JOIN USERS u ON b.BIDDER_ID = u.ID
            WHERE b.ITEM_ID = ?`;
        const [bids] = await db.query(query, [Number(req.params.itemId)]);

        // Sort highest first (in JS, no SQL ORDER BY)
        bids.sort((a, b) => Number(b.AMOUNT) - Number(a.AMOUNT));

        return res.status(200).json({ status: "success", results: bids.length, data: bids });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// View my bids (Bidder only)
const retrieveMyBids = async (req, res) => {
    try {
        const query = `
            SELECT b.ID, b.AMOUNT, b.CREATED_AT, b.ITEM_ID, i.TITLE, i.ENDS_AT
            FROM BIDS b
            INNER JOIN ITEMS i ON b.ITEM_ID = i.ID
            WHERE b.BIDDER_ID = ?`;
        const [bids] = await db.query(query, [req.user.id]);

        const [allBids] = await db.query("SELECT ITEM_ID, AMOUNT FROM BIDS");
        for (const bid of bids) {
            let highest = 0;
            for (const other of allBids) {
                if (other.ITEM_ID === bid.ITEM_ID && Number(other.AMOUNT) > highest) {
                    highest = Number(other.AMOUNT);
                }
            }
            bid.WINNING = Number(bid.AMOUNT) === highest;
            bid.ENDED = isEnded(bid.ENDS_AT);
        }
        bids.sort((a, b) => b.ID - a.ID); // Newest first in JS

        return res.status(200).json({ status: "success", results: bids.length, data: bids });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// View all bids in the system (Admin only)
const retrieveBidDetails = async (req, res) => {
    try {
        const query = `
            SELECT b.ID, b.AMOUNT, b.CREATED_AT, u.USERNAME AS BIDDER, u.IS_ACTIVE AS USER_ACTIVE, i.TITLE AS ITEM
            FROM BIDS b
            INNER JOIN USERS u ON b.BIDDER_ID = u.ID
            INNER JOIN ITEMS i ON b.ITEM_ID = i.ID`;
        const [bids] = await db.query(query);
        return res.status(200).json({ status: "success", results: bids.length, data: bids });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = { placeBid, retrieveBidsOfItem, retrieveMyBids, retrieveBidDetails };