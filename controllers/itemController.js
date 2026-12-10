const { db } = require('../db');
const { cleanText, isValidId, isPositiveNumber } = require('../utils/validators');
const { formatDate, endDateFromDays, isEnded } = require('../utils/dates');

// Helper function to calculate bids in JavaScript 
const addBidInfo = async (items) => {
    const [bids] = await db.query("SELECT ITEM_ID, AMOUNT FROM BIDS");
    
    for (const item of items) {
        let count = 0;
        let highest = Number(item.START_PRICE);
        
        for (const bid of bids) {
            if (bid.ITEM_ID === item.ID) {
                count++;
                if (Number(bid.AMOUNT) > highest) highest = Number(bid.AMOUNT);
            }
        }
        item.BID_COUNT = count;
        item.CURRENT_PRICE = highest;
        item.ENDED = isEnded(item.ENDS_AT);
    }
    return items;
};

// Retrieve all items 
const retrieveAllItems = async (req, res) => {
    try {
        const query = `
            SELECT i.ID, i.TITLE, i.DESCRIPTION, i.START_PRICE, i.ENDS_AT, u.USERNAME AS SELLER
            FROM ITEMS i
            INNER JOIN USERS u ON i.SELLER_ID = u.ID
        `;
        const [items] = await db.query(query);
        
        const updatedItems = await addBidInfo(items);
        return res.status(200).json({ status: "success", results: updatedItems.length, data: updatedItems });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// Retrieve one item by ID
const retrieveItemById = async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid item ID" });

    try {
        const query = `
            SELECT i.ID, i.TITLE, i.DESCRIPTION, i.START_PRICE, i.ENDS_AT, u.USERNAME AS SELLER
            FROM ITEMS i
            INNER JOIN USERS u ON i.SELLER_ID = u.ID
            WHERE i.ID = ?
        `;
        const [items] = await db.query(query, [Number(req.params.id)]);
        
        if (items.length === 0) return res.status(404).json({ message: "Item not found" });
        
        const updatedItems = await addBidInfo(items);
        return res.status(200).json({ status: "success", data: updatedItems[0] });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// Create a new item (Sellers only)
const createItem = async (req, res) => {
    const { title, description, startPrice, days } = req.body;
    const cleanTitle = cleanText(title);

    if (!cleanTitle || !startPrice || !days) {
        return res.status(400).json({ message: "Please provide title, startPrice and days" });
    }
    if (!isPositiveNumber(startPrice)) {
        return res.status(400).json({ message: "Start price must be a number greater than 0" });
    }

    const nDays = Number(days);
    if (!Number.isInteger(nDays) || nDays < 1 || nDays > 30) {
        return res.status(400).json({ message: "Days must be a whole number from 1 to 30" });
    }

    try {
        // Calculate the end date in JS 
        const endsAt = formatDate(endDateFromDays(nDays));

        const query = `INSERT INTO ITEMS (SELLER_ID, TITLE, DESCRIPTION, START_PRICE, ENDS_AT)
                       VALUES (?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [req.user.id, cleanTitle, cleanText(description) || null, Number(startPrice), endsAt]);

        return res.status(201).json({ message: "Item created successfully", data: { id: result.insertId } });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// 4. Update an item (Sellers only, and only if no bids yet)
const updateItemById = async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid item ID" });
    const { title, description, startPrice } = req.body;

    try {
        const [items] = await db.query("SELECT * FROM ITEMS WHERE ID = ?", [Number(req.params.id)]);
        if (items.length === 0) return res.status(404).json({ message: "Item not found" });

        const item = items[0];
        if (item.SELLER_ID !== req.user.id) return res.status(403).json({ message: "You can only update your own items" });
        if (isEnded(item.ENDS_AT)) return res.status(400).json({ message: "This auction has ended" });

        const [bids] = await db.query("SELECT ID FROM BIDS WHERE ITEM_ID = ?", [item.ID]);
        if (bids.length > 0) return res.status(409).json({ message: "This item already has bids, it cannot be changed" });

        const newTitle = title !== undefined ? cleanText(title) : item.TITLE;
        const newDescription = description !== undefined ? cleanText(description) : item.DESCRIPTION;
        const newPrice = startPrice !== undefined ? startPrice : item.START_PRICE;

        if (!newTitle) return res.status(400).json({ message: "Title cannot be empty" });
        if (!isPositiveNumber(newPrice)) return res.status(400).json({ message: "Start price must be a number greater than 0" });

        await db.query(
            "UPDATE ITEMS SET TITLE = ?, DESCRIPTION = ?, START_PRICE = ? WHERE ID = ?",
            [newTitle, newDescription || null, Number(newPrice), item.ID]
        );

        return res.status(200).json({ message: "Item updated successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = { retrieveAllItems, retrieveItemById, createItem, updateItemById };