const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [2, 'Task title must be at least 2 characters'],
      maxlength: [120, 'Task title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Task category is required'],
      enum: {
        values: ['Watering', 'Planting', 'Fertilizing', 'Weeding', 'Harvesting', 'Maintenance'],
        message: '{VALUE} is not a valid task category',
      },
    },
    assignedVolunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      required: [true, 'Assigned volunteer is required'],
    },
    plot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GardenPlot',
      required: [true, 'Associated garden plot is required'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      validate: {
        validator: function (value) {
          if (!this.startDate || !value) return true;
          return new Date(value) >= new Date(this.startDate);
        },
        message: 'Due date must be on or after the start date',
      },
    },
    priority: {
      type: String,
      enum: {
        values: ['Low', 'Medium', 'High'],
        message: '{VALUE} is not a valid priority',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: ['Pending', 'In Progress', 'Completed'],
        message: '{VALUE} is not a valid status',
      },
      default: 'Pending',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

taskSchema.virtual('isOverdue').get(function () {
  if (this.status === 'Completed' || !this.dueDate) {
    return false;
  }
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  return new Date(this.dueDate) < todayStart;
});

module.exports = mongoose.model('Task', taskSchema);
