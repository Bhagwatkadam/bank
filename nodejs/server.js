require("dotenv").config();

const { randomBytes } = require("node:crypto");
const app = require("./src/app");
const connectDatabase = require("./src/config/database");

const port = Number(process.env.PORT) || 4000;

async function startServer() {
  if (!process.env.MONGODB_URI) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("MONGODB_URI must be set in the production environment");
    }

    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
    console.warn(
      "MONGODB_URI is unset; using local MongoDB at 127.0.0.1:27017 for development.",
    );
  }

  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be set in the production environment");
    }

    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    console.warn(
      "JWT_SECRET is unset; using a temporary development secret. Tokens will expire when the server restarts.",
    );
  }

  await connectDatabase();

  const server = app.listen(port, () => {
    console.log(`Bank API listening on port ${port}`);
  });

  async function shutdown() {
    server.close(async () => {
      const mongoose = require("mongoose");
      await mongoose.disconnect();
      process.exit(0);
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("Failed to start bank API:", error.message);
  process.exitCode = 1;
});
