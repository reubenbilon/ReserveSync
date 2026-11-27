const express = require("express");
const router = express.Router();
const { getDepartments, updateDepartment } = require("../controllers/departmentController");

router.get("/", getDepartments);
router.patch("/:id", updateDepartment);

module.exports = router;