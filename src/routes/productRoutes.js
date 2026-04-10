const express = require("express");
const { authenticateJWT, authorizeRoles } = require("../middleware/authMiddleware");
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const router = express.Router();

router.get("/", authenticateJWT, getAllProducts);
router.get("/:id", authenticateJWT, getProductById);
router.post("/", authenticateJWT, authorizeRoles("Admin", "Staff"), createProduct);
router.put("/:id", authenticateJWT, authorizeRoles("Admin", "Staff"), updateProduct);
router.delete("/:id", authenticateJWT, authorizeRoles("Admin"), deleteProduct);


module.exports = router;
