import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { LogOut, Wallet, Bell, User as UserIcon } from 'lucide-react';

export default function Navbar({ user, onLogout, walletBalance, refreshWallet }) {
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  // Poll for notifications every 5 seconds if logged in
  useEffect(() => {
    if (!user) return;
    
    const fetchNotifications = async () => {
      try {
        const data = await api.getUserNotifications(user.userId);
        if (data) setNotifications(data);
      } catch (err) {
        console.error('Failed to load notifications:', err);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [user]);

  // Click outside listener for notifications dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatTime = (timeString) => {
    try {
      const d = new Date(timeString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  return (
    <header className="header-bar">
      <div className="logo">
        HyperLocal<span>Service</span>
      </div>

      {user && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          {/* Wallet Balance (for Customers & Providers) */}
          {user.role !== 'ADMIN' && (
            <div 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem', 
                background: 'var(--bg-tertiary)', 
                padding: '0.5rem 1rem', 
                borderRadius: '8px', 
                border: '1px solid var(--border-light)',
                fontSize: '0.9rem',
                fontWeight: '600'
              }}
            >
              <Wallet size={16} color="var(--primary)" />
              <span>Wallet: ${walletBalance?.toFixed(2) || '0.00'}</span>
            </div>
          )}

          {/* Notifications Icon & Dropdown */}
          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                position: 'relative',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <Bell size={20} className={notifications.length > 0 ? 'pulse-marker' : ''} />
              {notifications.length > 0 && (
                <span 
                  style={{
                    position: 'absolute',
                    top: '-5px',
                    right: '-5px',
                    background: 'var(--error)',
                    color: 'white',
                    fontSize: '0.65rem',
                    padding: '0.15rem 0.35rem',
                    borderRadius: '50%',
                    fontWeight: 'bold'
                  }}
                >
                  {notifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div 
                className="glass-panel"
                style={{
                  position: 'absolute',
                  right: '0',
                  top: '2.5rem',
                  width: '320px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  zIndex: '1000',
                  padding: '1rem',
                  borderRadius: '12px'
                }}
              >
                <h4 style={{ marginBottom: '0.75rem', fontSize: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>
                  Notifications
                </h4>
                {notifications.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1rem 0' }}>
                    No new notifications
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {notifications.map((notif) => (
                      <div 
                        key={notif.id} 
                        style={{ 
                          fontSize: '0.85rem', 
                          padding: '0.5rem', 
                          borderRadius: '6px', 
                          background: 'rgba(255,255,255,0.02)',
                          borderLeft: '3px solid var(--primary)'
                        }}
                      >
                        <p style={{ color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{notif.message}</p>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {formatTime(notif.timestamp)} • {notif.type}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* User Info & Profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div 
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary), var(--accent))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 'bold',
                fontSize: '0.9rem'
              }}
            >
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <span style={{ fontSize: '0.9rem', fontWeight: '500', color: 'var(--text-primary)' }}>
              {user.name} ({user.role})
            </span>
          </div>

          {/* Logout Button */}
          <button 
            onClick={onLogout} 
            className="btn btn-secondary" 
            style={{ padding: '0.5rem', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            title="Log Out"
          >
            <LogOut size={16} color="var(--error)" />
          </button>
        </div>
      )}
    </header>
  );
}
