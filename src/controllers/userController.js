const pool = require("../config/db");

const getMe = async (req, res) => {
  try {
    const [users] = await pool.query("SELECT id, name, email, role, created_at FROM users WHERE id = ?", [
      req.user.id,
    ]);
    if (!users.length) {
      return res.status(404).json({ message: "User not found." });
    }
    res.json(users[0]);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch user profile.", error: error.message });
  }
};

module.exports = { getMe };
