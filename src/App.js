import React from 'react';
import './App.css';
import TitleBar from './components/TitleBar';
import Ribbon from './components/Ribbon';
import ConverterPanel from './components/ConverterPanel';
import { ConversionProvider } from './ConversionContext';

function App() {
  return (
    <div className="App">
      <ConversionProvider>
        <TitleBar />
        <Ribbon />
        <div className="main-content">
          <ConverterPanel />
        </div>
      </ConversionProvider>
    </div>
  );
}

export default App;
