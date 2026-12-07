const { body, param } = require('express-validator');

const PLANT_CATEGORIES = ['Vegetable', 'Fruit', 'Herb', 'Flower', 'Shrub', 'Cover Crop'];
const WATERING_FREQUENCIES = ['Daily', 'Every 2 Days', 'Twice Weekly', 'Weekly', 'Bi-weekly', 'As Needed'];
const GROWTH_STATUSES = ['Seedling', 'Growing', 'Flowering', 'Fruiting', 'Ready to Harvest', 'Harvested'];

const validatePlantId = [
  param('id').isMongoId().withMessage('Invalid plant ID'),
];

const createPlantRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Plant name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Plant name must be between 2 and 100 characters'),
  body('category')
    .notEmpty()
    .withMessage('Plant category is required')
    .isIn(PLANT_CATEGORIES)
    .withMessage(`Plant category must be one of: ${PLANT_CATEGORIES.join(', ')}`),
  body('plot')
    .notEmpty()
    .withMessage('Associated garden plot is required')
    .isMongoId()
    .withMessage('Associated garden plot must be a valid ID'),
  body('plantingDate')
    .notEmpty()
    .withMessage('Planting date is required')
    .isISO8601()
    .withMessage('Planting date must be a valid date'),
  body('expectedHarvestDate')
    .notEmpty()
    .withMessage('Expected harvest date is required')
    .isISO8601()
    .withMessage('Expected harvest date must be a valid date')
    .custom((value, { req }) => {
      if (req.body.plantingDate && new Date(value) < new Date(req.body.plantingDate)) {
        throw new Error('Expected harvest date must be on or after the planting date');
      }
      return true;
    }),
  body('wateringFrequency')
    .notEmpty()
    .withMessage('Watering frequency is required')
    .isIn(WATERING_FREQUENCIES)
    .withMessage(`Watering frequency must be one of: ${WATERING_FREQUENCIES.join(', ')}`),
  body('growthStatus')
    .optional()
    .isIn(GROWTH_STATUSES)
    .withMessage(`Growth status must be one of: ${GROWTH_STATUSES.join(', ')}`),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

const updatePlantRules = [
  ...validatePlantId,
  ...createPlantRules,
];

module.exports = {
  validatePlantId,
  createPlantRules,
  updatePlantRules,
};
