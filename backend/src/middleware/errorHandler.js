const logger = require('../utils/logger');

/**
 * Custom error class for application errors
 */
class AppError extends Error {
  constructor(message, statusCode, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Database error handler
 */
const handleDatabaseError = (error) => {
  // PostgreSQL error codes
  switch (error.code) {
    case '23505': // unique_violation
      return new AppError('Resource already exists', 409, 'DUPLICATE_ENTRY');
    case '23503': // foreign_key_violation
      return new AppError('Referenced resource does not exist', 400, 'INVALID_REFERENCE');
    case '23502': // not_null_violation
      return new AppError('Required field is missing', 400, 'MISSING_REQUIRED_FIELD');
    case '22001': // string_data_right_truncation
      return new AppError('Data too long for field', 400, 'DATA_TOO_LONG');
    case '08006': // connection_failure
    case '08001': // connection_unable_to_connect
    case '08004': // connection_rejected
      return new AppError('Database connection error', 503, 'DATABASE_CONNECTION_ERROR');
    default:
      return new AppError('Database operation failed', 500, 'DATABASE_ERROR');
  }
};

/**
 * JWT error handler
 */
const handleJWTError = (error) => {
  if (error.name === 'TokenExpiredError') {
    return new AppError('Token expired', 401, 'TOKEN_EXPIRED');
  }
  if (error.name === 'JsonWebTokenError') {
    return new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }
  return new AppError('Authentication failed', 401, 'AUTH_FAILED');
};

/**
 * Validation error handler
 */
const handleValidationError = (error) => {
  // Handle express-validator errors
  if (error.array && typeof error.array === 'function') {
    const errors = error.array();
    const message = errors.map(err => `${err.path}: ${err.msg}`).join(', ');
    return new AppError(`Validation failed: ${message}`, 400, 'VALIDATION_ERROR');
  }
  
  return new AppError('Validation failed', 400, 'VALIDATION_ERROR');
};

/**
 * Send error response in development
 */
const sendErrorDev = (error, res) => {
  res.status(error.statusCode || 500).json({
    error: {
      status: 'error',
      statusCode: error.statusCode || 500,
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    },
  });
};

/**
 * Send error response in production
 */
const sendErrorProd = (error, res) => {
  // Operational, trusted error: send message to client
  if (error.isOperational) {
    res.status(error.statusCode).json({
      error: {
        status: 'error',
        statusCode: error.statusCode,
        code: error.code,
        message: error.message,
        timestamp: new Date().toISOString(),
      },
    });
  } else {
    // Programming or other unknown error: don't leak error details
    logger.error('Unexpected error:', error);
    
    res.status(500).json({
      error: {
        status: 'error',
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong',
        timestamp: new Date().toISOString(),
      },
    });
  }
};

/**
 * Global error handling middleware
 */
const errorHandler = (error, req, res, next) => {
  let err = { ...error };
  err.message = error.message;

  // Log error
  logger.error(`Error ${error.message}`, {
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    stack: error.stack,
  });

  // Handle specific error types
  if (error.code && error.code.startsWith('23')) {
    // PostgreSQL errors
    err = handleDatabaseError(error);
  } else if (error.name && error.name.includes('JWT')) {
    // JWT errors
    err = handleJWTError(error);
  } else if (error.array) {
    // Validation errors
    err = handleValidationError(error);
  } else if (error.name === 'CastError') {
    // Invalid ID format
    err = new AppError('Invalid ID format', 400, 'INVALID_ID');
  } else if (error.name === 'ValidationError') {
    // Mongoose validation errors (if using Mongoose)
    const message = Object.values(error.errors).map(val => val.message).join(', ');
    err = new AppError(`Validation Error: ${message}`, 400, 'VALIDATION_ERROR');
  }

  // Set default values if not set
  err.statusCode = err.statusCode || 500;
  err.code = err.code || 'INTERNAL_SERVER_ERROR';

  // Send appropriate response based on environment
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else {
    sendErrorProd(err, res);
  }
};

/**
 * Handle async errors in routes
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 error handler
 */
const notFound = (req, res, next) => {
  const error = new AppError(`Not found - ${req.originalUrl}`, 404, 'NOT_FOUND');
  next(error);
};

module.exports = {
  AppError,
  errorHandler,
  asyncHandler,
  notFound,
};
