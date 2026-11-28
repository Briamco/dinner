import mongoose from "mongoose";
import { currentDbConfig, dbEnvironments, env } from "./env.js";

mongoose.set("strictQuery", true);

export async function connectDatabase(uri = currentDbConfig.uri) {
  if (!uri) {
    throw new Error(`No MongoDB URI configured for environment ${env}.`);
  }
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export { currentDbConfig, dbEnvironments, env, mongoose };
export default mongoose;
