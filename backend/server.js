// Load local environment variables
require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");
const requestLogger = require("./middleware/requestLogger");

const {
  UPLOAD_DIRECTORY,
} = require("./utils/profilePictureStorage");

const app = express();
const PORT = process.env.PORT || 8081;
const CORS_ORIGIN = process.env.CORS_ORIGIN;

// Require an explicit frontend origin
if (!CORS_ORIGIN || CORS_ORIGIN === "*") {
  throw new Error("CORS_ORIGIN must specify your frontend origin");
}

// Add HTTP security headers
app.use(helmet());

// Log requests, including preflight and JSON parsing failures
app.use(requestLogger);

// Allow the configured frontend to read API responses
app.use(
  cors({
    origin: CORS_ORIGIN,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["Retry-After", "RateLimit", "RateLimit-Policy"],
  })
);

// Parse JSON before processing routes
app.use(express.json());

// Serve stored profile pictures
// Allow images to be displayed by the frontend on another origin
app.use(
  "/uploads",
  helmet.crossOriginResourcePolicy({ policy: "cross-origin" }),
  express.static(UPLOAD_DIRECTORY, {
    dotfiles: "ignore",
    index: false,
    redirect: false,
  })
);

// Health check: confirms the API is running
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Employee API is running",
  });
});

// Ensure database connectivity before processing API requests
app.use("/api/v1", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    logger("database_connection_failed");
    next(error);
  }
});

// Register user and employee routes
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/emp", employeeRoutes);

// Return JSON for unknown routes and missing images
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
  });
});

// Centralized error handling must follow the routes
app.use(errorHandler);

// Start the server locally or inside Docker
async function startServer() {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      logger("server_started", { port: PORT });
    });

    server.on("error", (error) => {
      logger("server_start_failed", {
        code: error.code || "UNKNOWN",
      });

      if (error.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use. Stop the other server first.`
        );
      } else {
        console.error("Server failed to start.");
      }

      process.exitCode = 1;
    });
  } catch (error) {
    logger("database_connection_failed");
    console.error(
      "Database connection failed. Check your environment and database access settings."
    );
    process.exitCode = 1;
  }
}

// Start when executed directly; export the app for other uses
if (require.main === module && process.env.VERCEL !== "1") {
  startServer();
}

module.exports = app;