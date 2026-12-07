const express = require('express');
const {
  getPlots,
  getPlotById,
  createPlot,
  updatePlot,
  deletePlot,
} = require('../controllers/plotController');
const {
  validatePlotId,
  createPlotRules,
  updatePlotRules,
} = require('../validators/plotValidator');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router
  .route('/')
  .get(getPlots)
  .post(createPlotRules, validateRequest, createPlot);

router
  .route('/:id')
  .get(validatePlotId, validateRequest, getPlotById)
  .put(updatePlotRules, validateRequest, updatePlot)
  .delete(validatePlotId, validateRequest, deletePlot);

module.exports = router;
