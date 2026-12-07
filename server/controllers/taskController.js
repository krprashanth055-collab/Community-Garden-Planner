const Task = require('../models/Task');
const GardenPlot = require('../models/GardenPlot');
const Volunteer = require('../models/Volunteer');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const enrichTask = (task) => {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  return {
    ...task,
    isOverdue: task.status !== 'Completed' && new Date(task.dueDate) < todayStart,
  };
};

const checkPlotConflict = async ({ plotDoc, volunteerId, excludeTaskId = null }) => {
  if (
    plotDoc.assignedVolunteer &&
    String(plotDoc.assignedVolunteer._id || plotDoc.assignedVolunteer) !== String(volunteerId)
  ) {
    const ownerName = plotDoc.assignedVolunteer.name || 'another volunteer';
    return {
      message: `Plot ${plotDoc.plotNumber} (${plotDoc.plotName}) is already assigned to ${ownerName}. Confirm to assign this task anyway.`,
      existingVolunteer: {
        _id: plotDoc.assignedVolunteer._id || plotDoc.assignedVolunteer,
        name: ownerName,
      },
    };
  }

  const activeQuery = {
    plot: plotDoc._id,
    status: { $ne: 'Completed' },
    assignedVolunteer: { $ne: volunteerId },
  };
  if (excludeTaskId) {
    activeQuery._id = { $ne: excludeTaskId };
  }

  const conflictingTask = await Task.findOne(activeQuery).populate('assignedVolunteer', 'name');
  if (conflictingTask && conflictingTask.assignedVolunteer) {
    return {
      message: `Plot ${plotDoc.plotNumber} already has an active task assigned to ${conflictingTask.assignedVolunteer.name}. Confirm to assign this task anyway.`,
      existingVolunteer: {
        _id: conflictingTask.assignedVolunteer._id,
        name: conflictingTask.assignedVolunteer.name,
      },
    };
  }

  return null;
};

const getTasks = asyncHandler(async (req, res) => {
  const { status, priority, category, search, overdue, plot, volunteer } = req.query;
  const filter = {};

  if (status && status !== 'All') {
    filter.status = status;
  }
  if (priority && priority !== 'All') {
    filter.priority = priority;
  }
  if (category && category !== 'All') {
    filter.category = category;
  }
  if (plot) {
    filter.plot = plot;
  }
  if (volunteer) {
    filter.assignedVolunteer = volunteer;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const tasks = await Task.find(filter)
    .populate('assignedVolunteer', 'name email phone')
    .populate('plot', 'plotName plotNumber plantingStatus')
    .sort({ dueDate: 1, priority: 1 })
    .lean();

  let enriched = tasks.map(enrichTask);
  if (overdue === 'true') {
    enriched = enriched.filter((t) => t.isOverdue);
  }

  res.status(200).json({
    success: true,
    count: enriched.length,
    data: enriched,
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedVolunteer', 'name email phone')
    .populate('plot', 'plotName plotNumber plantingStatus')
    .lean();

  if (!task) {
    throw new AppError('Task not found', 404);
  }

  res.status(200).json({
    success: true,
    data: enrichTask(task),
  });
});

const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    assignedVolunteer,
    plot,
    startDate,
    dueDate,
    priority,
    status,
    allowConflict,
  } = req.body;

  const [plotDoc, volunteerDoc] = await Promise.all([
    GardenPlot.findById(plot).populate('assignedVolunteer', 'name'),
    Volunteer.findById(assignedVolunteer),
  ]);

  if (!plotDoc) {
    throw new AppError('Associated garden plot not found', 404);
  }
  if (!volunteerDoc) {
    throw new AppError('Assigned volunteer not found', 404);
  }

  if (allowConflict !== true && status !== 'Completed') {
    const conflict = await checkPlotConflict({ plotDoc, volunteerId: volunteerDoc._id });
    if (conflict) {
      throw new AppError(conflict.message, 409, {
        conflict: true,
        existingVolunteer: conflict.existingVolunteer,
      });
    }
  }

  const taskStatus = status || 'Pending';
  const task = await Task.create({
    title,
    description: description || '',
    category,
    assignedVolunteer: volunteerDoc._id,
    plot: plotDoc._id,
    startDate,
    dueDate,
    priority: priority || 'Medium',
    status: taskStatus,
    completedAt: taskStatus === 'Completed' ? new Date() : null,
  });

  const populated = await Task.findById(task._id)
    .populate('assignedVolunteer', 'name email phone')
    .populate('plot', 'plotName plotNumber plantingStatus')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: enrichTask(populated),
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    assignedVolunteer,
    plot,
    startDate,
    dueDate,
    priority,
    status,
    allowConflict,
  } = req.body;

  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  const [plotDoc, volunteerDoc] = await Promise.all([
    GardenPlot.findById(plot).populate('assignedVolunteer', 'name'),
    Volunteer.findById(assignedVolunteer),
  ]);

  if (!plotDoc) {
    throw new AppError('Associated garden plot not found', 404);
  }
  if (!volunteerDoc) {
    throw new AppError('Assigned volunteer not found', 404);
  }

  const assignmentChanged =
    String(task.plot) !== String(plotDoc._id) ||
    String(task.assignedVolunteer) !== String(volunteerDoc._id);

  if (assignmentChanged && allowConflict !== true && status !== 'Completed') {
    const conflict = await checkPlotConflict({
      plotDoc,
      volunteerId: volunteerDoc._id,
      excludeTaskId: task._id,
    });
    if (conflict) {
      throw new AppError(conflict.message, 409, {
        conflict: true,
        existingVolunteer: conflict.existingVolunteer,
      });
    }
  }

  task.title = title;
  task.description = description ?? task.description;
  task.category = category;
  task.assignedVolunteer = volunteerDoc._id;
  task.plot = plotDoc._id;
  task.startDate = startDate;
  task.dueDate = dueDate;
  task.priority = priority || task.priority;
  if (status) {
    task.status = status;
    task.completedAt = status === 'Completed' ? task.completedAt || new Date() : null;
  }

  await task.save();

  const updated = await Task.findById(task._id)
    .populate('assignedVolunteer', 'name email phone')
    .populate('plot', 'plotName plotNumber plantingStatus')
    .lean();

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: enrichTask(updated),
  });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new AppError('Task not found', 404);
  }

  task.status = status;
  task.completedAt = status === 'Completed' ? new Date() : null;
  await task.save();

  const updated = await Task.findById(task._id)
    .populate('assignedVolunteer', 'name email phone')
    .populate('plot', 'plotName plotNumber plantingStatus')
    .lean();

  res.status(200).json({
    success: true,
    message: `Task marked as ${status}`,
    data: enrichTask(updated),
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  await task.deleteOne();

  res.status(200).json({
    success: true,
    message: `Task "${task.title}" deleted successfully`,
  });
});

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
