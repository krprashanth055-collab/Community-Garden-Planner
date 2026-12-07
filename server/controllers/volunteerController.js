const Volunteer = require('../models/Volunteer');
const Task = require('../models/Task');
const GardenPlot = require('../models/GardenPlot');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getVolunteers = asyncHandler(async (req, res) => {
  const { search, availability } = req.query;
  const filter = {};

  if (availability && availability !== 'All') {
    filter.availability = availability;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { skills: regex },
    ];
  }

  const volunteers = await Volunteer.find(filter)
    .populate({
      path: 'assignedTasks',
      select: 'title status priority dueDate category plot',
      populate: { path: 'plot', select: 'plotName plotNumber' },
    })
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: volunteers.length,
    data: volunteers,
  });
});

const getVolunteerById = asyncHandler(async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id)
    .populate({
      path: 'assignedTasks',
      select: 'title status priority dueDate category plot',
      populate: { path: 'plot', select: 'plotName plotNumber' },
    })
    .lean();

  if (!volunteer) {
    throw new AppError('Volunteer not found', 404);
  }

  res.status(200).json({
    success: true,
    data: volunteer,
  });
});

const createVolunteer = asyncHandler(async (req, res) => {
  const { name, email, phone, skills, availability, notes } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await Volunteer.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError(`A volunteer with email "${normalizedEmail}" already exists.`, 409);
  }

  const volunteer = await Volunteer.create({
    name,
    email: normalizedEmail,
    phone,
    skills: Array.isArray(skills) ? skills : [],
    availability: availability || 'Flexible',
    notes: notes || '',
  });

  res.status(201).json({
    success: true,
    message: 'Volunteer added successfully',
    data: volunteer,
  });
});

const updateVolunteer = asyncHandler(async (req, res) => {
  const { name, email, phone, skills, availability, notes } = req.body;
  const volunteer = await Volunteer.findById(req.params.id);

  if (!volunteer) {
    throw new AppError('Volunteer not found', 404);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const duplicate = await Volunteer.findOne({
    email: normalizedEmail,
    _id: { $ne: volunteer._id },
  });
  if (duplicate) {
    throw new AppError(`Email "${normalizedEmail}" is already registered to another volunteer.`, 409);
  }

  volunteer.name = name;
  volunteer.email = normalizedEmail;
  volunteer.phone = phone;
  volunteer.skills = Array.isArray(skills) ? skills : volunteer.skills;
  volunteer.availability = availability || volunteer.availability;
  volunteer.notes = notes ?? volunteer.notes;

  await volunteer.save();

  res.status(200).json({
    success: true,
    message: 'Volunteer updated successfully',
    data: volunteer,
  });
});

const deleteVolunteer = asyncHandler(async (req, res) => {
  const volunteer = await Volunteer.findById(req.params.id);
  if (!volunteer) {
    throw new AppError('Volunteer not found', 404);
  }

  const assignedTaskCount = await Task.countDocuments({ assignedVolunteer: volunteer._id });
  if (assignedTaskCount > 0) {
    throw new AppError(
      `Cannot delete "${volunteer.name}" because they are assigned to ${assignedTaskCount} task(s). Reassign or delete those tasks first.`,
      409
    );
  }

  await GardenPlot.updateMany(
    { assignedVolunteer: volunteer._id },
    { $set: { assignedVolunteer: null } }
  );

  await volunteer.deleteOne();

  res.status(200).json({
    success: true,
    message: `Volunteer "${volunteer.name}" deleted successfully`,
  });
});

module.exports = {
  getVolunteers,
  getVolunteerById,
  createVolunteer,
  updateVolunteer,
  deleteVolunteer,
};
