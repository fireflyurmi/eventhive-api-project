export interface ValidationIssue {
  field: string;
  message: string;
}

export class AppError extends Error {
  public statusCode: number;
  public errors?: ValidationIssue[];

  constructor(statusCode: number, message: string, errors?: ValidationIssue[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}