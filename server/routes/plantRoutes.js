const express = require('express');
const {
  getPlants,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
} = require('../controllers/plantController');
const {
  validatePlantId,
  createPlantRules,
  updatePlantRules,
} = require('../validators/plantValidator');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router
  .route('/')
  .get(getPlants)
  .post(createPlantRules, validateRequest, createPlant);

router
  .route('/:id')
  .get(validatePlantId, validateRequest, getPlantById)
  .put(updatePlantRules, validateRequest, updatePlant)
  .delete(validatePlantId, validateRequest, deletePlant);

module.exports = router;
