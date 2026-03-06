import mongoose from "mongoose";
import seedSuperAdmin from "./seedAdmin.js";

export default async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await seedSuperAdmin();
    console.log("MongoDB is connected...");
  } catch (error) {
    console.error("MongoDB Atlas connection is failed");
    console.log(error);
    process.exit(1);
  }
}
