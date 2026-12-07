const mongoose = require('mongoose');

const plantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Plant name is required'],
      trim: true,
      minlength: [2, 'Plant name must be at least 2 characters'],
      maxlength: [100, 'Plant name cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Plant category is required'],
      enum: {
        values: ['Vegetable', 'Fruit', 'Herb', 'Flower', 'Shrub', 'Cover Crop'],
        message: '{VALUE} is not a valid plant category',
      },
    },
    plot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GardenPlot',
      required: [true, 'Associated garden plot is required'],
    },
    plantingDate: {
      type: Date,
      required: [true, 'Planting date is required'],
    },
    expectedHarvestDate: {
      type: Date,
      required: [true, 'Expected harvest date is required'],
      validate: {
        validator: function (value) {
          if (!this.plantingDate || !value) return true;
          return new Date(value) >= new Date(this.plantingDate);
        },
        message: 'Expected harvest date must be on or after the planting date',
      },
    },
    wateringFrequency: {
      type: String,
      required: [true, 'Watering frequency is required'],
      enum: {
        values: ['Daily', 'Every 2 Days', 'Twice Weekly', 'Weekly', 'Bi-weekly', 'As Needed'],
        message: '{VALUE} is not a valid watering frequency',
      },
    },
    growthStatus: {
      type: String,
      enum: {
        values: ['Seedling', 'Growing', 'Flowering', 'Fruiting', 'Ready to Harvest', 'Harvested'],
        message: '{VALUE} is not a valid growth status',
      },
      default: 'Seedling',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Plant', plantSchema);
