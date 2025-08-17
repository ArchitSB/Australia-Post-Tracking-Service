# Test Tracking Numbers for Australia Post Tracking Service

## Supported Formats

Your tracking system now supports various Australia Post tracking number formats:

### 1. Express Post Format
- **Example**: `7XX1001000000001`
- **Pattern**: 7 + 2 letters + 10 digits
- **Use Case**: Express Post parcels

### 2. Registered Post Format
- **Example**: `RR123456789AU`
- **Pattern**: 2 letters + 9 digits + 2 letters
- **Use Case**: International registered mail

### 3. Country Post Format  
- **Example**: `CP123456789AU`
- **Pattern**: 2 letters + 9 digits + 2 letters
- **Use Case**: International parcels

### 4. StarTrack Format
- **Example**: `3S987654321`
- **Pattern**: 2 characters + 9 digits
- **Use Case**: StarTrack courier services

### 5. Simple Numeric
- **Example**: `123456789`
- **Pattern**: 9-15 digits
- **Use Case**: Basic parcel tracking

## Test These Numbers

You can test any of these tracking numbers in your frontend application:

1. `7XX1001000000001` - Express Post
2. `RR123456789AU` - International Registered
3. `CP987654321AU` - Country Post
4. `3S987654321` - StarTrack
5. `TEST123456` - Simple test number
6. `123456789` - Basic numeric
7. `AB123456789CD` - General alphanumeric

## Features

✅ **Real-time simulation** - Each tracking number generates unique, realistic data
✅ **Random statuses** - Different delivery statuses for variety
✅ **Australian locations** - Real Australian cities and postal facilities
✅ **Realistic timeline** - Events generated in chronological order
✅ **Visual indicators** - Frontend shows when data is simulated

## API Examples

### Single Tracking
```bash
curl "http://localhost:3001/api/track/RR123456789AU"
```

### Bulk Tracking
```bash
curl -X POST "http://localhost:3001/api/track" \
  -H "Content-Type: application/json" \
  -d '{"trackingNumbers": ["7XX1001000000001", "RR123456789AU", "3S987654321"]}'
```

## Next Steps

- To implement **real tracking**, update the selectors in `backend-server/utils/scraper.js`
- The current system provides enhanced mock data when real scraping isn't available
- All Australia Post tracking number formats are validated and accepted
