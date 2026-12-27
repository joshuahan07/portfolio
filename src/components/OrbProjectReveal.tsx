import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { animateLightningStrike, buildStrikeOrigins, fitCanvas } from "@/lib/lightning";
import { publicUrl } from "@/lib/publicUrl";
import ElectricBall from "@/components/ElectricBall";

const ORB_VIDEO = publicUrl("orb.mp4");
const ORB_POSTER = publicUrl("orb-poster.jpg");
/** How long the orb stays on screen before it goes off by itself. */
const AUTO_STRIKE_MS = 600;

type Phase = "idle" | "striking" | "exploding" | "revealed";

type BoltBox = { left: number; top: number; width: number; height: number };

type OrbProjectRevealProps = {
  children: ReactNode;
};

const ARROWS = [
  { Icon: ArrowUp, className: "orb-arrow-bottom", label: "bottom" },
  { Icon: ArrowRight, className: "orb-arrow-left", label: "left" },
  { Icon: ArrowLeft, className: "orb-arrow-right", label: "right" },
] as const;

export default function OrbProjectReveal({ children }: OrbProjectRevealProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const orbRef = useRef<HTMLButtonElement>(null);
  const stopBolt = useRef<(() => void) | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [showGallery, setShowGallery] = useState(false);
  /** Screen-sized box, placed relative to the stage so the bolts scroll with the page. */
  const [boltBox, setBoltBox] = useState<BoltBox | null>(null);
  const [ballCenter, setBallCenter] = useState({ x: 0, y: 0 });
  const [orbHidden, setOrbHidden] = useState(false);
  const impactHandledRef = useRef(false);

  useEffect(() => {
    try {
      sessionStorage.removeItem("portfolio-projects-revealed");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => fitCanvas(canvas);
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [boltBox]);

  const heightBeforeReveal = useRef<number | null>(null);

  const showGalleryNow = useCallback(() => {
    const rect = stageRef.current?.getBoundingClientRect();
    // Already scrolled past: remember the height so the page can be held in place.
    heightBeforeReveal.current = rect && rect.bottom < 120 ? rect.height : null;
    setShowGallery(true);
  }, []);

  useLayoutEffect(() => {
    const before = heightBeforeReveal.current;
    const stage = stageRef.current;
    if (!showGallery || before === null || !stage) return;
    heightBeforeReveal.current = null;
    window.scrollBy({ top: stage.getBoundingClientRect().height - before, behavior: "instant" });
  }, [showGallery]);

  const finishReveal = useCallback(() => {
    setPhase("revealed");
  }, []);

  const handleStrike = useCallback(() => {
    if (phase !== "idle") return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      finishReveal();
      return;
    }

    impactHandledRef.current = false;
    setOrbHidden(false);
    setPhase("striking");

    const stage = stageRef.current?.getBoundingClientRect();
    const orb = orbRef.current?.getBoundingClientRect();
    if (!stage || !orb) {
      finishReveal();
      return;
    }
    const box = {
      left: -stage.left,
      top: -stage.top,
      width: document.documentElement.clientWidth,
      height: window.innerHeight,
    };
    const center = {
      x: orb.left + orb.width / 2 - stage.left,
      y: orb.top + orb.height / 2 - stage.top,
    };
    setBoltBox(box);
    setBallCenter(center);

    const runStrike = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        setBoltBox(null);
        finishReveal();
        return;
      }

      fitCanvas(canvas);

      const cx = center.x - box.left;
      const cy = center.y - box.top;

      const origins = buildStrikeOrigins(
        box.width,
        box.height,
        cx,
        cy,
      );
      const boltLength = Math.max(
        cy - 8,
        window.innerHeight - 8 - cy,
        cx - 8,
        window.innerWidth - 8 - cx,
      );
      const segmentCount = Math.min(52, Math.floor(28 + boltLength / 28));
      const spreadAmount = Math.min(64, 28 + boltLength * 0.038);
      const frameCount = Math.min(30, Math.floor(18 + boltLength / 55));
      const pageImpact = Math.hypot(window.innerWidth, window.innerHeight) * 0.5;

      const triggerBall = () => {
        if (impactHandledRef.current) return;
        impactHandledRef.current = true;
        setOrbHidden(true);
        setPhase("exploding");
      };

      stopBolt.current = animateLightningStrike(canvas, cx, cy, origins, {
        impactRadius: Math.max(100, pageImpact * 0.2),
        frames: frameCount,
        segments: segmentCount,
        spread: spreadAmount,
        staggerStep: 0.016,
        lingerFrames: 2,
        onReachTarget: triggerBall,
        onComplete() {
          setBoltBox(null);
          if (!impactHandledRef.current) triggerBall();
        },
      });
    };

    requestAnimationFrame(() => requestAnimationFrame(runStrike));
  }, [phase, finishReveal]);

  useEffect(() => {
    return () => stopBolt.current?.();
  }, []);

  // Projects must never depend on a click: strike once the orb is in view.
  useEffect(() => {
    const orb = orbRef.current;
    if (phase !== "idle" || !orb) return;
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (entry.isIntersecting) timer = window.setTimeout(handleStrike, AUTO_STRIKE_MS);
      },
      { threshold: 0.6 },
    );
    observer.observe(orb);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [phase, handleStrike]);

  const showOrbButton = phase === "idle" || (phase === "striking" && !orbHidden);
  const showArrows = showOrbButton;
  const isStriking = phase === "striking";

  return (
    <div ref={stageRef} className="relative w-full">
      <canvas
        ref={canvasRef}
        className={
          boltBox
            ? "pointer-events-none absolute z-[200] max-w-none"
            : "pointer-events-none absolute inset-0 z-30 h-full w-full"
        }
        style={boltBox ?? undefined}
        aria-hidden
      />

      {phase !== "revealed" && !showGallery ? (
        <div
          className={`relative z-10 flex min-h-[min(52vh,440px)] flex-col items-center justify-center py-10 transition-opacity duration-500 ${
            phase === "striking" || phase === "exploding" ? "pointer-events-none" : ""
          }`}
        >
          <div className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[300px] sm:w-[300px]">
            {showArrows
              ? ARROWS.map(({ Icon, className: arrowClass }) => (
                  <div
                    key={arrowClass}
                    className={`pointer-events-none absolute flex flex-col items-center gap-1 text-cyan-300/90 ${arrowClass}`}
                  >
                    <Icon
                      className="h-7 w-7 drop-shadow-[0_0_8px_rgba(34,211,238,0.7)]"
                      strokeWidth={2.5}
                    />
                  </div>
                ))
              : null}

            {showOrbButton ? (
              <button
                ref={orbRef}
                type="button"
                onClick={handleStrike}
                disabled={phase !== "idle"}
                className={`orb-gif-btn relative z-10 shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 ${
                  isStriking ? "orb-gif-btn--striking" : ""
                }`}
                style={{
                  width: 200,
                  height: 200,
                  cursor: phase === "idle" ? "pointer" : "default",
                }}
                aria-label="Reveal my projects"
              >
                <video
                  src={ORB_VIDEO}
                  poster={ORB_POSTER}
                  autoPlay
                  loop
                  muted
                  playsInline
                  aria-hidden
                  className="pointer-events-none h-full w-full rounded-full object-cover"
                />
              </button>
            ) : null}

          </div>

        </div>
      ) : null}

      {phase === "exploding" ? (
        <ElectricBall
          active
          centerX={ballCenter.x}
          centerY={ballCenter.y}
          baseRadius={100}
          onShatter={showGalleryNow}
          onComplete={finishReveal}
        />
      ) : null}

      {showGallery || phase === "revealed" ? (
        <div className="projects-gallery-reveal relative z-[190]">
          {children}
        </div>
      ) : null}
    </div>
  );
}
