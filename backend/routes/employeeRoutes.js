const express = require("express");
const authenticate = require("../middleware/authMiddleware");
const employeeOwnership = require("../middleware/employeeOwnership");

const {
  uploadProfilePicture,
  processProfilePicture,
} = require("../middleware/uploadProfilePicture");

const {
  createEmployee,
  getEmployees,
  searchEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
} = require("../controllers/employeeController");

const {
  employeeValidation,
  employeeIdValidation,
  deleteEmployeeValidation,
  searchEmployeeValidation,
} = require("../validators/employeeValidator");

const { validateRequest } = require("../validators/userValidator");

const router = express.Router();

// Every route below requires a valid JWT
router.use(authenticate);

// List the authenticated user's employees
router.get("/employees", getEmployees);

// Search only the authenticated user's employees
// Keep this route before /employees/:eid
router.get(
  "/employees/search",
  searchEmployeeValidation,
  validateRequest,
  searchEmployees
);

// Parse the optional picture and employee fields,
// validate the fields, then process the image
router.post(
  "/employees",
  uploadProfilePicture,
  employeeValidation,
  validateRequest,
  processProfilePicture,
  createEmployee
);

// Get an employee after checking ownership
router.get(
  "/employees/:eid",
  employeeIdValidation,
  validateRequest,
  employeeOwnership,
  getEmployeeById
);

// Check the ID and ownership before accepting an upload
// Validate all employee fields before processing the image
router.put(
  "/employees/:eid",
  employeeIdValidation,
  validateRequest,
  employeeOwnership,
  uploadProfilePicture,
  employeeValidation,
  validateRequest,
  processProfilePicture,
  updateEmployee
);

// Delete an employee after checking ownership
router.delete(
  "/employees",
  deleteEmployeeValidation,
  validateRequest,
  employeeOwnership,
  deleteEmployee
);

module.exports = router;