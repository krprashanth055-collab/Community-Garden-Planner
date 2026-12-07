const mongoose = require('mongoose');

const gardenPlotSchema = new mongoose.Schema(
  {
    plotName: {
      type: String,
      required: [true, 'Plot name is required'],
      trim: true,
      minlength: [2, 'Plot name must be at least 2 characters'],
      maxlength: [100, 'Plot name cannot exceed 100 characters'],
    },
    plotNumber: {
      type: String,
      required: [true, 'Plot number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [20, 'Plot number cannot exceed 20 characters'],
    },
    plotSize: {
      type: String,
      required: [true, 'Plot size is required'],
      trim: true,
      maxlength: [50, 'Plot size cannot exceed 50 characters'],
    },
    soilType: {
      type: String,
      required: [true, 'Soil type is required'],
      enum: {
        values: ['Loamy', 'Clay', 'Sandy', 'Silty', 'Peaty', 'Chalky', 'Raised Bed Mix'],
        message: '{VALUE} is not a supported soil type',
      },
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      default: null,
    },
    plantingStatus: {
      type: String,
      enum: {
        values: ['Available', 'In Use', 'Fallow', 'Maintenance'],
        message: '{VALUE} is not a valid planting status',
      },
      default: 'Available',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

gardenPlotSchema.virtual('plants', {
  ref: 'Plant',
  localField: '_id',
  foreignField: 'plot',
});

gardenPlotSchema.virtual('tasks', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'plot',
});

module.exports = mongoose.model('GardenPlot', gardenPlotSchema);
