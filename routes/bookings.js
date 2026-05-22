const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const Booking = require('../models/Booking');
const Showtime = require('../models/Showtime');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

// POST /api/bookings - Create booking
router.post('/', protect, async (req, res) => {
  try {
    const { showtimeId, seatIds, paymentMethod, movieId, theatreId, showDate, showTime, language } = req.body;

    if (!seatIds || !seatIds.length) {
      return res.status(400).json({ success: false, message: 'No seats selected.' });
    }

    let lockedSeats = [];
    let showtime = null;

    if (showtimeId) {
      showtime = await Showtime.findById(showtimeId)
        .populate('movie', 'title')
        .populate('theatre', 'name');
      if (!showtime) return res.status(404).json({ success: false, message: 'Showtime not found.' });

      // Verify locked seats belong to this user
      lockedSeats = showtime.seats.filter(s =>
        seatIds.includes(s.seatId) &&
        s.status === 'locked' &&
        String(s.lockedBy) === String(req.user._id)
      );

      if (lockedSeats.length !== seatIds.length) {
        return res.status(409).json({ success: false, message: 'Some seats are no longer held for you.' });
      }
    } else {
      // Offline / direct booking (no showtime doc)
      const PRICES = { vip: 350, gold: 200, silver: 120 };
      lockedSeats = seatIds.map((id, i) => ({
        seatId: id,
        row: id[0],
        number: parseInt(id.slice(1)),
        category: i < 5 ? 'vip' : i < 20 ? 'gold' : 'silver',
        price: i < 5 ? 350 : i < 20 ? 200 : 120
      }));
    }

    const totalAmount = lockedSeats.reduce((sum, s) => sum + s.price, 0);
    const convenienceFee = Math.round(totalAmount * 0.02);
    const gst = Math.round(totalAmount * 0.18);
    const grandTotal = totalAmount + convenienceFee + gst;

    // Generate QR data
    const bookingData = {
      user: req.user._id,
      movie: movieId || showtime?.movie?._id,
      theatre: theatreId || showtime?.theatre?._id,
      showtime: showtimeId || null,
      showDate: showDate ? new Date(showDate) : (showtime?.date || new Date()),
      showTime: showTime || showtime?.time || '',
      language: language || showtime?.language || 'Tamil',
      seats: lockedSeats.map(s => ({
        seatId: s.seatId,
        row: s.row || s.seatId[0],
        number: s.number || parseInt(s.seatId.slice(1)),
        category: s.category,
        price: s.price
      })),
      totalAmount,
      convenienceFee,
      gst,
      grandTotal,
      payment: {
        method: paymentMethod || 'dummy',
        status: 'success',
        transactionId: 'TXN' + Date.now(),
        paidAt: new Date()
      },
      status: 'confirmed'
    };

    const booking = await Booking.create(bookingData);

    // Generate QR Code (data URL)
    const qrPayload = JSON.stringify({
      bookingId: booking.bookingId,
      movie: showtime?.movie?.title || 'Movie',
      theatre: showtime?.theatre?.name || 'Theatre',
      date: booking.showDate,
      time: booking.showTime,
      seats: booking.seats.map(s => s.seatId).join(', ')
    });
    booking.qrCode = await QRCode.toDataURL(qrPayload, { width: 200, color: { dark: '#E8192C', light: '#0A0A0F' } });
    await booking.save();

    // Mark seats as booked in showtime
    if (showtime) {
      showtime.seats.forEach(seat => {
        if (seatIds.includes(seat.seatId)) {
          seat.status = 'booked';
          seat.lockedBy = null;
          seat.lockedAt = null;
        }
      });
      showtime.availableSeats = showtime.seats.filter(s => s.status === 'available').length;
      await showtime.save();
    }

    // Add to user history
    await User.findByIdAndUpdate(req.user._id, { $push: { bookingHistory: booking._id } });

    await booking.populate([
      { path: 'movie', select: 'title poster' },
      { path: 'theatre', select: 'name address' }
    ]);

    res.status(201).json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/bookings - User's bookings
router.get('/', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('movie', 'title poster language duration')
      .populate('theatre', 'name address')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: bookings.length, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/bookings/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
      .populate('movie', 'title poster language duration certificate')
      .populate('theatre', 'name address phone');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/bookings/:id/cancel
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (booking.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Already cancelled.' });
    }
    const showTime = new Date(`${booking.showDate.toDateString()} ${booking.showTime}`);
    if (showTime < new Date()) {
      return res.status(400).json({ success: false, message: 'Cannot cancel past shows.' });
    }
    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.refundAmount = Math.round(booking.grandTotal * 0.9);
    booking.payment.status = 'refunded';
    await booking.save();
    res.json({ success: true, message: 'Booking cancelled. Refund initiated.', refundAmount: booking.refundAmount });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
