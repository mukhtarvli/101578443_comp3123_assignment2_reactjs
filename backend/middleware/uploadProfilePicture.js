const multer = require("multer");
const sharp = require("sharp");

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_FORMATS = ["jpeg", "png", "webp"];

// Create errors recognized by our centralized error handler
function uploadError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

// Keep the upload in memory until validation is complete
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 7,
    parts: 8,
    fieldSize: 4096,
  },

  // Initial check; actual image contents are checked with Sharp below
  fileFilter(req, file, callback) {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return callback(uploadError("INVALID_IMAGE_TYPE"));
    }

    callback(null, true);
  },
}).single("profile_picture");

// Parse the multipart form and handle malformed upload requests
function uploadProfilePicture(req, res, next) {
  upload(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (
      error instanceof multer.MulterError ||
      error.code === "INVALID_IMAGE_TYPE"
    ) {
      return next(error);
    }

    // Recognize multipart parser errors without exposing raw messages
    const malformedMessages = [
      "Multipart: Boundary not found",
      "Unexpected end of form",
      "Unexpected end of file",
      "Malformed part header",
    ];

    if (malformedMessages.includes(error.message)) {
      return next(uploadError("INVALID_MULTIPART"));
    }

    return next(error);
  });
}

// Validate image contents and prepare a clean WebP image
async function processProfilePicture(req, res, next) {
  // A profile picture is optional
  if (!req.file) {
    return next();
  }

  try {
    const options = {
      limitInputPixels: 25_000_000,
      failOn: "warning",
    };

    const metadata = await sharp(req.file.buffer, options).metadata();

    // Reject unsupported formats even if the reported MIME type was allowed
    if (!ALLOWED_FORMATS.includes(metadata.format)) {
      return next(uploadError("INVALID_IMAGE_TYPE"));
    }

    // Decode and re-encode the image instead of saving original file bytes
    req.profilePictureBuffer = await sharp(req.file.buffer, options)
      .rotate()
      .resize({
        width: 800,
        height: 800,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toBuffer();

    // Release the original uploaded buffer
    delete req.file.buffer;
  } catch (error) {
    return next(uploadError("INVALID_IMAGE_CONTENT"));
  }

  return next();
}

module.exports = {
  uploadProfilePicture,
  processProfilePicture,
};