// Generates real WAV Blob URLs in-browser using Web Audio API OfflineAudioContext
// so users have instant built-in SFX and background beats without needing external MP3s.

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const samples = buffer.length * numChannels;
  const byteLength = 44 + samples * (bitDepth / 8);
  const arrayBuffer = new ArrayBuffer(byteLength);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, byteLength - 8, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, (sampleRate * numChannels * bitDepth) / 8, true);
  view.setUint16(32, (numChannels * bitDepth) / 8, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, samples * (bitDepth / 8), true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true
      );
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export type BuiltinSoundId =
  | "pop"
  | "whoosh"
  | "ding"
  | "levelup"
  | "bassdrop"
  | "lofi-beat";

export const BUILTIN_SOUNDS: {
  id: BuiltinSoundId;
  name: string;
  duration: number;
  category: "SFX" | "Music";
}[] = [
  { id: "pop", name: "Pop Click SFX", duration: 0.3, category: "SFX" },
  { id: "whoosh", name: "Whoosh Transition", duration: 0.6, category: "SFX" },
  { id: "ding", name: "Success Ding", duration: 0.8, category: "SFX" },
  { id: "levelup", name: "Level Up Chime", duration: 1.0, category: "SFX" },
  { id: "bassdrop", name: "Bass Impact", duration: 1.2, category: "SFX" },
  { id: "lofi-beat", name: "Chill Synth Loop", duration: 4.0, category: "Music" },
];

export async function generateBuiltinSound(
  id: BuiltinSoundId
): Promise<{ url: string; duration: number }> {
  const sampleRate = 44100;
  const meta = BUILTIN_SOUNDS.find((s) => s.id === id) || BUILTIN_SOUNDS[0];
  const duration = meta.duration;
  const ctx = new OfflineAudioContext(1, Math.floor(sampleRate * duration), sampleRate);

  if (id === "pop") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(600, 0);
    osc.frequency.exponentialRampToValueAtTime(180, 0.15);
    gain.gain.setValueAtTime(0.6, 0);
    gain.gain.exponentialRampToValueAtTime(0.001, 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(0);
    osc.stop(0.28);
  } else if (id === "whoosh") {
    const bufferSize = Math.floor(sampleRate * duration);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(200, 0);
    filter.frequency.exponentialRampToValueAtTime(2200, 0.3);
    filter.frequency.exponentialRampToValueAtTime(300, 0.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, 0);
    gain.gain.linearRampToValueAtTime(0.5, 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, 0.6);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(0);
  } else if (id === "ding") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, 0);
    osc.frequency.setValueAtTime(1318.5, 0.08);
    gain.gain.setValueAtTime(0.5, 0);
    gain.gain.exponentialRampToValueAtTime(0.001, 0.75);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(0);
    osc.stop(0.8);
  } else if (id === "levelup") {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      const t = idx * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } else if (id === "bassdrop") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, 0);
    osc.frequency.exponentialRampToValueAtTime(38, 0.9);
    gain.gain.setValueAtTime(0.85, 0);
    gain.gain.exponentialRampToValueAtTime(0.001, 1.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(0);
    osc.stop(1.2);
  } else if (id === "lofi-beat") {
    const chords = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ];
    chords.forEach((chord, idx) => {
      const start = idx * 1.0;
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.01, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.95);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.0);
      });
    });
  }

  const rendered = await ctx.startRendering();
  const wavBlob = audioBufferToWav(rendered);
  return { url: URL.createObjectURL(wavBlob), duration };
}
