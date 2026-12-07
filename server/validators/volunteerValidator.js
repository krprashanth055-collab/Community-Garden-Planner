const { body, param } = require('express-validator');

const AVAILABILITY_OPTIONS = ['Weekdays', 'Weekends', 'Mornings', 'Afternoons', 'Flexible', 'Unavailable'];

const validateVolunteerId = [
  param('id').isMongoId().withMessage('Invalid volunteer ID'),
];

const createVolunteerRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Volunteer name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .isLength({ min: 7, max: 25 })
    .withMessage('Phone number must be between 7 and 25 characters'),
  body('skills')
    .optional()
    .isArray()
    .withMessage('Skills must be an array of strings'),
  body('availability')
    .optional()
    .isIn(AVAILABILITY_OPTIONS)
    .withMessage(`Availability must be one of: ${AVAILABILITY_OPTIONS.join(', ')}`),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

const updateVolunteerRules = [
  ...validateVolunteerId,
  ...createVolunteerRules,
];

module.exports = {
  validateVolunteerId,
  createVolunteerRules,
  updateVolunteerRules,
};
