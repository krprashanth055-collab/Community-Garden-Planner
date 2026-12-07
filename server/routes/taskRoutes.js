const express = require('express');
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const {
  validateTaskId,
  createTaskRules,
  updateTaskRules,
  updateTaskStatusRules,
} = require('../validators/taskValidator');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router
  .route('/')
  .get(getTasks)
  .post(createTaskRules, validateRequest, createTask);

router
  .route('/:id')
  .get(validateTaskId, validateRequest, getTaskById)
  .put(updateTaskRules, validateRequest, updateTask)
  .delete(validateTaskId, validateRequest, deleteTask);

router.patch('/:id/status', updateTaskStatusRules, validateRequest, updateTaskStatus);

module.exports = router;
