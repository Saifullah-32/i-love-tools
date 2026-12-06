import React, { useState, useRef, useEffect } from 'react';
import { Scissors, Download } from 'lucide-react';

export default function VideoEditor({ showToast }) {
  const [videoFile, setVideoFile] = useState(null);
  const [videoSrc, setVideoSrc] = useState('');
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(5);
  const [duration, setDuration] = useState(0);
  const [outputUrl, setOutputUrl] = useState(null);
  const [recording, setRecording] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    return () => {
      if (videoSrc) URL.revokeObjectURL(videoSrc);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [videoSrc, outputUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (videoSrc) URL.revokeObjectURL(videoSrc);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    setVideoFile(file);
    setVideoSrc(URL.createObjectURL(file));
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    const dur = Math.floor(videoRef.current.duration) || 10;
    setDuration(dur);
    setStartTime(0);
    setEndTime(Math.min(dur, 10));
  };

  const handleTrimVideo = () => {
    const video = videoRef.current;
    if (!video || !videoFile) return;
    const start = Math.max(0, Number(startTime));
    const end = Math.min(video.duration || Number(endTime), Number(endTime));
    if (end <= start) {
      showToast('End time must be greater than start time', 'error');
      return;
    }

    setRecording(true);
    setOutputUrl(null);

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext('2d');

    const stream = canvas.captureStream(30);
    if (video.captureStream) {
      const vStream = video.captureStream();
      vStream.getAudioTracks().forEach((track) => stream.addTrack(track));
    }

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      setOutputUrl(URL.createObjectURL(blob));
      setRecording(false);
      showToast('Video segment exported');
    };

    video.currentTime = start;
    video.onseeked = () => {
      video.onseeked = null;
      recorder.start();
      video.play();

      const drawFrame = () => {
        if (video.currentTime >= end || video.paused || video.ended) {
          video.pause();
          if (recorder.state === 'recording') recorder.stop();
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        requestAnimationFrame(drawFrame);
      };
      requestAnimationFrame(drawFrame);
    };
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="form-group">
        <label>Upload Video</label>
        <input type="file" accept="video/*" onChange={handleFileChange} className="file-input" />
      </div>

      {videoSrc && (
        <>
          <div style={{ marginBottom: '20px' }}>
            <video
              ref={videoRef}
              src={videoSrc}
              controls
              onLoadedMetadata={handleLoadedMetadata}
              style={{ width: '100%', maxHeight: '320px', borderRadius: '12px', border: '1px solid var(--border)' }}
            />
          </div>

          <div className="responsive-grid" style={{ marginBottom: '20px' }}>
            <div className="form-group">
              <label>Start Time (sec)</label>
              <input
                type="number"
                min="0"
                max={duration}
                className="form-control"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>End Time (sec)</label>
              <input
                type="number"
                min="0"
                max={duration}
                className="form-control"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <button onClick={handleTrimVideo} disabled={recording} className="btn btn-primary">
            <Scissors size={20} /> {recording ? 'Trimming Video...' : 'Trim & Export Clip'}
          </button>
        </>
      )}

      {outputUrl && (
        <div style={{ marginTop: '30px' }}>
          <video src={outputUrl} controls style={{ width: '100%', maxHeight: '300px', borderRadius: '12px', marginBottom: '15px' }} />
          <a href={outputUrl} download="trimmed-video.webm" className="btn btn-secondary">
            <Download size={20} /> Download Trimmed Video
          </a>
        </div>
      )}
    </div>
  );
}