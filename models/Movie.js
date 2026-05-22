const mongoose = require('mongoose');

const movieSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Movie title is required'],
    trim: true
  },
  titleTamil: String,
  genre: [{ type: String }],
  language: {
    type: String,
    default: 'Tamil'
  },
  duration: {
    type: Number, // in minutes
    required: true
  },
  rating: {
    tmdb: { type: Number, default: 0 },
    imdb: { type: Number, default: 0 },
    userRating: { type: Number, default: 0 },
    count: { type: Number, default: 0 }
  },
  releaseDate: Date,
  year: Number,
  description: String,
  director: String,
  cast: [String],
  poster: {
    tmdb: String,
    local: String,
    placeholder: String
  },
  banner: {
    tmdb: String,
    local: String
  },
  trailer: {
    youtubeKey: String,
    youtubeUrl: String
  },
  tmdbId: String,
  imdbId: String,
  status: {
    type: String,
    enum: ['upcoming', 'now_showing', 'ended'],
    default: 'now_showing'
  },
  certificate: {
    type: String,
    enum: ['U', 'UA', 'A', 'S'],
    default: 'UA'
  },
  formats: [{
    type: String,
    enum: ['2D', '3D', '4DX', 'IMAX', 'Dolby']
  }],
  tags: [String],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Movie', movieSchema);
