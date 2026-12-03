import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { useStore } from '@/data/store';

export const SOUNDS = [
  { key: 'brown', title: 'Brown noise', sub: 'Deep, even rumble', icon: 'audio-lines', src: require('../../assets/sounds/brown.wav') },
  { key: 'rain', title: 'Rainfall', sub: 'Steady, close rain', icon: 'cloud-rain', src: require('../../assets/sounds/rain.wav') },
  { key: 'ocean', title: 'Ocean', sub: 'Slow surf', icon: 'waves', src: require('../../assets/sounds/ocean.wav') },
  { key: 'wind', title: 'Pine wind', sub: 'Soft and airy', icon: 'wind', src: require('../../assets/sounds/wind.wav') },
  { key: 'cafe', title: 'Café', sub: 'Murmur and cups', icon: 'coffee', src: require('../../assets/sounds/cafe.wav') },
  { key: 'off', title: 'Silence', sub: 'No sound', icon: 'volume-2', src: null },
] as const;
export const soundOf = (k: string) => SOUNDS.find(s => s.key === k) || SOUNDS[0];

let player: AudioPlayer | null = null;
let current = '';
let listeners: (() => void)[] = [];
const emit = () => listeners.forEach(l => l());
export const onSoundChange = (l: () => void) => { listeners.push(l); return () => { listeners = listeners.filter(x => x !== l); }; };
export const isPlaying = () => !!player?.playing;
export const currentSound = () => current;

let moded = false;
export async function play(key = useStore.getState().settings.sound) {
  const s = soundOf(key);
  if (!s.src) { stop(); return; }
  if (!moded) { moded = true; await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'mixWithOthers' }).catch(() => {}); }
  if (player && current === key) { player.play(); emit(); return; }
  stop();
  player = createAudioPlayer(s.src);
  player.loop = true;
  player.volume = useStore.getState().settings.volume;
  current = key;
  player.play();
  emit();
}
export function pause() { player?.pause(); emit(); }
export function stop() { if (player) { player.pause(); player.remove(); player = null; } current = ''; emit(); }
export function setVolume(v: number) { useStore.getState().set({ volume: v }); if (player) player.volume = v; }
export async function restart() { if (player) { await player.seekTo(0); player.play(); emit(); } }
