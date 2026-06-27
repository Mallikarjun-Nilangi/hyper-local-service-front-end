import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Search, MapPin, Calendar, Clock, Star, Landmark, ChevronRight, CheckCircle, RefreshCw } from 'lucide-react';

export default function CustomerDashboard({ user, refreshWallet }) {
  const [activeTab, setActiveTab] = useState('browse'); // browse, bookings, wallet
  
  // Location States
  const [userLat, setUserLat] = useState('12.9716');
  const [userLon, setUserLon] = useState('77.5946');
  
  // Browse & Search States
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(false);
  
  // Booking Form States
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [address, setAddress] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('WALLET');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  
  // Bookings History States
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  
  // Live Tracking States
  const [trackingBooking, setTrackingBooking] = useState(null);
  const [trackingDetails, setTrackingDetails] = useState(null);
  
  // Review/Rating States
  const [ratingBooking, setRatingBooking] = useState(null);
  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  // Wallet States
  const [transactions, setTransactions] = useState([]);
  const [topUpAmount, setTopUpAmount] = useState('500');

  // Load Categories on mount
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await api.getCategories();
        if (data) setCategories(data);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    loadCategories();
  }, []);

  // Fetch Providers when Category or User Location changes
  const fetchProviders = async (catName) => {
    setLoadingProviders(true);
    try {
      const data = await api.searchProviders(catName, parseFloat(userLat), parseFloat(userLon), 25);
      setProviders(data || []);
    } catch (err) {
      console.error('Failed to search providers:', err);
    } finally {
      setLoadingProviders(false);
    }
  };

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    setSelectedProvider(null);
    setBookingSuccess(false);
    fetchProviders(cat.name);
  };

  const handleBookProvider = (provider) => {
    setSelectedProvider(provider);
    // Auto-calculate scheduled time for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    // Format to YYYY-MM-DDTHH:MM
    const tzoffset = tomorrow.getTimezoneOffset() * 60000; //offset in milliseconds
    const localISOTime = (new Date(tomorrow - tzoffset)).toISOString().slice(0, 16);
    setScheduledTime(localISOTime);
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    if (!address || !scheduledTime) return;

    try {
      // Create booking payload
      const bookingData = {
        customerId: user.userId,
        customerName: user.name,
        providerId: selectedProvider.userId,
        providerName: selectedProvider.name,
        serviceCategory: selectedCategory.name,
        scheduledTime: scheduledTime.replace('T', ' '),
        amount: selectedCategory.basePrice + selectedProvider.hourlyRate,
        address: address
      };

      const bookingResult = await api.createBooking(bookingData);
      
      // Simulating direct charge if wallet selected
      if (paymentMethod === 'WALLET') {
        try {
          await api.chargeBookingDirectly(
            user.userId, 
            selectedProvider.userId, 
            bookingResult.amount, 
            bookingResult.id
          );
          // Mark booking as paid in database
          await api.updateBookingStatus(bookingResult.id, 'PENDING'); 
        } catch (walletErr) {
          console.error('Wallet charge failed, paying on delivery instead:', walletErr);
        }
      }

      // Initialize tracking service record
      try {
        // Mock provider starting coordinate slightly offset
        const provLat = selectedProvider.latitude;
        const provLon = selectedProvider.longitude;
        await api.startTracking(
          bookingResult.id, 
          selectedProvider.userId, 
          user.userId,
          provLat, 
          provLon, 
          parseFloat(userLat), 
          parseFloat(userLon)
        );
      } catch (trackErr) {
        console.error('Failed to initialize tracking row:', trackErr);
      }

      setBookingSuccess(true);
      setSelectedProvider(null);
      setAddress('');
      refreshWallet();
    } catch (err) {
      alert('Failed to book provider: ' + err.message);
    }
  };

  // Load Bookings
  const loadBookings = async () => {
    setLoadingBookings(true);
    try {
      const data = await api.getCustomerBookings(user.userId);
      setBookings(data || []);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'bookings') {
      loadBookings();
    } else if (activeTab === 'wallet') {
      loadTransactions();
    }
  }, [activeTab]);

  // Load Wallet Transactions
  const loadTransactions = async () => {
    try {
      const data = await api.getTransactions(user.userId);
      setTransactions(data || []);
    } catch (err) {
      console.error('Failed to load transactions:', err);
    }
  };

  const handleTopUp = async (e) => {
    e.preventDefault();
    const amt = parseFloat(topUpAmount);
    if (isNaN(amt) || amt <= 0) return;
    try {
      await api.topUpWallet(user.userId, amt);
      setTopUpAmount('500');
      loadTransactions();
      refreshWallet();
      alert('Wallet topped up successfully!');
    } catch (err) {
      alert('Top-up failed: ' + err.message);
    }
  };

  // Poll Tracking details when tracking panel is open
  useEffect(() => {
    if (!trackingBooking) return;
    const fetchTracking = async () => {
      try {
        const data = await api.getTracking(trackingBooking.id);
        setTrackingDetails(data);
      } catch (err) {
        console.error('Failed to fetch tracking data:', err);
      }
    };
    fetchTracking();
    const trackInterval = setInterval(fetchTracking, 4000);
    return () => clearInterval(trackInterval);
  }, [trackingBooking]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.submitReview({
        bookingId: ratingBooking.id,
        customerId: user.userId,
        customerName: user.name,
        providerId: ratingBooking.providerId,
        rating: ratingScore,
        comment: ratingComment
      });
      // Optionally notify user-service to update rating via dummy REST or event trigger
      alert('Thank you for your review!');
      setRatingBooking(null);
      setRatingComment('');
      loadBookings();
    } catch (err) {
      alert('Failed to submit review: ' + err.message);
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'PENDING': return 'badge-warning';
      case 'ACCEPTED': return 'badge-info';
      case 'COMPLETED': return 'badge-success';
      case 'REJECTED': return 'badge-error';
      case 'CANCELLED': return 'badge-error';
      default: return 'badge-info';
    }
  };

  return (
    <div className="main-content">
      {/* Navigation tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
        <button 
          onClick={() => { setActiveTab('browse'); setSelectedCategory(null); }} 
          className={`btn ${activeTab === 'browse' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Browse Services
        </button>
        <button 
          onClick={() => setActiveTab('bookings')} 
          className={`btn ${activeTab === 'bookings' ? 'btn-primary' : 'btn-secondary'}`}
        >
          My Bookings
        </button>
        <button 
          onClick={() => setActiveTab('wallet')} 
          className={`btn ${activeTab === 'wallet' ? 'btn-primary' : 'btn-secondary'}`}
        >
          My Wallet
        </button>
      </div>

      {/* Tab Content: Browse */}
      {activeTab === 'browse' && (
        <div>
          {/* Mock Location Config */}
          <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', fontWeight: '600' }}>
              <MapPin size={18} />
              <span>Set Your Location (Simulated GPS):</span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                className="form-control" 
                value={userLat} 
                onChange={(e) => { setUserLat(e.target.value); if (selectedCategory) fetchProviders(selectedCategory.name); }} 
                style={{ width: '110px', padding: '0.4rem' }} 
              />
              <input 
                type="text" 
                className="form-control" 
                value={userLon} 
                onChange={(e) => { setUserLon(e.target.value); if (selectedCategory) fetchProviders(selectedCategory.name); }} 
                style={{ width: '110px', padding: '0.4rem' }} 
              />
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Updating coordinates updates distances to service providers in real time!
            </span>
          </div>

          {!selectedCategory ? (
            <div>
              <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>What service do you need?</h2>
              <div className="grid-cols-1-2-3">
                {categories.map((cat) => (
                  <div 
                    key={cat.id} 
                    className="glass-panel" 
                    onClick={() => handleSelectCategory(cat)}
                    style={{ padding: '1.5rem', cursor: 'pointer', transition: 'all 0.2s', border: '1px solid var(--border-light)' }}
                  >
                    <div 
                      style={{ 
                        width: '48px', 
                        height: '48px', 
                        borderRadius: '12px', 
                        background: 'var(--primary-glow)', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        marginBottom: '1rem',
                        color: 'var(--primary)'
                      }}
                    >
                      <Star size={24} />
                    </div>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{cat.name}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem', minHeight: '60px' }}>
                      {cat.description}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Base Visit Fee:</span>
                      <span style={{ fontWeight: '700', color: 'var(--accent)' }}>INR {cat.basePrice}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <button 
                  onClick={() => setSelectedCategory(null)} 
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.95rem' }}
                >
                  Categories
                </button>
                <ChevronRight size={16} color="var(--text-muted)" />
                <span style={{ fontWeight: '600' }}>{selectedCategory.name} Providers</span>
              </div>

              {bookingSuccess && (
                <div 
                  className="glass-panel" 
                  style={{ 
                    padding: '1.5rem', 
                    marginBottom: '2rem', 
                    background: 'var(--success-bg)', 
                    borderColor: 'var(--success)', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '1rem' 
                  }}
                >
                  <CheckCircle size={28} color="var(--success)" />
                  <div>
                    <h3 style={{ color: 'var(--success)', fontSize: '1.1rem', marginBottom: '0.25rem' }}>Booking Placed Successfully!</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      Your service request has been queued. You can monitor acceptance status in <strong>My Bookings</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Provider listing */}
              <div style={{ display: 'flex', gap: '2rem', flexDirection: 'column' }}>
                {loadingProviders ? (
                  <div style={{ textAlign: 'center', padding: '3rem' }}>
                    <RefreshCw className="pulse-marker" size={32} />
                    <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>Searching nearby professionals...</p>
                  </div>
                ) : providers.length === 0 ? (
                  <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-secondary)' }}>No active providers available within 25km of your location.</p>
                  </div>
                ) : (
                  <div className="grid-cols-2">
                    {providers.map((prov) => (
                      <div key={prov.id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justify: 'between' }}>
                        <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'start', marginBottom: '1rem' }}>
                          <div>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.25rem' }}>{prov.name}</h3>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: 'var(--warning)' }}>
                              <Star size={14} fill="var(--warning)" />
                              <span>{prov.rating.toFixed(1)} ({prov.totalRatings} ratings)</span>
                              <span style={{ color: 'var(--text-muted)' }}> • {prov.experience} yrs exp</span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Provider Fee</span>
                            <span style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--success)' }}>INR {prov.hourlyRate}/hr</span>
                          </div>
                        </div>

                        <div 
                          style={{ 
                            fontSize: '0.85rem', 
                            color: 'var(--text-secondary)', 
                            background: 'rgba(255,255,255,0.02)', 
                            padding: '0.75rem', 
                            borderRadius: '8px',
                            marginBottom: '1rem',
                            display: 'flex',
                            justifyContent: 'between'
                          }}
                        >
                          <span>Distance: <strong>{prov.distance} km</strong></span>
                          <span>Phone: {prov.phoneNumber}</span>
                        </div>

                        <button 
                          className="btn btn-primary" 
                          onClick={() => handleBookProvider(prov)}
                          style={{ marginTop: 'auto' }}
                        >
                          Book Now (Est. Total: INR {selectedCategory.basePrice + prov.hourlyRate})
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Booking Form Overlay Modal */}
                {selectedProvider && (
                  <div 
                    style={{ 
                      position: 'fixed', 
                      top: 0, left: 0, right: 0, bottom: 0, 
                      background: 'rgba(0,0,0,0.7)', 
                      display: 'flex', 
                      justifyContent: 'center', 
                      alignItems: 'center',
                      zIndex: 100
                    }}
                  >
                    <div className="glass-panel" style={{ width: '90%', maxWidth: '480px', padding: '2rem' }}>
                      <h3 style={{ marginBottom: '1.5rem', fontSize: '1.35rem' }}>Configure Appointment</h3>
                      
                      <form onSubmit={submitBooking}>
                        <div className="form-group">
                          <label>Scheduled Appointment Time</label>
                          <input 
                            type="datetime-local" 
                            className="form-control"
                            value={scheduledTime}
                            onChange={(e) => setScheduledTime(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Service Address</label>
                          <textarea 
                            className="form-control"
                            rows="3"
                            placeholder="Provide your complete street address..."
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label>Select Payment Mode</label>
                          <select 
                            className="form-control" 
                            value={paymentMethod} 
                            onChange={(e) => setPaymentMethod(e.target.value)}
                          >
                            <option value="WALLET">Pay via Wallet (Pre-charge)</option>
                            <option value="COD">Cash on Delivery / Card after Service</option>
                          </select>
                        </div>

                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', marginBottom: '1.5rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            <span>Base visiting fee:</span>
                            <span>INR {selectedCategory.basePrice.toFixed(2)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.25rem 0' }}>
                            <span>Provider service rate:</span>
                            <span>INR {selectedProvider.hourlyRate.toFixed(2)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'between', fontWeight: 'bold', fontSize: '1.05rem', borderTop: '1px solid var(--border-light)', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                            <span>Total (Est.):</span>
                            <span style={{ color: 'var(--accent)' }}>INR {(selectedCategory.basePrice + selectedProvider.hourlyRate).toFixed(2)}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem' }}>
                          <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Confirm Appointment</button>
                          <button type="button" className="btn btn-secondary" onClick={() => setSelectedProvider(null)}>Cancel</button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Bookings */}
      {activeTab === 'bookings' && (
        <div>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>Your Booking History</h2>
          
          {loadingBookings ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <RefreshCw className="pulse-marker" size={32} />
            </div>
          ) : bookings.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)' }}>You haven't booked any service yet.</p>
            </div>
          ) : (
            <div className="table-container glass-panel">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Service Type</th>
                    <th>Professional</th>
                    <th>Scheduled Date</th>
                    <th>Total Price</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td>#{booking.id}</td>
                      <td style={{ fontWeight: '600' }}>{booking.serviceCategory}</td>
                      <td>{booking.providerName}</td>
                      <td>{booking.scheduledTime}</td>
                      <td>INR {booking.amount.toFixed(2)}</td>
                      <td>
                        <span className={`badge ${booking.paymentStatus === 'PAID' ? 'badge-success' : 'badge-warning'}`}>
                          {booking.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(booking.status)}`}>
                          {booking.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {/* Live Track Action */}
                          {(booking.status === 'ACCEPTED' || booking.status === 'IN_TRANSIT') && (
                            <button 
                              className="btn btn-outline"
                              onClick={() => { setTrackingBooking(booking); setTrackingDetails(null); }}
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                            >
                              Track
                            </button>
                          )}
                          {/* Rate Action */}
                          {booking.status === 'COMPLETED' && (
                            <button 
                              className="btn btn-primary"
                              onClick={() => { setRatingBooking(booking); setRatingScore(5); setRatingComment(''); }}
                              style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                            >
                              Rate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Interactive Live Tracking Modal */}
          {trackingBooking && (
            <div 
              style={{ 
                position: 'fixed', 
                top: 0, left: 0, right: 0, bottom: 0, 
                background: 'rgba(0,0,0,0.8)', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                zIndex: 100
              }}
            >
              <div className="glass-panel" style={{ width: '90%', maxWidth: '500px', padding: '2rem', textAlign: 'center' }}>
                <h3 style={{ marginBottom: '1rem', fontSize: '1.35rem' }}>Simulated Real-Time Tracking</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                  Booking #{trackingBooking.id} • {trackingBooking.serviceCategory}
                </p>

                {trackingDetails ? (
                  <div style={{ margin: '2rem 0' }}>
                    {/* Simulated Path Visual */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginBottom: '1rem' }}>
                      <span className="badge badge-info">Start</span>
                      <div style={{ flex: '1', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', position: 'relative', overflow: 'hidden', maxWidth: '200px' }}>
                        <div 
                          style={{ 
                            position: 'absolute', 
                            left: 0, top: 0, bottom: 0, 
                            background: 'linear-gradient(to right, var(--primary), var(--accent))', 
                            width: `${trackingDetails.progress}%`,
                            transition: 'width 0.5s ease'
                          }} 
                        />
                      </div>
                      <span className="badge badge-success">Destination</span>
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                      <p style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                        Status: <span style={{ color: 'var(--primary)' }}>{trackingDetails.status}</span>
                      </p>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        Progress: {trackingDetails.progress}% arrived
                      </p>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', textAlign: 'left' }}>
                      <div style={{ display: 'flex', justifyContent: 'between' }}>
                        <span>Current Coordinates:</span>
                        <span>{trackingDetails.currentLatitude?.toFixed(5)}, {trackingDetails.currentLongitude?.toFixed(5)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'between', marginTop: '0.25rem' }}>
                        <span>Target Coordinates:</span>
                        <span>{trackingDetails.destinationLatitude?.toFixed(5)}, {trackingDetails.destinationLongitude?.toFixed(5)}</span>
                      </div>
                    </div>

                    {trackingDetails.status === 'ARRIVED' && (
                      <div style={{ color: 'var(--success)', fontWeight: 'bold', marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <CheckCircle size={18} />
                        <span>Professional has arrived at your address!</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)' }}>Retrieving location telemetry...</p>
                )}

                <button 
                  className="btn btn-secondary" 
                  onClick={() => setTrackingBooking(null)}
                  style={{ marginTop: '1rem', width: '100%' }}
                >
                  Close Tracker
                </button>
              </div>
            </div>
          )}

          {/* Rating Modal */}
          {ratingBooking && (
            <div 
              style={{ 
                position: 'fixed', 
                top: 0, left: 0, right: 0, bottom: 0, 
                background: 'rgba(0,0,0,0.8)', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center',
                zIndex: 100
              }}
            >
              <div className="glass-panel" style={{ width: '90%', maxWidth: '450px', padding: '2rem' }}>
                <h3 style={{ marginBottom: '1.5rem', fontSize: '1.35rem' }}>Rate Service Provider</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                  Please share your feedback for <strong>{ratingBooking.providerName}</strong> (Booking #{ratingBooking.id}).
                </p>

                <form onSubmit={handleReviewSubmit}>
                  <div className="form-group" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                    <label>Select Rating (1 to 5 Stars)</label>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button 
                          key={star} 
                          type="button"
                          onClick={() => setRatingScore(star)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                        >
                          <Star 
                            size={32} 
                            fill={star <= ratingScore ? 'var(--warning)' : 'none'} 
                            color={star <= ratingScore ? 'var(--warning)' : 'var(--text-muted)'} 
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: '2rem' }}>
                    <label>Write Comment</label>
                    <textarea 
                      className="form-control"
                      rows="4"
                      placeholder="Share details of your experience..."
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Submit Feedback</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setRatingBooking(null)}>Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: Wallet */}
      {activeTab === 'wallet' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
          {/* Top up Panel */}
          <div className="glass-panel" style={{ padding: '2rem', height: 'fit-content' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Landmark color="var(--primary)" />
              Top Up Wallet
            </h3>
            
            <form onSubmit={handleTopUp}>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label>Amount (INR)</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  min="100" 
                  required 
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Process Top Up
              </button>
            </form>

            <div style={{ marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Card transaction simulated securely. Funds will be instantly credited to your wallet balance.
            </div>
          </div>

          {/* Transaction History Panel */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Transaction History</h3>
            
            {transactions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
                No wallet transactions recorded.
              </p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Type</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(tx.timestamp).toLocaleString()}
                        </td>
                        <td>{tx.description}</td>
                        <td>
                          <span className={`badge ${tx.type === 'CREDIT' ? 'badge-success' : 'badge-error'}`}>
                            {tx.type}
                          </span>
                        </td>
                        <td style={{ fontWeight: '700', color: tx.type === 'CREDIT' ? 'var(--success)' : 'var(--error)' }}>
                          {tx.type === 'CREDIT' ? '+' : '-'} INR {tx.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
