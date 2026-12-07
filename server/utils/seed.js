const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const Volunteer = require('../models/Volunteer');
const GardenPlot = require('../models/GardenPlot');
const Plant = require('../models/Plant');
const Task = require('../models/Task');

const daysFromToday = (offset) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

const seedDatabase = async () => {
  await connectDB();

  await Promise.all([
    Task.deleteMany({}),
    Plant.deleteMany({}),
    GardenPlot.deleteMany({}),
    Volunteer.deleteMany({}),
  ]);

  const volunteers = await Volunteer.insertMany([
    {
      name: 'Maya Lin',
      email: 'maya.lin@gardenco.org',
      phone: '+1-555-0142',
      skills: ['Composting', 'Soil Health', 'Tomatoes'],
      availability: 'Weekends',
      notes: 'Lead soil coordinator for North beds.',
    },
    {
      name: 'Carlos Rivera',
      email: 'carlos.rivera@gardenco.org',
      phone: '+1-555-0198',
      skills: ['Drip Irrigation', 'Pruning', 'Tool Repair'],
      availability: 'Mornings',
      notes: 'Maintains irrigation timers and trellises.',
    },
    {
      name: 'Priya Nair',
      email: 'priya.nair@gardenco.org',
      phone: '+1-555-0231',
      skills: ['Herbs', 'Companion Planting', 'Seed Starting'],
      availability: 'Flexible',
      notes: 'Manages the herb spiral and pollinator borders.',
    },
    {
      name: 'Daniel Brooks',
      email: 'daniel.brooks@gardenco.org',
      phone: '+1-555-0277',
      skills: ['Harvesting', 'Pest Control', 'Raised Beds'],
      availability: 'Weekdays',
      notes: 'Coordinates weekly harvest donations.',
    },
  ]);

  const plots = await GardenPlot.insertMany([
    {
      plotName: 'Sunlit Tomato Bed',
      plotNumber: 'PLT-101',
      plotSize: '4m x 3m',
      soilType: 'Loamy',
      assignedVolunteer: volunteers[0]._id,
      plantingStatus: 'In Use',
      description: 'Full sun raised bed dedicated to heirloom tomatoes and basil.',
    },
    {
      plotName: 'Pollinator & Herb Spiral',
      plotNumber: 'PLT-102',
      plotSize: '3m x 3m',
      soilType: 'Raised Bed Mix',
      assignedVolunteer: volunteers[2]._id,
      plantingStatus: 'In Use',
      description: 'Perennial herbs, marigolds, and lavender attracting bees.',
    },
    {
      plotName: 'East Berry Patch',
      plotNumber: 'PLT-103',
      plotSize: '5m x 2.5m',
      soilType: 'Peaty',
      assignedVolunteer: volunteers[1]._id,
      plantingStatus: 'In Use',
      description: 'Drip-irrigated strawberries and blueberries.',
    },
    {
      plotName: 'Root Vegetable Strip',
      plotNumber: 'PLT-104',
      plotSize: '4m x 2m',
      soilType: 'Sandy',
      assignedVolunteer: volunteers[3]._id,
      plantingStatus: 'In Use',
      description: 'Deep sandy-loam bed for carrots, beets, and radishes.',
    },
    {
      plotName: 'South Cover Crop Plot',
      plotNumber: 'PLT-105',
      plotSize: '4m x 4m',
      soilType: 'Clay',
      assignedVolunteer: null,
      plantingStatus: 'Fallow',
      description: 'Resting with crimson clover cover crop for nitrogen fixation.',
    },
    {
      plotName: 'Community Starter Bed',
      plotNumber: 'PLT-106',
      plotSize: '3m x 2m',
      soilType: 'Loamy',
      assignedVolunteer: null,
      plantingStatus: 'Available',
      description: 'Ready for spring/summer leafy greens and new volunteer onboarding.',
    },
  ]);

  await Plant.insertMany([
    {
      name: 'Cherokee Purple Tomato',
      category: 'Vegetable',
      plot: plots[0]._id,
      plantingDate: daysFromToday(-45),
      expectedHarvestDate: daysFromToday(25),
      wateringFrequency: 'Every 2 Days',
      growthStatus: 'Flowering',
      notes: 'Staked and pruned suckers; thriving in full sun.',
    },
    {
      name: 'Genovese Sweet Basil',
      category: 'Herb',
      plot: plots[1]._id,
      plantingDate: daysFromToday(-30),
      expectedHarvestDate: daysFromToday(10),
      wateringFrequency: 'Every 2 Days',
      growthStatus: 'Ready to Harvest',
      notes: 'Pinch top leaves regularly to encourage bushy growth.',
    },
    {
      name: 'Albion Strawberry',
      category: 'Fruit',
      plot: plots[2]._id,
      plantingDate: daysFromToday(-60),
      expectedHarvestDate: daysFromToday(14),
      wateringFrequency: 'Daily',
      growthStatus: 'Fruiting',
      notes: 'Mulched with straw to keep berries clean.',
    },
    {
      name: 'Nantes Carrot',
      category: 'Vegetable',
      plot: plots[3]._id,
      plantingDate: daysFromToday(-35),
      expectedHarvestDate: daysFromToday(20),
      wateringFrequency: 'Twice Weekly',
      growthStatus: 'Growing',
      notes: 'Thinned seedlings to 5cm spacing.',
    },
    {
      name: 'French Marigold',
      category: 'Flower',
      plot: plots[1]._id,
      plantingDate: daysFromToday(-25),
      expectedHarvestDate: daysFromToday(30),
      wateringFrequency: 'Weekly',
      growthStatus: 'Flowering',
      notes: 'Companion border deterring aphids.',
    },
    {
      name: 'Crimson Clover',
      category: 'Cover Crop',
      plot: plots[4]._id,
      plantingDate: daysFromToday(-50),
      expectedHarvestDate: daysFromToday(15),
      wateringFrequency: 'As Needed',
      growthStatus: 'Growing',
      notes: 'Will chop and drop before next planting cycle.',
    },
  ]);

  await Task.insertMany([
    {
      title: 'Inspect drip irrigation valves on East Berry Patch',
      description: 'Check pressure regulator and flush emitter lines before weekend heat.',
      category: 'Maintenance',
      assignedVolunteer: volunteers[1]._id,
      plot: plots[2]._id,
      startDate: daysFromToday(-5),
      dueDate: daysFromToday(-2),
      priority: 'High',
      status: 'Pending',
    },
    {
      title: 'Deep water Cherokee Purple Tomatoes',
      description: 'Apply 20L slow soak at root zone and check lower leaves for blight.',
      category: 'Watering',
      assignedVolunteer: volunteers[0]._id,
      plot: plots[0]._id,
      startDate: daysFromToday(-3),
      dueDate: daysFromToday(-1),
      priority: 'High',
      status: 'In Progress',
    },
    {
      title: 'Harvest Genovese Basil bundles',
      description: 'Cut stems above second leaf node for community pantry baskets.',
      category: 'Harvesting',
      assignedVolunteer: volunteers[2]._id,
      plot: plots[1]._id,
      startDate: daysFromToday(0),
      dueDate: daysFromToday(1),
      priority: 'Medium',
      status: 'Pending',
    },
    {
      title: 'Side-dress carrot rows with organic compost',
      description: 'Apply 2cm band of sifted compost along Nantes carrot rows.',
      category: 'Fertilizing',
      assignedVolunteer: volunteers[3]._id,
      plot: plots[3]._id,
      startDate: daysFromToday(0),
      dueDate: daysFromToday(3),
      priority: 'Medium',
      status: 'Pending',
    },
    {
      title: 'Weed perimeter around Herb Spiral',
      description: 'Remove dandelions and crabgrass along stone edging.',
      category: 'Weeding',
      assignedVolunteer: volunteers[2]._id,
      plot: plots[1]._id,
      startDate: daysFromToday(-1),
      dueDate: daysFromToday(4),
      priority: 'Low',
      status: 'In Progress',
    },
    {
      title: 'Sow spinach and arugula in Starter Bed',
      description: 'Direct sow cool-season greens in 30cm rows and label markers.',
      category: 'Planting',
      assignedVolunteer: volunteers[3]._id,
      plot: plots[5]._id,
      startDate: daysFromToday(1),
      dueDate: daysFromToday(6),
      priority: 'Medium',
      status: 'Pending',
    },
    {
      title: 'Install bamboo trellises for tomatoes',
      description: 'Tie main stems gently with jute twine.',
      category: 'Maintenance',
      assignedVolunteer: volunteers[0]._id,
      plot: plots[0]._id,
      startDate: daysFromToday(-10),
      dueDate: daysFromToday(-4),
      priority: 'High',
      status: 'Completed',
      completedAt: daysFromToday(-4),
    },
  ]);

  console.log('Seed completed: 4 volunteers, 6 plots, 6 plants, 7 tasks.');
  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
