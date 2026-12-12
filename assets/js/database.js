(async function () {
  const scriptBase = new URL('./', document.currentScript.src);
  if (localStorage.getItem('householdHubRecords') === null) {
    const response = await fetch(new URL('../households.json', scriptBase), { cache: 'no-cache' });
    if (!response.ok) throw new Error('Household JSON unavailable');
    const records = await response.json();
    if (!Array.isArray(records)) throw new Error('Invalid household JSON');
    localStorage.setItem('householdHubRecords', JSON.stringify(records));
  }
  for (const src of ['address.js', 'script.js', 'webcam.js', 'extras.js', 'validation.js', 'floating-actions.js']) {
    await new Promise((resolve, reject) => { const script = document.createElement('script'); script.src = new URL(src, scriptBase).href; script.onload = resolve; script.onerror = () => reject(new Error('Unable to load ' + src)); document.body.appendChild(script); });
  }
})().catch(error => {
  console.error('AEFIS startup failed', error);
  const notice = document.createElement('div');
  notice.setAttribute('role', 'alert');
  notice.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-content:center;gap:16px;padding:24px;background:#fff;color:#222;text-align:center;font:16px system-ui';
  const text = document.createElement('p'); text.textContent = 'AEFIS could not load its local data. Check your connection and browser storage, then retry. Existing records have not been cleared.';
  const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Retry'; retry.style.cssText = 'padding:12px 20px;cursor:pointer'; retry.onclick = () => location.reload();
  notice.append(text, retry); document.body.append(notice);
});
