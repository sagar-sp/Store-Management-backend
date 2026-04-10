const app = require("./app");
const pool = require("./config/db");
const initDb = require("./utils/dbInit");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Run database migrations/initialization
    await initDb();
    
    // Check if pool can connect (this will target the DB_NAME specified in pool config)
    await pool.query("SELECT 1");
    
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
