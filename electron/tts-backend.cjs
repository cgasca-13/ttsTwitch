const http = require("http");
const { URL } = require("url");
const { listVoicesUniversal } = require("edge-tts-universal");
const { synthesize } = require("./edge-tts-client.cjs");

const HOST = "127.0.0.1";
const MAX_BODY_BYTES = 64 * 1024;
const MAX_TEXT_LENGTH = 1000;
const VOICES_CACHE_MS = 24 * 60 * 60 * 1000;

const RATE_PATTERN = /^[+-]\d{1,3}%$/;
const PITCH_PATTERN = /^[+-]\d{1,3}Hz$/;
const VOICE_PATTERN = /^[A-Za-z0-9-]+$/;

let cachedVoices = null;
let cachedVoicesAt = 0;
let pendingVoices = null;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function getJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    request.on("data", (chunk) => {
      size += chunk.length;

      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "El cuerpo de la petición es demasiado grande"));
        request.destroy();
        return;
      }

      chunks.push(chunk);
    });

    request.on("end", () => {
      const body = Buffer.concat(chunks).toString("utf-8");

      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new HttpError(400, "JSON inválido"));
      }
    });

    request.on("error", reject);
  });
}

function sendJson(response, statusCode, payload) {
  if (response.headersSent) {
    response.end();
    return;
  }

  response.writeHead(statusCode, {
    ...CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(payload));
}

function normalizeVoice(voice) {
  const shortName = voice.ShortName || voice.Name || "";
  const friendlyName = voice.FriendlyName || shortName;
  const locale = voice.Locale || "";

  return {
    id: shortName,
    name: friendlyName,
    shortName,
    lang: locale,
    locale,
    gender: voice.Gender || "",
    friendlyName,
    localService: false,
    provider: "edge",
  };
}

async function getVoices() {
  if (cachedVoices && Date.now() - cachedVoicesAt < VOICES_CACHE_MS) {
    return cachedVoices;
  }

  // Evita lanzar varias descargas a la vez si llegan peticiones simultáneas.
  if (!pendingVoices) {
    pendingVoices = listVoicesUniversal()
      .then((voices) => {
        cachedVoices = voices.map(normalizeVoice).sort((a, b) => a.locale.localeCompare(b.locale));
        cachedVoicesAt = Date.now();
        return cachedVoices;
      })
      .finally(() => {
        pendingVoices = null;
      });
  }

  return pendingVoices;
}

function pickProsody(value, pattern, fallback) {
  return typeof value === "string" && pattern.test(value) ? value : fallback;
}

async function handleSpeak(request, response) {
  const body = await getJsonBody(request);
  const text = String(body.text || "").trim().slice(0, MAX_TEXT_LENGTH);

  if (!text) {
    throw new HttpError(400, "El texto es obligatorio");
  }

  const voice = typeof body.voice === "string" && VOICE_PATTERN.test(body.voice) ? body.voice : undefined;

  const audioBuffer = await synthesize(text, voice, {
    rate: pickProsody(body.rate, RATE_PATTERN, "+0%"),
    pitch: pickProsody(body.pitch, PITCH_PATTERN, "+0Hz"),
    volume: pickProsody(body.volume, RATE_PATTERN, "+0%"),
  });

  response.writeHead(200, {
    ...CORS_HEADERS,
    "Content-Type": "audio/mpeg",
    "Content-Length": audioBuffer.length,
    "Cache-Control": "no-store",
  });
  response.end(audioBuffer);
}

function startTtsBackend(port = 0) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (request, response) => {
      try {
        if (request.method === "OPTIONS") {
          response.writeHead(204, CORS_HEADERS);
          response.end();
          return;
        }

        const { pathname } = new URL(request.url || "/", `http://${HOST}`);

        if (request.method === "GET" && pathname === "/health") {
          sendJson(response, 200, { ok: true });
          return;
        }

        if (request.method === "GET" && pathname === "/voices") {
          sendJson(response, 200, { voices: await getVoices() });
          return;
        }

        if (request.method === "POST" && pathname === "/speak") {
          await handleSpeak(request, response);
          return;
        }

        throw new HttpError(404, "No encontrado");
      } catch (error) {
        const statusCode = error instanceof HttpError ? error.statusCode : 502;
        if (statusCode >= 500) {
          console.error("[tts-backend]", error);
        }
        sendJson(response, statusCode, {
          error: error instanceof Error ? error.message : "Error interno",
        });
      }
    });

    server.once("error", reject);
    server.listen(port, HOST, () => {
      const address = server.address();

      if (!address || typeof address === "string") {
        reject(new Error("No se pudo determinar el puerto del backend TTS"));
        return;
      }

      resolve({
        server,
        url: `http://${HOST}:${address.port}`,
      });
    });
  });
}

module.exports = {
  startTtsBackend,
};
