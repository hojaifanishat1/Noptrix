let audioContext: AudioContext | null = null;

export const unlockNotificationSound = async (): Promise<boolean> => {
  if (typeof window === "undefined" || !("AudioContext" in window)) {
    return false;
  }

  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }
  return audioContext.state === "running";
};

export const playNotificationSound = (): void => {
  if (!audioContext || audioContext.state !== "running") return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const startAt = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(740, startAt);
  oscillator.frequency.setValueAtTime(880, startAt + 0.08);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.08, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.2);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + 0.2);
};
