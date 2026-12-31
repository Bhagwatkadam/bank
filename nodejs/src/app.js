const express = require("express");
const cors = require("cors");
const accountRoutes = require("./routes/accountRoutes");
const authRoutes = require("./routes/authRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const userRoutes = require("./routes/userRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      const localDevelopmentOrigin = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;
      const allowed =
        !origin ||
        origin === process.env.WEB_ORIGIN ||
        (process.env.NODE_ENV !== "production" && localDevelopmentOrigin.test(origin));
      callback(null, allowed);
    },
  }),
);
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/payments", paymentRoutes);
app.use(errorHandler);

module.exports = app;
