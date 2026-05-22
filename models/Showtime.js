const mongoose = require('mongoose');

const showtimeSchema = new mongoose.Schema({
  movie: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Movie',
    required: true
  },
  theatre: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Theatre',
    required: true
  },
  screen: {
    screenNumber: Number,
    name: String,
    format: { type: String, default: '2D' }
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String, // "10:00 AM"
    required: true
  },
  language: {
    type: String,
    default: 'Tamil'
  },
  subtitles: String,
  seats: [{
    seatId: String,     // e.g. "A1", "B5"
    row: String,
    number: Number,
    category: { type: String, enum: ['vip', 'gold', 'silver'] },
    price: Number,
    status: { type: String, enum: ['available', 'booked', 'blocked', 'locked'], default: 'available' },
    lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lockedAt: Date
  }],
  totalSeats: Number,
  availableSeats: Number,
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

// Auto-release locked seats after 10 minutes
showtimeSchema.methods.releaseLocks = function () {
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
  this.seats.forEach(seat => {
    if (seat.status === 'locked' && seat.lockedAt < tenMinAgo) {
      seat.status = 'available';
      seat.lockedBy = null;
      seat.lockedAt = null;
    }
  });
};

module.exports = mongoose.model('Showtime', showtimeSchema);
