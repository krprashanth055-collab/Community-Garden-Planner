const GardenPlot = require('../models/GardenPlot');
const Volunteer = require('../models/Volunteer');
const Plant = require('../models/Plant');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getPlots = asyncHandler(async (req, res) => {
  const { search, status, soilType } = req.query;
  const filter = {};

  if (status && status !== 'All') {
    filter.plantingStatus = status;
  }
  if (soilType && soilType !== 'All') {
    filter.soilType = soilType;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ plotName: regex }, { plotNumber: regex }, { description: regex }];
  }

  const [plots, activeTasks, plants] = await Promise.all([
    GardenPlot.find(filter)
      .populate('assignedVolunteer', 'name email phone availability')
      .sort({ plotNumber: 1 })
      .lean(),
    Task.find({ status: { $ne: 'Completed' } })
      .populate('assignedVolunteer', 'name')
      .lean(),
    Plant.find({ growthStatus: { $ne: 'Harvested' } }).lean(),
  ]);

  const enrichedPlots = plots.map((plot) => {
    const plotIdStr = String(plot._id);
    const plotTasks = activeTasks.filter((t) => String(t.plot) === plotIdStr);
    const plotPlants = plants.filter((p) => String(p.plot) === plotIdStr);

    // Detect conflicting active volunteer assignments on the same plot
    const taskVolunteerIds = new Set(
      plotTasks
        .filter((t) => t.assignedVolunteer)
        .map((t) => String(t.assignedVolunteer._id))
    );
    const assignedVolId = plot.assignedVolunteer ? String(plot.assignedVolunteer._id) : null;
    const hasDifferentTaskVolunteer =
      assignedVolId && [...taskVolunteerIds].some((vid) => vid !== assignedVolId);
    const hasMultipleTaskVolunteers = taskVolunteerIds.size > 1;

    return {
      ...plot,
      activeTaskCount: plotTasks.length,
      activePlantCount: plotPlants.length,
      hasConflict: Boolean(hasDifferentTaskVolunteer || hasMultipleTaskVolunteers),
    };
  });

  res.status(200).json({
    success: true,
    count: enrichedPlots.length,
    data: enrichedPlots,
  });
});

const getPlotById = asyncHandler(async (req, res) => {
  const plot = await GardenPlot.findById(req.params.id)
    .populate('assignedVolunteer', 'name email phone availability')
    .lean();

  if (!plot) {
    throw new AppError('Garden plot not found', 404);
  }

  const [plants, tasks] = await Promise.all([
    Plant.find({ plot: plot._id }).sort({ plantingDate: -1 }).lean(),
    Task.find({ plot: plot._id })
      .populate('assignedVolunteer', 'name email')
      .sort({ dueDate: 1 })
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: { ...plot, plants, tasks },
  });
});

const createPlot = asyncHandler(async (req, res) => {
  const {
    plotName,
    plotNumber,
    plotSize,
    soilType,
    assignedVolunteer,
    plantingStatus,
    description,
  } = req.body;

  const normalizedNumber = plotNumber.trim().toUpperCase();
  const existing = await GardenPlot.findOne({ plotNumber: normalizedNumber });
  if (existing) {
    throw new AppError(`Plot number "${normalizedNumber}" already exists. Plot numbers must be unique.`, 409);
  }

  let volunteerId = null;
  if (assignedVolunteer) {
    const volunteer = await Volunteer.findById(assignedVolunteer);
    if (!volunteer) {
      throw new AppError('Assigned volunteer not found', 404);
    }
    volunteerId = volunteer._id;
  }

  const plot = await GardenPlot.create({
    plotName,
    plotNumber: normalizedNumber,
    plotSize,
    soilType,
    assignedVolunteer: volunteerId,
    plantingStatus: plantingStatus || (volunteerId ? 'In Use' : 'Available'),
    description,
  });

  const populated = await GardenPlot.findById(plot._id)
    .populate('assignedVolunteer', 'name email phone availability');

  res.status(201).json({
    success: true,
    message: 'Garden plot created successfully',
    data: populated,
  });
});

const updatePlot = asyncHandler(async (req, res) => {
  const {
    plotName,
    plotNumber,
    plotSize,
    soilType,
    assignedVolunteer,
    plantingStatus,
    description,
    forceReassign,
  } = req.body;

  const plot = await GardenPlot.findById(req.params.id).populate('assignedVolunteer', 'name email');
  if (!plot) {
    throw new AppError('Garden plot not found', 404);
  }

  const normalizedNumber = plotNumber.trim().toUpperCase();
  const duplicate = await GardenPlot.findOne({
    plotNumber: normalizedNumber,
    _id: { $ne: plot._id },
  });
  if (duplicate) {
    throw new AppError(`Plot number "${normalizedNumber}" is already used by another plot.`, 409);
  }

  let volunteerId = null;
  if (assignedVolunteer) {
    const volunteer = await Volunteer.findById(assignedVolunteer);
    if (!volunteer) {
      throw new AppError('Assigned volunteer not found', 404);
    }
    volunteerId = volunteer._id;
  }

  // Conflict detection: plot already assigned to a different volunteer
  if (
    plot.assignedVolunteer &&
    volunteerId &&
    String(plot.assignedVolunteer._id) !== String(volunteerId) &&
    forceReassign !== true
  ) {
    throw new AppError(
      `Plot ${plot.plotNumber} is already assigned to ${plot.assignedVolunteer.name}. Confirm reassignment to override.`,
      409,
      {
        conflict: true,
        existingVolunteer: {
          _id: plot.assignedVolunteer._id,
          name: plot.assignedVolunteer.name,
        },
      }
    );
  }

  plot.plotName = plotName;
  plot.plotNumber = normalizedNumber;
  plot.plotSize = plotSize;
  plot.soilType = soilType;
  plot.assignedVolunteer = volunteerId;
  plot.plantingStatus = plantingStatus || plot.plantingStatus;
  plot.description = description ?? plot.description;

  await plot.save();

  const updated = await GardenPlot.findById(plot._id)
    .populate('assignedVolunteer', 'name email phone availability');

  res.status(200).json({
    success: true,
    message: 'Garden plot updated successfully',
    data: updated,
  });
});

const deletePlot = asyncHandler(async (req, res) => {
  const plot = await GardenPlot.findById(req.params.id);
  if (!plot) {
    throw new AppError('Garden plot not found', 404);
  }

  const [deletedTasks, deletedPlants] = await Promise.all([
    Task.deleteMany({ plot: plot._id }),
    Plant.deleteMany({ plot: plot._id }),
  ]);

  await plot.deleteOne();

  res.status(200).json({
    success: true,
    message: `Garden plot "${plot.plotName}" deleted (removed ${deletedTasks.deletedCount} task(s) and ${deletedPlants.deletedCount} plant record(s)).`,
  });
});

module.exports = {
  getPlots,
  getPlotById,
  createPlot,
  updatePlot,
  deletePlot,
};
