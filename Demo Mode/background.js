// Shows ON on the toolbar icon while Demo Mode is on.
async function badge() {
  const { on = true } = await chrome.storage.local.get('on');
  await chrome.action.setBadgeText({ text: on ? 'ON' : '' });
  await chrome.action.setBadgeBackgroundColor({ color: '#1F8A4C' });
}
chrome.runtime.onInstalled.addListener(async () => {
  const { on } = await chrome.storage.local.get('on');
  if (on === undefined) await chrome.storage.local.set({ on: true });
  badge();
});
chrome.runtime.onStartup.addListener(badge);
chrome.storage.onChanged.addListener((c) => { if (c.on) badge(); });
