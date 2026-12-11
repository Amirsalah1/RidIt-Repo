const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const authRouter = require('./routes/authRoutes');
<<<<<<< Updated upstream
=======
const itemRouter = require('./routes/itemRoutes');
const bidRouter = require('./routes/bidRoutes');
const userRouter = require('./routes/userRoutes');
const { limiter } = require('./middlewares/limiter');
>>>>>>> Stashed changes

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
app.use(limiter);

app.use('/auth', authRouter);
<<<<<<< Updated upstream
=======
app.use('/items', itemRouter);
app.use('/bids', bidRouter);
app.use('/users', userRouter);

>>>>>>> Stashed changes
module.exports = {
  app,
};