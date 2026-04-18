import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Layout/Sidebar';
import Header from './components/Layout/Header';
import LogInteractionScreen from './components/LogInteraction/LogInteractionScreen';
import HCPListScreen from './components/HCP/HCPListScreen';
import DashboardScreen from './components/Dashboard/DashboardScreen';
import InteractionListScreen from './components/Interaction/InteractionListScreen';
import './index.css';

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        <Header />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardScreen />} />
            <Route path="/log-interaction" element={<LogInteractionScreen />} />
            <Route path="/hcps" element={<HCPListScreen />} />
            <Route path="/interactions" element={<InteractionListScreen />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;