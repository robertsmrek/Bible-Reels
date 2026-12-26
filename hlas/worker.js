/**
 * Computes speech outside the page, so that swiping stays smooth.
 *
 * In:  {model, cfg}          once; answers {ready: 1}
 *      {text, slow}          phonemes of one sentence and how slowly to say them; answers {wav, ms, sec}
 * Any failure is answered with {error}.
 */
'use strict';
/* global ort */
importScripts('ort.wasm.min.js');

const START = 1;
const END = 2;
const PAD = 0;
const NOISE = 0.667;
const NOISE_WIDTH = 0.8;
const PEAK = 0.92;

ort.env.wasm.numThreads = 1; // more threads need headers that GitHub Pages cannot send
ort.env.wasm.wasmPaths = self.location.href.replace(/[^/]*$/, '');
ort.env.logLevel = 'error';

let session = null;
let config = null;

/** 16-bit mono WAV, amplified to a constant loudness. */
function encodeWav(samples, rate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset, text) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); // size of this block
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // channels
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true); // bytes per second
  view.setUint16(32, 2, true); // bytes per sample
  view.setUint16(34, 16, true); // bits per sample
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let peak = 0.02;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const gain = PEAK / peak;
  const output = new Int16Array(buffer, 44);
  for (let i = 0; i < samples.length; i++) output[i] = Math.max(-1, Math.min(1, samples[i] * gain)) * 32767;
  return buffer;
}

async function loadModel({ model, cfg }) {
  config = cfg;
  session = await ort.InferenceSession.create(model, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  self.postMessage({ ready: 1 });
}

async function speak({ text, slow }) {
  const ids = [START, PAD];
  for (const phoneme of text) if (config.ids[phoneme] !== undefined) ids.push(config.ids[phoneme], PAD);
  ids.push(END);

  const startedAt = performance.now();
  const output = await session.run({
    input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([NOISE, slow, NOISE_WIDTH]), [3]),
  });
  const samples = output[session.outputNames[0]].data;
  const wav = encodeWav(samples, config.rate);
  self.postMessage({ wav, ms: performance.now() - startedAt, sec: samples.length / config.rate }, [wav]);
}

self.onmessage = async ({ data }) => {
  try {
    await (data.model ? loadModel(data) : speak(data));
  } catch (error) {
    self.postMessage({ error: String(error?.message || error) });
  }
};
