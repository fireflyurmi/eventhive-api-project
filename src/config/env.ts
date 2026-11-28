import "dotenv/config";

const requiredVars = ["DATABASE_URL", "JWT_SECRET", "JWT_EXPIRES_IN"];

for (const name of requiredVars) {
  if (!process.env[name]) {
    throw new Error(`Missing environment variable: ${name}`);
  }
}

export const env = {
  databaseUrl: process.env.DATABASE_URL as string,
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN as string,
  port: Number(process.env.PORT) || 5000,
};