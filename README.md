Movie Finder Data Server
A Node.js Express server that acts as a proxy for the OMDB API with intelligent caching functionality.
Features

Express Server with Morgan logging
OMDB API Integration using Axios
Smart Caching - stores responses for 24 hours
Dual Search - search by IMDb ID or movie title
Error Handling - graceful API and network error management
Environment Security - API keys stored safely

Setup

Install dependencies:

bash   npm install

Get OMDB API Key:

Visit http://www.omdbapi.com/
Click "API Key" and select the free option
Check your email for the key


Configure environment:

bash   cp .env.example .env
Then edit .env and add your API key:
   OMDB_API_KEY=your_actual_api_key_here

Start the server:

bash   npm start
Usage
Visit these URLs in your browser:

Search by IMDb ID: http://localhost:3000/?i=tt3896198
Search by Title: http://localhost:3000/?t=baby%20driver

Example URLs:

http://localhost:3000/?i=tt0111161 - The Shawshank Redemption
http://localhost:3000/?t=the%20matrix - The Matrix
http://localhost:3000/?t=guardians%20galaxy - Guardians of the Galaxy

Testing
Run the test suite:
bashnpm test
How It Works

First Request: Server fetches data from OMDB API and caches it
Subsequent Requests: Server returns cached data (faster response)
Cache Expiration: After 24 hours, server fetches fresh data
Error Handling: Returns appropriate error messages for failed requests

Endpoints

GET /?i={imdb_id} - Get movie by IMDb ID
GET /?t={movie_title} - Get movie by title
GET /health - Server health check
GET /cache-status - View current cache status

Project Structure
├── server/
│   ├── app.js          # Express application
│   └── server.js       # Server startup
├── test/
│   └── server.spec.js  # Test suite
├── package.json        # Dependencies and scripts
├── .env.example        # Environment template
└── .gitignore         # Git ignore rules
