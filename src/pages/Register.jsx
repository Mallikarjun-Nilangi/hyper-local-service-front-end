import React, { useState } from 'react';
import { api } from '../services/api';
import { Mail, Lock, User as UserIcon, Phone, MapPin, Briefcase, DollarSign, Award } from 'lucide-react';

export default function Register({ onRegisterSuccess, onToggleLogin }) {
  const [role, setRole] = useState('CUSTOMER'); // CUSTOMER or PROVIDER
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  
  // Provider Specific fields
  const [category, setCategory] = useState('Electrical Repair');
  const [experience, setExperience] = useState('2');
  const [hourlyRate, setHourlyRate] = useState('200');
  const [lat, setLat] = useState('12.9716');
  const [lon, setLon] = useState('77.5946');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDetectLocation = () => {
    // Generate mock coordinates near Bengaluru city center
    const randomLat = 12.90 + Math.random() * 0.15;
    const randomLon = 77.50 + Math.random() * 0.15;
    setLat(randomLat.toFixed(6));
    setLon(randomLon.toFixed(6));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || !name) {
      setError('Please fill in all basic fields.');
      return;
    }
    setError('');
    setLoading(true);

    const payload = {
      email,
      password,
      name,
      phoneNumber,
      role,
      ...(role === 'PROVIDER' ? {
        serviceCategory: category,
        experience: parseInt(experience, 10),
        hourlyRate: parseFloat(hourlyRate),
        latitude: parseFloat(lat),
        longitude: parseFloat(lon)
      } : {})
    };

    try {
      const response = await api.register(payload);
      if (response && response.token) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('userId', response.userId);
        localStorage.setItem('role', response.role);
        localStorage.setItem('name', response.name);
        onRegisterSuccess(response);
      } else {
        setError('Registration failed: Invalid response.');
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Check details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '90vh', padding: '2rem 0' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '520px', padding: '2.5rem 2.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Create Account</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Join the hyperlocal service marketplace</p>
          
          {/* Role selector buttons */}
          <div 
            style={{ 
              display: 'flex', 
              background: 'var(--bg-primary)', 
              borderRadius: '8px', 
              padding: '0.25rem', 
              marginTop: '1.5rem',
              border: '1px solid var(--border-light)'
            }}
          >
            <button 
              type="button"
              onClick={() => setRole('CUSTOMER')}
              style={{
                flex: '1',
                padding: '0.6rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: '600',
                background: role === 'CUSTOMER' ? 'var(--primary)' : 'transparent',
                color: role === 'CUSTOMER' ? 'white' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
            >
              Customer
            </button>
            <button 
              type="button"
              onClick={() => setRole('PROVIDER')}
              style={{
                flex: '1',
                padding: '0.6rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: '600',
                background: role === 'PROVIDER' ? 'var(--primary)' : 'transparent',
                color: role === 'PROVIDER' ? 'white' : 'var(--text-secondary)',
                transition: 'all 0.2s'
              }}
            >
              Service Provider
            </button>
          </div>
        </div>

        {error && (
          <div 
            style={{ 
              backgroundColor: 'var(--error-bg)', 
              color: 'var(--error)', 
              padding: '0.75rem 1rem', 
              borderRadius: '8px', 
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              border: '1px solid rgba(239, 68, 68, 0.2)'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <div style={{ position: 'relative' }}>
              <UserIcon size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{ paddingLeft: '2.75rem' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                type="email" 
                className="form-control" 
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '2.75rem' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Phone Number</label>
            <div style={{ position: 'relative' }}>
              <Phone size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                type="tel" 
                className="form-control" 
                placeholder="+91 9876543210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                style={{ paddingLeft: '2.75rem' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input 
                type="password" 
                className="form-control" 
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '2.75rem' }}
                required
              />
            </div>
          </div>

          {/* Provider Specific fields */}
          {role === 'PROVIDER' && (
            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--primary)' }}>Professional Details</h3>
              
              <div className="form-group">
                <label>Service Category</label>
                <div style={{ position: 'relative' }}>
                  <Briefcase size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                  <select 
                    className="form-control"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{ paddingLeft: '2.75rem' }}
                  >
                    <option value="Electrical Repair">Electrical Repair</option>
                    <option value="Plumbing">Plumbing</option>
                    <option value="House Cleaning">House Cleaning</option>
                    <option value="Appliance Repair">Appliance Repair</option>
                    <option value="Beauty Services">Beauty Services</option>
                    <option value="Painting">Painting</option>
                    <option value="Home Maintenance">Home Maintenance</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Experience (Years)</label>
                  <div style={{ position: 'relative' }}>
                    <Award size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                    <input 
                      type="number" 
                      className="form-control"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      style={{ paddingLeft: '2.75rem' }}
                      min="0"
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ flex: 1 }}>
                  <label>Hourly Rate (INR)</label>
                  <div style={{ position: 'relative' }}>
                    <DollarSign size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
                    <input 
                      type="number" 
                      className="form-control"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      style={{ paddingLeft: '2.75rem' }}
                      min="50"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>Location Coordinates (Lat, Lon)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <div style={{ position: 'relative', flex: '1' }}>
                    <MapPin size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Lat" 
                      value={lat} 
                      onChange={(e) => setLat(e.target.value)}
                      style={{ paddingLeft: '2.25rem' }}
                      required 
                    />
                  </div>
                  <div style={{ position: 'relative', flex: '1' }}>
                    <MapPin size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Lon" 
                      value={lon} 
                      onChange={(e) => setLon(e.target.value)}
                      style={{ paddingLeft: '2.25rem' }}
                      required 
                    />
                  </div>
                  <button 
                    type="button" 
                    className="btn btn-secondary"
                    onClick={handleDetectLocation}
                    style={{ fontSize: '0.85rem' }}
                  >
                    Locate
                  </button>
                </div>
              </div>
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '0.85rem', marginTop: '1rem' }}
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Already have an account? </span>
          <button 
            onClick={onToggleLogin}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'var(--primary)', 
              fontWeight: '600', 
              cursor: 'pointer', 
              textDecoration: 'underline' 
            }}
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
