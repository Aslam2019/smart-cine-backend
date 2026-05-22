const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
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
  showtime: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Showtime'
  },
  showDate: { type: Date, required: true },
  showTime: { type: String, required: true },
  language: { type: String, default: 'Tamil' },
  format: { type: String, default: '2D' },
  seats: [{
    seatId: String,
    row: String,
    number: Number,
    category: { type: String, enum: ['vip', 'gold', 'silver'] },
    price: Number
  }],
  totalAmount: { type: Number, required: true },
  convenienceFee: { type: Number, default: 0 },
  gst: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  payment: {
    method: { type: String, enum: ['upi', 'card', 'netbanking', 'wallet', 'dummy'] },
    status: { type: String, enum: ['pending', 'success', 'failed', 'refunded'], default: 'pending' },
    transactionId: String,
    paidAt: Date
  },
  qrCode: String,
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'pending', 'used'],
    default: 'pending'
  },
  cancelledAt: Date,
  refundAmount: Number
}, { timestamps: true });

// Generate unique booking ID before save
bookingSchema.pre('save', function (next) {
  if (!this.bookingId) {
    const ts = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).substr(2, 4).toUpperCase();
    this.bookingId = `SCT${ts}${rand}`;
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
