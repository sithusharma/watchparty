// Runs only on the watch party site. Passes its player requests to the extension.
const CHANNEL = "watch-party-remote";

window.addEventListener("message", async (event) => {
  if (event.source !== window || event.data?.channel !== `${CHANNEL}:request`) return;
  const { id, action, value } = event.data;
  let reply;
  try {
    reply = await chrome.runtime.sendMessage({ action, value });
  } catch {
    // The extension was reloaded or removed; this page needs a refresh to reach it again.
    return;
  }
  window.postMessage({ channel: `${CHANNEL}:reply`, id, reply }, location.origin);
});
