/* global use, db, console */

use("bankdb");

const now = new Date();

const userValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "name",
      "email",
      "passwordHash",
      "role",
      "status",
      "createdAt",
      "updatedAt",
    ],
    properties: {
      name: { bsonType: "string", minLength: 1, maxLength: 120 },
      email: { bsonType: "string", minLength: 3, maxLength: 254 },
      passwordHash: { bsonType: "string", minLength: 1 },
      role: { bsonType: "string", enum: ["user", "admin", "superAdmin"] },
      status: { bsonType: "string", enum: ["active", "disabled"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
    },
  },
};

const accountValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "accountNumber",
      "ownerId",
      "type",
      "currency",
      "balanceMinor",
      "status",
      "createdAt",
      "updatedAt",
    ],
    properties: {
      accountNumber: { bsonType: "string", pattern: "^[0-9]{12}$" },
      ownerId: { bsonType: "objectId" },
      type: { bsonType: "string", enum: ["checking", "savings", "business"] },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      balanceMinor: {
        bsonType: ["int", "long", "double"],
        minimum: 0,
        maximum: Number.MAX_SAFE_INTEGER,
        multipleOf: 1,
      },
      balanceVersion: {
        bsonType: ["int", "long", "double"],
        minimum: 0,
        multipleOf: 1,
      },
      status: { bsonType: "string", enum: ["active", "frozen", "closed"] },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
    },
  },
};

const paymentHistoryValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "reference",
      "initiatedBy",
      "fromAccountId",
      "toAccountId",
      "type",
      "amountMinor",
      "currency",
      "status",
      "createdAt",
    ],
    properties: {
      reference: { bsonType: "string", minLength: 1 },
      initiatedBy: { bsonType: "objectId" },
      fromAccountId: { bsonType: "objectId" },
      toAccountId: { bsonType: "objectId" },
      type: { bsonType: "string", enum: ["transfer"] },
      amountMinor: {
        bsonType: ["int", "long", "double"],
        minimum: 1,
        multipleOf: 1,
      },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      status: {
        bsonType: "string",
        enum: ["completed", "reversed"],
      },
      description: { bsonType: "string", maxLength: 500 },
      createdAt: { bsonType: "date" },
    },
  },
};

const balanceAdjustmentValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "reference",
      "initiatedBy",
      "accountId",
      "direction",
      "amountMinor",
      "balanceBeforeMinor",
      "balanceAfterMinor",
      "currency",
      "description",
      "createdAt",
      "updatedAt",
    ],
    properties: {
      reference: { bsonType: "string", minLength: 1, maxLength: 110 },
      initiatedBy: { bsonType: "objectId" },
      accountId: { bsonType: "objectId" },
      direction: { bsonType: "string", enum: ["credit", "debit"] },
      amountMinor: {
        bsonType: ["int", "long", "double"],
        minimum: 1,
        maximum: Number.MAX_SAFE_INTEGER,
        multipleOf: 1,
      },
      balanceBeforeMinor: {
        bsonType: ["int", "long", "double"],
        minimum: 0,
        maximum: Number.MAX_SAFE_INTEGER,
        multipleOf: 1,
      },
      balanceAfterMinor: {
        bsonType: ["int", "long", "double"],
        minimum: 0,
        maximum: Number.MAX_SAFE_INTEGER,
        multipleOf: 1,
      },
      currency: { bsonType: "string", pattern: "^[A-Z]{3}$" },
      description: { bsonType: "string", minLength: 1, maxLength: 500 },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
    },
  },
};

function createOrUpdateCollection(name, validator) {
  if (db.getCollectionInfos({ name }).length > 0) {
    db.runCommand({
      collMod: name,
      validator,
      validationLevel: "strict",
      validationAction: "error",
    });
  } else {
    db.createCollection(name, {
      validator,
      validationLevel: "strict",
      validationAction: "error",
    });
  }
}

createOrUpdateCollection("users", userValidator);
createOrUpdateCollection("accounts", accountValidator);
createOrUpdateCollection("paymentHistory", paymentHistoryValidator);
createOrUpdateCollection("balanceAdjustments", balanceAdjustmentValidator);

db.users.createIndex({ email: 1 }, { unique: true });
db.accounts.createIndex({ accountNumber: 1 }, { unique: true });
db.accounts.createIndex({ ownerId: 1, createdAt: -1 });
db.paymentHistory.createIndex({ reference: 1 }, { unique: true });
db.paymentHistory.createIndex({ fromAccountId: 1, createdAt: -1 });
db.paymentHistory.createIndex({ toAccountId: 1, createdAt: -1 });
db.paymentHistory.createIndex({ initiatedBy: 1, createdAt: -1 });
db.balanceAdjustments.createIndex({ reference: 1 }, { unique: true });
db.balanceAdjustments.createIndex({ accountId: 1, createdAt: -1 });
db.balanceAdjustments.createIndex({ initiatedBy: 1, createdAt: -1 });

const sampleUsers = [
  {
    name: "Sample Super Admin",
    email: "superadmin@example.test",
    passwordHash: "!disabled-playground-fixture!",
    role: "superAdmin",
    status: "disabled",
    createdAt: now,
    updatedAt: now,
  },
  {
    name: "Sample Bank Admin",
    email: "admin@example.test",
    passwordHash: "!disabled-playground-fixture!",
    role: "admin",
    status: "disabled",
    createdAt: now,
    updatedAt: now,
  },
  {
    name: "Sample Customer",
    email: "customer@example.test",
    passwordHash: "!disabled-playground-fixture!",
    role: "user",
    status: "disabled",
    createdAt: now,
    updatedAt: now,
  },
];

sampleUsers.forEach((user) => {
  db.users.updateOne(
    { email: user.email },
    { $setOnInsert: user },
    { upsert: true },
  );
});

const customer = db.users.findOne({ email: "customer@example.test" });
const sampleAccounts = [
  {
    accountNumber: "700000000001",
    ownerId: customer._id,
    type: "checking",
    currency: "USD",
    balanceMinor: 0,
    status: "active",
    createdAt: now,
    updatedAt: now,
  },
  {
    accountNumber: "700000000002",
    ownerId: customer._id,
    type: "savings",
    currency: "USD",
    balanceMinor: 0,
    status: "active",
    createdAt: now,
    updatedAt: now,
  },
];

sampleAccounts.forEach((account) => {
  db.accounts.updateOne(
    { accountNumber: account.accountNumber },
    { $setOnInsert: account },
    { upsert: true },
  );
});

console.log(`Initialized bank collections in ${db.getName()}.`);
console.log("Account owner relation: accounts.ownerId -> users._id");
console.log(
  "Payment history is empty until a payment workflow writes records; references use users._id and accounts._id.",
);
console.log("Balance credits and debits are stored in the balanceAdjustments collection.");
console.log("Users (password hashes hidden):");
db.users.find({}, { passwordHash: 0 }).sort({ role: 1, email: 1 });
console.log("Customer accounts:");
db.accounts.find({ ownerId: customer._id }).sort({ accountNumber: 1 });
