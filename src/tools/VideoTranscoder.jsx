import React, { useState, useRef, useEffect } from 'react';
import { Video, Download } from 'lucide-react';

export default function VideoTranscoder({ showToast }) {
  const [videoSrc, setVideoSrc] = useState('');
  const [scaleRatio, setScaleRatio] = useState(1);
  const [bitrateMbps, setBitrateMbps] = useState(2.5);
  const [transcoding, setTranscoding] = useState(false);
  const [outUrl, setOutUrl] = useState(null);
  const [outExt, setOutExt] = useState('webm');
  const videoRef = useRef(null);

  useEffect(() => {
    return () => {
      if (videoSrc) URL.revokeObjectURL(videoSrc);
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [videoSrc, outUrl]);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (videoSrc) URL.revokeObjectURL(videoSrc);
    if (outUrl) URL.revokeObjectURL(outUrl);
    setOutUrl(null);
    setVideoSrc(URL.createObjectURL(file));
  };

  const handleTranscode = () => {
    const video = videoRef.current;
    if (!video) return;

    setTranscoding(true);
    setOutUrl(null);

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(160, Math.round((video.videoWidth || 640) * Number(scaleRatio)));
    canvas.height = Math.max(90, Math.round((video.videoHeight || 360) * Number(scaleRatio)));
    const ctx = canvas.getContext('2d');

    const stream = canvas.captureStream(30);
    if (video.captureStream) {
      const vStream = video.captureStream();
      vStream.getAudioTracks().forEach((t) => stream.addTrack(t));
    }

    const candidates = [
      { mime: 'video/mp4', ext: 'mp4' },
      { mime: 'video/webm;codecs=vp9', ext: 'webm' },
      { mime: 'video/webm', ext: 'webm' },
    ];
    const selected = candidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) || { mime: 'video/webm', ext: 'webm' };
    setOutExt(selected.ext);

    const recorder = new MediaRecorder(stream, {
      mimeType: selected.mime,
      videoBitsPerSecond: Number(bitrateMbps) * 1_000_000,
    });

    const chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: selected.mime });
      setOutUrl(URL.createObjectURL(blob));
      setTranscoding(false);
      showToast(`Transcoded to ${selected.ext.toUpperCase()}`);
    };

    video.currentTime = 0;
    video.onseeked = () => {
      video.onseeked = null;
      recorder.start();
      video.play();

      const renderLoop = () => {
        if (video.paused || video.ended) {
          if (recorder.state === 'recording') recorder.stop();
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        requestAnimationFrame(renderLoop);
      };
      requestAnimationFrame(renderLoop);
    };
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Source Video</label>
        <input type="file" accept="video/*" onChange={handleFile} className="file-input" />
      </div>

      {videoSrc && (
        <>
          <video ref={videoRef} src={videoSrc} controls style={{ width: '100%', maxHeight: '280px', borderRadius: '12px', marginBottom: '20px' }} />

          <div className="responsive-grid" style={{ marginBottom: '20px' }}>
            <div className="form-group">
              <label>Resolution Scale</label>
              <select className="form-control" value={scaleRatio} onChange={(e) => setScaleRatio(e.target.value)}>
                <option value="1">100% (Original Dimensions)</option>
                <option value="0.75">75% (Medium)</option>
                <option value="0.5">50% (Compact / Mobile)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Target Bitrate</label>
              <select className="form-control" value={bitrateMbps} onChange={(e) => setBitrateMbps(e.target.value)}>
                <option value="1">1 Mbps (Small File)</option>
                <option value="2.5">2.5 Mbps (Balanced)</option>
                <option value="5">5 Mbps (High Quality)</option>
              </select>
            </div>
          </div>

          <button onClick={handleTranscode} disabled={transcoding} className="btn btn-primary">
            <Video size={20} /> {transcoding ? 'Transcoding (Real-time)...' : 'Start Local Transcode'}
          </button>
        </>
      )}

      {outUrl && (
        <div style={{ marginTop: '30px' }}>
          <a href={outUrl} download={`transcoded-video.${outExt}`} className="btn btn-secondary">
            <Download size={20} /> Download Transcoded Video (.{outExt})
          </a>
        </div>
      )}
    </div>
  );
}