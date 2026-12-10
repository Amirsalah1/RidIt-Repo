const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const isStrongPassword = (pass) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(pass);
const cleanText = (text) => typeof text === 'string' ? text.trim() : '';

module.exports = { isValidEmail, isStrongPassword, cleanText };