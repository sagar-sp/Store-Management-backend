const pool = require("../config/db");

const getDashboardStats = async (_req, res) => {
  try {
    const [totalSales] = await pool.query("SELECT SUM(final_amount) as revenue, COUNT(*) as count FROM orders WHERE order_status = 'Completed'");
    const [totalProducts] = await pool.query("SELECT COUNT(*) as count FROM products");
    const [lowStockCount] = await pool.query("SELECT COUNT(*) as count FROM products WHERE stock_quantity <= low_stock_threshold");
    const [totalCustomers] = await pool.query("SELECT COUNT(*) as count FROM customers");

    // Monthly Sales Chart Data
    const [monthlySales] = await pool.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') as month, SUM(final_amount) as revenue 
      FROM orders 
      WHERE order_status = 'Completed' 
      GROUP BY month 
      ORDER BY month DESC 
      LIMIT 12
    `);

    // Top Selling Products
    const [topProducts] = await pool.query(`
      SELECT p.name, SUM(oi.quantity) as sold 
      FROM order_items oi 
      JOIN products p ON oi.product_id = p.id 
      GROUP BY p.id 
      ORDER BY sold DESC 
      LIMIT 5
    `);

    res.json({
      stats: {
        totalRevenue: totalSales[0].revenue || 0,
        totalOrders: totalSales[0].order_count || 0,
        totalProducts: totalProducts[0].count,
        lowStockItems: lowStockCount[0].count,
        totalCustomers: totalCustomers[0].count
      },
      monthlySales: monthlySales.reverse(),
      topProducts
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch dashboard stats.", error: error.message });
  }
};

module.exports = { getDashboardStats };
