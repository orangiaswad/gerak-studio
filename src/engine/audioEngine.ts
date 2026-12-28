export async function extractWaveformPeaks(
  arrayBuffer: ArrayBuffer,
  bucketCount = 120
): Promise<{ peaks: number[]; duration: number }> {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(channelData.length / bucketCount));
    const peaks: number[] = [];

    for (let i = 0; i < bucketCount; i++) {
      let max = 0;
      const start = i * step;
      const end = Math.min(channelData.length, start + step);
      for (let j = start; j < end; j++) {
        const abs = Math.abs(channelData[j]);
        if (abs > max) max = abs;
      }
      peaks.push(Math.min(1, Math.max(0.06, max)));
    }

    await ctx.close();
    return { peaks, duration: audioBuffer.duration };
  } catch {
    const fallback = Array.from({ length: bucketCount }, (_, i) =>
      0.2 + Math.abs(Math.sin(i * 0.45)) * 0.65
    );
    return { peaks: fallback, duration: 10 };
  }
}

export function generateDemoWaveform(bucketCount = 96): number[] {
  return Array.from({ length: bucketCount }, (_, i) => {
    const beat = i % 8 === 0 ? 0.95 : i % 4 === 0 ? 0.72 : 0.35;
    const wave = Math.abs(Math.sin(i * 0.7)) * 0.25;
    return Math.min(1, beat * 0.78 + wave);
  });
}
