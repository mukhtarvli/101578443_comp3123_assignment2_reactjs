const multer = require("multer");
const logger = require("../utils/logger");

// Centralized error handler: Express requires all four parameters
function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let status = 500;
  let message = "Internal server error";
  let reason = "unexpected_error";

  // Handle limits enforced by the upload middleware
  if (error instanceof multer.MulterError) {
    status = 400;
    reason = "invalid_upload";

    switch (error.code) {
      case "LIMIT_FILE_SIZE":
        status = 413;
        message = "Profile picture must be 2 MB or smaller";
        reason = "upload_too_large";
        break;

      case "LIMIT_FILE_COUNT":
        message = "Only one profile picture is allowed";
        reason = "too_many_files";
        break;

      case "LIMIT_UNEXPECTED_FILE":
        message =
          "Upload only one image using the profile_picture field";
        reason = "unexpected_file";
        break;

      case "LIMIT_FIELD_VALUE":
        message = "An uploaded form field is too long";
        reason = "upload_field_too_large";
        break;

      case "LIMIT_FIELD_COUNT":
      case "LIMIT_PART_COUNT":
        message = "The upload contains too many fields or files";
        reason = "too_many_upload_parts";
        break;

      default:
        message = "Invalid file upload request";
    }
  }
  // Custom error code our image validation middleware will set
  else if (error.code === "INVALID_IMAGE_TYPE") {
    status = 400;
    message = "Profile picture must be a JPEG, PNG or WebP image";
    reason = "invalid_image_type";
  }
  // Handle files that cannot be read as valid images
  else if (error.code === "INVALID_IMAGE_CONTENT") {
    status = 400;
    message = "The uploaded file is not a valid image";
    reason = "invalid_image_content";
  }
  // Custom error code for malformed multipart requests
  else if (error.code === "INVALID_MULTIPART") {
    status = 400;
    message = "Invalid multipart form data";
    reason = "malformed_multipart";
  }
  // Handle duplicate usernames or emails
  else if (error.code === 11000) {
    status = 409;
    message = "Username or email already exists";
    reason = "duplicate_key";
  }
  // Handle incorrectly formatted JSON
  else if (error.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON request body";
    reason = "malformed_json";
  }
  // Handle request bodies exceeding the JSON parser's size limit
  else if (error.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large";
    reason = "request_too_large";
  }
  // Handle Mongoose schema validation failures
  else if (error.name === "ValidationError") {
    status = 400;
    message = "Invalid data";
    reason = "schema_validation";
  }
  // Handle invalid database IDs
  else if (error.name === "CastError") {
    status = 400;
    message = "Invalid data format";
    reason = "invalid_data_format";
  }

  // Record safe details without passwords, tokens or database credentials
  logger("request_error", {
    method: req.method,
    path: req.baseUrl + req.path,
    status,
    reason,
  });

  return res.status(status).json({
    error: message,
  });
}

module.exports = errorHandler;