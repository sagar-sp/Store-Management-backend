const pool = require("../config/db");

const getAllProducts = async (req, res) => {
  try {
    const { search, category_id, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += " AND (p.name LIKE ? OR p.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category_id) {
      query += " AND p.category_id = ?";
      params.push(category_id);
    }

    query += " ORDER BY p.id DESC LIMIT ? OFFSET ?";
    params.push(Number(limit), Number(offset));

    const [products] = await pool.query(query, params);
    
    const [countResult] = await pool.query("SELECT COUNT(*) as total FROM products");
    const total = countResult[0].total;

    res.json({
      products,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products.", error: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const [products] = await pool.query(`
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE p.id = ?
    `, [id]);
    
    if (!products.length) {
      return res.status(404).json({ message: "Product not found." });
    }
    res.json(products[0]);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch product.", error: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, category_id, price, cost_price, stock_quantity, low_stock_threshold, description, image_url } = req.body;
    if (!name || price === undefined || stock_quantity === undefined) {
      return res.status(400).json({ message: "Name, price and stock quantity are required." });
    }

    const [result] = await pool.query(
      "INSERT INTO products (name, category_id, price, cost_price, stock_quantity, low_stock_threshold, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [name, category_id || null, Number(price), Number(cost_price || 0), Number(stock_quantity), Number(low_stock_threshold || 10), description, image_url]
    );

    res.status(201).json({
      message: "Product created successfully.",
      id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create product.", error: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category_id, price, cost_price, stock_quantity, low_stock_threshold, description, image_url } = req.body;
    
    const [result] = await pool.query(
      "UPDATE products SET name = ?, category_id = ?, price = ?, cost_price = ?, stock_quantity = ?, low_stock_threshold = ?, description = ?, image_url = ? WHERE id = ?",
      [name, category_id || null, Number(price), Number(cost_price || 0), Number(stock_quantity), Number(low_stock_threshold || 10), description, image_url, id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Product not found." });
    }
    res.json({ message: "Product updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to update product.", error: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query("DELETE FROM products WHERE id = ?", [id]);
    if (!result.affectedRows) {
      return res.status(404).json({ message: "Product not found." });
    }
    res.json({ message: "Product deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete product.", error: error.message });
  }
};


module.exports = { getAllProducts, getProductById, createProduct, updateProduct, deleteProduct };
