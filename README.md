# BidIt Backend

BidIt is a simple online auction website. A seller puts an item up for auction
with a start price and a number of days. Bidders place higher and higher bids.
When the time ends, the highest bidder wins. An admin can deactivate and
restore users.

## Roles
- **user**: a seller. Can create and edit their own items (only if there are no bids).
- **bidder**: can place bids and see their own bids.
- **admin**: can see all users and all bids, and deactivate or restore users.

## Technologies
Node.js, Express, MySQL (mysql2), JSON Web Tokens in an HttpOnly cookie.

## Packages used
express, mysql2, bcrypt, jsonwebtoken, cookie-parser, cors,
express-rate-limit, dotenv.

## How to run
1. Create the database in MySQL: `CREATE DATABASE bidit;`
2. Run `npm install`
3. Copy `.env.example` to `.env` and fill in your database user, password
   and a JWT secret.
4. Run `node server.js`. The tables are created automatically.
5. The server runs at http://localhost:5000

To make an admin, sign up normally and then run in MySQL:
`UPDATE USERS SET ROLE='admin' WHERE EMAIL='your@email.com';`

## Main endpoints
- `/auth`: register, login, logout, me (get and update)
- `/items`: all, current, old, one item, create, update
- `/bids`: place a bid, my bids, bids of an item, all bids (admin)
- `/users`: list, deactivate and restore (admin only)

## Security
Passwords are hashed with bcrypt. Login uses a JWT in an HttpOnly cookie.
All SQL queries use placeholders (`?`) to stop SQL injection. Rate limiting
protects the whole site and the login. Deactivating a user is a soft delete:
the user stays in the database with their items and bids.