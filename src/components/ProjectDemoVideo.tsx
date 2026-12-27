import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { publicUrl } from "@/lib/publicUrl";

type Props = {
  src: string;
  title: string;
  /** True while the card is hovered or keyboard-focused. */
  active: boolean;
};

/**
 * Silent recording of the real product, layered over the cover image.
 * Plays on hover. Touch screens have no hover, so it plays while the card is on screen.
 * Loads when the card is about to scroll into view, so the first hover starts right away.
 */
export default function ProjectDemoVideo({ src, title, active }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(hover: hover)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.8 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const shouldPlay = active || inView;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!shouldPlay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.pause();
      return;
    }
    video.currentTime = 0;
    // Rejects if the pointer leaves before it loads, or autoplay is blocked: the cover stays.
    video.play().catch(() => {});
  }, [shouldPlay]);

  const visible = shouldPlay && playing;

  return (
    <>
      <video
        ref={ref}
        src={publicUrl(src)}
        muted
        loop
        playsInline
        preload={near ? "auto" : "none"}
        aria-label={`${title} demo recording`}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={`absolute inset-0 z-[1] h-full w-full object-cover transition-opacity duration-300 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />
      <span
        className={`pointer-events-none absolute bottom-4 left-4 z-[2] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3 py-1 text-[11px] font-medium text-white transition-opacity duration-300 ${
          visible ? "opacity-0" : "opacity-100"
        }`}
        aria-hidden
      >
        <Play className="h-3 w-3 fill-current" />
        Demo
      </span>
    </>
  );
}
