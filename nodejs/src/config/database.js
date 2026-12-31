const mongoose = require("mongoose");

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI must be set in the environment");
  }

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "bankdb",
  });
  console.log(`Connected to MongoDB database "${mongoose.connection.name}"`);
}

module.exports = connectDatabase;
