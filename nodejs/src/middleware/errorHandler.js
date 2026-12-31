function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.code === 11000) {
    return res.status(409).json({ error: "A record with that value already exists" });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: error.message });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }

  const statusCode = error.statusCode || 500;
  if (statusCode === 500) {
    console.error("Unhandled API error:", error);
  }
  const message = statusCode === 500 ? "Internal server error" : error.message;
  res.status(statusCode).json({ error: message });
}

module.exports = errorHandler;
