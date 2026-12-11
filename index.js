const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const authRouter = require('./routes/authRoutes');
const itemRouter = require('./routes/itemRoutes');
const bidRouter = require('./routes/bidRoutes');

// Create the Express app
const app = express();

app.use(express.json());

// Allow requests from the frontend 
app.use(cors({
  origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
  credentials: true
}));

// Allow the app to read cookies
app.use(cookieParser());

app.use('/auth', authRouter);
app.use('/items', itemRouter);
app.use('/bids', bidRouter);

module.exports = {
  app,
};