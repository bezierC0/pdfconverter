const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    resizable: true,
    maximizable: true,
    fullscreenable: false,
    icon: path.join(__dirname, 'assets', 'icons','logo.png'),
    frame: false, 
    titleBarStyle: 'hidden', 
    titleBarOverlay: false, 
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Remove default menu bar
  Menu.setApplicationMenu(null);

  mainWindow.loadFile('dist/index.html');

  // IPC Handlers
  ipcMain.on('app-exit', () => {
    app.quit();
  });

  ipcMain.on('show-about', () => {
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'About PDF Converter',
      message: 'PDF Converter Application',
      detail: 'Version 0.0.1',
      buttons: ['OK']
    });
  });

  // Dialog invocations
  ipcMain.handle('dialog-open-files', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select files',
      properties: ['openFile', 'multiSelections'],
    });
    return result;
  });

  ipcMain.handle('dialog-open-output-dir', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Select output directory',
      properties: ['openDirectory', 'createDirectory'],
    });
    return result;
  });

  // 窗口控制
  ipcMain.on('minimize-window', () => {
    mainWindow.minimize();
  });

  // Conversion registry and dispatcher
  const fs = require('fs');
  const pathModule = require('path');

  class NodeCanvasFactory {
    create(width, height) {
      // Lazy require to avoid startup crashes when dependency is missing
      const { createCanvas } = require('canvas');
      const canvas = createCanvas(width, height);
      const context = canvas.getContext('2d');
      return { canvas, context };
    }
    reset(canvasAndContext, width, height) {
      canvasAndContext.canvas.width = width;
      canvasAndContext.canvas.height = height;
    }
    destroy(canvasAndContext) {
      canvasAndContext.canvas.width = 0;
      canvasAndContext.canvas.height = 0;
      canvasAndContext.canvas = null;
      canvasAndContext.context = null;
    }
  }

  const registry = {
    // XXXTOPDF
    MARKDOWNTOPDF: async ({ files, outputDir }) => {
      let PDFDocument;
      try {
        PDFDocument = require('pdfkit');
      } catch (e) {
        return { ok: false, error: 'Missing dependency: pdfkit. Please run npm install.' };
      }

      let Lexer;
      try {
        ({ Lexer } = require('marked'));
      } catch (_) {
        // Optional: fallback to plain text rendering when marked is unavailable
      }

      const outputs = [];
      for (const f of files) {
        if (!/\.md$/i.test(f.path)) continue; // 模式校验
        const content = fs.readFileSync(f.path, 'utf8');
        const outPath = pathModule.join(outputDir, `${pathModule.parse(f.path).name}.pdf`);
        await new Promise((resolve, reject) => {
          try {
            const doc = new PDFDocument({ size: 'A4', margin: 50 });
            const stream = fs.createWriteStream(outPath);
            doc.pipe(stream);

            if (Lexer) {
              // 简单 Markdown 渲染（离线）：标题、段落、列表
              const tokens = Lexer.lex(content);
              const writeParagraph = (text) => {
                doc.fontSize(12).text(text, { align: 'left' });
                doc.moveDown(0.5);
              };
              tokens.forEach((t) => {
                if (t.type === 'heading') {
                  const size = t.depth === 1 ? 22 : t.depth === 2 ? 18 : 16;
                  doc.moveDown(0.3);
                  doc.fontSize(size).text(t.text, { align: 'left' });
                  doc.moveDown(0.5);
                } else if (t.type === 'paragraph') {
                  writeParagraph(t.text);
                } else if (t.type === 'list') {
                  t.items.forEach((it) => {
                    doc.fontSize(12).text(`• ${it.text}`, { align: 'left', indent: 10 });
                  });
                  doc.moveDown(0.5);
                } else if (t.type === 'code') {
                  const code = t.text.replace(/\r?\n/g, '\n');
                  doc.font('Courier').fontSize(10).text(code, {
                    align: 'left',
                    width: 500,
                    fill: true,
                  });
                  doc.font('Helvetica');
                  doc.moveDown(0.5);
                }
              });
            } else {
              // Fallback: plain text
              doc.fontSize(12).text(content, { align: 'left' });
            }

            doc.end();
            stream.on('finish', () => { outputs.push(outPath); resolve(); });
            stream.on('error', reject);
          } catch (e) { reject(e); }
        });
      }
      return { ok: true, outputs };
    },

    // PDFTOXXX
    PDFTOJPG: async ({ files, outputDir }) => {
      const outputs = [];
      const errors = [];
      for (const f of files) {
        if (!/\.pdf$/i.test(f.path)) continue; // 模式校验
        try {
          // Lazy import so missing dependency will not crash startup
          const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
          try {
            // Worker setup - not critical for basic functionality
            const workerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');
            // Convert Windows path to file:// URL for ESM compatibility
            const workerUrl = pathModule.resolve(workerPath).replace(/\\/g, '/');
            pdfjsLib.GlobalWorkerOptions.workerSrc = `file:///${workerUrl}`;
          } catch (_) {
            // Fallback: disable worker if setup fails
            pdfjsLib.GlobalWorkerOptions.workerSrc = null;
          }
          const data = new Uint8Array(fs.readFileSync(f.path));
          const loadingTask = pdfjsLib.getDocument({ data, disableFontFace: true });
          const pdfDocument = await loadingTask.promise;
          const total = pdfDocument.numPages;
          for (let pageNum = 1; pageNum <= total; pageNum += 1) {
            const page = await pdfDocument.getPage(pageNum);
            const scale = 2.0; // 提高分辨率
            const viewport = page.getViewport({ scale });
            const canvasFactory = new NodeCanvasFactory();
            const { canvas, context } = canvasFactory.create(viewport.width, viewport.height);

            const renderContext = {
              canvasContext: context,
              viewport,
              canvasFactory,
            };
            await page.render(renderContext).promise;
            const jpgBuffer = canvas.toBuffer('image/jpeg', { quality: 0.92 });
            const outPath = pathModule.join(
              outputDir,
              `${pathModule.parse(f.path).name}_p${String(pageNum).padStart(3, '0')}.jpg`
            );
            fs.writeFileSync(outPath, jpgBuffer);
            outputs.push(outPath);
            canvasFactory.destroy({ canvas, context });
          }
        } catch (e) {
          errors.push({ file: f.path, error: String(e) });
        }
      }
      return { ok: errors.length === 0, outputs, errors };
    },
  };

  ipcMain.on('start-conversion', async (event, payload) => {
    try {
      const handler = registry[payload.mode];
      if (!handler) throw new Error(`Unknown mode: ${payload.mode}`);
      const result = await handler({ files: payload.files, outputDir: payload.outputDir });
      event.sender.send('conversion-done', result);
    } catch (e) {
      event.sender.send('conversion-done', { ok: false, error: String(e) });
    }
  });

  ipcMain.on('maximize-window', () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  ipcMain.on('close-window', () => {
    mainWindow.close();
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
