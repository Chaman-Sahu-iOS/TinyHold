/* Decide what this device is, then start it. */
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('/sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'open' && alarm) $('a-ok').focus(); }); }
const fromLink = (location.hash.match(/^#pair=([\w-]{6,40})$/) || [])[1]; if (location.hash) history.replaceState(null, '', '/');
if (fromLink) $('k-code').value = fromLink;
$('k-form').onsubmit = async e => { e.preventDefault(); const role = e.submitter.value; $('k-err').hidden = true;
  try { await api('POST', 'pair', { code: $('k-code').value, name: $('k-name').value.trim() || (role === 'baby' ? 'Baby’s device' : 'Parent’s phone'), role }); begin(); } catch (x) { $('k-err').textContent = x.message; $('k-err').hidden = false; } };
for (const b of document.querySelectorAll('.swap')) b.onclick = async () => { if (on) return; if (b.dataset.sure) { await api('POST', 'role', { role: me.role === 'baby' ? 'parent' : 'baby' }); location.reload(); } else { b.dataset.sure = 1; b.dataset.t = b.textContent; b.textContent = 'Tap again to switch'; setTimeout(() => { delete b.dataset.sure; b.textContent = b.dataset.t; }, 4000); } };
async function begin() {
  try { me = await api('GET', 'me'); } catch (e) { if (e.status === 401) { $('wait').hidden = true; return show('pairing'); } $('wait').textContent = 'Cannot reach the server. Trying again…'; return setTimeout(begin, 3000); }
  $('wait').hidden = true; show(me.role); if (me.role === 'parent') parentStart(); else babyStart(); link.open();
}
function babyStart() { loadClips(); const last = store.get('run', null); if (last && last.end) $('b-sub').textContent = `Last run: ${dur(last.end - last.start)}, ${last.gaps ? `${last.gaps} gaps, longest ${dur(last.worst)}` : 'no gaps'}. Point the camera at the whole cot or play area.`; }
begin();
