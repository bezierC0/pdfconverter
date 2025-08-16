import React from 'react';
import './TitleBar.css';

function TitleBar() {
  const handleMinimize = () => {
    if (window.electronAPI) {
      window.electronAPI.send('minimize-window');
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI) {
      window.electronAPI.send('maximize-window');
    }
  };

  const handleClose = () => {
    if (window.electronAPI) {
      window.electronAPI.send('close-window');
    }
  };

  return (
    <div className="title-bar">
      <div className="title-bar-left">
        <div className="title-bar-title">PDF Converter</div>
      </div>
      <div className="title-bar-right">
        <button className="title-bar-button minimize" onClick={handleMinimize}>
          <span>─</span>
        </button>
        <button className="title-bar-button maximize" onClick={handleMaximize}>
          <span>□</span>
        </button>
        <button className="title-bar-button close" onClick={handleClose}>
          <span>×</span>
        </button>
      </div>
    </div>
  );
}

export default TitleBar;
