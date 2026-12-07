const { body, param } = require('express-validator');

const SOIL_TYPES = ['Loamy', 'Clay', 'Sandy', 'Silty', 'Peaty', 'Chalky', 'Raised Bed Mix'];
const PLANTING_STATUSES = ['Available', 'In Use', 'Fallow', 'Maintenance'];

const validatePlotId = [
  param('id').isMongoId().withMessage('Invalid garden plot ID'),
];

const createPlotRules = [
  body('plotName')
    .trim()
    .notEmpty()
    .withMessage('Plot name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Plot name must be between 2 and 100 characters'),
  body('plotNumber')
    .trim()
    .notEmpty()
    .withMessage('Plot number is required')
    .isLength({ min: 1, max: 20 })
    .withMessage('Plot number must be between 1 and 20 characters'),
  body('plotSize')
    .trim()
    .notEmpty()
    .withMessage('Plot size is required')
    .isLength({ max: 50 })
    .withMessage('Plot size cannot exceed 50 characters'),
  body('soilType')
    .notEmpty()
    .withMessage('Soil type is required')
    .isIn(SOIL_TYPES)
    .withMessage(`Soil type must be one of: ${SOIL_TYPES.join(', ')}`),
  body('assignedVolunteer')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Assigned volunteer must be a valid ID'),
  body('plantingStatus')
    .optional()
    .isIn(PLANTING_STATUSES)
    .withMessage(`Planting status must be one of: ${PLANTING_STATUSES.join(', ')}`),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
];

const updatePlotRules = [
  ...validatePlotId,
  ...createPlotRules,
];

module.exports = {
  validatePlotId,
  createPlotRules,
  updatePlotRules,
};
