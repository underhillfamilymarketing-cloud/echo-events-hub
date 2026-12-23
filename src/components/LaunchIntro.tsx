import { useEffect, useState, type CSSProperties } from "react";
import { introShape } from "@/lib/intro-clip";
import { PROJECTS, projectLogo } from "@/lib/projects";
import { cn } from "@/lib/utils";

/** The clip rests on the ECHO sign from this second on. */
const SIGN_READY_S = 4.05;
/** Slower connections get the drawn sign instead of a blank screen. */
const CLIP_WAIT_MS = 5000;
const VENUES_MS = 2500;
const LEAVE_MS = 750;

const VENUES = PROJECTS.filter((project) => project.id !== "echo" && project.id !== "other");

type Step = "sign" | "venues" | "leave";
/** "frames" is the same clip as an animated image, for phones that block video to save power. */
type Sign = "loading" | "clip" | "frames" | "drawn";

/** The ECHO clip plays, every venue's logo joins it, then the calendar opens. */
export function LaunchIntro({ onDone }: { onDone: () => void }) {
  const [sign, setSign] = useState<Sign>("loading");
  const [clip, setClip] = useState<string | null>(null);
  const [framesReady, setFramesReady] = useState(false);
  const [step, setStep] = useState<Step>("sign");

  // The clip is loaded whole, so it never stalls halfway and needs no range requests.
  useEffect(() => {
    if (!window.echoIntroClip) {
      setSign("drawn");
      return;
    }
    let waiting = true;
    let url: string | null = null;
    const giveUp = () => {
      if (waiting) setSign("drawn");
      waiting = false;
    };
    const wait = window.setTimeout(giveUp, CLIP_WAIT_MS);
    window.echoIntroClip.then((blob) => {
      if (!waiting) return;
      waiting = false;
      window.clearTimeout(wait);
      url = URL.createObjectURL(blob);
      setClip(url);
      setSign("clip");
    }, giveUp);
    return () => {
      waiting = false;
      window.clearTimeout(wait);
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => {
    let next: [() => void, number] | null = null;
    if (step === "venues") next = [() => setStep("leave"), VENUES_MS];
    else if (step === "leave") next = [onDone, LEAVE_MS];
    else if (sign === "drawn") next = [() => setStep("venues"), 900];
    else if (sign === "clip")
      next = [() => setStep("venues"), 7000]; // paused by the browser
    else if (sign === "frames")
      next = framesReady
        ? [() => setStep("venues"), SIGN_READY_S * 1000]
        : [() => setSign("drawn"), CLIP_WAIT_MS];
    if (!next) return;
    const timeout = window.setTimeout(...next);
    return () => window.clearTimeout(timeout);
  }, [step, sign, framesReady, onDone]);

  return (
    <section
      className={cn(
        "intro",
        sign !== "loading" && "intro-started",
        step !== "sign" && "intro-venues-in",
        step === "leave" && "intro-leave",
      )}
      aria-label="ECHO Events intro"
      onClick={onDone}
    >
      {sign === "clip" && clip ? (
        <video
          className="intro-clip"
          src={clip}
          muted
          playsInline
          aria-hidden
          ref={(video) => {
            if (!video?.paused || video.currentTime > 0) return;
            video.muted = true;
            video.play().catch(() => setSign("frames"));
          }}
          onTimeUpdate={(event) => {
            if (step === "sign" && event.currentTarget.currentTime >= SIGN_READY_S) {
              setStep("venues");
            }
          }}
          onError={() => setSign("drawn")}
        />
      ) : null}

      {sign === "frames" ? (
        <img
          className="intro-clip"
          src={`/intro/${introShape()}.webp`}
          alt=""
          onLoad={() => setFramesReady(true)}
          onError={() => setSign("drawn")}
        />
      ) : null}

      {sign === "drawn" ? (
        <div className="intro-sign" aria-hidden>
          {[0, 1, 2, 3].map((part) => (
            <img key={part} src={`/logos/echo-${part}.webp`} alt="" />
          ))}
        </div>
      ) : null}

      <ul className="intro-venues">
        {VENUES.map((project, index) => (
          <li key={project.id} style={{ "--i": index } as CSSProperties}>
            <img src={projectLogo(project.id) ?? ""} alt={project.name} />
          </li>
        ))}
      </ul>

      <button type="button" onClick={onDone} className="intro-skip">
        Пропустити
      </button>
    </section>
  );
}
