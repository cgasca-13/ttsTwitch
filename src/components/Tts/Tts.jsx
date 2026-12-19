"use client";
import { useState, useCallback } from "react";
import { useDarkMode } from "../../hooks/useDarkMode";
import { useTTS } from "../../hooks/useTTS";
import { useTwitchChat } from "../../hooks/useTwitchChat";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { ThemeToggle } from "./ThemeToggle";
import { VoiceSelector } from "./VoiceSelector";
import { PermissionsCheckbox } from "./PermissionsCheckbox";
import { BannedWords } from "./BannedWords";
import { ChannelInput } from "./ChannelInput";
import { ActivityLog } from "./ActivityLog";
import { MessageLimit, DEFAULT_CHAR_LIMIT } from "./MessageLimit";
import { DEFAULT_PERMISSIONS } from "../../constants/twitch";

const MAX_LOG_ENTRIES = 30;

const Tts = () => {
  const [channel, setChannel] = useLocalStorage("channel", "");
  const [isDarkMode, toggleDarkMode] = useDarkMode();
  const [permissions, setPermissions] = useLocalStorage("permissions", DEFAULT_PERMISSIONS);

  const [filterEnabled, setFilterEnabled] = useLocalStorage("filterEnabled", false);
  const [bannedWords, setBannedWords] = useLocalStorage("bannedWords", []);
  const [replacementWord, setReplacementWord] = useLocalStorage("replacementWord", "*****");

  const [limitEnabled, setLimitEnabled] = useLocalStorage("charLimitEnabled", true);
  const [charLimit, setCharLimit] = useLocalStorage("charLimit", DEFAULT_CHAR_LIMIT);

  const [log, setLog] = useState([]);

  const {
    voices,
    voiceSource,
    selectedVoice,
    setSelectedVoice,
    speak,
    skip,
    stop,
    speechState,
  } = useTTS(filterEnabled, bannedWords, replacementWord);

  const handlePermissionChange = useCallback((key, value) => {
    setPermissions((previous) => ({ ...DEFAULT_PERMISSIONS, ...previous, [key]: value }));
  }, [setPermissions]);

  const maxChars = limitEnabled ? charLimit : 0;

  const speakWithLimit = useCallback((text) => speak(text, { maxChars }), [speak, maxChars]);

  const handleTTSMessage = useCallback(({ user, role, text }) => {
    const result = speakWithLimit(text);

    setLog((previous) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        user,
        role,
        text: result.text,
        filtered: result.filtered,
        truncated: result.truncated,
        time: new Date(),
      },
      ...previous,
    ].slice(0, MAX_LOG_ENTRIES));
  }, [speakWithLimit]);

  const { status } = useTwitchChat(channel, handleTTSMessage, permissions);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-brand-500/15 to-transparent dark:from-brand-500/10" />

      <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">TTS Twitch Bot</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lee en voz alta los mensajes <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[11px] dark:bg-slate-800">!tts</code> de tu chat
              </p>
            </div>
          </div>
          <ThemeToggle isDarkMode={isDarkMode} onToggle={toggleDarkMode} />
        </header>

        <main className="grid gap-6 lg:grid-cols-5">
          <div className="flex flex-col gap-6 lg:col-span-3">
            <ChannelInput channel={channel} onChannelChange={setChannel} status={status} />

            <VoiceSelector
              voices={voices}
              voiceSource={voiceSource}
              selectedVoice={selectedVoice}
              onVoiceSelect={setSelectedVoice}
              onTest={speakWithLimit}
              onSkip={skip}
              onStop={stop}
              speechState={speechState}
            />

            <PermissionsCheckbox
              permissions={{ ...DEFAULT_PERMISSIONS, ...permissions }}
              onPermissionChange={handlePermissionChange}
            />
          </div>

          <div className="flex flex-col gap-6 lg:col-span-2">
            <ActivityLog entries={log} onClear={() => setLog([])} />

            <MessageLimit
              enabled={limitEnabled}
              onToggle={setLimitEnabled}
              limit={charLimit}
              onLimitChange={setCharLimit}
            />

            <BannedWords
              filterEnabled={filterEnabled}
              onFilterToggle={setFilterEnabled}
              bannedWords={bannedWords}
              onBannedWordsChange={setBannedWords}
              replacementWord={replacementWord}
              onReplacementWordChange={setReplacementWord}
            />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Tts;
