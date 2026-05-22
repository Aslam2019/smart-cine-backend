const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const User = require('../models/User');
const Showtime = require('../models/Showtime');
const { protect, adminOnly } = require('../middleware/auth');

// All admin routes require admin role
router.use(protect, adminOnly);

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [totalBookings, totalRevenue, totalMovies, totalTheatres, totalUsers] = await Promise.all([
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$grandTotal' } } }
      ]),
      Movie.countDocuments({ isActive: true }),
      Theatre.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'user' })
    ]);

    // Revenue by movie
    const revenueByMovie = await Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: '$movie', total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      { $lookup: { from: 'movies', localField: '_id', foreignField: '_id', as: 'movie' } },
      { $unwind: '$movie' },
      { $project: { title: '$movie.title', total: 1, count: 1 } },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);

    // Revenue by theatre
    const revenueByTheatre = await Booking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: '$theatre', total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      { $lookup: { from: 'theatres', localField: '_id', foreignField: '_id', as: 'theatre' } },
      { $unwind: '$theatre' },
      { $project: { name: '$theatre.name', total: 1, count: 1 } },
      { $sort: { total: -1 } }
    ]);

    // Last 7 days revenue
    const last7Days = await Booking.aggregate([
      { $match: { status: 'confirmed', createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$grandTotal' },
        count: { $sum: 1 }
      }},
      { $sort: { _id: 1 } }
    ]);

    // Recent bookings
    const recentBookings = await Booking.find({ status: 'confirmed' })
      .populate('user', 'name email')
      .populate('movie', 'title')
      .populate('theatre', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      stats: {
        totalBookings,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalMovies,
        totalTheatres,
        totalUsers
      },
      revenueByMovie,
      revenueByTheatre,
      last7Days,
      recentBookings
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/bookings - All bookings
router.get('/bookings', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, movieId, theatreId } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (movieId) filter.movie = movieId;
    if (theatreId) filter.theatre = theatreId;

    const bookings = await Booking.find(filter)
      .populate('user', 'name email phone')
      .populate('movie', 'title language')
      .populate('theatre', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(filter);

    res.json({ success: true, total, page: parseInt(page), bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/showtimes/bulk - Add multiple showtimes
router.post('/showtimes/bulk', async (req, res) => {
  try {
    const { theatreId, movieId, dates, times, language, format } = req.body;
    const theatre = await Theatre.findById(theatreId);
    if (!theatre) return res.status(404).json({ success: false, message: 'Theatre not found.' });

    const docs = [];
    dates.forEach(date => {
      times.forEach(time => {
        docs.push({
          movie: movieId,
          theatre: theatreId,
          date: new Date(date),
          time,
          language: language || 'Tamil',
          format: format || '2D',
          screen: { screenNumber: 1, name: 'Screen 1' },
          totalSeats: theatre.totalSeats || 300,
          availableSeats: theatre.totalSeats || 300,
          seats: generateSeats()
        });
      });
    });

    const saved = await Showtime.insertMany(docs);
    res.status(201).json({ success: true, count: saved.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

function generateSeats() {
  const seats = [];
  const layout = [
    { cat: 'vip', rows: 2, cols: 10, price: 350 },
    { cat: 'gold', rows: 4, cols: 10, price: 200 },
    { cat: 'silver', rows: 6, cols: 10, price: 120 }
  ];
  const letters = 'ABCDEFGHIJKL';
  let ri = 0;
  layout.forEach(({ cat, rows, cols, price }) => {
    for (let r = 0; r < rows; r++, ri++) {
      for (let c = 1; c <= cols; c++) {
        seats.push({ seatId: `${letters[ri]}${c}`, row: letters[ri], number: c, category: cat, price, status: 'available' });
      }
    }
  });
  return seats;
}

module.exports = router;
