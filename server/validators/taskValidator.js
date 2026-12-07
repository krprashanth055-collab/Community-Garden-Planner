const { body, param } = require('express-validator');

const CATEGORIES = ['Watering', 'Planting', 'Fertilizing', 'Weeding', 'Harvesting', 'Maintenance'];
const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];

const validateTaskId = [
  param('id').isMongoId().withMessage('Invalid task ID'),
];

const createTaskRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Task title must be between 2 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Task category is required')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('assignedVolunteer')
    .notEmpty()
    .withMessage('Assigned volunteer is required')
    .isMongoId()
    .withMessage('Assigned volunteer must be a valid ID'),
  body('plot')
    .notEmpty()
    .withMessage('Associated garden plot is required')
    .isMongoId()
    .withMessage('Associated garden plot must be a valid ID'),
  body('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid date')
    .custom((value, { req }) => {
      if (req.body.startDate && new Date(value) < new Date(req.body.startDate)) {
        throw new Error('Due date must be on or after the start date');
      }
      return true;
    }),
  body('priority')
    .optional()
    .isIn(PRIORITIES)
    .withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
];

const updateTaskRules = [
  ...validateTaskId,
  ...createTaskRules,
];

const updateTaskStatusRules = [
  ...validateTaskId,
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
];

module.exports = {
  validateTaskId,
  createTaskRules,
  updateTaskRules,
  updateTaskStatusRules,
};
