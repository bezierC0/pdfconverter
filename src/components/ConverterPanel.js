import React, { useMemo, useState } from 'react';
import { useConversionMode } from '../ConversionContext';
import './ConverterPanel.css';

function ConverterPanel() {
  const [files, setFiles] = useState([]); // { name, path }
  const [outputDir, setOutputDir] = useState('');
  const { mode } = useConversionMode();
  const [status, setStatus] = useState(null); // { type: 'info'|'error'|'success', message }
  const [isRunning, setIsRunning] = useState(false);

  const handleAddFiles = async () => {
    try {
      if (!window.electronAPI?.invoke) {
        console.warn('electronAPI.invoke not available');
        return;
      }
      const result = await window.electronAPI.invoke('dialog-open-files');
      if (result && !result.canceled && Array.isArray(result.filePaths)) {
        const next = result.filePaths.map((p) => ({
          path: p,
          name: p.split(/\\\\|\//).pop(),
        }));
        setFiles((prev) => {
          const existing = new Set(prev.map((f) => f.path));
          const merged = [...prev];
          for (const f of next) if (!existing.has(f.path)) merged.push(f);
          return merged;
        });
      }
    } catch (err) {
      console.error('Failed to add files', err);
    }
  };

  const handleClearFiles = () => setFiles([]);

  const handleChooseOutputDir = async () => {
    try {
      if (!window.electronAPI?.invoke) return;
      const result = await window.electronAPI.invoke('dialog-open-output-dir');
      if (result && !result.canceled && result.filePaths && result.filePaths[0]) {
        setOutputDir(result.filePaths[0]);
      }
    } catch (err) {
      console.error('Failed to choose output dir', err);
    }
  };

  const isStartEnabled = useMemo(() => files.length > 0 && !!outputDir && !!mode, [files, outputDir, mode]);

  const handleStart = () => {
    if (!isStartEnabled) return;
    setStatus({ type: 'info', message: 'Converting…' });
    setIsRunning(true);
    if (window.electronAPI) {
      window.electronAPI.send('start-conversion', { mode, files, outputDir });
    }
  };

  // subscribe conversion done once mounted
  React.useEffect(() => {
    if (!window.electronAPI?.on) return;
    const handler = (payload) => {
      setIsRunning(false);
      if (payload?.ok) {
        setStatus({ type: 'success', message: 'Conversion finished successfully.' });
      } else {
        setStatus({ type: 'error', message: `Conversion failed: ${payload?.error || 'Unknown error'}` });
      }
    };
    window.electronAPI.on('conversion-done', handler);
  }, []);

  return (
    <div className="converter-container">
      <div className="left-panel">
        <div className="panel-header">
          <div className="panel-title">Files</div>
          <div className="panel-actions">
            <button className="btn" onClick={handleAddFiles}>Add</button>
            <button className="btn outlined" onClick={handleClearFiles}>Clear</button>
          </div>
        </div>
        <div className="table">
          <div className="thead">
            <div className="th name">Name</div>
            <div className="th path">Path</div>
          </div>
          <div className="tbody">
            {files.length === 0 ? (
              <div className="empty">No files. Click Add to choose files.</div>
            ) : (
              files.map((f) => (
                <div className="tr" key={f.path}>
                  <div className="td name" title={f.name}>{f.name}</div>
                  <div className="td path" title={f.path}>{f.path}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="right-panel">
        <div className="form-item">
          <label className="label">Mode</label>
          <div className="mode-pill">{mode ?? 'Please choose a mode from the ribbon'}</div>
        </div>
        <div className="form-item">
          <label className="label">Output directory</label>
          <div className="output-row">
            <input className="output-input" type="text" readOnly value={outputDir} placeholder="Choose a directory..." />
            <button className="btn" onClick={handleChooseOutputDir}>Browse</button>
          </div>
        </div>

        <div className="form-item">
          <button className="btn primary start" disabled={!isStartEnabled || isRunning} onClick={handleStart}>{isRunning ? 'Running…' : 'Start'}</button>
        </div>

        {status && (
          <div className={`alert ${status.type}`}>{status.message}</div>
        )}
      </div>
    </div>
  );
}

export default ConverterPanel;


