const pool = require("../config/db");

const getAllCustomers = async (_req, res) => {
  try {
    const [customers] = await pool.query("SELECT * FROM customers ORDER BY name ASC");
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch customers.", error: error.message });
  }
};

const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const [customer] = await pool.query("SELECT * FROM customers WHERE id = ?", [id]);
    if (!customer.length) return res.status(404).json({ message: "Customer not found." });
    res.json(customer[0]);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch customer.", error: error.message });
  }
};

const createCustomer = async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    if (!name) return res.status(400).json({ message: "Name is required." });

    const [result] = await pool.query(
      "INSERT INTO customers (name, email, phone, address) VALUES (?, ?, ?, ?)",
      [name, email, phone, address]
    );

    res.status(201).json({ id: result.insertId, name, email, phone, address });
  } catch (error) {
    res.status(500).json({ message: "Failed to create customer.", error: error.message });
  }
};

const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, address } = req.body;
    const [result] = await pool.query(
      "UPDATE customers SET name = ?, email = ?, phone = ?, address = ? WHERE id = ?",
      [name, email, phone, address, id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Customer not found." });
    res.json({ message: "Customer updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to update customer.", error: error.message });
  }
};

const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query("DELETE FROM customers WHERE id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Customer not found." });
    res.json({ message: "Customer deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete customer.", error: error.message });
  }
};

module.exports = { getAllCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };
