const mongoose = require('mongoose');

const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  // Handle invalid MongoDB ObjectId
  if (err instanceof mongoose.Error.CastError || err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'ID'} format: ${err.value}`;
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const validationErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = validationErrors.map((e) => e.message).join(', ');
    errors = validationErrors;
  }

  // Handle MongoDB duplicate key errors (code 11000)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    const duplicateValue = err.keyValue ? err.keyValue[duplicateField] : '';
    message = `Duplicate value for ${duplicateField}${duplicateValue ? `: "${duplicateValue}"` : ''}. It must be unique.`;
  }

  const payload = {
    success: false,
    message,
  };

  if (errors) {
    payload.errors = errors;
  }
  if (err.conflict) {
    payload.conflict = true;
    if (err.existingVolunteer) {
      payload.existingVolunteer = err.existingVolunteer;
    }
  }
  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};

module.exports = { notFound, errorHandler };
