import React, { useState, useEffect } from 'react';
import { Music, Download } from 'lucide-react';

function renderWavBlob(audioBuffer) {
  const channels = audioBuffer.numberOfChannels;
  const rate = audioBuffer.sampleRate;
  const dataLen = audioBuffer.length * channels * 2;
  const ab = new ArrayBuffer(44 + dataLen);
  const view = new DataView(ab);

  const str = (offset, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  str(0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, dataLen, true);

  let pos = 44;
  for (let i = 0; i < audioBuffer.length; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(ch)[i]));
      view.setInt16(pos, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      pos += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export default function AudioFormatter({ showToast }) {
  const [audioFile, setAudioFile] = useState(null);
  const [preset, setPreset] = useState('wav-44100');
  const [processing, setProcessing] = useState(false);
  const [outUrl, setOutUrl] = useState(null);
  const [outExt, setOutExt] = useState('wav');

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [outUrl]);

  const handleConvertAudio = async () => {
    if (!audioFile) return;
    setProcessing(true);
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const baseCtx = new AudioCtx();
      const rawBuf = await audioFile.arrayBuffer();
      const decoded = await baseCtx.decodeAudioData(rawBuf);
      await baseCtx.close();

      if (preset.startsWith('wav-')) {
        const targetRate = Number(preset.split('-')[1]);
        const frameCount = Math.ceil(decoded.duration * targetRate);
        const offline = new OfflineAudioContext(decoded.numberOfChannels, frameCount, targetRate);
        const src = offline.createBufferSource();
        src.buffer = decoded;
        src.connect(offline.destination);
        src.start(0);
        const rendered = await offline.startRendering();

        const blob = renderWavBlob(rendered);
        if (outUrl) URL.revokeObjectURL(outUrl);
        setOutUrl(URL.createObjectURL(blob));
        setOutExt('wav');
        showToast(`Exported ${targetRate}Hz WAV`);
      } else {
        const bps = preset === 'opus-64' ? 64000 : 128000;
        const streamCtx = new AudioCtx();
        const dest = streamCtx.createMediaStreamDestination();
        const src = streamCtx.createBufferSource();
        src.buffer = decoded;
        src.connect(dest);

        const recorder = new MediaRecorder(dest.stream, {
          mimeType: 'audio/webm;codecs=opus',
          audioBitsPerSecond: bps,
        });
        const chunks = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        recorder.onstop = async () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          if (outUrl) URL.revokeObjectURL(outUrl);
          setOutUrl(URL.createObjectURL(blob));
          setOutExt('webm');
          await streamCtx.close();
          showToast('Exported compressed Opus audio');
          setProcessing(false);
        };

        recorder.start();
        src.start(0);
        src.onended = () => {
          if (recorder.state === 'recording') recorder.stop();
        };
        return;
      }
    } catch {
      showToast('Audio conversion failed', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Audio File</label>
        <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files[0])} className="file-input" />
      </div>

      <div className="form-group">
        <label>Output Format & Quality</label>
        <select className="form-control" value={preset} onChange={(e) => setPreset(e.target.value)}>
          <option value="wav-44100">WAV — CD Quality (44.1 kHz PCM)</option>
          <option value="wav-22050">WAV — Compact Voice (22.05 kHz PCM)</option>
          <option value="opus-128">WebM / Opus — High Quality (128 kbps)</option>
          <option value="opus-64">WebM / Opus — Voice / Compact (64 kbps)</option>
        </select>
      </div>

      <button onClick={handleConvertAudio} disabled={!audioFile || processing} className="btn btn-primary">
        <Music size={20} /> {processing ? 'Converting Audio...' : 'Convert Audio'}
      </button>

      {outUrl && (
        <div style={{ marginTop: '30px' }}>
          <audio src={outUrl} controls style={{ width: '100%', marginBottom: '15px' }} />
          <a href={outUrl} download={`converted-audio.${outExt}`} className="btn btn-secondary">
            <Download size={20} /> Download Audio (.{outExt})
          </a>
        </div>
      )}
    </div>
  );
}