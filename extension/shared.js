export const STATE_KEY = "browserDownload";
export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/u;
const PLAYLIST_ID = /^[A-Za-z0-9_-]{2,128}$/u;
const youtubeHosts = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"]);
export const heights = [0, 2160, 1440, 1080, 720, 480, 360, 240, 144];

const STREAM_WARMUP_MS = 6000;
const STREAM_LIFETIME_SECONDS = 6 * 60 * 60;

export function streamWarmupDelay(url, now = Date.now()) {
  try {
    const expire = Number(new URL(url).searchParams.get("expire"));
    if (!Number.isFinite(expire) || expire <= 0) return 0;
    const age = now - (expire - STREAM_LIFETIME_SECONDS) * 1000;
    if (!Number.isFinite(age)) return 0;
    return Math.max(0, Math.min(STREAM_WARMUP_MS - age, STREAM_WARMUP_MS));
  } catch {
    return 0;
  }
}

export function waitFor(ms, signal) {
  if (signal?.aborted) return Promise.reject(signal.reason);
  if (!(ms > 0)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function qualityLabel(height) {
  if (height === 2160) return "4K";
  if (height === 1440) return "2K";
  return height ? `${height}p` : "原始画质";
}

export function youtubeTarget(text) {
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.port || url.username || url.password || !youtubeHosts.has(url.hostname)) return null;
    const list = url.searchParams.get("list");
    if (PLAYLIST_ID.test(list ?? "")) return { type: "playlist", id: list };
    const parts = url.pathname.split("/").filter(Boolean);
    const id = url.hostname.endsWith("youtu.be")
      ? parts[0]
      : parts[0] === "watch" ? url.searchParams.get("v") : ["shorts", "live"].includes(parts[0]) ? parts[1] : null;
    if (id && VIDEO_ID.test(id)) return { type: "video", id };
  } catch {
    // An incomplete URL or an unrelated tab can leave the input empty.
  }
  return null;
}

export function mediaUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.port && !url.username && !url.password &&
        (url.hostname === "googlevideo.com" || url.hostname.endsWith(".googlevideo.com"))) {
      return url.href;
    }
  } catch {
    // Refuse unexpected or missing streaming URLs.
  }
  return null;
}

export const idle = {
  phase: "idle",
  message: "输入链接后加载视频列表。",
  url: "",
  title: "",
  videos: [],
  quality: 0,
  includeAudio: true,
  includeAutoCaptions: false,
};
