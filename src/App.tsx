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
      <header>
        <div className="header-top">
          <h1>Stock Connoisseur</h1>
          <div className="header-actions">
            {'Notification' in window && notifPermission !== 'granted' && (
              <button 
                className="btn-notification" 
                onClick={handleEnableNotifications}
                title="Enable notifications for earnings reports"
              >
                🔔 Notifications
              </button>
            )}
            <button 
              className="btn-settings-trigger"
              onClick={() => setIsSettingsOpen(true)}
              title="API & App Settings"
            >
              ⚙️ Settings
            </button>
          </div>
        </div>
        <div className="tabs">
          <button onClick={() => setActiveView('US')} className={activeView === 'US' ? 'active' : ''}>US Stocks</button>
          <button onClick={() => setActiveView('IN')} className={activeView === 'IN' ? 'active' : ''}>Indian Stocks</button>
          <button onClick={() => setActiveView('CALENDAR')} className={activeView === 'CALENDAR' ? 'active' : ''}>Calendar</button>
          <button onClick={() => setIsSettingsOpen(true)} className="tab-settings-btn" title="Open App & API Settings">⚙️ Settings</button>
        </div>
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
