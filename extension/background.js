// Clicking the icon on a tab picks it as the movie tab. Chrome's "activeTab" permission then
// covers that one tab, until it closes or goes to a different site. No other tab is accessible.
const ACTIONS = ["status", "play", "pause", "seekBy", "seekTo"];

const PARTY_SITES = chrome.runtime
  .getManifest()
  .content_scripts[0].matches.map((match) => match.replace("*", ""));

async function getMovieTab() {
  return (await chrome.storage.session.get("movieTab")).movieTab;
}

async function setBadge(tabId, text) {
  await chrome.action.setBadgeText({ tabId, text }).catch(() => {}); // the tab may be gone
}

chrome.action.onClicked.addListener(async (tab) => {
  // Clicked on the party itself instead of the movie: keep the current choice.
  if (PARTY_SITES.some((site) => tab.url?.startsWith(site))) return;

  const previous = await getMovieTab();
  if (previous !== undefined) await setBadge(previous, "");
  await chrome.storage.session.set({ movieTab: tab.id });
  await setBadge(tab.id, "ON");
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId === (await getMovieTab())) await chrome.storage.session.remove("movieTab");
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handle(message).then(sendResponse);
  return true; // reply asynchronously
});

async function handle({ action, value }) {
  if (!ACTIONS.includes(action)) return { status: "error" };
  const tabId = await getMovieTab();
  if (tabId === undefined) return { status: "no-tab" };

  try {
    // Players can sit in a frame, so find the frame with the biggest video first.
    const frames = await run({ tabId, allFrames: true }, "status");
    const best = frames
      .filter((f) => f.result)
      .sort((a, b) => b.result.area - a.result.area)[0];
    if (!best) return { status: "no-video" };
    if (action === "status") return { status: "ok", ...best.result };

    const [done] = await run({ tabId, frameIds: [best.frameId] }, action, value);
    return done?.result ? { status: "ok", ...done.result } : { status: "no-video" };
  } catch {
    // Usually the tab moved to another site, which ends our access to it.
    return { status: "no-tab" };
  }
}

function run(target, action, value = null) {
  return chrome.scripting.executeScript({ target, func: controlVideo, args: [action, value] });
}

// Runs inside the movie tab, so it can't use anything defined outside it.
async function controlVideo(action, value) {
  const area = (v) => v.clientWidth * v.clientHeight;
  const video = [...document.querySelectorAll("video")]
    .filter((v) => v.readyState > 0 && area(v) > 0)
    .sort((a, b) => area(b) - area(a))[0];
  if (!video) return null;

  // Netflix's player stops with an error if its position is changed from outside.
  const canSeek = Number.isFinite(video.duration) && !/(^|\.)netflix\.com$/.test(location.hostname);

  if (action === "play") await video.play().catch(() => {});
  if (action === "pause") video.pause();
  if (canSeek && Number.isFinite(value) && (action === "seekBy" || action === "seekTo")) {
    const target = action === "seekBy" ? video.currentTime + value : value;
    video.currentTime = Math.min(Math.max(target, 0), video.duration);
  }

  return {
    paused: video.paused,
    time: video.currentTime,
    duration: Number.isFinite(video.duration) ? video.duration : null,
    canSeek,
    area: area(video),
  };
}
