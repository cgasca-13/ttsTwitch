/**
 * Normaliza el nombre de un canal: sin espacios, sin "#", sin URL y en minúsculas.
 * Acepta también enlaces como "https://twitch.tv/canal".
 * @param {string} value
 * @returns {string}
 */
export const normalizeChannel = (value = '') => value
  .trim()
  .replace(/^https?:\/\/(www\.)?twitch\.tv\//i, '')
  .replace(/^#/, '')
  .split(/[/?\s]/)[0]
  .toLowerCase();

const isBroadcaster = (tags, channel) => (
  tags.badges?.broadcaster === '1' || normalizeChannel(channel) === tags.username
);

const isModerator = (tags) => Boolean(tags.mod) || tags.badges?.moderator === '1';
const isVip = (tags) => Boolean(tags.vip) || tags.badges?.vip === '1';
const isSubscriber = (tags) => Boolean(tags.subscriber) || Boolean(tags.badges?.subscriber || tags.badges?.founder);

/**
 * Verifica si un usuario tiene permisos para usar TTS
 * @param {object} tags - Tags del mensaje de Twitch
 * @param {string} channel - Nombre del canal
 * @param {object} permissions - Objeto con permisos habilitados
 * @returns {boolean} - True si el usuario tiene permiso
 */
export const checkUserPermissions = (tags, channel, permissions) => Boolean(
  permissions.allowEveryone ||
  (permissions.allowBroadcaster && isBroadcaster(tags, channel)) ||
  (permissions.allowMod && isModerator(tags)) ||
  (permissions.allowVip && isVip(tags)) ||
  (permissions.allowSub && isSubscriber(tags))
);

/**
 * Obtiene el rol más alto del usuario
 * @param {object} tags - Tags del mensaje de Twitch
 * @param {string} channel - Nombre del canal
 * @returns {'broadcaster'|'mod'|'vip'|'sub'|'viewer'} - Rol del usuario
 */
export const getUserRole = (tags, channel) => {
  if (isBroadcaster(tags, channel)) return 'broadcaster';
  if (isModerator(tags)) return 'mod';
  if (isVip(tags)) return 'vip';
  if (isSubscriber(tags)) return 'sub';
  return 'viewer';
};

/**
 * Extrae el texto de un comando (por ejemplo "!tts hola" → "hola").
 * Devuelve null si el mensaje no es ese comando ("!ttsx" no cuenta).
 * @param {string} message
 * @param {string} command
 * @returns {string|null}
 */
export const parseCommand = (message, command) => {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  if (!lower.startsWith(command)) return null;

  const rest = trimmed.slice(command.length);
  if (rest && !/^\s/.test(rest)) return null;

  return rest.trim();
};
