const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        userName: {
            type: String,
            required: true,
            trim: true
        },
        userEmail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course'
        },
        courseName: {
            type: String,
            required: true,
            trim: true
        },
        coursePrice: {
            type: String,
            trim: true
        },
        courseCategory: {
            type: String,
            trim: true
        },
        enrollmentDate: {
            type: Date,
            default: Date.now
        },
        status: {
            type: String,
            default: 'Enrolled',
            trim: true
        }
    },
    {
        timestamps: true
    }
);

// Prevent the same user from enrolling in the same course more than once
registrationSchema.index({ user: 1, courseName: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
