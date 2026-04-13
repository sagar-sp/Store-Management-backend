const pool = require("../config/db");

const getAllCustomers = async (_req, res) => {
  try {
    const result = await pool.query("SELECT * FROM customers ORDER BY name ASC");
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch customers.", error: error.message });
  }
};

const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT * FROM customers WHERE id = $1", [id]);
    if (result.rows.length === 0) return res.status(404).json({ message: "Customer not found." });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch customer.", error: error.message });
  }
};

const createCustomer = async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    if (!name) return res.status(400).json({ message: "Name is required." });

    const result = await pool.query(
      "INSERT INTO customers (name, email, phone, address) VALUES ($1, $2, $3, $4) RETURNING id",
      [name, email, phone, address]
    );

    res.status(201).json({ id: result.rows[0].id, name, email, phone, address });
  } catch (error) {
    res.status(500).json({ message: "Failed to create customer.", error: error.message });
  }
};

const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address } = req.body;
    const result = await pool.query(
      "UPDATE customers SET name = $1, email = $2, phone = $3, address = $4 WHERE id = $5",
      [name, email, phone, address, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: "Customer not found." });
    res.json({ message: "Customer updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to update customer.", error: error.message });
  }
};

const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("DELETE FROM customers WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ message: "Customer not found." });
    res.json({ message: "Customer deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete customer.", error: error.message });
  }
};

module.exports = { getAllCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };
