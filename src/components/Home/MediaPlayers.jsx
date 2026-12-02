// src/components/Home/MediaPlayers.jsx
// Handoff doc, section 3 and 4: load the call recording and the walkthrough video
// only when the visitor presses play. No autoplay before that.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { track } from "@/lib/track";

function PlayIcon({ size = 22, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

/** Demo, phone tab: where the amber slot was. recording = { src, type }. */
export function RecordingPlayer({ recording }) {
  const [loaded, setLoaded] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (loaded && audioRef.current) audioRef.current.play().catch(() => {});
  }, [loaded]);

  if (!recording || !recording.src) return null;

  if (!loaded) {
    return (
      <div className="rec">
        <button
          type="button"
          className="rec__play"
          aria-label="Play the call recording"
          onClick={() => {
            setLoaded(true);
            track("recording_play", { channel: "phone" });
          }}
        >
          <PlayIcon />
        </button>
        <span className="small">Play the call recording</span>
      </div>
    );
  }

  return (
    <div className="rec">
      {/* preload="none" and src set only now: nothing downloads before the press */}
      <audio ref={audioRef} controls preload="none">
        <source src={recording.src} type={recording.type || "audio/mpeg"} />
      </audio>
    </div>
  );
}

/** Proof section: click-to-load embed with a poster image. video = { src | embedUrl, poster } */
export function VideoEmbed({ video, title = "A real call, from ring to booked job" }) {
  const [loaded, setLoaded] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (loaded && videoRef.current) videoRef.current.play().catch(() => {});
  }, [loaded]);

  if (!video || (!video.src && !video.embedUrl)) return null;

  if (loaded) {
    if (video.embedUrl) {
      const sep = video.embedUrl.includes("?") ? "&" : "?";
      return (
        <iframe
          className="video__frame"
          src={`${video.embedUrl}${sep}autoplay=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      );
    }
    return (
      <video ref={videoRef} className="video__frame" controls playsInline preload="none" poster={video.poster?.src}>
        <source src={video.src} type={video.type || "video/mp4"} />
      </video>
    );
  }

  return (
    <button
      type="button"
      className="video"
      aria-label={`Play video: ${title}`}
      onClick={() => {
        setLoaded(true);
        track("video_play", { section: "proof" });
      }}
    >
      {video.poster?.src && (
        <Image
          className="video__poster"
          src={video.poster.src}
          width={video.poster.width}
          height={video.poster.height}
          alt=""
          sizes="(max-width: 900px) 100vw, 540px"
        />
      )}
      <span className="video__play" aria-hidden="true">
        <PlayIcon color="#0b0219" />
      </span>
      <h3>{title}</h3>
    </button>
  );
}
