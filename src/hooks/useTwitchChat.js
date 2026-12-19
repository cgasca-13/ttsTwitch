import { useEffect, useRef, useState } from 'react';
import tmi from 'tmi.js';
import { checkUserPermissions, getUserRole, normalizeChannel, parseCommand } from '../utils/twitchHelpers';
import { COMMANDS } from '../constants/twitch';

const CONNECT_DELAY_MS = 700;

/**
 * Hook para conectar y manejar el chat de Twitch (solo lectura, conexión anónima).
 *
 * El callback y los permisos se leen desde refs: cambiarlos no reinicia la conexión.
 * El canal se conecta tras una breve pausa para no abrir una conexión por cada tecla.
 *
 * @param {string} channel - Nombre del canal
 * @param {(message: {user: string, role: string, text: string}) => void} onMessage
 * @param {object} permissions - Objeto con permisos habilitados
 * @returns {{status: 'idle'|'connecting'|'connected'|'error', channel: string}}
 */
export const useTwitchChat = (channel, onMessage, permissions) => {
  const [status, setStatus] = useState('idle');
  const onMessageRef = useRef(onMessage);
  const permissionsRef = useRef(permissions);
  const normalizedChannel = normalizeChannel(channel);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    permissionsRef.current = permissions;
  }, [permissions]);

  useEffect(() => {
    if (!normalizedChannel) {
      setStatus('idle');
      return undefined;
    }

    let client = null;
    let active = true;
    setStatus('connecting');

    const handleMessage = (messageChannel, tags, message, self) => {
      if (self) return;

      const content = parseCommand(message, COMMANDS.TTS);
      if (!content) return;

      if (!checkUserPermissions(tags, messageChannel, permissionsRef.current)) return;

      onMessageRef.current?.({
        user: tags['display-name'] || tags.username || 'anónimo',
        role: getUserRole(tags, messageChannel),
        text: content,
      });
    };

    const timer = setTimeout(() => {
      client = new tmi.Client({
        options: { debug: false, skipUpdatingEmotesets: true },
        connection: { secure: true, reconnect: true },
        channels: [normalizedChannel],
      });

      client.on('message', handleMessage);
      client.on('connected', () => active && setStatus('connected'));
      client.on('reconnect', () => active && setStatus('connecting'));
      client.on('disconnected', () => active && setStatus('error'));

      client.connect().catch((error) => {
        console.error('No se pudo conectar al chat de Twitch:', error);
        if (active) setStatus('error');
      });
    }, CONNECT_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);

      if (client) {
        client.removeAllListeners();
        client.disconnect().catch(() => {});
      }
    };
  }, [normalizedChannel]);

  return { status, channel: normalizedChannel };
};
