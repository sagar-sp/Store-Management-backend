const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { sendResetMail } = require("../utils/sendMail");

const createToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });

const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) {
      return res.status(409).json({ message: "User already exists with this email." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name, email, hashedPassword, "Staff"]
    );

    const user = { id: result.insertId, name, email, role: "Staff" };

    const token = createToken(user);
    res.status(201).json({ message: "Signup successful.", user, token });
  } catch (error) {
    res.status(500).json({ message: "Signup failed.", error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const [users] = await pool.query("SELECT * FROM users WHERE email = ?", [email]);
    if (!users.length) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = users[0];
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = createToken(user);
    res.json({
      message: "Login successful.",
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token,
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed.", error: error.message });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const [users] = await pool.query("SELECT id, email FROM users WHERE email = ?", [email]);
    if (!users.length) {
      return res.status(404).json({ message: "User not found." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    await pool.query("UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?", [
      token,
      expiry,
      email,
    ]);

    const resetLink = `${process.env.CLIENT_URL}/reset-password/${token}`;
    await sendResetMail(email, resetLink);

    res.json({
      message: "Reset instructions generated.",
      resetLink,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to process forgot password.", error: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ message: "New password is required." });
    }

    const [users] = await pool.query(
      "SELECT id FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()",
      [token]
    );

    if (!users.length) {
      return res.status(400).json({ message: "Invalid or expired reset token." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      "UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?",
      [hashedPassword, users[0].id]
    );

    res.json({ message: "Password reset successful." });
  } catch (error) {
    res.status(500).json({ message: "Password reset failed.", error: error.message });
  }
};

module.exports = { signup, login, forgotPassword, resetPassword };
