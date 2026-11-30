// src/App.tsx
import { useState, useEffect } from 'react';
import { initDb } from './db/client';
import Wishlist from './components/Wishlist';
import Calendar from './components/Calendar';
import './App.css';

import { checkNotifications } from './logic/notifications';
import SettingsModal from './components/SettingsModal';

function App() {
  const [activeView, setActiveView] = useState<'US' | 'IN' | 'CALENDAR'>('US');
  const [loading, setLoading] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );

  useEffect(() => {
    initDb().then(() => {
      setLoading(false);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        checkNotifications();
      }
    });
  }, []);

  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    setNotifPermission(permission);
    if (permission === 'granted') {
      checkNotifications();
    }
  };

  if (loading) return <div className="loading">Loading Database...</div>;

  return (
    <div className="app">
      <header className="app-header">
        <div className="navbar">
          <div className="brand">
            <span className="brand-logo">📈</span>
            <span className="brand-title">Stock Connoisseur</span>
          </div>
          <div className="nav-controls">
            {'Notification' in window && notifPermission !== 'granted' && (
              <button 
                className="btn-header-pill btn-alert" 
                onClick={handleEnableNotifications}
                title="Enable notifications for earnings reports"
              >
                🔔 Alerts
              </button>
            )}
            <button 
              className="btn-header-pill btn-settings"
              onClick={() => setIsSettingsOpen(true)}
              title="API & App Settings"
            >
              ⚙️ Settings
            </button>
          </div>
        </div>

        <nav className="market-tabs" aria-label="Market and Calendar Navigation">
          <button 
            onClick={() => setActiveView('US')} 
            className={`tab-btn ${activeView === 'US' ? 'active' : ''}`}
          >
            🇺🇸 US Stocks
          </button>
          <button 
            onClick={() => setActiveView('IN')} 
            className={`tab-btn ${activeView === 'IN' ? 'active' : ''}`}
          >
            🇮🇳 Indian Stocks
          </button>
          <button 
            onClick={() => setActiveView('CALENDAR')} 
            className={`tab-btn ${activeView === 'CALENDAR' ? 'active' : ''}`}
          >
            📅 Calendar
          </button>
        </nav>
      </header>
      <main>
        {activeView === 'CALENDAR' ? <Calendar /> : <Wishlist key={refreshKey} market={activeView as 'US' | 'IN'} />}
      </main>

      {isSettingsOpen && (
        <SettingsModal 
          onClose={() => setIsSettingsOpen(false)} 
          onSettingsSaved={() => setRefreshKey(k => k + 1)} 
        />
      )}
    </div>
  );
}

export default App;
