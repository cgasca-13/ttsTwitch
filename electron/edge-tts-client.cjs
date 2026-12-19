const crypto = require("crypto");
const WebSocket = require("ws");
const { TRUSTED_CLIENT_TOKEN, generateSecMsGec, adjustClockSkew } = require("./edge-drm.cjs");

const CHROMIUM_FULL_VERSION = "143.0.3650.75";
const CHROMIUM_MAJOR_VERSION = CHROMIUM_FULL_VERSION.split(".")[0];
const SEC_MS_GEC_VERSION = `2-${CHROMIUM_FULL_VERSION}`;
const WSS_URL =
  "wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1" +
  `?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}`;

const WSS_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) " +
    `Chrome/${CHROMIUM_MAJOR_VERSION}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR_VERSION}.0.0.0`,
  "Accept-Encoding": "gzip, deflate, br, zstd",
  "Accept-Language": "en-US,en;q=0.9",
  Pragma: "no-cache",
  "Cache-Control": "no-cache",
  Origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
};

const DEFAULT_VOICE = "es-MX-DaliaNeural";
const SYNTHESIS_TIMEOUT_MS = 30000;

const connectId = () => crypto.randomUUID().replace(/-/g, "");
const timestamp = () => new Date().toUTCString().replace("GMT", "GMT+0000 (Coordinated Universal Time)");

function escapeXml(text) {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSsml(text, voice, { rate, pitch, volume }) {
  return (
    "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>" +
    `<voice name='${escapeXml(voice)}'>` +
    `<prosody pitch='${pitch}' rate='${rate}' volume='${volume}'>${escapeXml(text)}</prosody>` +
    "</voice></speak>"
  );
}

function parseBinaryMessage(message) {
  const headerLength = message.readUInt16BE(0);
  const headerText = message.subarray(2, headerLength + 2).toString("utf-8");
  const headers = {};

  for (const line of headerText.split("\r\n")) {
    const separator = line.indexOf(":");
    if (separator > 0) {
      headers[line.slice(0, separator)] = line.slice(separator + 1).trim();
    }
  }

  return { headers, data: message.subarray(headerLength + 2) };
}

function synthesizeOnce(text, voice, prosody) {
  return new Promise((resolve, reject) => {
    const url = `${WSS_URL}&Sec-MS-GEC=${generateSecMsGec()}&Sec-MS-GEC-Version=${SEC_MS_GEC_VERSION}&ConnectionId=${connectId()}`;
    const socket = new WebSocket(url, {
      headers: {
        ...WSS_HEADERS,
        Cookie: `muid=${crypto.randomBytes(16).toString("hex").toUpperCase()};`,
      },
    });

    const chunks = [];
    let settled = false;

    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.removeAllListeners();
      socket.on("error", () => {});
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.terminate();
      }
      if (error) reject(error);
      else resolve(value);
    };

    const timer = setTimeout(() => {
      finish(new Error("Tiempo de espera agotado al generar el audio"));
    }, SYNTHESIS_TIMEOUT_MS);

    socket.on("unexpected-response", (request, response) => {
      const error = new Error(`El servicio de Edge TTS respondió ${response.statusCode}`);
      error.statusCode = response.statusCode;
      error.serverDate = response.headers.date;
      response.resume();
      finish(error);
    });

    socket.on("error", (error) => finish(error));

    socket.on("open", () => {
      socket.send(
        `X-Timestamp:${timestamp()}\r\n` +
          "Content-Type:application/json; charset=utf-8\r\n" +
          "Path:speech.config\r\n\r\n" +
          '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n'
      );
      socket.send(
        `X-RequestId:${connectId()}\r\n` +
          "Content-Type:application/ssml+xml\r\n" +
          `X-Timestamp:${timestamp()}Z\r\n` +
          "Path:ssml\r\n\r\n" +
          buildSsml(text, voice, prosody)
      );
    });

    socket.on("message", (message, isBinary) => {
      if (isBinary) {
        if (message.length < 2) return;
        const { headers, data } = parseBinaryMessage(message);
        if (headers.Path === "audio" && headers["Content-Type"] === "audio/mpeg" && data.length > 0) {
          chunks.push(data);
        }
        return;
      }

      if (message.toString().includes("Path:turn.end")) {
        if (chunks.length === 0) {
          finish(new Error("No se recibió audio del servicio de Edge TTS"));
        } else {
          finish(null, Buffer.concat(chunks));
        }
      }
    });

    socket.on("close", () => {
      finish(chunks.length ? null : new Error("La conexión con Edge TTS se cerró sin audio"), Buffer.concat(chunks));
    });
  });
}

/**
 * Genera audio MP3 con las voces neuronales de Edge.
 * Si el servidor rechaza el token por desfase de reloj (403), reintenta una vez.
 */
async function synthesize(text, voice = DEFAULT_VOICE, prosody = {}) {
  const options = {
    rate: prosody.rate || "+0%",
    pitch: prosody.pitch || "+0Hz",
    volume: prosody.volume || "+0%",
  };

  try {
    return await synthesizeOnce(text, voice || DEFAULT_VOICE, options);
  } catch (error) {
    if (error.statusCode === 403 && adjustClockSkew(error.serverDate)) {
      return synthesizeOnce(text, voice || DEFAULT_VOICE, options);
    }
    throw error;
  }
}

module.exports = {
  synthesize,
};
