import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Calendar, ShieldAlert, Award, FileText, CheckCircle, ArrowRight, RefreshCw, Star, MapPin } from 'lucide-react';

export default function ProviderDashboard({ user, refreshWallet, walletBalance }) {
  const [activeTab, setActiveTab] = useState('schedule'); // schedule, kyc, earnings
  const [profile, setProfile] = useState(null);
  
  // Bookings list
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [trackingMap, setTrackingMap] = useState({}); // bookingId -> tracking details

  // KYC form states
  const [docUrl, setDocUrl] = useState('');
  const [kycSubmitted, setKycSubmitted] = useState(false);

  // Earnings/transactions list
  const [transactions, setTransactions] = useState([]);

  // Load Profile on mount
  const loadProfile = async () => {
    try {
      const data = await api.getProviderProfile(user.userId);
      if (data) setProfile(data);
    } catch (err) {
      console.error('Failed to load provider profile:', err);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleToggleStatus = async (status) => {
    try {
      await api.updateProviderStatus(user.userId, status);
      loadProfile();
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    }
  };

  // Load bookings for provider
  const loadBookings = async () => {
    setLoadingBookings(true);
    try {
      const data = await api.getProviderBookings(user.userId);
      setBookings(data || []);
      
      // Load tracking status for each booking
      const trackingPromises = (data || []).map(async (bk) => {
        if (bk.status === 'ACCEPTED' || bk.status === 'IN_TRANSIT') {
          try {
            const track = await api.getTracking(bk.id);
            return { bookingId: bk.id, track };
          } catch (e) {
            return null;
          }
        }
        return null;
      });

      const trackingResults = await Promise.all(trackingPromises);
      const newMap = {};
      trackingResults.forEach((res) => {
        if (res) newMap[res.bookingId] = res.track;
      });
      setTrackingMap(newMap);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'schedule') {
      loadBookings();
    } else if (activeTab === 'earnings') {
      loadTransactions();
    }
  }, [activeTab]);

  const handleBookingAction = async (bookingId, status) => {
    try {
      await api.updateBookingStatus(bookingId, status);
      
      // Send notification alert to customer
      try {
        const msg = status === 'ACCEPTED' 
          ? `Your booking request #${bookingId} was accepted by ${user.name}!` 
          : `Your booking request #${bookingId} was declined.`;
        await api.sendNotificationDirectly(bookings.find(b => b.id === bookingId).customerId, 'CUSTOMER', msg);
      } catch (notifErr) {}

      loadBookings();
      refreshWallet();
    } catch (err) {
      alert('Failed to update booking: ' + err.message);
    }
  };

  const handleStartTransit = async (bookingId) => {
    try {
      await api.updateTrackingStatus(bookingId, 'IN_TRANSIT');
      await api.updateBookingStatus(bookingId, 'ACCEPTED'); // make sure in active state
      
      // Update local tracking status
      loadBookings();
      alert('Simulating driver transit: Customer will see provider moving live towards destination on their dashboard!');
    } catch (err) {
      alert('Failed to start transit: ' + err.message);
    }
  };

  const handleCompleteJob = async (bookingId) => {
    try {
      // Mark booking as completed.
      // This will trigger payment (auto wallet transfer if supported, or direct charge fallback)
      await api.updateBookingStatus(bookingId, 'COMPLETED');
      
      // Direct REST payment trigger (fallback in case Kafka is not running)
      const targetBooking = bookings.find(b => b.id === bookingId);
      if (targetBooking && targetBooking.paymentStatus === 'PENDING') {
        try {
          await api.chargeBookingDirectly(targetBooking.customerId, user.userId, targetBooking.amount, bookingId);
        } catch (payErr) {
          console.warn('Simulated fallback payment failed (possibly processed via Kafka or already paid):', payErr.message);
        }
      }

      await api.updateTrackingStatus(bookingId, 'COMPLETED');

      alert('Job marked as COMPLETED! Service fee credited to your wallet.');
      loadBookings();
      refreshWallet();
    } catch (err) {
      alert('Failed to complete job: ' + err.message);
    }
  };

  // Load earnings transactions
  const loadTransactions = async () => {
    try {
      const data = await api.getTransactions(user.userId);
      setTransactions(data || []);
    } catch (err) {
      console.error('Failed to load transactions:', err);
    }
  };

  const submitKyc = async (e) => {
    e.preventDefault();
    if (!docUrl) return;
    try {
      await api.submitProviderKyc(user.userId, docUrl);
      setKycSubmitted(true);
      loadProfile();
      alert('KYC Document submitted. An admin will review it shortly.');
    } catch (err) {
      alert('KYC submission failed: ' + err.message);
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

  if (!profile) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem' }}>
        <RefreshCw className="pulse-marker" size={32} />
        <p style={{ color: 'var(--text-secondary)' }}>Loading profile telemetry...</p>
      </div>
    );
  }

  const isApproved = profile.kycStatus === 'APPROVED';

  return (
    <div className="main-content">
      {/* Provider Details Summary banner */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{user.name}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Category: <strong>{profile.serviceCategory}</strong> • Experience: {profile.experience} years
          </p>
        </div>

        {/* Live availability toggle */}
        {isApproved ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Status:</span>
            <div style={{ display: 'flex', background: 'var(--bg-primary)', borderRadius: '8px', padding: '0.25rem', border: '1px solid var(--border-light)' }}>
              {['AVAILABLE', 'OFFLINE'].map((status) => (
                <button 
                  key={status}
                  onClick={() => handleToggleStatus(status)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    fontSize: '0.8rem',
                    borderRadius: '6px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    background: profile.availabilityStatus === status 
                      ? (status === 'AVAILABLE' ? 'var(--success)' : 'var(--text-muted)') 
                      : 'transparent',
                    color: profile.availabilityStatus === status ? 'white' : 'var(--text-secondary)'
                  }}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="badge badge-warning" style={{ padding: '0.5rem 1rem' }}>
            KYC Compliance Required to Work
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem' }}>
        <button 
          onClick={() => setActiveTab('schedule')} 
          className={`btn ${activeTab === 'schedule' ? 'btn-primary' : 'btn-secondary'}`}
          disabled={!isApproved}
        >
          My Schedule
        </button>
        <button 
          onClick={() => setActiveTab('kyc')} 
          className={`btn ${activeTab === 'kyc' ? 'btn-primary' : 'btn-secondary'}`}
        >
          KYC Compliance
        </button>
        <button 
          onClick={() => setActiveTab('earnings')} 
          className={`btn ${activeTab === 'earnings' ? 'btn-primary' : 'btn-secondary'}`}
          disabled={!isApproved}
        >
          Earnings
        </button>
      </div>

      {/* Tab: Schedule */}
      {activeTab === 'schedule' && isApproved && (
        <div>
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.5rem' }}>Active Customer Requests</h2>

          {loadingBookings ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <RefreshCw className="pulse-marker" size={32} />
            </div>
          ) : bookings.length === 0 ? (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)' }}>No booking requests assigned to you.</p>
            </div>
          ) : (
            <div className="table-container glass-panel">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Customer Name</th>
                    <th>Date Scheduled</th>
                    <th>Address</th>
                    <th>Service Fare</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking) => {
                    const track = trackingMap[booking.id];
                    return (
                      <tr key={booking.id}>
                        <td>#{booking.id}</td>
                        <td style={{ fontWeight: '600' }}>{booking.customerName}</td>
                        <td>{booking.scheduledTime}</td>
                        <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {booking.address}
                        </td>
                        <td>INR {booking.amount.toFixed(2)}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(booking.status)}`}>
                            {booking.status}
                          </span>
                        </td>
                        <td>
                          {booking.status === 'PENDING' && (
                            <div style={{ display: 'flex', gap: '0.25rem' }}>
                              <button 
                                onClick={() => handleBookingAction(booking.id, 'ACCEPTED')}
                                className="btn btn-primary"
                                style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                              >
                                Accept
                              </button>
                              <button 
                                onClick={() => handleBookingAction(booking.id, 'REJECTED')}
                                className="btn btn-secondary"
                                style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                              >
                                Decline
                              </button>
                            </div>
                          )}
                          
                          {booking.status === 'ACCEPTED' && (
                            <div>
                              {!track || track.status === 'PENDING' ? (
                                <button 
                                  onClick={() => handleStartTransit(booking.id)}
                                  className="btn btn-outline"
                                  style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                                >
                                  <span>Start Transit</span>
                                  <ArrowRight size={14} />
                                </button>
                              ) : track.status === 'IN_TRANSIT' ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 'bold' }}>
                                    Moving ({track.progress}%)
                                  </span>
                                  <button 
                                    onClick={loadBookings}
                                    className="btn btn-secondary"
                                    style={{ padding: '0.25rem' }}
                                    title="Reload GPS simulation state"
                                  >
                                    <RefreshCw size={12} />
                                  </button>
                                </div>
                              ) : track.status === 'ARRIVED' ? (
                                <button 
                                  onClick={() => handleCompleteJob(booking.id)}
                                  className="btn btn-primary"
                                  style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', background: 'var(--success)', color: 'white' }}
                                >
                                  Complete Job
                                </button>
                              ) : null}
                            </div>
                          )}
                          
                          {booking.status === 'COMPLETED' && (
                            <span style={{ fontSize: '0.85rem', color: 'var(--success)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <CheckCircle size={14} /> Job Finished
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab: KYC Compliance */}
      {activeTab === 'kyc' && (
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText color="var(--primary)" />
              KYC Document Verification
            </h3>

            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span>Compliance Status:</span>
              <span className={`badge ${
                profile.kycStatus === 'APPROVED' ? 'badge-success' :
                profile.kycStatus === 'PENDING' ? 'badge-warning' : 'badge-error'
              }`} style={{ padding: '0.4rem 1rem', fontSize: '0.9rem' }}>
                {profile.kycStatus}
              </span>
            </div>

            {profile.kycStatus === 'APPROVED' && (
              <div 
                style={{ 
                  background: 'var(--success-bg)', 
                  border: '1px solid var(--success)', 
                  borderRadius: '8px', 
                  padding: '1rem',
                  color: 'var(--text-primary)',
                  fontSize: '0.9rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <CheckCircle color="var(--success)" size={20} />
                <span>Verification successful! You are authorized to accept bookings.</span>
              </div>
            )}

            {profile.kycStatus === 'PENDING' && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.6' }}>
                Your document has been sent for review. An administrator will verify your profile within 24 hours.
                If you are running in local dev mode, switch to the <strong>Admin role</strong> account to instantly click approve!
              </p>
            )}

            {(profile.kycStatus === 'REJECTED' || !profile.kycDocumentUrl) && (
              <form onSubmit={submitKyc}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                  Please upload a verification document. For local sandbox evaluation, you can enter any document reference number or mockup URL below.
                </p>

                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <label>Identity Document (Aadhar / PAN / Driving License URL or Number)</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. IN-AADHAR-9876-5432-1090"
                    value={docUrl}
                    onChange={(e) => setDocUrl(e.target.value)}
                    required 
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Submit Compliance Document
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Tab: Earnings */}
      {activeTab === 'earnings' && isApproved && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
          <div className="glass-panel" style={{ padding: '2rem', height: 'fit-content', textAlign: 'center' }}>
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '0.5rem' }}>Total Wallet Balance</h3>
            <div style={{ fontSize: '2.25rem', fontWeight: '800', color: 'var(--success)', fontFamily: 'var(--font-display)', margin: '1rem 0' }}>
              INR {walletBalance?.toFixed(2) || '0.00'}
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Wallet balances auto-credit upon job completion. Withdrawals are processed to registered bank accounts daily.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Earnings Statements</h3>
            {transactions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
                No payout transactions recorded yet.
              </p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Reference</th>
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
