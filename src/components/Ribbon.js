import React, { useState } from 'react';
import { useConversionMode } from '../ConversionContext';
import './Ribbon.css';

function Ribbon() {
  const [activeTab, setActiveTab] = useState('Home');
  const { mode, setMode } = useConversionMode();

  const handleAbout = () => {
    if (window.electronAPI) {
      window.electronAPI.send('show-about');
    } else {
      console.warn('electronAPI not available. Cannot show about dialog.');
    }
  };


  return (
    <div className="ribbon-container">
      <div className="ribbon-tabs">
        <button
          className={`ribbon-tab ${activeTab === 'Home' ? 'active' : ''}`}
          onClick={() => setActiveTab('Home')}
        >
          Home
        </button>
        <button
          className={`ribbon-tab ${activeTab === 'Help' ? 'active' : ''}`}
          onClick={() => setActiveTab('Help')}
        >
          Help
        </button>
      </div>
      
      <div className="ribbon-content">
        {activeTab === 'Home' && (
          <>
            <div className="ribbon-group">
              <div className="ribbon-group-title">PDF To</div>
              <div className="ribbon-buttons">
                <button
                  className={`ribbon-button ${mode === 'PDFTOJPG' ? 'selected' : ''}`}
                  onClick={() => setMode('PDFTOJPG')}
                >
                  <span>Jpg</span>
                </button>
              </div>
            </div>
            <div className="ribbon-group">
              <div className="ribbon-group-title">To PDF</div>
              <div className="ribbon-buttons">
                <button
                  className={`ribbon-button ${mode === 'MARKDOWNTOPDF' ? 'selected' : ''}`}
                  onClick={() => setMode('MARKDOWNTOPDF')}
                >
                  <span>Markdown</span>
                </button>
              </div>
            </div>
          </>
        )}
        {activeTab === 'Help' && (
          <>
            <div className="ribbon-group">
              <div className="ribbon-group-title">Help</div>
              <div className="ribbon-buttons">
                <button className="ribbon-button" onClick={handleAbout}>
                  <div className="ribbon-icon">ℹ️</div>
                  <span>About</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Ribbon;
