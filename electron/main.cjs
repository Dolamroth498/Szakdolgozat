const { app, BrowserWindow, net, protocol } = require('electron');
const { existsSync, statSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const appScheme = 'svindli';
const developmentUrl = 'http://127.0.0.1:4200';

protocol.registerSchemesAsPrivileged([
  {
    scheme: appScheme,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 900,
    minHeight: 650,
    icon: path.join(__dirname, '..', 'public', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const allowedOrigin = app.isPackaged
    ? `${appScheme}://app`
    : new URL(developmentUrl).origin;
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== allowedOrigin) {
      event.preventDefault();
    }
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  if (!app.isPackaged && process.argv.includes('--dev')) {
    void window.loadURL(developmentUrl).catch(error => {
      console.error('Failed to load the Angular development server.', error);
    });
  } else {
    void window.loadURL(`${appScheme}://app/`).catch(error => {
      console.error('Failed to load the packaged Angular application.', error);
    });
  }

  return window;
}

app.whenReady().then(() => {
  if (app.isPackaged) {
    const rendererRoot = path.join(
      process.resourcesPath,
      'app.asar.unpacked',
      'dist',
      'svindli',
      'browser'
    );
    protocol.handle(appScheme, async request => {
      const requestUrl = new URL(request.url);
      let requestedPath;
      try {
        requestedPath = decodeURIComponent(requestUrl.pathname);
      } catch {
        return new Response('Invalid path', { status: 400 });
      }

      const shellFile = 'index.csr.html';
      const relativePath = requestedPath === '/'
        ? shellFile
        : requestedPath.replace(/^[/\\]+/, '');
      let filePath = path.resolve(rendererRoot, relativePath);
      if (
        filePath !== rendererRoot &&
        !filePath.startsWith(`${rendererRoot}${path.sep}`)
      ) {
        return new Response('Not found', { status: 404 });
      }

      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        if (path.extname(relativePath)) {
          return new Response('Not found', { status: 404 });
        }
        filePath = path.join(rendererRoot, shellFile);
      }

      try {
        return await net.fetch(pathToFileURL(filePath).toString());
      } catch (error) {
        console.error(`Failed to load desktop application resource: ${filePath}`, error);
        return new Response('Application resource could not be loaded.', { status: 500 });
      }
    });
  }

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
