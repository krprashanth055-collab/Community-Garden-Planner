const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Volunteer name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Phone number must be at least 7 characters'],
      maxlength: [25, 'Phone number cannot exceed 25 characters'],
    },
    skills: {
      type: [String],
      default: [],
      set: (vals) =>
        Array.isArray(vals)
          ? [...new Set(vals.map((s) => String(s).trim()).filter(Boolean))]
          : [],
    },
    availability: {
      type: String,
      enum: {
        values: ['Weekdays', 'Weekends', 'Mornings', 'Afternoons', 'Flexible', 'Unavailable'],
        message: '{VALUE} is not a valid availability option',
      },
      default: 'Flexible',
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
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

volunteerSchema.virtual('assignedTasks', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'assignedVolunteer',
});

module.exports = mongoose.model('Volunteer', volunteerSchema);
