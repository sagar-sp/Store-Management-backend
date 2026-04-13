const pool = require("../config/db");

const getInventoryLogs = async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT il.*, p.name as product_name, u.name as user_name 
      FROM inventory_logs il 
      JOIN products p ON il.product_id = p.id 
      JOIN users u ON il.user_id = u.id 
      ORDER BY il.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch inventory logs.", error: error.message });
  }
};

const restockProduct = async (req, res) => {
  const client = await pool.pool.connect();
  try {
    const { product_id, quantity, reason, notes } = req.body;
    const user_id = req.user.id;

    if (!product_id || !quantity) return res.status(400).json({ message: "Product ID and quantity are required." });

    await client.query("BEGIN");

    await client.query(
      "UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2",
      [quantity, product_id]
    );

    await client.query(
      "INSERT INTO inventory_logs (product_id, user_id, change_amount, reason, notes) VALUES ($1, $2, $3, $4, $5)",
      [product_id, user_id, quantity, reason || 'Restock', notes]
    );

    await client.query("COMMIT");
    res.json({ message: "Product restocked successfully." });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ message: "Failed to restock product.", error: error.message });
  } finally {
    client.release();
  }
};

const getLowStockAlerts = async (_req, res) => {
  try {
    const result = await pool.query("SELECT * FROM products WHERE stock_quantity <= low_stock_threshold");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch low stock alerts.", error: error.message });
  }
};

module.exports = { getInventoryLogs, restockProduct, getLowStockAlerts };
