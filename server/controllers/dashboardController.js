const GardenPlot = require('../models/GardenPlot');
const Task = require('../models/Task');
const Plant = require('../models/Plant');
const Volunteer = require('../models/Volunteer');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardData = asyncHandler(async (req, res) => {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  const [plots, plants, tasks, volunteerCount] = await Promise.all([
    GardenPlot.find().populate('assignedVolunteer', 'name email').lean(),
    Plant.find().populate('plot', 'plotName plotNumber').lean(),
    Task.find()
      .populate('assignedVolunteer', 'name email')
      .populate('plot', 'plotName plotNumber')
      .sort({ dueDate: 1 })
      .lean(),
    Volunteer.countDocuments(),
  ]);

  const enrichedTasks = tasks.map((task) => ({
    ...task,
    isOverdue: task.status !== 'Completed' && new Date(task.dueDate) < todayStart,
  }));

  const totalPlots = plots.length;
  const availablePlots = plots.filter((p) => p.plantingStatus === 'Available').length;
  const inUsePlots = plots.filter((p) => p.plantingStatus === 'In Use').length;
  const fallowPlots = plots.filter((p) => p.plantingStatus === 'Fallow').length;
  const maintenancePlots = plots.filter((p) => p.plantingStatus === 'Maintenance').length;

  const totalPlants = plants.length;
  const activePlants = plants.filter((p) => p.growthStatus !== 'Harvested').length;

  const totalTasks = enrichedTasks.length;
  const pendingTasks = enrichedTasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = enrichedTasks.filter((t) => t.status === 'In Progress').length;
  const completedTasks = enrichedTasks.filter((t) => t.status === 'Completed').length;
  const overdueTaskList = enrichedTasks.filter((t) => t.isOverdue);
  const overdueTasks = overdueTaskList.length;

  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const categories = ['Watering', 'Planting', 'Fertilizing', 'Weeding', 'Harvesting', 'Maintenance'];
  const tasksByCategory = categories.map((category) => {
    const catTasks = enrichedTasks.filter((t) => t.category === category);
    return {
      category,
      total: catTasks.length,
      completed: catTasks.filter((t) => t.status === 'Completed').length,
      pending: catTasks.filter((t) => t.status === 'Pending').length,
      inProgress: catTasks.filter((t) => t.status === 'In Progress').length,
      overdue: catTasks.filter((t) => t.isOverdue).length,
    };
  });

  const plotUtilization = plots.map((plot) => {
    const plotIdStr = String(plot._id);
    const plantCount = plants.filter(
      (pl) => pl.plot && String(pl.plot._id) === plotIdStr && pl.growthStatus !== 'Harvested'
    ).length;
    const activeTaskCount = enrichedTasks.filter(
      (t) => t.plot && String(t.plot._id) === plotIdStr && t.status !== 'Completed'
    ).length;
    return {
      _id: plot._id,
      plotNumber: plot.plotNumber,
      plotName: plot.plotName,
      plantingStatus: plot.plantingStatus,
      assignedVolunteer: plot.assignedVolunteer || null,
      plantCount,
      activeTaskCount,
    };
  });

  const upcomingActivities = enrichedTasks
    .filter((t) => t.status !== 'Completed')
    .slice(0, 8);

  const recentActivities = [...enrichedTasks]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 8);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalPlots,
        availablePlots,
        inUsePlots,
        fallowPlots,
        maintenancePlots,
        activePlants,
        totalPlants,
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        totalVolunteers: volunteerCount,
        completionRate,
      },
      tasksByCategory,
      tasksByStatus: {
        Pending: pendingTasks,
        'In Progress': inProgressTasks,
        Completed: completedTasks,
        Overdue: overdueTasks,
      },
      plotUtilization,
      upcomingActivities,
      overdueTaskList,
      recentActivities,
    },
  });
});

module.exports = { getDashboardData };
