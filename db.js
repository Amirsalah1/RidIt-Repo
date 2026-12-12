const mysql = require("mysql2/promise");
const dotenv = require("dotenv");
dotenv.config();

// Create the connection to the database
const db = mysql.createPool({
    host: "localhost",
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true 
});


const createUserTable = `CREATE TABLE IF NOT EXISTS USERS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        USERNAME VARCHAR(255) NOT NULL,
        EMAIL VARCHAR(255) UNIQUE NOT NULL,
        PASSWORD VARCHAR(255) NOT NULL,
        ROLE ENUM('admin', 'user', 'bidder') NOT NULL DEFAULT 'bidder',
        IS_ACTIVE TINYINT(1) NOT NULL DEFAULT 1
)`;

const createItemTable = `CREATE TABLE IF NOT EXISTS ITEMS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        SELLER_ID INT NOT NULL,
        TITLE VARCHAR(150) NOT NULL,
        DESCRIPTION VARCHAR(500) NULL,
        IMAGE MEDIUMTEXT NULL,
        START_PRICE DECIMAL(10,2) NOT NULL,
        ENDS_AT DATETIME NOT NULL,
        FOREIGN KEY (SELLER_ID) REFERENCES USERS(ID)
)`;

const createBidTable = `CREATE TABLE IF NOT EXISTS BIDS (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        ITEM_ID INT NOT NULL,
        BIDDER_ID INT NOT NULL,
        AMOUNT DECIMAL(10,2) NOT NULL,
        CREATED_AT TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ITEM_ID) REFERENCES ITEMS(ID),
        FOREIGN KEY (BIDDER_ID) REFERENCES USERS(ID)
)`;

module.exports = {
    db,
    createUserTable,
    createItemTable,
    createBidTable
}