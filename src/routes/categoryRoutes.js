const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const { authenticateJWT, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/", authenticateJWT, categoryController.getAllCategories);
router.post("/", authenticateJWT, authorizeRoles("Admin", "Staff"), categoryController.createCategory);
router.put("/:id", authenticateJWT, authorizeRoles("Admin", "Staff"), categoryController.updateCategory);
router.delete("/:id", authenticateJWT, authorizeRoles("Admin"), categoryController.deleteCategory);


module.exports = router;
