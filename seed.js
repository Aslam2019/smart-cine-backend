const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User    = require('./models/User');
const Movie   = require('./models/Movie');
const Theatre = require('./models/Theatre');
const Showtime = require('./models/Showtime');
const Booking = require('./models/Booking');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Movie.deleteMany({}),
    Theatre.deleteMany({}),
    Showtime.deleteMany({}),
    Booking.deleteMany({})
  ]);
  console.log('🗑️  Cleared existing data');

  // ─── USERS ─────────────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@smartcine.com',
    password: 'admin123',
    role: 'admin',
    phone: '9876543210'
  });

  const user1 = await User.create({
    name: 'Rajan Kumar',
    email: 'rajan@gmail.com',
    password: 'user123',
    phone: '9876543211'
  });

  console.log('👤 Users seeded');

  // ─── MOVIES ────────────────────────────────────────────────────────────────
  const moviesData = [
    {
      title: 'Karuppu',
      genre: ['Action', 'Thriller'],
      language: 'Tamil',
      duration: 165,
      year: 2024,
      rating: { tmdb: 8.2, imdb: 8.0, userRating: 8.5, count: 1200 },
      description: 'An intense action thriller that follows a fearless cop taking on a powerful criminal empire in the streets of Tamil Nadu. Raw, gritty, and relentlessly paced with heart-pounding action sequences.',
      director: 'K. Selvam',
      cast: ['Dhanush', 'Rashmika Mandanna', 'Vijay Sethupathi'],
      poster: { placeholder: '#1A0A0F' },
      banner: {},
      trailer: { youtubeKey: 'dQw4w9WgXcQ' },
      status: 'now_showing',
      certificate: 'UA',
      formats: ['2D', '3D', 'Dolby'],
      tags: ['action', 'cop', 'crime']
    },
    {
      title: 'Jananayagan',
      genre: ['Political Drama', 'Biography'],
      language: 'Tamil',
      duration: 180,
      year: 2024,
      rating: { tmdb: 8.7, imdb: 8.5, userRating: 9.0, count: 2500 },
      description: 'A sweeping political saga that chronicles the extraordinary rise of a common man who becomes the voice of millions. A masterclass in storytelling, performance, and political commentary.',
      director: 'Vetrimaaran',
      cast: ['Vikram', 'Aishwarya Rai', 'Suriya'],
      poster: { placeholder: '#0A0A1A' },
      banner: {},
      trailer: { youtubeKey: 'L_jWHffIx5E' },
      status: 'now_showing',
      certificate: 'UA',
      formats: ['2D', 'IMAX'],
      tags: ['political', 'drama', 'biography']
    },
    {
      title: 'Mankatha',
      genre: ['Crime', 'Thriller', 'Heist'],
      language: 'Tamil',
      duration: 158,
      year: 2011,
      rating: { tmdb: 8.5, imdb: 8.3, userRating: 8.8, count: 5000 },
      description: 'The ultimate heist thriller. A corrupt cop, a stolen money bag, and a web of betrayals that will keep you guessing until the very final frame. A Tamil cinema classic that defined an era.',
      director: 'Venkat Prabhu',
      cast: ['Ajith Kumar', 'Vaibhav Reddy', 'Arjun'],
      poster: { placeholder: '#0F1A0A' },
      banner: {},
      trailer: { youtubeKey: 'MbHQo7kDCH0' },
      status: 'now_showing',
      certificate: 'A',
      formats: ['2D'],
      tags: ['heist', 'crime', 'thriller', 'classic']
    },
    {
      title: 'Vallavan',
      genre: ['Romance', 'Action', 'Drama'],
      language: 'Tamil',
      duration: 163,
      year: 2006,
      rating: { tmdb: 7.8, imdb: 7.5, userRating: 8.0, count: 3200 },
      description: 'A high-voltage romantic action film featuring a charming hero caught between two loves and a deadly enemy. Iconic music, stunning visuals, and unforgettable style define this Tamil classic.',
      director: 'Boopathy Pandian',
      cast: ['Silambarasan', 'Nayanthara', 'Reema Sen'],
      poster: { placeholder: '#1A150A' },
      banner: {},
      trailer: { youtubeKey: 'vPjDpCdNMzE' },
      status: 'now_showing',
      certificate: 'UA',
      formats: ['2D'],
      tags: ['romance', 'action', 'classic']
    }
  ];

  const movies = await Movie.insertMany(moviesData);
  console.log('🎬 Movies seeded:', movies.length);

  // ─── THEATRES ──────────────────────────────────────────────────────────────
  const theatresData = [
    {
      name: 'LA Cinema',
      address: { street: '#12, Salai Road', area: 'Srirangam', city: 'Trichy', pincode: '620006', full: '#12, Salai Rd, Srirangam, Trichy – 620006' },
      location: { type: 'Point', coordinates: [78.6930, 10.8651] },
      phone: '0431-2345678',
      amenities: ['Dolby Atmos', '4K Laser', 'Recliner Seats', 'Food Court', 'Parking', 'WiFi'],
      facilities: ['Wheelchair Access', 'Baby Care Room', 'Lounge'],
      screens: [{ screenNumber: 1, name: 'Dolby Screen', capacity: 250, format: ['2D', '3D', 'Dolby'], seatLayout: { vip: { rows: 3, cols: 10, price: 350 }, gold: { rows: 5, cols: 10, price: 200 }, silver: { rows: 7, cols: 10, price: 120 } } }],
      totalSeats: 300,
      images: { exterior: [], banner: '', aiGenerated: '' },
      rating: 4.6,
      gradient: 'linear-gradient(135deg,#1A0505 0%,#2D0808 100%)',
      emoji: '🎬',
      isActive: true
    },
    {
      name: 'Ramba Theatre',
      address: { street: '#78, Anna Salai', area: 'Cantonment', city: 'Trichy', pincode: '620001', full: '#78, Anna Salai, Cantonment, Trichy – 620001' },
      location: { type: 'Point', coordinates: [78.6856, 10.8050] },
      phone: '0431-2234567',
      amenities: ['Dolby Digital', 'HD Screen', 'Parking', 'Canteen'],
      facilities: ['AC', 'Wheelchair Access'],
      screens: [{ screenNumber: 1, name: 'Main Screen', capacity: 280, format: ['2D'], seatLayout: { vip: { rows: 2, cols: 10, price: 300 }, gold: { rows: 4, cols: 10, price: 180 }, silver: { rows: 6, cols: 10, price: 100 } } }],
      totalSeats: 280,
      rating: 4.2,
      gradient: 'linear-gradient(135deg,#050A1A 0%,#080D2D 100%)',
      emoji: '🎭',
      isActive: true
    },
    {
      name: 'Sona Mina',
      address: { street: '#45, Bharathidasan Road', area: 'Woraiyur', city: 'Trichy', pincode: '620003', full: '#45, Bharathidasan Rd, Woraiyur, Trichy – 620003' },
      location: { type: 'Point', coordinates: [78.7130, 10.7905] },
      phone: '0431-2456789',
      amenities: ['3D Enabled', 'Snack Bar', 'Couples Seats', 'AC'],
      facilities: ['Parking', 'Restrooms'],
      screens: [{ screenNumber: 1, name: 'Silver Screen', capacity: 240, format: ['2D', '3D'], seatLayout: { vip: { rows: 2, cols: 8, price: 300 }, gold: { rows: 4, cols: 10, price: 180 }, silver: { rows: 6, cols: 10, price: 100 } } }],
      totalSeats: 240,
      rating: 4.0,
      gradient: 'linear-gradient(135deg,#1A1505 0%,#2D2008 100%)',
      emoji: '⭐',
      isActive: true
    },
    {
      name: 'Kalaiarangam',
      address: { street: 'Municipal Corp Complex', area: 'Teppakulam', city: 'Trichy', pincode: '620002', full: 'Municipal Corp Complex, Teppakulam, Trichy – 620002' },
      location: { type: 'Point', coordinates: [78.6957, 10.8100] },
      phone: '0431-2567890',
      amenities: ['Cultural Events', 'Large Screen', 'AC Hall', 'Stage'],
      facilities: ['Parking', 'Restrooms', 'Wheelchair Access'],
      screens: [{ screenNumber: 1, name: 'Main Hall', capacity: 500, format: ['2D'], seatLayout: { vip: { rows: 4, cols: 12, price: 250 }, gold: { rows: 8, cols: 14, price: 150 }, silver: { rows: 10, cols: 14, price: 80 } } }],
      totalSeats: 500,
      rating: 3.9,
      gradient: 'linear-gradient(135deg,#0A1505 0%,#0D2008 100%)',
      emoji: '🏛️',
      isActive: true
    },
    {
      name: 'Cauvery Theatre',
      address: { street: '#23, Mettu Street', area: 'K.K. Nagar', city: 'Trichy', pincode: '620021', full: '#23, Mettu St, K.K. Nagar, Trichy – 620021' },
      location: { type: 'Point', coordinates: [78.7052, 10.8215] },
      phone: '0431-2678901',
      amenities: ['Dolby Sound', 'Premium Seating', 'Online Booking', 'Food Court'],
      facilities: ['Parking', 'AC', 'Lounge', 'Wheelchair Access'],
      screens: [{ screenNumber: 1, name: 'Premium Screen', capacity: 350, format: ['2D', 'Dolby'], seatLayout: { vip: { rows: 3, cols: 10, price: 350 }, gold: { rows: 5, cols: 10, price: 200 }, silver: { rows: 7, cols: 10, price: 120 } } }],
      totalSeats: 350,
      rating: 4.4,
      gradient: 'linear-gradient(135deg,#05151A 0%,#08202D 100%)',
      emoji: '🌊',
      isActive: true
    }
  ];

  const theatres = await Theatre.insertMany(theatresData);
  console.log('🎭 Theatres seeded:', theatres.length);

  // ─── SHOWTIMES ─────────────────────────────────────────────────────────────
  const times = ['10:00 AM', '1:30 PM', '4:45 PM', '8:00 PM'];
  const letters = 'ABCDEFGHIJKL';

  function makeSeats(vipR=2, goldR=4, silverR=6, cols=10) {
    const seats = [];
    const layout = [
      { cat: 'vip', rows: vipR, price: 350 },
      { cat: 'gold', rows: goldR, price: 200 },
      { cat: 'silver', rows: silverR, price: 120 }
    ];
    let ri = 0;
    layout.forEach(({ cat, rows, price }) => {
      for (let r = 0; r < rows; r++, ri++) {
        for (let c = 1; c <= cols; c++) {
          seats.push({ seatId: `${letters[ri]}${c}`, row: letters[ri], number: c, category: cat, price, status: 'available' });
        }
      }
    });
    return seats;
  }

  const today = new Date();
  const showtimeDocs = [];
  theatres.forEach(theatre => {
    movies.forEach(movie => {
      for (let d = 0; d < 7; d++) {
        const date = new Date(today);
        date.setDate(date.getDate() + d);
        times.forEach(time => {
          showtimeDocs.push({
            movie: movie._id,
            theatre: theatre._id,
            date,
            time,
            language: 'Tamil',
            screen: { screenNumber: 1, name: 'Screen 1', format: '2D' },
            seats: makeSeats(),
            totalSeats: 120,
            availableSeats: 120,
            isActive: true
          });
        });
      }
    });
  });

  await Showtime.insertMany(showtimeDocs);
  console.log('🕐 Showtimes seeded:', showtimeDocs.length);

  // ─── SAMPLE BOOKING ────────────────────────────────────────────────────────
  const sampleBooking = await Booking.create({
    user: user1._id,
    movie: movies[0]._id,
    theatre: theatres[0]._id,
    showDate: new Date(),
    showTime: '8:00 PM',
    language: 'Tamil',
    format: '2D',
    seats: [
      { seatId: 'A1', row: 'A', number: 1, category: 'vip', price: 350 },
      { seatId: 'A2', row: 'A', number: 2, category: 'vip', price: 350 }
    ],
    totalAmount: 700,
    convenienceFee: 14,
    gst: 126,
    grandTotal: 840,
    payment: { method: 'upi', status: 'success', transactionId: 'TXN_SAMPLE001', paidAt: new Date() },
    status: 'confirmed',
    qrCode: ''
  });
  console.log('🎟️  Sample booking created');

  console.log('\n✅ SEED COMPLETE!');
  console.log('─────────────────────────────────');
  console.log('Admin: admin@smartcine.com / admin123');
  console.log('User:  rajan@gmail.com / user123');
  console.log('─────────────────────────────────');
  process.exit(0);
}

seed().catch(err => { console.error('❌ Seed error:', err); process.exit(1); });
