# Australia Post Tracking Backend

A Node.js Express API server that scrapes Australia Post tracking data using Cheerio and Axios.

## Features

- 🔍 **Single Tracking**: Track individual parcels via `/api/track/:trackingNumber`
- 📦 **Bulk Tracking**: Track multiple parcels via POST `/api/track`
- 🌐 **Web Scraping**: Uses Cheerio to parse Australia Post HTML
- 🛡️ **Error Handling**: Graceful error handling for network issues and invalid tracking numbers
- 🔄 **CORS Support**: Configured for React frontend integration
- ✅ **Validation**: Tracking number format validation
- 📝 **Clean JSON**: Structured response format

## Installation

```bash
cd backend-server
npm install
```

## Environment Setup

Create a `.env` file:

```env
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173,http://localhost:3000
```

## Usage

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

## API Endpoints

### Health Check
```
GET /health
```

### Single Tracking
```
GET /api/track/:trackingNumber
```

**Response:**
```json
{
  "success": true,
  "data": {
    "found": true,
    "trackingNumber": "ABC123456789",
    "status": "In Transit",
    "lastLocation": "Sydney, NSW",
    "estimatedDelivery": "2025-08-20",
    "events": [
      {
        "date": "2025-08-17",
        "location": "Sydney Facility",
        "status": "Parcel received"
      }
    ],
    "scrapedAt": "2025-08-17T12:00:00.000Z"
  },
  "timestamp": "2025-08-17T12:00:00.000Z"
}
```

### Bulk Tracking
```
POST /api/track
Content-Type: application/json

{
  "trackingNumbers": ["ABC123", "DEF456", "GHI789"]
}
```

## Error Handling

- **400**: Invalid tracking number format
- **404**: Tracking number not found
- **503**: Service unavailable (network issues)
- **500**: Internal server error

## Development Notes

Currently returns mock data while developing the scraping logic. The actual Australia Post website structure needs to be analyzed to implement proper HTML parsing selectors.

## Security

- CORS configured for development
- Input validation and sanitization
- Request timeout protection
- Browser-like headers to avoid blocking
