const mongoose = require('mongoose');

const theatreSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Theatre name is required'],
    trim: true
  },
  address: {
    street: String,
    area: String,
    city: { type: String, default: 'Trichy' },
    pincode: String,
    full: String
  },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true } // [lng, lat]
  },
  phone: String,
  email: String,
  amenities: [String],
  facilities: [String],
  screens: [{
    screenNumber: Number,
    name: String,
    capacity: Number,
    format: [String],
    seatLayout: {
      vip: { rows: Number, cols: Number, price: { type: Number, default: 350 } },
      gold: { rows: Number, cols: Number, price: { type: Number, default: 200 } },
      silver: { rows: Number, cols: Number, price: { type: Number, default: 120 } }
    }
  }],
  totalSeats: { type: Number, default: 300 },
  images: {
    exterior: [String],
    interior: [String],
    banner: String,
    thumbnail: String,
    aiGenerated: String
  },
  rating: { type: Number, default: 4.0 },
  openingTime: { type: String, default: '09:00' },
  closingTime: { type: String, default: '23:00' },
  parkingAvailable: { type: Boolean, default: true },
  foodCourtAvailable: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  gradient: String,
  emoji: String
}, { timestamps: true });

theatreSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Theatre', theatreSchema);
