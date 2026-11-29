import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";

const SALT_ROUNDS = 10;

interface SignupInput {
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
}

interface LoginInput {
  email: string;
  password: string;
}

export async function registerUser(input: SignupInput) {
  const existing = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [input.email]
  );

  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name, input.email, hashedPassword, input.role]
  );

  return result.rows[0];
}

export async function loginUser(input: LoginInput) {
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE LOWER(email) = LOWER($1)",
    [input.email]
  );

  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const matched = await bcrypt.compare(input.password, user.password);
  if (!matched) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}