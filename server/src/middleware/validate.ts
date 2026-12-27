import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodSchema } from 'zod';

export const validateRequest = (schema: ZodSchema<any>) => (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    schema.parse(req.body);
    next();
  } catch (e) {
    if (e instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: e.errors.map(err => ({ path: err.path.join('.'), message: err.message })),
        },
      });
    }
    next(e);
  }
};

export const validateQuery = (schema: ZodSchema<any>) => (
  req: Request,
  reqQuery: Request['query'],
  res: Response,
  next: NextFunction
) => {
  try {
    schema.parse(reqQuery);
    next();
  } catch (e) {
    if (e instanceof ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          details: e.errors.map(err => ({ path: err.path.join('.'), message: err.message })),
        },
      });
    }
    next(e);
  }
};