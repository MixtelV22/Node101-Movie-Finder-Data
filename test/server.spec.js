const request = require('supertest');

// Mock axios before requiring the app
jest.mock('axios');
const axios = require('axios');

describe('Movie Finder Data Server', () => {
  // Import app after mocking axios
  const app = require('../server/app');

  beforeEach(() => {
    jest.clearAllMocks();
    // Clear the cache between tests
    Object.keys(app.__cache).forEach(key => delete app.__cache[key]);
  });

  describe('GET /', () => {
    it('should return 400 if no query parameters provided', async () => {
      const response = await request(app)
        .get('/')
        .expect(400);
      
      expect(response.body.error).toMatch(/provide either IMDb ID/i);
    });

    it('should fetch movie data by IMDb ID', async () => {
      const mockMovieData = {
        Title: 'Guardians of the Galaxy Vol. 2',
        Year: '2017',
        imdbID: 'tt3896198',
        Response: 'True'
      };

      axios.get.mockResolvedValueOnce({ data: mockMovieData });

      const response = await request(app)
        .get('/?i=tt3896198')
        .expect(200);

      expect(response.body).toEqual(mockMovieData);
      expect(axios.get).toHaveBeenCalledWith('http://www.omdbapi.com/', {
        params: {
          apikey: process.env.OMDB_API_KEY,
          i: 'tt3896198'
        }
      });
    });

    it('should fetch movie data by title', async () => {
      const mockMovieData = {
        Title: 'Baby Driver',
        Year: '2017',
        imdbID: 'tt3890160',
        Response: 'True'
      };

      axios.get.mockResolvedValueOnce({ data: mockMovieData });

      const response = await request(app)
        .get('/?t=baby%20driver')
        .expect(200);

      expect(response.body).toEqual(mockMovieData);
      expect(axios.get).toHaveBeenCalledWith('http://www.omdbapi.com/', {
        params: {
          apikey: process.env.OMDB_API_KEY,
          t: 'baby driver'
        }
      });
    });

    it('should return cached data on second request (IMDb ID)', async () => {
      const mockMovieData = {
        Title: 'Guardians of the Galaxy Vol. 2',
        Year: '2017',
        imdbID: 'tt3896198',
        Response: 'True'
      };

      axios.get.mockResolvedValueOnce({ data: mockMovieData });

      // First request - should call API
      await request(app)
        .get('/?i=tt3896198')
        .expect(200);

      expect(axios.get).toHaveBeenCalledTimes(1);

      // Second request - should use cache
      const response = await request(app)
        .get('/?i=tt3896198')
        .expect(200);

      expect(response.body).toEqual(mockMovieData);
      expect(axios.get).toHaveBeenCalledTimes(1); // Still only called once
    });

    it('should return cached data on second request (title)', async () => {
      const mockMovieData = {
        Title: 'Baby Driver',
        Year: '2017',
        imdbID: 'tt3890160',
        Response: 'True'
      };

      axios.get.mockResolvedValueOnce({ data: mockMovieData });

      // First request - should call API
      await request(app)
        .get('/?t=baby%20driver')
        .expect(200);

      expect(axios.get).toHaveBeenCalledTimes(1);

      // Second request - should use cache
      const response = await request(app)
        .get('/?t=baby%20driver')
        .expect(200);

      expect(response.body).toEqual(mockMovieData);
      expect(axios.get).toHaveBeenCalledTimes(1); // Still only called once
    });

    it('should handle API errors gracefully', async () => {
      const mockError = {
        Response: 'False',
        Error: 'Movie not found!'
      };

      axios.get.mockResolvedValueOnce({ data: mockError });

      const response = await request(app)
        .get('/?i=invalidid')
        .expect(404);

      expect(response.body.error).toBe('Movie not found!');
    });

    it('should handle network errors gracefully', async () => {
      axios.get.mockRejectedValueOnce(new Error('Network error'));

      const response = await request(app)
        .get('/?i=tt3896198')
        .expect(500);

      expect(response.body.error).toMatch(/Internal server error/i);
    });
  });

  describe('Health check endpoints', () => {
    it('should respond to health check', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
      expect(response.body.timestamp).toBeDefined();
    });

    it('should respond to cache status', async () => {
      const response = await request(app)
        .get('/cache-status')
        .expect(200);

      expect(typeof response.body).toBe('object');
    });
  });

  describe('Cache expiration', () => {
    it('should refresh stale cache data', async () => {
      const mockMovieData = {
        Title: 'Test Movie',
        Year: '2023',
        imdbID: 'tt1234567',
        Response: 'True'
      };

      axios.get.mockResolvedValue({ data: mockMovieData });

      // First request
      await request(app)
        .get('/?i=tt1234567')
        .expect(200);

      expect(axios.get).toHaveBeenCalledTimes(1);

      // Manually make the cache entry stale
      const cacheKey = 'imdb_tt1234567';
      if (app.__cache[cacheKey]) {
        app.__cache[cacheKey].timestamp = Date.now() - (25 * 60 * 60 * 1000);
      }

      // Second request should fetch fresh data due to stale cache
      await request(app)
        .get('/?i=tt1234567')
        .expect(200);

      expect(axios.get).toHaveBeenCalledTimes(2);
    });
  });
});
