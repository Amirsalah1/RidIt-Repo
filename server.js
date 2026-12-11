const { app } = require('./index.js');
const {
  db,
  createUserTable,
  createItemTable,
  createBidTable 
} = require('./db.js');
require('dotenv').config();

async function startServer() {
  try {
    // The order matters: a table must exist before another table points to it
    await db.query(createUserTable);
    console.log('Users table created or already exists.');

    await db.query(createItemTable);
    console.log('Items table created or already exists.');

    await db.query(createBidTable);
    console.log('Bids table created or already exists.');

    console.log("Auth routes loaded!");
    app.listen(process.env.PORT, process.env.HOSTNAME, () => {
      console.log(`Server is running at http://${process.env.HOSTNAME}:${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Error initializing the database:', error);
    process.exitCode = 1;
    await db.end();
  }
}

startServer();