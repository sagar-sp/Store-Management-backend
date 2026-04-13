const { Pool } = require("pg");
const dotenv = require("dotenv");

dotenv.config();

const pool = new Pool(
  process.env.DATABASE_URL 
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false } // Required by Supabase and other managed clouds
      } 
    : {
        host: process.env.DB_HOST || "localhost",
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "",
        database: process.env.DB_NAME || "store_db",
        port: process.env.DB_PORT || 5432,
      }
);

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
