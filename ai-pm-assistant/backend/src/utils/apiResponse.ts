import { Response } from 'express';
import { ApiResponse, ApiError } from '../types/index.js';

export const successResponse = <T>(
  res: Response,
  data: T,
  message = 'Operation successful',
  statusCode = 200
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString()
  };
  return res.status(statusCode).json(response);
};

export const errorResponse = (
  res: Response,
  code: string,
  message: string,
  details?: unknown,
  statusCode = 500
): Response => {
  const response: ApiError = {
    success: false,
    error: {
      code,
      message,
      details
    },
    timestamp: new Date().toISOString()
  };
  return res.status(statusCode).json(response);
};

export const validationErrorResponse = (
  res: Response,
  details: unknown
): Response => {
  return errorResponse(
    res,
    'VALIDATION_ERROR',
    'Invalid input data',
    details,
    400
  );
};

export const notFoundResponse = (
  res: Response,
  resource: string
): Response => {
  return errorResponse(
    res,
    'NOT_FOUND',
    `${resource} not found`,
    undefined,
    404
  );
};

export const unauthorizedResponse = (
  res: Response,
  message = 'Unauthorized access'
): Response => {
  return errorResponse(
    res,
    'UNAUTHORIZED',
    message,
    undefined,
    401
  );
};

export const conflictResponse = (
  res: Response,
  message: string
): Response => {
  return errorResponse(
    res,
    'CONFLICT',
    message,
    undefined,
    409
  );
};