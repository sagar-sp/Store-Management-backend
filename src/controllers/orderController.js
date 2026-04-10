const pool = require("../config/db");

const createOrder = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { customer_id, items, total_amount, discount_amount, final_amount, payment_method } = req.body;
    const user_id = req.user.id; // From auth middleware

    if (!items || !items.length) {
      return res.status(400).json({ message: "No items in order." });
    }

    await connection.beginTransaction();

    // 1. Insert into orders table
    const [orderResult] = await connection.query(
      "INSERT INTO orders (customer_id, user_id, total_amount, discount_amount, final_amount, payment_method) VALUES (?, ?, ?, ?, ?, ?)",
      [customer_id || null, user_id, total_amount, discount_amount || 0, final_amount, payment_method || 'Cash']
    );
    const orderId = orderResult.insertId;

    // 2. Insert into order_items and update inventory
    for (const item of items) {
      // Get current stock
      const [products] = await connection.query("SELECT stock_quantity FROM products WHERE id = ?", [item.product_id]);
      if (!products.length) throw new Error(`Product ${item.product_id} not found.`);
      if (products[0].stock_quantity < item.quantity) throw new Error(`Insufficient stock for product ${item.product_id}.`);

      // Insert order item
      await connection.query(
        "INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)",
        [orderId, item.product_id, item.quantity, item.unit_price, item.subtotal]
      );

      // Decrease stock
      await connection.query(
        "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?",
        [item.quantity, item.product_id]
      );

      // Log inventory change
      await connection.query(
        "INSERT INTO inventory_logs (product_id, user_id, change_amount, reason) VALUES (?, ?, ?, ?)",
        [item.product_id, user_id, -item.quantity, 'Sale']
      );
    }

    await connection.commit();
    res.status(201).json({ message: "Order created successfully.", id: orderId });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: "Failed to create order.", error: error.message });
  } finally {
    connection.release();
  }
};

const getAllOrders = async (req, res) => {
  try {
    const [orders] = await pool.query(`
      SELECT o.*, c.name as customer_name, u.name as processed_by 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      JOIN users u ON o.user_id = u.id 
      ORDER BY o.created_at DESC
    `);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders.", error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const [orders] = await pool.query(`
      SELECT o.*, c.name as customer_name, u.name as processed_by 
      FROM orders o 
      LEFT JOIN customers c ON o.customer_id = c.id 
      JOIN users u ON o.user_id = u.id 
      WHERE o.id = ?
    `, [id]);
    
    if (!orders.length) return res.status(404).json({ message: "Order not found." });

    const [items] = await pool.query(`
      SELECT oi.*, p.name 
      FROM order_items oi 
      JOIN products p ON oi.product_id = p.id 
      WHERE oi.order_id = ?
    `, [id]);

    res.json({ ...orders[0], items });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch order details.", error: error.message });
  }
};

const cancelOrder = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    await connection.beginTransaction();

    const [order] = await connection.query("SELECT * FROM orders WHERE id = ? AND order_status != 'Cancelled'", [id]);
    if (!order.length) throw new Error("Order not found or already cancelled.");

    await connection.query("UPDATE orders SET order_status = 'Cancelled' WHERE id = ?", [id]);

    const [items] = await connection.query("SELECT * FROM order_items WHERE order_id = ?", [id]);
    for (const item of items) {
       await connection.query("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?", [item.quantity, item.product_id]);
       await connection.query("INSERT INTO inventory_logs (product_id, user_id, change_amount, reason) VALUES (?, ?, ?, ?)", [item.product_id, req.user.id, item.quantity, 'Return']);
    }

    await connection.commit();
    res.json({ message: "Order cancelled successfully." });
  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: "Failed to cancel order.", error: error.message });
  } finally {
    connection.release();
  }
};

module.exports = { createOrder, getAllOrders, getOrderById, cancelOrder };
