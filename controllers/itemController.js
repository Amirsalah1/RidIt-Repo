const { db } = require('../db');
const { cleanText, isValidId, isPositiveNumber } = require('../utils/validators');
const { formatDate, isEnded, endDateFromDays } = require('../utils/dates');

// A photo is sent as text: "data:image/jpeg;base64,...."
const isValidImage = (value) => {
    return typeof value === 'string' &&
           value.startsWith('data:image/jpeg;base64,') &&
           value.length <= 700000;
};

// an item together with its seller's name.
const itemSelect = `
    SELECT i.ID, i.TITLE, i.DESCRIPTION, i.IMAGE, i.START_PRICE, i.ENDS_AT,
           i.SELLER_ID, u.USERNAME AS SELLER
    FROM ITEMS i
    INNER JOIN USERS u ON i.SELLER_ID = u.ID
`;

// Add the bid count, the current price and the ended flag to every item.
const addBidInfo = async (items) => {
    const [bids] = await db.query("SELECT ITEM_ID, AMOUNT FROM BIDS");

    for (const item of items) {
        let count = 0;
        let highest = Number(item.START_PRICE); // no bids yet -> the start price

        for (const bid of bids) {
            if (bid.ITEM_ID === item.ID) {
                count++;
                if (Number(bid.AMOUNT) > highest) {
                    highest = Number(bid.AMOUNT);
                }
            }
        }

        item.BID_COUNT = count;
        item.CURRENT_PRICE = highest;
        item.ENDED = isEnded(item.ENDS_AT);
    }

    return items;
};

// View ALL items (current and old)
const retrieveAllItems = async (req, res) => {
    try {
        const [items] = await db.query(itemSelect);
        await addBidInfo(items);

        return res.status(200).json({ status: "success", results: items.length, data: items });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// View CURRENT items (auction still open)
const retrieveCurrentItems = async (req, res) => {
    try {
        const [items] = await db.query(itemSelect);
        await addBidInfo(items);

        const current = items.filter(item => !item.ENDED);

        return res.status(200).json({ status: "success", results: current.length, data: current });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// View OLD items (auction already ended)
const retrieveOldItems = async (req, res) => {
    try {
        const [items] = await db.query(itemSelect);
        await addBidInfo(items);

        const old = items.filter(item => item.ENDED);

        return res.status(200).json({ status: "success", results: old.length, data: old });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// One item. We also save it in a normal cookie.
const retrieveItemById = async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid item ID" });
    }

    try {
        const [items] = await db.query(`${itemSelect} WHERE i.ID = ?`, [Number(req.params.id)]);

        if (items.length === 0) {
            return res.status(404).json({ message: "Item not found" });
        }

        await addBidInfo(items);
        const item = items[0];

        res.cookie('lastViewedItem', item.ID, { maxAge: 24 * 60 * 60 * 1000, sameSite: 'lax' });

        // Winner = the highest bidder (only after the auction ended)
        let winner = null;
        if (item.ENDED && item.BID_COUNT > 0) {
            const [bids] = await db.query(
                `SELECT b.AMOUNT, u.USERNAME
                 FROM BIDS b
                 INNER JOIN USERS u ON b.BIDDER_ID = u.ID
                 WHERE b.ITEM_ID = ?`,
                [item.ID]
            );

            for (const bid of bids) {
                if (winner === null || Number(bid.AMOUNT) > Number(winner.AMOUNT)) {
                    winner = bid;
                }
            }
        }

        return res.status(200).json({ status: "success", data: item, winner });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// Read the cookie and return that item
const getLastViewedItem = async (req, res) => {
    const id = req.cookies.lastViewedItem;

    if (!isValidId(id)) {
        return res.status(200).json({ message: "No item viewed yet", data: null });
    }

    try {
        const [items] = await db.query("SELECT ID, TITLE FROM ITEMS WHERE ID = ?", [Number(id)]);
        return res.status(200).json({ data: items[0] || null });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// Put an item up for auction. The seller is the logged in user (from the token).
const createItem = async (req, res) => {
    const { title, description, startPrice, days, image } = req.body;

    const cleanTitle = cleanText(title);
    const cleanDescription = cleanText(description);

    if (!cleanTitle || !startPrice || !days) {
        return res.status(400).json({ message: "Please provide title, startPrice and days" });
    }

    if (!image) {
        return res.status(400).json({ message: "Please add a photo of the item" });
    }

    if (!isPositiveNumber(startPrice)) {
        return res.status(400).json({ message: "Start price must be a number greater than 0" });
    }

    const nDays = Number(days);
    if (!Number.isInteger(nDays) || nDays < 1 || nDays > 30) {
        return res.status(400).json({ message: "Days must be a whole number from 1 to 30" });
    }

    if (!isValidImage(image)) {
        return res.status(400).json({ message: "Photo must be a JPEG image, up to about 500 KB" });
    }

    try {
        // The end time is calculated in code: now + the number of days
        const endsAt = formatDate(endDateFromDays(nDays));

        const query = `INSERT INTO ITEMS (SELLER_ID, TITLE, DESCRIPTION, IMAGE, START_PRICE, ENDS_AT)
                       VALUES (?, ?, ?, ?, ?, ?)`;
        const [result] = await db.query(query, [req.user.id, cleanTitle, cleanDescription || null, image || null, Number(startPrice), endsAt]);

        return res.status(201).json({ message: "Item created successfully", data: { id: result.insertId } });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

// Update an item. Only its seller can do it, and only while there are no bids
// and the auction is still open (otherwise bidders would be cheated).
const updateItemById = async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({ message: "Invalid item ID" });
    }

    const { title, description, startPrice, image } = req.body;

    try {
        const [items] = await db.query("SELECT * FROM ITEMS WHERE ID = ?", [Number(req.params.id)]);

        if (items.length === 0) {
            return res.status(404).json({ message: "Item not found" });
        }

        const item = items[0];

        if (item.SELLER_ID !== req.user.id) {
            return res.status(403).json({ message: "You can only update your own items" });
        }

        if (isEnded(item.ENDS_AT)) {
            return res.status(400).json({ message: "This auction has ended" });
        }

        const [bids] = await db.query("SELECT ID FROM BIDS WHERE ITEM_ID = ?", [item.ID]);
        if (bids.length > 0) {
            return res.status(409).json({ message: "This item already has bids, it cannot be changed" });
        }

        // Keep the old value for any field that was not sent
        const newTitle = title !== undefined ? cleanText(title) : item.TITLE;
        const newDescription = description !== undefined ? cleanText(description) : item.DESCRIPTION;
        const newPrice = startPrice !== undefined ? startPrice : item.START_PRICE;

        if (!newTitle) {
            return res.status(400).json({ message: "Title cannot be empty" });
        }

        if (!isPositiveNumber(newPrice)) {
            return res.status(400).json({ message: "Start price must be a number greater than 0" });
        }

        // undefined = keep the old photo, otherwise save the new one. A photo is always required.
        let newImage = item.IMAGE;
        if (image !== undefined) {
            if (!isValidImage(image)) {
                return res.status(400).json({ message: "Photo must be a JPEG image, up to about 500 KB" });
            }
            newImage = image;
        }

        if (!newImage) {
            return res.status(400).json({ message: "Please add a photo of the item" });
        }

        await db.query(
            "UPDATE ITEMS SET TITLE = ?, DESCRIPTION = ?, IMAGE = ?, START_PRICE = ? WHERE ID = ?",
            [newTitle, newDescription || null, newImage, Number(newPrice), item.ID]
        );

        return res.status(200).json({ message: "Item updated successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = {
    retrieveAllItems,
    retrieveCurrentItems,
    retrieveOldItems,
    retrieveItemById,
    getLastViewedItem,
    createItem,
    updateItemById
};
