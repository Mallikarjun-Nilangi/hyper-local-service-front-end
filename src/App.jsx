import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import CustomerDashboard from './pages/CustomerDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { api } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0.0);

  // Check user session on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const name = localStorage.getItem('name');
    const userId = localStorage.getItem('userId');

    if (token && role && name && userId) {
      setUser({
        token,
        role,
        name,
        userId: parseInt(userId, 10)
      });
    }
  }, []);

  // Sync wallet balance
  const refreshWallet = async () => {
    if (!user || user.role === 'ADMIN') return;
    try {
      const wallet = await api.getWallet(user.userId);
      if (wallet) {
        setWalletBalance(wallet.balance);
      }
    } catch (err) {
      console.error('Failed to sync wallet balance:', err);
    }
  };

  useEffect(() => {
    if (user) {
      refreshWallet();
    }
  }, [user]);

  const handleLoginSuccess = (authData) => {
    setUser({
      token: authData.token,
      role: authData.role,
      name: authData.name,
      userId: authData.userId
    });
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setIsRegistering(false);
    setWalletBalance(0);
  };

  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar 
        user={user} 
        onLogout={handleLogout} 
        walletBalance={walletBalance} 
        refreshWallet={refreshWallet} 
      />
      
      <main style={{ flex: '1', display: 'flex', flexDirection: 'column' }}>
        {!user ? (
          isRegistering ? (
            <Register 
              onRegisterSuccess={handleLoginSuccess} 
              onToggleLogin={() => setIsRegistering(false)} 
            />
          ) : (
            <Login 
              onLoginSuccess={handleLoginSuccess} 
              onToggleRegister={() => setIsRegistering(true)} 
            />
          )
        ) : (
          <>
            {user.role === 'CUSTOMER' && (
              <CustomerDashboard user={user} refreshWallet={refreshWallet} />
            )}
            {user.role === 'PROVIDER' && (
              <ProviderDashboard 
                user={user} 
                refreshWallet={refreshWallet} 
                walletBalance={walletBalance} 
              />
            )}
            {user.role === 'ADMIN' && (
              <AdminDashboard user={user} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
