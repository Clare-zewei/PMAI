import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { validationErrorResponse } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

type ValidationTarget = 'body' | 'query' | 'params';

export const validate = (schema: Joi.Schema, target: ValidationTarget = 'body') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const data = req[target];

    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      logger.warn('Validation error', {
        target,
        errors: details,
        originalData: data
      });

      validationErrorResponse(res, details);
      return;
    }

    // Replace the original data with validated and sanitized data
    req[target] = value;
    next();
  };
};

export const validateUuid = (paramName: string) => {
  const uuidSchema = Joi.object({
    [paramName]: Joi.string().uuid().required()
  });

  return validate(uuidSchema, 'params');
};

export const validateRequest = (schema: Joi.Schema) => {
  return validate(schema, 'body');
};