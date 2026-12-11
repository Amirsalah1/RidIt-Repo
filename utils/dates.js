// Small date helpers 

const pad = (n) => String(n).padStart(2, '0');

// Date -> 'YYYY-MM-DD HH:MM:SS' (the text format MySQL DATETIME accepts)
const formatDate = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

// Has the auction ended? endsAt is the text from the database.
const isEnded = (endsAt) => new Date(endsAt.replace(' ', 'T')) <= new Date();

// The end time: now + a number of days
const endDateFromDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

module.exports = { formatDate, isEnded, endDateFromDays };