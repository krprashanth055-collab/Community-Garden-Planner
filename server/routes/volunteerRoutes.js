const express = require('express');
const {
  getVolunteers,
  getVolunteerById,
  createVolunteer,
  updateVolunteer,
  deleteVolunteer,
} = require('../controllers/volunteerController');
const {
  validateVolunteerId,
  createVolunteerRules,
  updateVolunteerRules,
} = require('../validators/volunteerValidator');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router
  .route('/')
  .get(getVolunteers)
  .post(createVolunteerRules, validateRequest, createVolunteer);

router
  .route('/:id')
  .get(validateVolunteerId, validateRequest, getVolunteerById)
  .put(updateVolunteerRules, validateRequest, updateVolunteer)
  .delete(validateVolunteerId, validateRequest, deleteVolunteer);

module.exports = router;
