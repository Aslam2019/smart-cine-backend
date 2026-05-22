const express = require('express');
const router = express.Router();
const axios = require('axios');
const Movie = require('../models/Movie');
const { protect, adminOnly } = require('../middleware/auth');

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG  = 'https://image.tmdb.org/t/p/w500';

// Helper: fetch from TMDB
async function fetchFromTMDB(title) {
  try {
    const key = process.env.TMDB_API_KEY;
    if (!key || key === 'your_tmdb_api_key_here') return null;
    const res = await axios.get(`${TMDB_BASE}/search/movie`, {
      params: { api_key: key, query: title, language: 'en-US', region: 'IN' }
    });
    const movie = res.data.results[0];
    if (!movie) return null;
    // Fetch trailer
    const videos = await axios.get(`${TMDB_BASE}/movie/${movie.id}/videos`, {
      params: { api_key: key }
    });
    const trailer = videos.data.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');
    return {
      tmdbId: String(movie.id),
      poster: movie.poster_path ? `${TMDB_IMG}${movie.poster_path}` : null,
      banner: movie.backdrop_path ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` : null,
      rating: movie.vote_average,
      description: movie.overview,
      releaseDate: movie.release_date,
      trailerKey: trailer ? trailer.key : null
    };
  } catch (e) {
    return null;
  }
}

// GET /api/movies - All movies
router.get('/', async (req, res) => {
  try {
    const { status, lang, genre, search } = req.query;
    const filter = { isActive: true };
    if (status) filter.status = status;
    if (lang) filter.language = new RegExp(lang, 'i');
    if (genre) filter.genre = { $in: [new RegExp(genre, 'i')] };
    if (search) filter.title = new RegExp(search, 'i');

    const movies = await Movie.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: movies.length, movies });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/movies/now-showing
router.get('/now-showing', async (req, res) => {
  try {
    const movies = await Movie.find({ status: 'now_showing', isActive: true });
    res.json({ success: true, count: movies.length, movies });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/movies/:id
router.get('/:id', async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ success: false, message: 'Movie not found.' });
    res.json({ success: true, movie });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/movies - Admin: Add movie (auto-fetches poster from TMDB)
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { title, genre, language, duration, releaseDate, trailerKey, certificate, formats } = req.body;

    // Auto-fetch from TMDB
    const tmdbData = await fetchFromTMDB(title);

    const movie = await Movie.create({
      title,
      genre: Array.isArray(genre) ? genre : [genre],
      language: language || 'Tamil',
      duration: parseInt(duration),
      releaseDate,
      year: releaseDate ? new Date(releaseDate).getFullYear() : new Date().getFullYear(),
      status: 'now_showing',
      certificate: certificate || 'UA',
      formats: formats || ['2D'],
      trailer: { youtubeKey: trailerKey || (tmdbData && tmdbData.trailerKey) || '' },
      ...(tmdbData && {
        tmdbId: tmdbData.tmdbId,
        description: tmdbData.description,
        poster: { tmdb: tmdbData.poster },
        banner: { tmdb: tmdbData.banner },
        rating: { tmdb: tmdbData.rating },
        releaseDate: tmdbData.releaseDate,
        year: tmdbData.releaseDate ? new Date(tmdbData.releaseDate).getFullYear() : new Date().getFullYear(),
        trailer: { youtubeKey: trailerKey || tmdbData.trailerKey || '' }
      })
    });

    res.status(201).json({ success: true, movie });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/movies/:id - Admin: Update
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!movie) return res.status(404).json({ success: false, message: 'Movie not found.' });
    res.json({ success: true, movie });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/movies/:id - Admin: Delete
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Movie.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Movie removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/movies/:id/fetch-poster - Refresh poster from TMDB
router.post('/:id/fetch-poster', protect, adminOnly, async (req, res) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ success: false, message: 'Movie not found.' });
    const tmdbData = await fetchFromTMDB(movie.title);
    if (!tmdbData) return res.status(404).json({ success: false, message: 'TMDB data not found.' });
    movie.poster.tmdb = tmdbData.poster;
    movie.banner.tmdb = tmdbData.banner;
    movie.rating.tmdb = tmdbData.rating;
    movie.trailer.youtubeKey = tmdbData.trailerKey || movie.trailer.youtubeKey;
    await movie.save();
    res.json({ success: true, movie });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
