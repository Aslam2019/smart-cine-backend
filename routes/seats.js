const express = require('express');
const router = express.Router();
const Showtime = require('../models/Showtime');
const { protect } = require('../middleware/auth');

// GET /api/seats/:showtimeId - Get seat layout for a showtime
router.get('/:showtimeId', async (req, res) => {
  try {
    const showtime = await Showtime.findById(req.params.showtimeId)
      .populate('movie', 'title')
      .populate('theatre', 'name');

    if (!showtime) return res.status(404).json({ success: false, message: 'Showtime not found.' });

    // Auto-release expired locks
    showtime.releaseLocks();
    await showtime.save();

    // Group seats by category
    const grouped = { vip: [], gold: [], silver: [] };
    showtime.seats.forEach(seat => {
      // Hide who locked it for privacy
      const s = seat.toObject();
      if (s.status === 'locked' && String(s.lockedBy) !== String(req.user?._id)) {
        s.status = 'locked';
        s.lockedBy = null;
      }
      grouped[seat.category]?.push(s);
    });

    res.json({
      success: true,
      showtimeId: showtime._id,
      movie: showtime.movie,
      theatre: showtime.theatre,
      date: showtime.date,
      time: showtime.time,
      language: showtime.language,
      format: showtime.screen?.format,
      seats: grouped,
      availableSeats: showtime.availableSeats
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/seats/:showtimeId/lock - Lock seats temporarily
router.post('/:showtimeId/lock', protect, async (req, res) => {
  try {
    const { seatIds } = req.body;
    if (!seatIds || !seatIds.length) {
      return res.status(400).json({ success: false, message: 'seatIds required.' });
    }
    if (seatIds.length > 8) {
      return res.status(400).json({ success: false, message: 'Max 8 seats per booking.' });
    }

    const showtime = await Showtime.findById(req.params.showtimeId);
    if (!showtime) return res.status(404).json({ success: false, message: 'Showtime not found.' });

    // Release own existing locks first
    showtime.seats.forEach(seat => {
      if (seat.status === 'locked' && String(seat.lockedBy) === String(req.user._id)) {
        seat.status = 'available';
        seat.lockedBy = null;
        seat.lockedAt = null;
      }
    });

    // Release expired locks from others
    showtime.releaseLocks();

    // Check availability and lock
    const errors = [];
    seatIds.forEach(id => {
      const seat = showtime.seats.find(s => s.seatId === id);
      if (!seat) { errors.push(`Seat ${id} not found`); return; }
      if (seat.status !== 'available') { errors.push(`Seat ${id} is not available`); return; }
      seat.status = 'locked';
      seat.lockedBy = req.user._id;
      seat.lockedAt = new Date();
    });

    if (errors.length) {
      return res.status(409).json({ success: false, message: errors.join(', ') });
    }

    await showtime.save();

    // Calculate total
    const lockedSeats = showtime.seats.filter(s =>
      seatIds.includes(s.seatId) && String(s.lockedBy) === String(req.user._id)
    );
    const total = lockedSeats.reduce((sum, s) => sum + s.price, 0);

    res.json({
      success: true,
      message: 'Seats locked for 10 minutes.',
      lockedSeats: lockedSeats.map(s => ({ seatId: s.seatId, category: s.category, price: s.price })),
      total,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000)
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/seats/:showtimeId/unlock - Unlock (cancel selection)
router.post('/:showtimeId/unlock', protect, async (req, res) => {
  try {
    const showtime = await Showtime.findById(req.params.showtimeId);
    if (!showtime) return res.status(404).json({ success: false, message: 'Showtime not found.' });

    showtime.seats.forEach(seat => {
      if (seat.status === 'locked' && String(seat.lockedBy) === String(req.user._id)) {
        seat.status = 'available';
        seat.lockedBy = null;
        seat.lockedAt = null;
      }
    });

    await showtime.save();
    res.json({ success: true, message: 'Seats unlocked.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
