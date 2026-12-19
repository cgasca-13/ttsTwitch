const { app, BrowserWindow, dialog, shell } = require("electron");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");
const { startTtsBackend } = require("./tts-backend.cjs");

const DEFAULT_URL = "http://127.0.0.1:3000";
const STATIC_HOST = "127.0.0.1";
const STATIC_PORT = Number(process.env.ELECTRON_STATIC_PORT || 3067);

let staticServerInstance;
let ttsBackendInstance;

function getMimeType(filePath) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".svg":
      return "image/svg+xml";
    case ".ico":
      return "image/x-icon";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".woff2":
      return "font/woff2";
    default:
      return "application/octet-stream";
  }
}

function startStaticServer(port = STATIC_PORT) {
  const outDirectory = path.join(app.getAppPath(), "out");

  return new Promise((resolve, reject) => {
    const server = http.createServer((request, response) => {
      try {
        const requestUrl = new URL(request.url || "/", `http://${STATIC_HOST}:${STATIC_PORT}`);
        const decodedPath = decodeURIComponent(requestUrl.pathname);
        const normalizedPath = decodedPath === "/" ? "/index.html" : decodedPath;
        const candidatePath = path.join(outDirectory, normalizedPath);

        let filePath = candidatePath;

        if (filePath !== outDirectory && !filePath.startsWith(outDirectory + path.sep)) {
          response.writeHead(403);
          response.end("Forbidden");
          return;
        }

        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, "index.html");
        }

        if (!fs.existsSync(filePath)) {
          const directoryIndex = path.join(outDirectory, normalizedPath, "index.html");

          if (fs.existsSync(directoryIndex)) {
            filePath = directoryIndex;
          } else {
            const fallbackIndex = path.join(outDirectory, "index.html");

            if (fs.existsSync(fallbackIndex)) {
              filePath = fallbackIndex;
            } else {
              response.writeHead(404);
              response.end("Not found");
              return;
            }
          }
        }

        const fileContent = fs.readFileSync(filePath);
        response.writeHead(200, {
          "Content-Type": getMimeType(filePath),
        });
        response.end(fileContent);
      } catch (error) {
        response.writeHead(500);
        response.end("Internal server error");
      }
    });

    server.once("error", reject);
    server.listen(port, STATIC_HOST, () => {
      resolve({
        server,
        url: `http://${STATIC_HOST}:${server.address().port}`,
      });
    });
  });
}

async function startStaticServerWithFallback() {
  try {
    // El puerto fijo mantiene el mismo origen, y con él la configuración guardada en localStorage.
    return await startStaticServer(STATIC_PORT);
  } catch (error) {
    if (error.code !== "EADDRINUSE") {
      throw error;
    }

    console.warn(`El puerto ${STATIC_PORT} está ocupado; usando un puerto libre.`);
    return startStaticServer(0);
  }
}

function isSafeExternalUrl(url) {
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function createWindow() {
  const startUrl = process.env.ELECTRON_START_URL || DEFAULT_URL;
  const ttsApiBaseUrl = process.env.ELECTRON_TTS_API_URL || "";

  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    backgroundColor: "#0f172a",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    additionalArguments: ttsApiBaseUrl ? [`--tts-api-base-url=${ttsApiBaseUrl}`] : [],
  });

  mainWindow.removeMenu();

  mainWindow.loadURL(startUrl);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });

  // Los enlaces que intenten navegar fuera de la app se abren en el navegador.
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(startUrl)) {
      event.preventDefault();
      if (isSafeExternalUrl(url)) {
        shell.openExternal(url);
      }
    }
  });

  return mainWindow;
}

// Una segunda instancia chocaría con los puertos y leería dos veces el mismo chat.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [existingWindow] = BrowserWindow.getAllWindows();
    if (existingWindow) {
      if (existingWindow.isMinimized()) existingWindow.restore();
      existingWindow.focus();
    }
  });

  app.whenReady()
    .then(async () => {
      ttsBackendInstance = await startTtsBackend(Number(process.env.ELECTRON_TTS_PORT || 0));
      process.env.ELECTRON_TTS_API_URL = ttsBackendInstance.url;

      if (!process.env.ELECTRON_START_URL) {
        staticServerInstance = await startStaticServerWithFallback();
        process.env.ELECTRON_START_URL = staticServerInstance.url;
      }

      createWindow();

      app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          createWindow();
        }
      });
    })
    .catch((error) => {
      console.error(error);
      dialog.showErrorBox(
        "TTS Twitch Bot",
        `No se pudo iniciar la aplicación:\n${error instanceof Error ? error.message : String(error)}`
      );
      app.quit();
    });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (ttsBackendInstance?.server) {
    ttsBackendInstance.server.close();
  }

  if (staticServerInstance?.server) {
    staticServerInstance.server.close();
  }
});