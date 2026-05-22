const express = require('express');
const router = express.Router();
const Theatre = require('../models/Theatre');
const Showtime = require('../models/Showtime');
const { protect, adminOnly } = require('../middleware/auth');

// GET /api/theatres - All theatres
router.get('/', async (req, res) => {
  try {
    const theatres = await Theatre.find({ isActive: true });
    res.json({ success: true, count: theatres.length, theatres });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/theatres/nearby?lat=&lng=&radius=
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 20 } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'lat and lng are required.' });
    }
    const theatres = await Theatre.find({
      isActive: true,
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseFloat(radius) * 1000
        }
      }
    });

    // Add distance in KM
    const results = theatres.map(t => {
      const [tLng, tLat] = t.location.coordinates;
      const R = 6371;
      const dLat = (tLat - parseFloat(lat)) * Math.PI / 180;
      const dLng = (tLng - parseFloat(lng)) * Math.PI / 180;
      const a = Math.sin(dLat/2)**2 + Math.cos(parseFloat(lat)*Math.PI/180)*Math.cos(tLat*Math.PI/180)*Math.sin(dLng/2)**2;
      const distance = parseFloat((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))).toFixed(1));
      return { ...t.toObject(), distance };
    });

    res.json({ success: true, count: results.length, theatres: results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/theatres/:id
router.get('/:id', async (req, res) => {
  try {
    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) return res.status(404).json({ success: false, message: 'Theatre not found.' });
    res.json({ success: true, theatre });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/theatres/:id/showtimes?date=&movieId=
router.get('/:id/showtimes', async (req, res) => {
  try {
    const { date, movieId } = req.query;
    const filter = { theatre: req.params.id, isActive: true };
    if (date) {
      const d = new Date(date);
      filter.date = { $gte: d, $lt: new Date(d.getTime() + 86400000) };
    }
    if (movieId) filter.movie = movieId;

    const showtimes = await Showtime.find(filter)
      .populate('movie', 'title poster trailer language duration')
      .sort({ time: 1 });

    res.json({ success: true, showtimes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/theatres - Admin: Add theatre
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const theatre = await Theatre.create(req.body);
    res.status(201).json({ success: true, theatre });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/theatres/:id - Admin: Update
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const theatre = await Theatre.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!theatre) return res.status(404).json({ success: false, message: 'Theatre not found.' });
    res.json({ success: true, theatre });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/theatres/:id/showtimes - Admin: Add showtime
router.post('/:id/showtimes', protect, adminOnly, async (req, res) => {
  try {
    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) return res.status(404).json({ success: false, message: 'Theatre not found.' });

    const { movieId, date, times, language, format, screen } = req.body;

    const showtimeDocs = (times || []).map(time => ({
      movie: movieId,
      theatre: req.params.id,
      date: new Date(date),
      time,
      language: language || 'Tamil',
      format: format || '2D',
      screen: screen || { screenNumber: 1, name: 'Screen 1' },
      seats: generateSeats(theatre.screens?.[0]?.seatLayout),
      totalSeats: theatre.totalSeats || 300,
      availableSeats: theatre.totalSeats || 300
    }));

    const saved = await Showtime.insertMany(showtimeDocs);
    res.status(201).json({ success: true, count: saved.length, showtimes: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Helper: generate seats for a showtime
function generateSeats(layout) {
  const seats = [];
  const defaults = {
    vip:    { rows: 2,  cols: 10, price: 350 },
    gold:   { rows: 4,  cols: 10, price: 200 },
    silver: { rows: 6,  cols: 10, price: 120 }
  };
  const categories = ['vip', 'gold', 'silver'];
  const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let rowIdx = 0;
  categories.forEach(cat => {
    const { rows, cols, price } = (layout && layout[cat]) ? layout[cat] : defaults[cat];
    for (let r = 0; r < rows; r++) {
      for (let c = 1; c <= cols; c++) {
        seats.push({
          seatId: `${rowLetters[rowIdx]}${c}`,
          row: rowLetters[rowIdx],
          number: c,
          category: cat,
          price,
          status: 'available'
        });
      }
      rowIdx++;
    }
  });
  return seats;
}

module.exports = router;
