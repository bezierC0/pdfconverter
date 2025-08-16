import React, { createContext, useContext, useState } from 'react';

const ConversionContext = createContext({
  mode: null,
  setMode: () => {},
});

export function ConversionProvider({ children }) {
  const [mode, setMode] = useState(null);
  return (
    <ConversionContext.Provider value={{ mode, setMode }}>
      {children}
    </ConversionContext.Provider>
  );
}

export function useConversionMode() {
  return useContext(ConversionContext);
}


