import { useEffect, useState, type CSSProperties } from "react";
import { todayISO } from "@/lib/date-utils";
import { PROJECTS, projectLogo } from "@/lib/projects";
import { cn } from "@/lib/utils";

const SEEN_KEY = "echo-intro-day";
/** The clip rests on the ECHO sign from this second on. */
const SIGN_READY_S = 4.05;
/** Slower connections get the drawn sign instead of a blank screen. */
const CLIP_WAIT_MS = 2500;
const VENUES_MS = 2500;
const LEAVE_MS = 750;

const VENUES = PROJECTS.filter((project) => project.id !== "echo" && project.id !== "other");

type Step = "sign" | "venues" | "leave";

function seenToday(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === todayISO();
  } catch {
    return false;
  }
}

function rememberToday() {
  try {
    localStorage.setItem(SEEN_KEY, todayISO());
  } catch {
    // Private mode: the full intro simply plays again next time.
  }
}

/**
 * The ECHO sign appears, every venue's logo joins it, then the calendar opens.
 * The first visit of the day plays the clip; later ones use the short drawn sign.
 */
export function LaunchIntro({ onDone }: { onDone: () => void }) {
  const [clip, setClip] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [step, setStep] = useState<Step>("sign");

  // The clip is loaded whole, so it never stalls halfway and needs no range requests.
  useEffect(() => {
    if (seenToday() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDrawn(true);
      return;
    }
    const request = new AbortController();
    const wait = window.setTimeout(() => request.abort(), CLIP_WAIT_MS);
    let active = true;
    let url: string | null = null;
    const shape = window.innerHeight > window.innerWidth ? "portrait" : "landscape";
    fetch(`/intro/${shape}.mp4`, { signal: request.signal })
      .then((response) => (response.ok ? response.blob() : Promise.reject(response.status)))
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setClip(url);
      })
      .catch(() => active && setDrawn(true))
      .finally(() => window.clearTimeout(wait));
    return () => {
      active = false;
      window.clearTimeout(wait);
      request.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  useEffect(() => {
    let next: [() => void, number] | null = null;
    if (step === "sign" && drawn) next = [() => setStep("venues"), 900];
    else if (step === "sign" && clip)
      next = [() => setStep("venues"), 7000]; // paused by the browser
    else if (step === "venues") next = [() => setStep("leave"), VENUES_MS];
    else if (step === "leave") next = [onDone, LEAVE_MS];
    if (!next) return;
    const timeout = window.setTimeout(...next);
    return () => window.clearTimeout(timeout);
  }, [step, drawn, clip, onDone]);

  return (
    <section
      className={cn(
        "intro",
        step !== "sign" && "intro-venues-in",
        step === "leave" && "intro-leave",
      )}
      aria-label="ECHO Events intro"
      onClick={onDone}
    >
      {clip && !drawn ? (
        <video
          className="intro-clip"
          src={clip}
          muted
          playsInline
          aria-hidden
          ref={(video) => {
            if (!video?.paused || video.currentTime > 0) return;
            video.muted = true;
            video.play().then(rememberToday, () => setDrawn(true));
          }}
          onTimeUpdate={(event) => {
            if (step === "sign" && event.currentTarget.currentTime >= SIGN_READY_S) {
              setStep("venues");
            }
          }}
          onError={() => setDrawn(true)}
        />
      ) : null}

      {drawn ? (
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
