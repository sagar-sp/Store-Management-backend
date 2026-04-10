const pool = require("../config/db");

const getAllProducts = async (_req, res) => {
  try {
    const [products] = await pool.query("SELECT * FROM products ORDER BY id DESC");
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products.", error: error.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const [products] = await pool.query("SELECT * FROM products WHERE id = ?", [id]);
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
    const { name, category, price, stock } = req.body;
    if (!name || price === undefined || stock === undefined) {
      return res.status(400).json({ message: "Name, price and stock are required." });
    }

    const [result] = await pool.query(
      "INSERT INTO products (name, category, price, stock) VALUES (?, ?, ?, ?)",
      [name, category || null, Number(price), Number(stock)]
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
    const { name, category, price, stock } = req.body;
    const [result] = await pool.query(
      "UPDATE products SET name = ?, category = ?, price = ?, stock = ? WHERE id = ?",
      [name, category || null, Number(price), Number(stock), id]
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
