declare global {
  interface Window {
    /** The intro clip, requested in <head>. Missing when the device asks for less motion. */
    echoIntroClip?: Promise<Blob>;
  }
}

/**
 * Runs in <head>, so the clip starts downloading before the scripts arrive.
 * Not a preload link: Chrome drops a large preload that is picked up before it has finished.
 */
export const INTRO_INIT_SCRIPT = `(function(){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;var s=matchMedia("(orientation: portrait)").matches?"portrait":"landscape";window.echoIntroClip=fetch("/intro/"+s+".mp4").then(function(r){return r.ok?r.blob():Promise.reject(r.status)});window.echoIntroClip.catch(function(){})})()`;

export function introShape() {
  return window.matchMedia("(orientation: portrait)").matches ? "portrait" : "landscape";
}
