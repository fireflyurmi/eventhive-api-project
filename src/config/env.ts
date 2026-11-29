import "dotenv/config";
import type { SignOptions } from "jsonwebtoken";

const requiredVars = ["DATABASE_URL", "JWT_SECRET", "JWT_EXPIRES_IN"];

for (const key of requiredVars) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

export const env = {
  databaseUrl: process.env.DATABASE_URL as string,
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  port: Number(process.env.PORT) || 5000,
};