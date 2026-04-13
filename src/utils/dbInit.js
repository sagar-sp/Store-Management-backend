const { Client } = require("pg");
const fs = require("fs").promises;
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const initDb = async () => {
  let dbClient;

  // If using a connection string (like from Supabase), just connect and run the schema
  if (process.env.DATABASE_URL) {
    dbClient = new Client({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    });
    
    try {
      await dbClient.connect();
      
      const schemaPath = path.join(__dirname, "../../schema.sql");
      const schema = await fs.readFile(schemaPath, "utf8");

      console.log("Initializing database schema on remote database...");
      await dbClient.query(schema);
      console.log("Database and tables initialized successfully.");
    } catch (error) {
      console.error("Error initializing database:", error.message);
      throw error;
    } finally {
      await dbClient.end();
    }
    return;
  }

  // Local development flow: create DB first if it doesn't exist
  const client = new Client({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
    port: process.env.DB_PORT || 5432,
    database: "postgres", // Connect to default db to ensure we can work
  });

  try {
    await client.connect();
    try {
      await client.query(`CREATE DATABASE ${process.env.DB_NAME || "store_db"}`);
      console.log(`Database ${process.env.DB_NAME || "store_db"} created.`);
    } catch (e) {
      // Database might already exist, which is fine
    }
    await client.end();

    // Now connect to the actual local database to run schema
    dbClient = new Client({
      host: process.env.DB_HOST || "localhost",
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "",
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || "store_db",
    });
    
    await dbClient.connect();

    const schemaPath = path.join(__dirname, "../../schema.sql");
    const schema = await fs.readFile(schemaPath, "utf8");

    console.log("Initializing local database schema...");
    await dbClient.query(schema);
    console.log("Database and tables initialized successfully.");
    await dbClient.end();
  } catch (error) {
    console.error("Error initializing database:", error.message);
    throw error;
  }
};

module.exports = initDb;
