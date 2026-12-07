const Plant = require('../models/Plant');
const GardenPlot = require('../models/GardenPlot');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getPlants = asyncHandler(async (req, res) => {
  const { search, category, growthStatus, plot } = req.query;
  const filter = {};

  if (category && category !== 'All') {
    filter.category = category;
  }
  if (growthStatus && growthStatus !== 'All') {
    filter.growthStatus = growthStatus;
  }
  if (plot) {
    filter.plot = plot;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { notes: regex }];
  }

  const plants = await Plant.find(filter)
    .populate('plot', 'plotName plotNumber plantingStatus')
    .sort({ expectedHarvestDate: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: plants.length,
    data: plants,
  });
});

const getPlantById = asyncHandler(async (req, res) => {
  const plant = await Plant.findById(req.params.id)
    .populate('plot', 'plotName plotNumber plantingStatus')
    .lean();

  if (!plant) {
    throw new AppError('Plant record not found', 404);
  }

  res.status(200).json({
    success: true,
    data: plant,
  });
});

const createPlant = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    plot,
    plantingDate,
    expectedHarvestDate,
    wateringFrequency,
    growthStatus,
    notes,
  } = req.body;

  const plotDoc = await GardenPlot.findById(plot);
  if (!plotDoc) {
    throw new AppError('Associated garden plot not found', 404);
  }

  const plant = await Plant.create({
    name,
    category,
    plot: plotDoc._id,
    plantingDate,
    expectedHarvestDate,
    wateringFrequency,
    growthStatus: growthStatus || 'Seedling',
    notes: notes || '',
  });

  const populated = await Plant.findById(plant._id).populate(
    'plot',
    'plotName plotNumber plantingStatus'
  );

  res.status(201).json({
    success: true,
    message: 'Plant record created successfully',
    data: populated,
  });
});

const updatePlant = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    plot,
    plantingDate,
    expectedHarvestDate,
    wateringFrequency,
    growthStatus,
    notes,
  } = req.body;

  const plant = await Plant.findById(req.params.id);
  if (!plant) {
    throw new AppError('Plant record not found', 404);
  }

  const plotDoc = await GardenPlot.findById(plot);
  if (!plotDoc) {
    throw new AppError('Associated garden plot not found', 404);
  }

  plant.name = name;
  plant.category = category;
  plant.plot = plotDoc._id;
  plant.plantingDate = plantingDate;
  plant.expectedHarvestDate = expectedHarvestDate;
  plant.wateringFrequency = wateringFrequency;
  plant.growthStatus = growthStatus || plant.growthStatus;
  plant.notes = notes ?? plant.notes;

  await plant.save();

  const updated = await Plant.findById(plant._id).populate(
    'plot',
    'plotName plotNumber plantingStatus'
  );

  res.status(200).json({
    success: true,
    message: 'Plant record updated successfully',
    data: updated,
  });
});

const deletePlant = asyncHandler(async (req, res) => {
  const plant = await Plant.findById(req.params.id);
  if (!plant) {
    throw new AppError('Plant record not found', 404);
  }

  await plant.deleteOne();

  res.status(200).json({
    success: true,
    message: `Plant record "${plant.name}" deleted successfully`,
  });
});

module.exports = {
  getPlants,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
};
