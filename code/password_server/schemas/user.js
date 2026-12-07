// The information we store about each user

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    registeredAt: { type: Date, default: Date.now }
});

// The example servers keep their users in the exampleusers collection
module.exports = mongoose.model("User", userSchema, "exampleusers");
