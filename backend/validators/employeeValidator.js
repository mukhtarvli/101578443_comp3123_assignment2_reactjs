const { body, param, query } = require("express-validator");

// Text fields clients are allowed to provide
// The picture file is handled separately by Multer
const employeeFields = [
  "first_name",
  "last_name",
  "email",
  "position",
  "salary",
  "date_of_joining",
  "department",
];

// Reusable validation for required text fields
function requiredText(field, maxLength) {
  return body(field)
    .isString()
    .withMessage(`${field} is required and must be text`)
    .bail()
    .trim()
    .isLength({ min: 1, max: maxLength })
    .withMessage(`${field} must contain 1–${maxLength} characters`);
}

// Used for employee creation and full updates
const employeeValidation = [
  // Reject unexpected fields, including client-supplied ownership
  // and client-supplied picture paths
  body().custom((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Request body must contain employee fields");
    }

    const hasUnexpectedFields = Object.keys(value).some(
      (key) => !employeeFields.includes(key)
    );

    if (hasUnexpectedFields) {
      throw new Error("Request contains unexpected employee fields");
    }

    return true;
  }),

  requiredText("first_name", 50),
  requiredText("last_name", 50),
  requiredText("position", 100),
  requiredText("department", 100),

  // Require a valid email
  body("email")
    .isString()
    .withMessage("Email is required and must be text")
    .bail()
    .trim()
    .isLength({ max: 254 })
    .withMessage("Email is too long")
    .bail()
    .isEmail()
    .withMessage("Enter a valid email address")
    .toLowerCase(),

  // Multipart fields arrive as strings; JSON salaries must be numbers
  body("salary")
    .custom((value, { req }) => {
      if (req.is("multipart/form-data")) {
        // Reject arrays, objects, empty values and non-decimal text
        if (
          typeof value !== "string" ||
          !/^\d+(?:\.\d+)?$/.test(value.trim())
        ) {
          return false;
        }

        const salary = Number(value.trim());
        return Number.isFinite(salary) && salary > 0;
      }

      return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
      );
    })
    .withMessage("Salary must be a positive number")
    .bail()
    // Convert only after successful validation
    .customSanitizer((value) => Number(value)),

  // Require a real calendar date in YYYY-MM-DD format
  body("date_of_joining")
    .isString()
    .withMessage("Date of joining is required and must be text")
    .bail()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("Date of joining must use YYYY-MM-DD")
    .bail()
    .isISO8601({ strict: true })
    .withMessage("Date of joining must be a valid calendar date"),
];

// Validate IDs in URLs such as /employees/:eid
const employeeIdValidation = [
  param("eid")
    .isString()
    .withMessage("Employee ID must be text")
    .bail()
    .isMongoId()
    .withMessage("Invalid employee ID"),
];

// Validate DELETE /employees?eid=...
const deleteEmployeeValidation = [
  query("eid")
    .isString()
    .withMessage("Employee ID is required and must be text")
    .bail()
    .isMongoId()
    .withMessage("Invalid employee ID"),
];

// Validate GET /employees/search?department=...&position=...
const searchEmployeeValidation = [
  query().custom((value) => {
    const allowedFields = ["department", "position"];
    const providedFields = Object.keys(value);

    if (providedFields.some((key) => !allowedFields.includes(key))) {
      throw new Error("Search accepts only department and position");
    }

    if (providedFields.length === 0) {
      throw new Error("Provide a department or position to search");
    }

    return true;
  }),

  // Reject arrays, objects, blank text and overly long filters
  ...["department", "position"].map((field) =>
    query(field)
      .optional()
      .isString()
      .withMessage(`${field} must be text`)
      .bail()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage(`${field} must contain 1–100 characters`)
  ),
];

module.exports = {
  employeeValidation,
  employeeIdValidation,
  deleteEmployeeValidation,
  searchEmployeeValidation,
};