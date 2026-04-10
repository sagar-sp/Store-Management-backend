const pool = require("../config/db");

const getAllCategories = async (_req, res) => {
  try {
    const [categories] = await pool.query("SELECT * FROM categories ORDER BY name ASC");
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch categories.", error: error.message });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: "Name is required." });

    const [result] = await pool.query(
      "INSERT INTO categories (name, description) VALUES (?, ?)",
      [name, description]
    );

    res.status(201).json({ id: result.insertId, name, description });
  } catch (error) {
    res.status(500).json({ message: "Failed to create category.", error: error.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const [result] = await pool.query(
      "UPDATE categories SET name = ?, description = ? WHERE id = ?",
      [name, description, id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Category not found." });
    res.json({ message: "Category updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to update category.", error: error.message });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query("DELETE FROM categories WHERE id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Category not found." });
    res.json({ message: "Category deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete category.", error: error.message });
  }
};

module.exports = { getAllCategories, createCategory, updateCategory, deleteCategory };
