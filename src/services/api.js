const BASE_URL = 'http://localhost:8080';

const request = async (path, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  try {
    const response = await fetch(`${BASE_URL}${path}`, config);
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `Request failed with status ${response.status}`);
    }
    // Return empty json or null for empty body / status 204
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch (error) {
    console.error(`API Error on ${path}:`, error);
    throw error;
  }
};

export const api = {
  // Authentication
  login: (email, password) => request('/api/v1/users/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  }),

  register: (payload) => request('/api/v1/users/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),

  // User Profile
  getProfile: (userId) => request(`/api/v1/users/profile/${userId}`),
  updateProfile: (userId, profile) => request(`/api/v1/users/profile/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(profile)
  }),

  // Service Providers
  searchProviders: (category, lat, lon, radius = 15) => {
    let url = `/api/v1/users/providers/search?lat=${lat}&lon=${lon}&radius=${radius}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
    return request(url);
  },
  getProviderProfile: (userId) => request(`/api/v1/users/providers/${userId}`),
  updateProviderStatus: (userId, status) => request(`/api/v1/users/providers/${userId}/status?status=${status}`, {
    method: 'PUT'
  }),
  updateProviderLocation: (userId, lat, lon) => request(`/api/v1/users/providers/${userId}/location?lat=${lat}&lon=${lon}`, {
    method: 'PUT'
  }),
  submitProviderKyc: (userId, docUrl) => request(`/api/v1/users/providers/${userId}/kyc?documentUrl=${encodeURIComponent(docUrl)}`, {
    method: 'PUT'
  }),

  // Admin KYC
  getPendingKyc: () => request('/api/v1/users/providers/kyc/pending'),
  approveKyc: (userId, approve) => request(`/api/v1/users/providers/${userId}/kyc/approve?approve=${approve}`, {
    method: 'PUT'
  }),

  // Service Bookings
  getCategories: () => request('/api/v1/bookings/categories'),
  createBooking: (booking) => request('/api/v1/bookings', {
    method: 'POST',
    body: JSON.stringify(booking)
  }),
  getCustomerBookings: (customerId) => request(`/api/v1/bookings/customer/${customerId}`),
  getProviderBookings: (providerId) => request(`/api/v1/bookings/provider/${providerId}`),
  getBookingDetails: (bookingId) => request(`/api/v1/bookings/${bookingId}`),
  updateBookingStatus: (bookingId, status) => request(`/api/v1/bookings/${bookingId}/status?status=${status}`, {
    method: 'PUT'
  }),

  // Payments & Wallets
  getWallet: (userId) => request(`/api/v1/payments/wallet/${userId}`),
  topUpWallet: (userId, amount) => request(`/api/v1/payments/wallet/${userId}/topup?amount=${amount}`, {
    method: 'POST'
  }),
  getTransactions: (userId) => request(`/api/v1/payments/wallet/${userId}/transactions`),
  // Direct charge endpoint (fallback when Kafka is offline)
  chargeBookingDirectly: (customerId, providerId, amount, bookingId) =>
    request(`/api/v1/payments/charge?customerId=${customerId}&providerId=${providerId}&amount=${amount}&bookingId=${bookingId}`, {
      method: 'POST'
    }),

  // Real-Time Location Tracking
  getTracking: (bookingId) => request(`/api/v1/tracking/booking/${bookingId}`),
  startTracking: (bookingId, providerId, customerId, startLat, startLon, destLat, destLon) =>
    request(`/api/v1/tracking/booking/${bookingId}/start?providerId=${providerId}&customerId=${customerId}&startLat=${startLat}&startLon=${startLon}&destLat=${destLat}&destLon=${destLon}`, {
      method: 'POST'
    }),
  updateTrackingStatus: (bookingId, status) => request(`/api/v1/tracking/booking/${bookingId}/status?status=${status}`, {
    method: 'PUT'
  }),

  // Ratings & Reviews
  getProviderReviews: (providerId) => request(`/api/v1/reviews/provider/${providerId}`),
  getProviderAverageRating: (providerId) => request(`/api/v1/reviews/provider/${providerId}/average`),
  submitReview: (review) => request('/api/v1/reviews', {
    method: 'POST',
    body: JSON.stringify(review)
  }),

  // Notifications
  getUserNotifications: (userId) => request(`/api/v1/notifications/user/${userId}`),
  sendNotificationDirectly: (recipientId, role, message, type = 'PUSH') =>
    request(`/api/v1/notifications/send?recipientId=${recipientId}&role=${role}&message=${encodeURIComponent(message)}&type=${type}`, {
      method: 'POST'
    })
};
