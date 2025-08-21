import { useState } from 'react'

// API configuration
const API_BASE_URL = 'http://localhost:3001/api'

// Function to normalize status text for better UI display
const normalizeStatus = (status) => {
  if (!status) return status;
  
  const statusText = status.toString().trim();
  
  // Handle Russian Track24 monitoring message
  if (statusText.includes('Трек-код внесен в базу Track24 для автоматического мониторинга')) {
    return 'Pending';
  }
  
  // Handle other potential edge cases
  const statusMappings = {
    'Package information received': 'Pending',
    'Pre-shipment': 'Pending',
    'Label created': 'Pending',
    'Information received': 'Pending'
  };
  
  // Check for exact matches first
  if (statusMappings[statusText]) {
    return statusMappings[statusText];
  }
  
  // Check for partial matches
  for (const [key, value] of Object.entries(statusMappings)) {
    if (statusText.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }
  
  return status;
};

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center">
      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
    </div>
  )
}

function StatusBadge({ status }) {
  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'in transit':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'delayed':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'out for delivery':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status.toLowerCase()) {
      case 'delivered':
        return (
          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        )
      case 'in transit':
        return (
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5-5 5M6 7l5 5-5 5" />
          </svg>
        )
      case 'out for delivery':
        return (
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
        )
      default:
        return null
    }
  }

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(status)}`}>
      {getStatusIcon(status)}
      {status}
    </span>
  )
}

function TrackingResults({ data }) {
  return (
    <div className="max-w-4xl mx-auto animate-fadeIn">
      {/* Status Summary Card */}
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden mb-8">
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Tracking details</h2>
              <p className="text-sm text-gray-600 mt-1">
                Tracking number: <span className="font-mono font-medium text-gray-900">{data.trackingNumber}</span>
              </p>
              {data.scrapedAt && (
                <div className="mt-2">
                  <p className="text-xs text-gray-400">
                    Last updated: {new Date(data.scrapedAt).toLocaleString('en-AU')}
                  </p>
                </div>
              )}
            </div>
            <div className="flex items-center">
              <StatusBadge status={data.status} />
            </div>
          </div>
        </div>
        
        {/* Status Overview */}
        <div className="px-6 py-6">
          {/* Milestone Progress Bar for Delivered Packages */}
          {data.status.toLowerCase() === 'delivered' && (
            <div className="mb-8 p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-green-900">📦 Delivery Complete!</h4>
                <div className="flex items-center text-green-700">
                  <svg className="w-5 h-5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  All milestones completed
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="flex items-center text-green-700">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm font-medium">We've got it</span>
                </div>
                <div className="flex items-center text-green-700">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm font-medium">It's on its way</span>
                </div>
                <div className="flex items-center text-green-700">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm font-medium">Out for delivery</span>
                </div>
                <div className="flex items-center text-green-700">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-sm font-medium">Delivered</span>
                </div>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start mb-2">
                <div className="bg-blue-100 rounded-full p-2 mr-3">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Last location</p>
                  <p className="text-base font-semibold text-gray-900">{data.lastLocation || data.currentLocation || 'Not available'}</p>
                </div>
              </div>
            </div>
            
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start mb-2">
                <div className="bg-green-100 rounded-full p-2 mr-3">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Estimated delivery</p>
                  <p className="text-base font-semibold text-gray-900">
                    {data.estimatedDelivery 
                      ? new Date(data.estimatedDelivery).toLocaleDateString('en-AU', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric' 
                        })
                      : 'Not available'
                    }
                  </p>
                </div>
              </div>
            </div>
            
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start mb-2">
                <div className="bg-purple-100 rounded-full p-2 mr-3">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-5m-6 0H4" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Current status</p>
                  <p className="text-base font-semibold text-gray-900">{data.status}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline Card */}
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <svg className="w-5 h-5 mr-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            Tracking history
          </h3>
        </div>
        
        <div className="px-6 py-6">
          <div className="flow-root">
            <ul className="-mb-8">
              {data.events.map((event, index) => {
                // Determine if this event should show as completed (green tick)
                const isCompleted = data.status.toLowerCase() === 'delivered' ? true : index === 0;
                const isLatestEvent = index === 0;
                
                return (
                  <li key={index}>
                    <div className="relative pb-8">
                      {index !== data.events.length - 1 && (
                        <span
                          className={`absolute top-4 left-4 -ml-px h-full w-0.5 ${
                            data.status.toLowerCase() === 'delivered' 
                              ? 'bg-green-200' 
                              : 'bg-gray-200'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <div className="relative flex space-x-3">
                        <div>
                          <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                            isCompleted
                              ? 'bg-green-500' 
                              : 'bg-gray-400'
                          }`}>
                            {isCompleted ? (
                              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            ) : (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pt-1.5">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <p className={`text-sm font-medium ${
                                isCompleted ? 'text-green-900' : 'text-gray-900'
                              }`}>
                                {event.status}
                                {isLatestEvent && (
                                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                    Latest
                                  </span>
                                )}
                              </p>
                              <p className={`mt-1 text-sm ${
                                isCompleted ? 'text-green-700' : 'text-gray-600'
                              }`}>
                                {event.location}
                              </p>
                              {event.description && event.description !== event.status && (
                                <p className={`mt-1 text-xs ${
                                  isCompleted ? 'text-green-600' : 'text-gray-500'
                                }`}>
                                  {event.description}
                                </p>
                              )}
                            </div>
                            <div className="text-right whitespace-nowrap ml-4">
                              <time className={`text-sm ${
                                isCompleted ? 'text-green-600' : 'text-gray-500'
                              }`}>
                                {event.date ? new Date(event.date).toLocaleDateString('en-AU', { 
                                  month: 'short', 
                                  day: 'numeric',
                                  year: 'numeric'
                                }) : 'N/A'}
                              </time>
                              {event.time && event.time !== 'N/A' && (
                                <p className={`text-xs ${
                                  isCompleted ? 'text-green-500' : 'text-gray-400'
                                }`}>
                                  {event.time}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [trackingNumber, setTrackingNumber] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [trackingData, setTrackingData] = useState(null)
  const [error, setError] = useState(null)

  const handleTrack = async () => {
    if (!trackingNumber.trim()) return

    setIsLoading(true)
    setTrackingData(null) // Clear previous results
    setError(null) // Clear previous errors
    
    try {
      console.log(`🔍 Tracking: ${trackingNumber.trim()}`);
      
      // Call the backend API
      const response = await fetch(`${API_BASE_URL}/track/${encodeURIComponent(trackingNumber.trim())}`)
      const result = await response.json()
      
      console.log('API Response:', result);
      
      if (result.success && result.data.found) {
        setTrackingData({
          trackingNumber: result.data.trackingNumber,
          status: normalizeStatus(result.data.status),
          lastLocation: result.data.lastLocation,
          estimatedDelivery: result.data.estimatedDelivery,
          events: (result.data.events || []).map(event => ({
            ...event,
            status: normalizeStatus(event.status)
          })),
          isReal: result.data.isReal,
          scrapedAt: result.data.scrapedAt
        })
      } else {
        // Handle API errors with more specific messaging
        const errorMessage = result.message || result.error || 'Tracking number not found. Please check and try again.';
        const suggestion = result.suggestion ? `\n\n${result.suggestion}` : '';
        setError(errorMessage + suggestion);
      }
    } catch (error) {
      console.error('Error fetching tracking data:', error)
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        setError('Unable to connect to tracking service. Please check if the backend server is running on port 3001.');
      } else {
        setError('Unable to fetch tracking information. Please check your connection and try again.');
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleTrack()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <span className="text-2xl font-bold text-red-600">Pracel Tracking</span>
              </div>
            </div>
            <nav className="hidden md:flex space-x-8">
              <a href="#" className="text-gray-600 hover:text-gray-900">Send</a>
              <a href="#" className="text-gray-600 hover:text-gray-900">Receive</a>
              <a href="#" className="text-red-600 font-medium">Track</a>
              <a href="#" className="text-gray-600 hover:text-gray-900">Business</a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Track a parcel
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Enter your tracking number below to get real-time updates on your delivery
          </p>
        </div>

        {/* Tracking Form Card */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-8">
              <div className="space-y-6">
                <div>
                  <label htmlFor="tracking" className="block text-sm font-medium text-gray-700 mb-3">
                    Enter up to 10 tracking numbers at a time.
                  </label>
                  <div className="space-y-4">
                    <textarea
                      id="tracking"
                      rows={3}
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Enter tracking number(s)"
                      className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors resize-none text-gray-900 placeholder-gray-500"
                      disabled={isLoading}
                    />
                    <button
                      onClick={handleTrack}
                      disabled={isLoading || !trackingNumber.trim()}
                      className="w-full sm:w-auto px-8 py-3 bg-red-600 text-white font-semibold rounded-md hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                          Tracking...
                        </div>
                      ) : (
                        'Track'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && !isLoading && (
          <div className="max-w-2xl mx-auto mb-8">
            {/* Check if this is a CAPTCHA error and show special handling */}
            {error.includes('CAPTCHA') || error.includes('captcha') ? (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-blue-800">Track24.net Access Required</h3>
                    <div className="mt-2 text-sm text-blue-700">
                      <p>Track24.net may require verification to access tracking information.</p>
                      <p className="mt-2">Click the button below to track your package directly on Track24.net:</p>
                    </div>
                    <div className="mt-4 flex space-x-3">
                      <a
                        href={`https://track24.net/?code=${trackingNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        Track on Track24.net
                      </a>
                      <button
                        onClick={() => setError(null)}
                        className="text-sm bg-blue-100 text-blue-800 px-3 py-1 rounded-md hover:bg-blue-200 transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Tracking Error</h3>
                    <div className="mt-2 text-sm text-red-700">
                      <p>{error}</p>
                    </div>
                    <div className="mt-3">
                      <button
                        onClick={() => setError(null)}
                        className="text-sm bg-red-100 text-red-800 px-3 py-1 rounded-md hover:bg-red-200 transition-colors"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Information Section */}
        {!trackingData && !isLoading && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-8 mb-8">
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-blue-100 rounded-full p-3">
                    <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-5m-6 0H4" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Track everything in one place</h3>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Get real-time updates on your parcel delivery status, location tracking, and estimated arrival times. 
                  Sign up to MyPost to track and manage all your parcels across devices.
                </p>
              </div>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-red-100 rounded-full p-3">
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Real-time tracking</h4>
                <p className="text-sm text-gray-600">Get live updates on your parcel's journey from collection to delivery</p>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-green-100 rounded-full p-3">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Location updates</h4>
                <p className="text-sm text-gray-600">See exactly where your parcel is and track its movement</p>
              </div>
              
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-purple-100 rounded-full p-3">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-5a7.5 7.5 0 00-15 0v5h5l-5 5-5-5h5V7a12 12 0 0124 0v10z" />
                    </svg>
                  </div>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Delivery estimates</h4>
                <p className="text-sm text-gray-600">Get accurate delivery time estimates and notifications</p>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {trackingData && !isLoading && (
          <TrackingResults data={trackingData} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <h3 className="text-lg font-semibold mb-4">Track Your Parcel</h3>
              <p className="text-gray-300 text-sm mb-4">
                Professional package tracking service supporting multiple postal and courier companies worldwide.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white">
                  <span className="sr-only">Facebook</span>
                  <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                    <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <span className="sr-only">Twitter</span>
                  <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                  </svg>
                </a>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Services</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Send a parcel</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Track a parcel</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Post office finder</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Calculate postage</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Support</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Contact us</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Help centre</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Complaints</a></li>
                <li><a href="#" className="text-gray-300 hover:text-white text-sm">Terms & conditions</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center">
            <p className="text-gray-400 text-sm">
              © 2025 Professional Parcel Tracking Service.
            </p>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  )
}

export default App
