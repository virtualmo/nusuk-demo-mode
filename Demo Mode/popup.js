const $ = (id) => document.getElementById(id);
async function render() {
  const { on = true, learned = [], extra = [] } = await chrome.storage.local.get(['on', 'learned', 'extra']);
  $('on').checked = on;
  $('state').textContent = on ? 'On' : 'Off';
  $('state').className = 'sub' + (on ? '' : ' off');
  $('count').textContent = learned.length ? `Found and hiding ${learned.length} detail${learned.length === 1 ? '' : 's'}.` : '';
  $('extra').value = extra.join('\n');
}
async function reloadTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) chrome.tabs.reload(tab.id);
}
$('on').addEventListener('change', async () => { await chrome.storage.local.set({ on: $('on').checked }); render(); reloadTab(); });
$('save').addEventListener('click', async () => {
  const extra = $('extra').value.split('\n').map((s) => s.trim()).filter((s) => s.length > 1);
  await chrome.storage.local.set({ extra }); render(); reloadTab();
});
$('forget').addEventListener('click', async () => { await chrome.storage.local.set({ learned: [] }); render(); });
render();
