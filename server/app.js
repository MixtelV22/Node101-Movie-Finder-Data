const express = require('express');
const morgan = require('morgan');
const axios = require('axios');
require('dotenv').config();

const app = express();

// Middleware
app.use(morgan('dev'));
app.use(express.json());

// Cache object to store movie data
const cache = {};

// Helper function to check if cache entry is stale (older than 24 hours)
const isCacheStale = (timestamp) => {
  const oneDay = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  return (Date.now() - timestamp) > oneDay;
};

// Helper function to create cache key from query parameters
const createCacheKey = (query) => {
  if (query.i) return `imdb_${query.i}`;
  if (query.t) return `title_${query.t}`;
  return null;
};

// Route handler for movie requests
app.get('/', async (req, res) => {
  try {
    const { i, t } = req.query;
    
    // Check if we have either IMDb ID or title
    if (!i && !t) {
      return res.status(400).json({ 
        error: 'Please provide either IMDb ID (i) or movie title (t)' 
      });
    }

    const cacheKey = createCacheKey(req.query);
    
    // Check if we have cached data and if it's still fresh
    if (cache[cacheKey] && !isCacheStale(cache[cacheKey].timestamp)) {
      console.log('Returning cached data for:', cacheKey);
      return res.json(cache[cacheKey].data);
    }

    // If no fresh cached data, fetch from OMDB API
    console.log('Fetching fresh data from OMDB for:', cacheKey);
    
    const omdbUrl = 'http://www.omdbapi.com/';
    const params = {
      apikey: process.env.OMDB_API_KEY
    };

    // Add the appropriate query parameter
    if (i) {
      params.i = i;
    } else if (t) {
      params.t = t;
    }

    const response = await axios.get(omdbUrl, { params });
    
    // Check if the API returned an error
    if (response.data.Response === 'False') {
      return res.status(404).json({
        error: response.data.Error || 'Movie not found'
      });
    }

    // Cache the successful response
    cache[cacheKey] = {
      data: response.data,
      timestamp: Date.now()
    };

    res.json(response.data);

  } catch (error) {
    console.error('Error fetching movie data:', error.message);
    
    // If it's an axios error, provide more specific error handling
    if (error.response) {
      return res.status(error.response.status).json({
        error: 'Error from OMDB API',
        details: error.response.data
      });
    }
    
    res.status(500).json({ 
      error: 'Internal server error while fetching movie data' 
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Cache status endpoint (for debugging)
app.get('/cache-status', (req, res) => {
  const cacheInfo = {};
  Object.keys(cache).forEach(key => {
    cacheInfo[key] = {
      cached: true,
      age: Date.now() - cache[key].timestamp,
      stale: isCacheStale(cache[key].timestamp)
    };
  });
  res.json(cacheInfo);
});

// Expose cache for testing
app.__cache = cache;

module.exports = app;