import type { NextFunction, Request, Response } from "express";
import { validateLoginInput, validateSignupInput } from "../../utils/validation.js";
import { loginUser, registerUser } from "./auth.service.js";

export async function signupController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const payload = validateSignupInput(req.body);
    const user = await registerUser(payload);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    return next(error);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const payload = validateLoginInput(req.body);
    const data = await loginUser(payload);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data,
    });
  } catch (error) {
    return next(error);
  }
}