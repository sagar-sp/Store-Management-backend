const pool = require("../config/db");

const getDashboardStats = async (_req, res) => {
  try {
    const totalSalesRes = await pool.query("SELECT SUM(final_amount) as revenue, COUNT(*) as count FROM orders WHERE order_status = 'Completed'");
    const totalProductsRes = await pool.query("SELECT COUNT(*) as count FROM products");
    const lowStockCountRes = await pool.query("SELECT COUNT(*) as count FROM products WHERE stock_quantity <= low_stock_threshold");
    const totalCustomersRes = await pool.query("SELECT COUNT(*) as count FROM customers");

    // Monthly Sales Chart Data
    const monthlySalesRes = await pool.query(`
      SELECT to_char(created_at, 'YYYY-MM') as month, SUM(final_amount) as revenue 
      FROM orders 
      WHERE order_status = 'Completed' 
      GROUP BY month 
      ORDER BY month DESC 
      LIMIT 12
    `);

    // Top Selling Products
    const topProductsRes = await pool.query(`
      SELECT p.name, SUM(oi.quantity) as sold 
      FROM order_items oi 
      JOIN products p ON oi.product_id = p.id 
      GROUP BY p.id, p.name
      ORDER BY sold DESC 
      LIMIT 5
    `);

    res.json({
      stats: {
        totalRevenue: parseFloat(totalSalesRes.rows[0].revenue || 0),
        totalOrders: parseInt(totalSalesRes.rows[0].count || 0),
        totalProducts: parseInt(totalProductsRes.rows[0].count),
        lowStockItems: parseInt(lowStockCountRes.rows[0].count),
        totalCustomers: parseInt(totalCustomersRes.rows[0].count)
      },
      monthlySales: monthlySalesRes.rows.reverse(),
      topProducts: topProductsRes.rows
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch dashboard stats.", error: error.message });
  }
};

module.exports = { getDashboardStats };
