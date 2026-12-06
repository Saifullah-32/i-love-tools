import React, { useState, useEffect } from 'react';
import { Scissors, Download } from 'lucide-react';

function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const length = buffer.length * numChannels * (bitDepth / 8);
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeString = (offset, string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * (bitDepth / 8), true);
  view.setUint16(32, numChannels * (bitDepth / 8), true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export default function AudioTrimmer({ showToast }) {
  const [audioFile, setAudioFile] = useState(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(15);
  const [trimmedUrl, setTrimmedUrl] = useState(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    return () => {
      if (trimmedUrl) URL.revokeObjectURL(trimmedUrl);
    };
  }, [trimmedUrl]);

  const handleTrim = async () => {
    if (!audioFile) return;
    const start = Math.max(0, Number(startSec));
    const end = Number(endSec);
    if (end <= start) {
      showToast('End time must be greater than start time', 'error');
      return;
    }

    setProcessing(true);
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const arrayBuffer = await audioFile.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(arrayBuffer);

      const safeStart = Math.min(start, decoded.duration);
      const safeEnd = Math.min(end, decoded.duration);
      const frameStart = Math.floor(safeStart * decoded.sampleRate);
      const frameEnd = Math.floor(safeEnd * decoded.sampleRate);
      const frameCount = Math.max(1, frameEnd - frameStart);

      const trimmedBuffer = audioCtx.createBuffer(
        decoded.numberOfChannels,
        frameCount,
        decoded.sampleRate
      );

      for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
        const channelData = decoded.getChannelData(ch).subarray(frameStart, frameEnd);
        trimmedBuffer.copyToChannel(channelData, ch);
      }

      const wavBlob = audioBufferToWavBlob(trimmedBuffer);
      if (trimmedUrl) URL.revokeObjectURL(trimmedUrl);
      setTrimmedUrl(URL.createObjectURL(wavBlob));
      await audioCtx.close();
      showToast('Audio trimmed successfully');
    } catch {
      showToast('Could not process audio file', 'error');
    }
    setProcessing(false);
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Audio File</label>
        <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files[0])} className="file-input" />
      </div>

      <div className="responsive-grid" style={{ marginBottom: '20px' }}>
        <div className="form-group">
          <label>Start Time (seconds)</label>
          <input type="number" min="0" step="0.5" className="form-control" value={startSec} onChange={(e) => setStartSec(e.target.value)} />
        </div>
        <div className="form-group">
          <label>End Time (seconds)</label>
          <input type="number" min="0.5" step="0.5" className="form-control" value={endSec} onChange={(e) => setEndSec(e.target.value)} />
        </div>
      </div>

      <button onClick={handleTrim} disabled={!audioFile || processing} className="btn btn-primary">
        <Scissors size={20} /> {processing ? 'Trimming...' : 'Trim Audio'}
      </button>

      {trimmedUrl && (
        <div style={{ marginTop: '30px' }}>
          <audio src={trimmedUrl} controls style={{ width: '100%', marginBottom: '15px' }} />
          <a href={trimmedUrl} download="trimmed-audio.wav" className="btn btn-secondary">
            <Download size={20} /> Download WAV
          </a>
        </div>
      )}
    </div>
  );
}