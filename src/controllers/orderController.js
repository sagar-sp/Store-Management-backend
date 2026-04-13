const pool = require("../config/db");

const createOrder = async (req, res) => {
  const client = await pool.pool.connect();
  try {
    const { customer_id, items, total_amount, discount_amount, final_amount, payment_method } = req.body;
    const user_id = req.user.id; // From auth middleware

    if (!items || !items.length) {
      return res.status(400).json({ message: "No items in order." });
    }

    await client.query("BEGIN");

    // 1. Insert into orders table
    const orderResult = await client.query(
      "INSERT INTO orders (customer_id, user_id, total_amount, discount_amount, final_amount, payment_method) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [customer_id || null, user_id, total_amount, discount_amount || 0, final_amount, payment_method || 'Cash']
    );
    const orderId = orderResult.rows[0].id;

    // 2. Insert into order_items and update inventory
    for (const item of items) {
      // Get current stock
      const productRes = await client.query("SELECT stock_quantity FROM products WHERE id = $1", [item.product_id]);
      if (productRes.rows.length === 0) throw new Error(`Product ${item.product_id} not found.`);
      if (productRes.rows[0].stock_quantity < item.quantity) throw new Error(`Insufficient stock for product ${item.product_id}.`);

      // Insert order item
      await client.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES ($1, $2, $3, $4, $5)",
        [orderId, item.product_id, item.quantity, item.unit_price, item.subtotal]
      );

      // Decrease stock
      await client.query(
        "UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2",
        [item.quantity, item.product_id]
      );

      // Log inventory change
      await client.query(
        "INSERT INTO inventory_logs (product_id, user_id, change_amount, reason) VALUES ($1, $2, $3, $4)",
        [item.product_id, user_id, -item.quantity, 'Sale']
      );
    }

    await client.query("COMMIT");
    res.status(201).json({ message: "Order created successfully.", id: orderId });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ message: "Failed to create order.", error: error.message });
  } finally {
    client.release();
  }
};

const getAllOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, c.name as customer_name, u.name as processed_by 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      JOIN users u ON o.user_id = u.id 
      ORDER BY o.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders.", error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const orderRes = await pool.query(`
      SELECT o.*, c.name as customer_name, u.name as processed_by 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      JOIN users u ON o.user_id = u.id 
      WHERE o.id = $1
    `, [id]);
    
    if (orderRes.rows.length === 0) return res.status(404).json({ message: "Order not found." });

    const itemsRes = await pool.query(`
      SELECT oi.*, p.name 
      FROM order_items oi 
      JOIN products p ON oi.product_id = p.id 
      WHERE oi.order_id = $1
    `, [id]);

    res.json({ ...orderRes.rows[0], items: itemsRes.rows });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch order details.", error: error.message });
  }
};

const cancelOrder = async (req, res) => {
  const client = await pool.pool.connect();
  try {
    const { id } = req.params;
    await client.query("BEGIN");

    const orderRes = await client.query("SELECT * FROM orders WHERE id = $1 AND order_status != 'Cancelled'", [id]);
    if (orderRes.rows.length === 0) throw new Error("Order not found or already cancelled.");

    await client.query("UPDATE orders SET order_status = 'Cancelled' WHERE id = $1", [id]);

    const itemsRes = await client.query("SELECT * FROM order_items WHERE order_id = $1", [id]);
    for (const item of itemsRes.rows) {
       await client.query("UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2", [item.quantity, item.product_id]);
       await client.query("INSERT INTO inventory_logs (product_id, user_id, change_amount, reason) VALUES ($1, $2, $3, $4)", [item.product_id, req.user.id, item.quantity, 'Return']);
    }

    await client.query("COMMIT");
    res.json({ message: "Order cancelled successfully." });
  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ message: "Failed to cancel order.", error: error.message });
  } finally {
    client.release();
  }
};

module.exports = { createOrder, getAllOrders, getOrderById, cancelOrder };
