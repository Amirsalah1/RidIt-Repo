const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const userRouter = require('./routes/userRoutes');
const authRouter = require('./routes/authRoutes');
const itemRouter = require('./routes/itemRoutes');
const bidRouter = require('./routes/bidRoutes');
const { limiter } = require('./middlewares/limiter');

// Create the Express app
const app = express();

app.use(express.json());
app.use(cors({
  origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
  credentials: true
}));
app.use(cookieParser());
app.use(limiter);

app.use('/users', userRouter);
app.use('/auth', authRouter);
app.use('/items', itemRouter);
app.use('/bids', bidRouter);

module.exports = {
  app,
};