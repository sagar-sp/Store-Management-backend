const mysql = require("mysql2/promise");
const fs = require("fs").promises;
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const initDb = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
  });

  try {
    const schemaPath = path.join(__dirname, "../../schema.sql");
    const schema = await fs.readFile(schemaPath, "utf8");

    console.log("Initializing database...");
    await connection.query(schema);
    console.log("Database and tables initialized successfully.");
  } catch (error) {
    console.error("Error initializing database:", error.message);
    throw error;
  } finally {
    await connection.end();
  }
};

module.exports = initDb;
