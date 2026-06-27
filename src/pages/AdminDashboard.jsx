import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Users, ShieldCheck, DollarSign, Award, AlertCircle, Check, X, RefreshCw } from 'lucide-react';

export default function AdminDashboard({ user }) {
  const [pendingProviders, setPendingProviders] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Mock complaints list
  const [complaints, setComplaints] = useState([
    { id: 101, customerName: 'Aarav Mehta', providerName: 'Ramesh Kumar', category: 'Plumbing', issue: 'Provider arrived 30 minutes late', status: 'OPEN' },
    { id: 102, customerName: 'Neha Sharma', providerName: 'Vikram Singh', category: 'Electrical Repair', issue: 'Base visiting fee disputes', status: 'OPEN' },
    { id: 103, customerName: 'Rajesh Patel', providerName: 'Pooja Sen', category: 'Beauty Services', issue: 'Incorrect wallet billing charge', status: 'RESOLVED' }
  ]);

  const loadPendingKyc = async () => {
    setLoading(true);
    try {
      const data = await api.getPendingKyc();
      setPendingProviders(data || []);
    } catch (err) {
      console.error('Failed to load pending KYC:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingKyc();
  }, []);

  const handleKycApproval = async (userId, approve) => {
    try {
      await api.approveKyc(userId, approve);
      
      // Send notification alert to provider
      try {
        const msg = approve 
          ? 'Congratulations! Your profile KYC has been approved. You are now live!' 
          : 'Your KYC submission was rejected. Please re-submit valid document details.';
        await api.sendNotificationDirectly(userId, 'PROVIDER', msg);
      } catch (notifErr) {}

      loadPendingKyc();
      alert(`Provider KYC has been ${approve ? 'APPROVED' : 'REJECTED'} successfully!`);
    } catch (err) {
      alert('Action failed: ' + err.message);
    }
  };

  const handleResolveComplaint = (id) => {
    setComplaints(complaints.map(c => c.id === id ? { ...c, status: 'RESOLVED' } : c));
    alert(`Complaint ticket #${id} marked as RESOLVED.`);
  };

  return (
    <div className="main-content">
      <h2 style={{ fontSize: '1.75rem', marginBottom: '2rem' }}>Platform Administrator Dashboard</h2>

      {/* Analytics stats row */}
      <div 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
          gap: '1.5rem', 
          marginBottom: '2.5rem' 
        }}
      >
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--primary-glow)', color: 'var(--primary)' }}>
            <Users size={24} />
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Registered Users</span>
            <span style={{ fontSize: '1.5rem', fontWeight: '700' }}>1,248</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--success-bg)', color: 'var(--success)' }}>
            <ShieldCheck size={24} />
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Active Professionals</span>
            <span style={{ fontSize: '1.5rem', fontWeight: '700' }}>148</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--accent-glow)', color: 'var(--accent)' }}>
            <DollarSign size={24} />
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Platform Revenue</span>
            <span style={{ fontSize: '1.5rem', fontWeight: '700' }}>INR 24,850</span>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '0.75rem', borderRadius: '12px', background: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <AlertCircle size={24} />
          </div>
          <div>
            <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Bookings Served</span>
            <span style={{ fontSize: '1.5rem', fontWeight: '700' }}>3,120</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '2rem' }}>
        {/* Left Side: Pending KYC Reviews */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.25rem' }}>Provider Verification Queue</h3>
            <button 
              onClick={loadPendingKyc} 
              className="btn btn-secondary" 
              style={{ padding: '0.4rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <RefreshCw size={14} />
            </button>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <RefreshCw className="pulse-marker" size={24} />
            </div>
          ) : pendingProviders.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem 0' }}>
              No service providers awaiting verification.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {pendingProviders.map((prov) => (
                <div 
                  key={prov.id} 
                  style={{ 
                    padding: '1rem', 
                    borderRadius: '10px', 
                    background: 'rgba(255,255,255,0.02)', 
                    border: '1px solid var(--border-light)' 
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'start', marginBottom: '0.5rem' }}>
                    <div>
                      <h4 style={{ fontSize: '1.05rem' }}>{prov.user.name}</h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Category: {prov.serviceCategory} • Exp: {prov.experience} Years
                      </p>
                    </div>
                    <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--success)' }}>
                      INR {prov.hourlyRate}/hr
                    </span>
                  </div>

                  <div 
                    style={{ 
                      fontSize: '0.8rem', 
                      padding: '0.5rem', 
                      background: 'rgba(0,0,0,0.2)', 
                      borderRadius: '6px', 
                      color: 'var(--text-primary)',
                      marginBottom: '0.75rem',
                      fontFamily: 'monospace',
                      wordBreak: 'break-all'
                    }}
                  >
                    Doc Ref: {prov.kycDocumentUrl || 'No Document URL submitted'}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      onClick={() => handleKycApproval(prov.user.id, true)} 
                      className="btn btn-primary"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', flex: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                    >
                      <Check size={14} /> Approve Live
                    </button>
                    <button 
                      onClick={() => handleKycApproval(prov.user.id, false)} 
                      className="btn btn-secondary"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', flex: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                    >
                      <X size={14} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Complaint Handling Panel */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Complaint Log</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {complaints.map((ticket) => (
              <div 
                key={ticket.id} 
                style={{ 
                  padding: '1rem', 
                  borderRadius: '10px', 
                  background: 'rgba(255,255,255,0.01)', 
                  border: '1px solid var(--border-light)' 
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                    Ticket #{ticket.id} • {ticket.category}
                  </span>
                  <span className={`badge ${ticket.status === 'RESOLVED' ? 'badge-success' : 'badge-warning'}`}>
                    {ticket.status}
                  </span>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                  "{ticket.issue}"
                </p>

                <div 
                  style={{ 
                    fontSize: '0.75rem', 
                    color: 'var(--text-secondary)', 
                    display: 'flex', 
                    justifyContent: 'between',
                    alignItems: 'center',
                    borderTop: '1px solid var(--border-light)',
                    paddingTop: '0.5rem'
                  }}
                >
                  <span>C: {ticket.customerName} | P: {ticket.providerName}</span>
                  {ticket.status === 'OPEN' && (
                    <button 
                      onClick={() => handleResolveComplaint(ticket.id)}
                      className="btn btn-outline"
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
