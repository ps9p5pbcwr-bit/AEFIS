const pages = [...document.querySelectorAll('.page-section')];
const navLinks = [...document.querySelectorAll('.nav-link')];
let admin = false;
let recordMode = "approved";
function showPage(name) {

  pages.forEach(p => p.classList.toggle('active', p.id === name || (name === 'login' && p.id === 'home')));
  document.getElementById('home').inert = name === 'login';
  document.querySelector('.topbar').inert = name === 'login';
  document.querySelector('.admin-corner').inert = name === 'login';
  document.body.classList.toggle('login-open', name === 'login');
  if (name === 'login') requestAnimationFrame(() => document.querySelector('#loginForm [name=username]').focus());
  navLinks.forEach(b => b.classList.toggle('active', b.dataset.page === name));
  if (name !== 'login') rememberPage(name);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
navLinks.forEach(b => b.addEventListener('click', () => { if (editingId && b.dataset.page !== 'add') exitEdit(); if (b.dataset.page === 'records') { recordMode = 'approved'; renderRecords(); } showPage(b.dataset.page) }));
document.querySelector('.brand').addEventListener('click', e => { e.preventDefault(); document.querySelector('.nav-link[data-page=home]').click(); });

let households = JSON.parse(localStorage.getItem('householdHubRecords') || '[]');
let sessionAdded = 0;
households = households.map(h => ({ ...h, status: h.status || 'approved' }));
const form = document.getElementById('householdForm');
const memberRows = document.getElementById('memberRows');
const householdId = document.getElementById('householdId');
function makeId() { return 'HH-' + new Date().getFullYear() + '-' + String(Date.now()).slice(-6) }
let editingId = null;
let nextNo = Math.max(1, Number(localStorage.getItem('hubNextNumber')) || 1, ...households.map(h => (Number(h.details?.householdNo) || 0) + 1));
for (const h of households) { h.details = h.details || {}; if (!/^\d+$/.test(String(h.details.householdNo || ''))) h.details.householdNo = String(nextNo++); else h.details.householdNo = String(Number(h.details.householdNo)); }
localStorage.setItem('hubNextNumber', String(nextNo)); localStorage.setItem('householdHubRecords', JSON.stringify(households));
householdId.value = nextNo;
function ageFromBirth(b) { if (!b) return ''; const [y, m, d] = b.split('-').map(Number), t = new Date(); if (!y || !m || !d) return ''; let a = t.getFullYear() - y; if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a--; return a < 0 ? '' : String(a); }
function todayDate() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
let headPhoto = '', photoBusy = false, photoVersion = 0;
const headBirth = document.getElementById('headBirth'), headAge = document.getElementById('headAge'), preview = document.getElementById('headPreview');
headBirth.max = todayDate();
function refreshHeadAge() { headAge.value = ageFromBirth(headBirth.value); }
headBirth.addEventListener('input', refreshHeadAge);
function setHeadPhoto(value) { headPhoto = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value || '') ? value : ''; preview.hidden = !headPhoto; document.getElementById("headPlaceholder").hidden = !!headPhoto; document.getElementById("removePhoto").hidden = !headPhoto; if (headPhoto) preview.src = headPhoto; else preview.removeAttribute('src'); }
function clearPhoto() { photoVersion++; photoBusy = false; setHeadPhoto(''); document.getElementById('photoStatus').textContent = 'Required: take or upload a photo before saving. Use fictional or consented photos only.'; }
for (const [button, input] of [['uploadPhoto', 'galleryPhoto']]) { const el = document.getElementById(input); document.getElementById(button).onclick = () => el.click(); el.onchange = async () => { const file = el.files[0]; el.value = ''; if (!file) return; const version = ++photoVersion; photoBusy = true; const status = document.getElementById('photoStatus'); status.textContent = 'Loading photo…'; let url; try { if (file.size > 20000000) throw Error(); url = URL.createObjectURL(file); const img = new Image(); img.src = url; await img.decode(); const scale = Math.min(1, 480 / Math.max(img.width, img.height)); const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale)); canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height); if (version === photoVersion) { setHeadPhoto(canvas.toDataURL('image/jpeg', .72)); status.textContent = 'Photo ready.'; } } catch (e) { if (version === photoVersion) status.textContent = 'Unable to read photo. Try a JPG or PNG under 20 MB.'; } finally { if (url) URL.revokeObjectURL(url); if (version === photoVersion) photoBusy = false; } }; }
document.getElementById('removePhoto').onclick = clearPhoto;
form.addEventListener('reset', () => { clearPhoto(); setTimeout(refreshHeadAge, 0); });
function exitEdit() { document.getElementById('legacyHead').hidden = true; editingId = null; document.querySelector('#add h1').textContent = 'Add Household'; form.querySelector('[type=submit]').textContent = 'Submit for Review'; document.getElementById('cancelEdit').hidden = true; form.reset(); }
function editRecord(id) { if (!admin) return; const h = households.find(x => x.id === id); if (!h) return; editingId = id; document.querySelector('#add h1').textContent = 'Edit Household'; form.querySelector('[type=submit]').textContent = 'Save Changes'; document.getElementById('cancelEdit').hidden = false; document.getElementById('submissionStatus').hidden = true; const v = { ...h.details, headName: h.head, address: h.address }; for (const el of form.elements) { if (el.name && el.name in v && !['region', 'province', 'municipality', 'barangay'].includes(el.name)) el.value = v[el.name] ?? ''; } for (const k of ['firstName', 'lastName', 'middleName', 'suffix', 'fatherName', 'motherName']) form.elements[k].value = v[k] || ''; document.getElementById('legacyHead').hidden = !!v.firstName; headBirth.value = v.headBirth || ''; refreshHeadAge(); clearPhoto(); setHeadPhoto(v.headPhoto); householdId.value = h.details.householdNo; memberRows.innerHTML = ''; h.members.forEach(addMemberRow); if (!h.members.length) addMemberRow(); window.restoreHubAddress(v); showPage('add'); }
document.getElementById('cancelEdit').onclick = () => { exitEdit(); renderRecords(); showPage('records'); };
form.addEventListener('reset', () => setTimeout(() => { memberRows.innerHTML = ''; addMemberRow(); householdId.value = editingId ? households.find(h => h.id === editingId).details.householdNo : nextNo }, 0));

function addMemberRow(data = {}) {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td><div class="member-names">${['firstName', 'middleName', 'lastName', 'suffix', 'fatherName', 'motherName'].map((k, i) => `<input class="member-input" name="${k}" placeholder="${['First name', 'Middle name / initial', 'Last name', 'Suffix', 'Father’s full name', 'Mother’s full name'][i]}" value="${escapeHtml(data[k] || '')}">`).join('')}<input name="memberName" type="hidden" value="${escapeHtml(data.name || '')}">${data.name && !data.firstName ? `<small>Previous name: ${escapeHtml(data.name)}</small>` : ''}</div></td>
    <td><select class="member-input" name="relationship"><option>Head</option><option>Wife</option><option>Husband</option><option>Child</option><option>Other</option></select></td>
    <td><input class="member-input" name="birth" type="date" value="${escapeHtml(data.birth || '')}"></td>
    <td><input class="member-input" name="age" type="number" min="0" placeholder="Age" readonly value="${ageFromBirth(data.birth)}"></td>
    <td><input class="member-input" name="occupation" placeholder="Occupation" value="${escapeHtml(data.occupation || '')}"></td>
    <td><input class="member-input" name="income" type="number" min="0" placeholder="Income" value="${data.income || ''}"></td>
    <td><select class="member-input" name="immunization"><option value="">Select</option><option>Complete</option><option>Incomplete</option><option>Not immunized</option><option>Not applicable</option></select></td>
    <td><button type="button" class="row-action delete-action" title="Remove">×</button></td>`;
  memberRows.appendChild(tr);
  const birth = tr.querySelector('[name=birth]'), age = tr.querySelector('[name=age]'); birth.max = todayDate(); birth.addEventListener('input', () => { age.value = ageFromBirth(birth.value); });
  tr.querySelector('[name="relationship"]').value = data.relationship || 'Head';
  tr.querySelector('[name="immunization"]').value = data.immunization || '';
  tr.querySelector('.delete-action').addEventListener('click', () => { tr.remove(); renumberMembers() });
}
function renumberMembers() { }
document.getElementById('addMember').addEventListener('click', () => addMemberRow({ relationship: 'Child' }));
addMemberRow();

function updateStats() {
  document.getElementById('householdCount').textContent = households.filter(h => h.status === 'approved').length;
  document.getElementById('memberCount').textContent = households.filter(h => h.status === 'approved').reduce((n, h) => n + h.members.length, 0);
  document.getElementById('sessionCount').textContent = sessionAdded;
}
let activeRecordId = null;
const recordsHeading = document.querySelector('#records .page-heading');
function matchesHousehold(h, filter, isAdmin) {
  const q = String(filter || '').trim().toLowerCase();
  if (!q) return true;
  const number = q.match(/^(?:household\s*(?:no\.?|number)?\s*#?\s*|#\s*)?(\d+)$/i);
  if (number) return Number(h.details?.householdNo) === Number(number[1]);
  const searchable = isAdmin ? [h.head, h.id, h.address] : [publicName(h)];
  return searchable.some(v => String(v || '').toLowerCase().includes(q));
}
function renderRecords(filter = '') {
  document.getElementById('recordSearchBox').hidden = false;
  document.getElementById('recordSearch').value = filter;
  if (!admin) recordMode = 'approved';
  if (document.getElementById('records').classList.contains('active')) rememberPage('records');
  document.getElementById('pendingTab').textContent = 'Pending Submissions (' + households.filter(h => h.status === 'pending').length + ')';
  activeRecordId = null;
  const host = document.getElementById('recordsList');
  const detail = document.getElementById('recordDetail');
  detail.hidden = true;
  host.hidden = false;
  recordsHeading.querySelector('p').hidden = false;
  if (!admin) {
    const approved = households.filter(h => h.status === 'approved' && matchesHousehold(h, filter, false));
    host.innerHTML = approved.length ? '<div class="record-list">' + approved.map(h => `<div class="record-row"><div class="record-summary"><strong>${escapeHtml(publicName(h))}</strong><small>Household No. ${escapeHtml(h.details.householdNo)}</small></div><div class="record-actions"><span class="public-approved">Approved</span><button type="button" class="guest-view" data-view="${escapeHtml(h.id)}">${actionIcon('eye')} View</button></div></div>`).join('') + '</div>' : '<div class="empty-state">NO APPROVED RECORDS</div>';
    host.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => viewRecord(b.dataset.view))); return;
  }
  const matches = households.filter(h => h.status === recordMode && matchesHousehold(h, filter, true));
  if (!matches.length) { host.innerHTML = '<div class="empty-state">NO RECORD</div>'; return; }
  host.innerHTML = '<div class="record-list">' + matches.map(h => `<div class="record-row"><div class="record-summary"><strong>${escapeHtml(h.head)}</strong><small>Household No. ${escapeHtml(h.details.householdNo)}${h.address ? ' · ' + escapeHtml(h.address) : ''}</small></div><div class="record-actions"><button type="button" class="compact-action" title="View" aria-label="View" data-view="${escapeHtml(h.id)}">${actionIcon('eye')}</button><button type="button" class="compact-action" title="Edit" aria-label="Edit" data-edit="${escapeHtml(h.id)}">${actionIcon('edit')}</button>${recordMode === 'pending' ? `<button type="button" class="compact-action approve-action" title="Approve" aria-label="Approve" data-approve="${escapeHtml(h.id)}">${actionIcon('check')}</button><button type="button" class="compact-action reject-action" title="Reject" aria-label="Reject" data-delete="${escapeHtml(h.id)}">${actionIcon('x')}</button>` : `<button type="button" data-delete="${escapeHtml(h.id)}">Delete</button>`}</div></div>`).join('') + '</div>';
  host.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => viewRecord(b.dataset.view)));
  host.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editRecord(b.dataset.edit));
  host.querySelectorAll('[data-approve]').forEach(b => b.addEventListener('click', () => approveRecord(b.dataset.approve)));
  host.querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => deleteRecord(b.dataset.delete)));
}
function actionIcon(kind) { const paths = { edit: '<path d="m4 16-1 5 5-1L20 8l-4-4Z M14 6l4 4"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>', check: '<path d="m5 12 4 4L19 6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>' }; return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[kind] + '</svg>'; }
function approveRecord(id, confirmed = false) { if (!admin) return; const h = households.find(x => x.id === id); if (!h || h.status !== 'pending' || (!confirmed && !confirm('Approve this household?'))) return; h.status = 'approved'; sessionAdded++; persist(); renderRecords(); }
function deleteRecord(id) {
  if (!admin) return;
  const h = households.find(x => x.id === id);
  if (!h || !confirm(`${h.status === 'pending' ? 'Reject' : 'Delete'} household record for ${h.head}?`)) return;
  if (h.status === 'pending') h.status = 'rejected'; else households = households.filter(x => x.id !== id);
  persist(); renderRecords();
}
function viewRecord(id) {
  const h = households.find(x => x.id === id);
  if (!h || (!admin && h.status !== 'approved')) return;
  activeRecordId = id;
  document.getElementById('recordSearchBox').hidden = true;
  const host = document.getElementById('recordsList');
  const detail = document.getElementById('recordDetail');
  host.hidden = true; detail.hidden = false;
  recordsHeading.querySelector('p').hidden = true;
  if (!admin) {
    const date = new Date(h.created); const dateLabel = Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleDateString();
    detail.innerHTML = `<div class="detail-intro"><h2>${escapeHtml(publicName(h))}</h2><p>Household No. ${escapeHtml(h.details.householdNo)}</p></div><div class="detail-info"><section class="detail-section"><h3>Public Record Information</h3><div class="detail-fields"><div><span>Household No.</span><strong>${escapeHtml(h.details.householdNo)}</strong></div><div><span>Status</span><strong>Approved</strong></div><div><span>Date submitted</span><strong>${escapeHtml(dateLabel)}</strong></div>${h.details?.publishName === 'yes' ? `<div><span>Family members recorded</span><strong>${Array.isArray(h.members) ? h.members.length : 'Not available'}</strong></div><div><span>City / Municipality</span><strong>${escapeHtml(h.details.municipality || 'Not available')}</strong></div>` : ''}</div><p class="public-note">Only information authorized for public display is shown.</p></section></div><div class="detail-actions"><button type="button" id="recordBack">Back</button></div>`;
    detail.querySelector('#recordBack').addEventListener('click', () => renderRecords()); window.scrollTo({ top: 0, behavior: 'smooth' }); return;
  }
  const labels = { headBirth: 'Birthdate', headAge: 'Age', region: 'Region', province: 'Province', municipality: 'City / Municipality', barangay: 'Barangay', philhealth: 'PhilHealth membership', lmp: 'Last menstrual period', edd: 'Expected delivery date', dwelling: 'Dwelling type', electricity: 'Electricity provider', householdNo: 'Household No.', familyCount: 'Families in Household', headName: 'Household Head', address: 'Complete Address', contactNumber: 'Contact Number', hospitalized: 'Hospitalized in Past Year', hospitalizationReason: 'Hospitalization Reason', familyDeath: 'Family Member Died in Past Year', pregnant: 'Pregnant', immunizationInfo: 'Immunization Information', breastfeeding: 'Breastfeeding', hospitalizationDate: 'Hospitalization Date', deathDate: 'Date of Death', house: 'House', drainage: 'Drainage', toilet: 'Toilet', drinkingWater: 'Drinking Water', waterSystem: 'Water System', sanitation: 'Sanitation', waterSupply: 'Water Supply', toiletType: 'Toilet Type', homeGarden: 'Backyard Home Garden', livestock: 'Livestock', poultry: 'Poultry', malnutrition: 'Malnutrition', cattleGoat: 'Cattle / Goat', iodizedSalt: 'Iodized Salt', familyPlanningMethod: 'Family Planning Method', dateInstalled: 'Date Installed', dateExpiration: 'Date of Expiration', remarks: 'Remarks' };
  const groups = [['Household Information', ['householdNo', 'familyCount', 'headName', 'headBirth', 'headAge', 'region', 'province', 'municipality', 'barangay', 'address', 'contactNumber']], ['Family Health Information', ['hospitalized', 'hospitalizationReason', 'familyDeath', 'pregnant', 'immunizationInfo', 'breastfeeding', 'hospitalizationDate', 'deathDate', 'philhealth', 'lmp', 'edd']], ['Housing and Sanitation', ['house', 'drainage', 'toilet', 'drinkingWater', 'waterSystem', 'sanitation', 'waterSupply', 'toiletType', 'dwelling', 'electricity']], ['Food Production and Nutrition', ['homeGarden', 'livestock', 'poultry', 'malnutrition', 'cattleGoat', 'iodizedSalt']], ['Family Planning', ['familyPlanningMethod', 'dateInstalled', 'dateExpiration']], ['Additional Remarks', ['remarks']]];
  const values = { ...h.details, householdNo: h.details.householdNo, headName: h.head, address: h.address };
  values.headAge = ageFromBirth(values.headBirth);
  const photoMarkup = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(values.headPhoto || '') ? `<img class="record-head-photo" src="${values.headPhoto}" alt="Household head photo">` : '';
  const info = groups.map(([heading, keys]) => `<section class="detail-section"><h3>${heading}</h3><div class="detail-fields">${keys.filter(k => values[k] !== undefined && String(values[k]).trim() !== '').map(k => `<div><span>${labels[k]}</span><strong>${escapeHtml(values[k])}</strong></div>`).join('') || '<p>No information provided.</p>'}</div></section>`).join('');
  const members = h.members.length ? `<section class="detail-section"><h3>Family Members</h3><div class="detail-members">${h.members.map(m => `<div><strong>${escapeHtml(m.name)}</strong><span>${escapeHtml(m.relationship)}${m.birth ? ' · Age ' + escapeHtml(ageFromBirth(m.birth)) : ''}${m.occupation ? ' · ' + escapeHtml(m.occupation) : ''}</span><span>${m.birth ? 'Birth date: ' + escapeHtml(m.birth) : ''}${m.income ? ' · Monthly income: ₱' + escapeHtml(m.income) : ''}${m.immunization ? ' · Immunization: ' + escapeHtml(m.immunization) : ''}</span></div>`).join('')}</div></section>` : '';
  detail.innerHTML = `<div class="detail-intro">${photoMarkup}<h2>${escapeHtml(h.head)}</h2><p>(house hold info)</p></div><div class="detail-info">${info.slice(0, info.indexOf('</section>') + 10)}${members}${info.slice(info.indexOf('</section>') + 10)}</div><div class="detail-actions"><button type="button" id="recordBack">Back</button><button type="button" id="recordEdit">Edit</button>${h.status === 'pending' ? '<button type="button" id="recordApprove">Approve</button>' : ''}${h.status === 'approved' && h.details?.publishName !== 'yes' ? '<button type="button" id="authorizeName">Authorize name publication</button>' : ''}<button type="button" id="recordDelete">${h.status === 'pending' ? 'Reject' : 'Delete'}</button></div>`;
  detail.querySelector('#recordEdit')?.addEventListener('click', () => editRecord(id));
  detail.querySelector('#recordApprove')?.addEventListener('click', () => { if (!admin || h.status !== 'pending' || !confirm('Approve this household?')) return; approveRecord(id, true); });
  detail.querySelector('#recordBack').addEventListener('click', () => renderRecords());
  detail.querySelector('#authorizeName')?.addEventListener('click', () => { if (!admin || !confirm('Confirm the household head authorized public display of their name, or this is fictional test data.')) return; h.details = h.details || {}; h.details.publishName = 'yes'; persist(); viewRecord(id); });
  detail.querySelector('#recordDelete').addEventListener('click', () => deleteRecord(id));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) }
function persist() { localStorage.setItem('householdHubRecords', JSON.stringify(households)); updateStats() }
form.addEventListener('submit', e => {
  e.preventDefault();
  if (photoBusy) { alert('Please wait for the photo to finish loading.'); return; }
  if (!headPhoto) { document.getElementById('photoStatus').textContent = 'A household head photo is required. Please take or upload a photo.'; document.getElementById('takePhoto').focus(); return; }
  const values = Object.fromEntries(new FormData(form).entries()); values.headPhoto = headPhoto; values.headAge = ageFromBirth(values.headBirth);
  for (const key of ['region', 'province', 'municipality', 'barangay']) values[key] = form.elements[key].selectedOptions[0]?.textContent || '';
  const head = ['firstName', 'middleName', 'lastName', 'suffix'].map(k => (values[k] || '').trim()).filter(Boolean).join(' '); values.headName = head; if (!values.firstName.trim() || !values.lastName.trim()) { alert('Enter first and last name.'); return; }
  const address = (values.address || '').trim();
  const members = [...memberRows.querySelectorAll('tr')].map(r => ({
    ...Object.fromEntries(['firstName', 'middleName', 'lastName', 'suffix', 'fatherName', 'motherName'].map(k => [k, r.querySelector(`[name=${k}]`).value.trim()])),
    name: ['firstName', 'middleName', 'lastName', 'suffix'].map(k => r.querySelector(`[name=${k}]`).value.trim()).filter(Boolean).join(' ') || r.querySelector('[name=memberName]').value.trim(),
    relationship: r.querySelector('[name="relationship"]').value,
    birth: r.querySelector('[name="birth"]').value,
    age: r.querySelector('[name="age"]').value,
    occupation: r.querySelector('[name="occupation"]').value.trim(),
    income: r.querySelector('[name="income"]').value,
    immunization: r.querySelector('[name="immunization"]').value
  })).filter(m => m.name);
  if (members.some(m => (m.firstName || m.lastName) && (!m.firstName || !m.lastName))) { alert("Enter both first and last names for family members."); return; }
  if (editingId) { if (!admin || !can('edit')) return; const h = households.find(x => x.id === editingId); if (!h) return; const previous = { ...h }; Object.assign(h, { head, address, members, details: { ...h.details, ...values, householdNo: h.details.householdNo }, updated: new Date().toISOString() }); try { persist(); } catch (e) { Object.assign(h, previous); alert("Storage full. Free browser storage and try again."); return; } exitEdit(); renderRecords(); showPage('records'); return; }
  values.householdNo = String(nextNo++); localStorage.setItem('hubNextNumber', String(nextNo));
  households.push({ id: crypto.randomUUID ? crypto.randomUUID() : makeId(), head: head || 'Household', address, members, details: values, status: "pending", created: new Date().toISOString() });
  try { persist(); } catch (e) { households.pop(); alert("Storage full. Free browser storage and try again."); return; } form.reset(); const status = document.getElementById('submissionStatus'); status.hidden = false; status.textContent = 'Submitted successfully! Status: PENDING — waiting for admin approval.'; status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});
document.getElementById('recordSearch').addEventListener('input', e => renderRecords(e.target.value));
document.getElementById('searchBtn').addEventListener('click', () => { recordMode = 'approved'; renderRecords(document.getElementById('homeSearch').value); showPage('records') });
document.getElementById('homeSearch').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('searchBtn').click() } });
updateStats(); renderRecords();

function syncAccess() {
  document.querySelector('[data-page="records"]').hidden = false;
  document.getElementById('guestRecords').hidden = true;
  document.querySelector('.review-tabs').hidden = !admin;
  document.getElementById('recordsList').hidden = false;
  document.getElementById('recordDetail').hidden = true;
  document.getElementById('loginNav').hidden = admin;
  document.getElementById('logoutBtn').hidden = !admin;
  document.querySelector('.home-search').hidden = false;
  if (!admin) { document.getElementById('recordDetail').innerHTML = ''; recordMode = 'approved'; } renderRecords();
}
let accounts = JSON.parse(localStorage.getItem('hubAdminAccounts') || 'null') || [{ name: 'admin', password: 'DemoAdmin123!' }];
let currentAdmin = null;
const sitePath = new URL('./', location.href).pathname;
const accessKey = 'aefis:' + sitePath + ':access';
const pageKey = 'aefis:' + sitePath + ':page';
const validPages = ['home', 'records', 'about', 'add'];
function readState(storage, key) { try { return JSON.parse(storage.getItem(key) || 'null'); } catch { return null; } }
function writeState(storage, key, value) { try { storage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function rememberAccess() {
  const saved = admin && currentAdmin ? { role: 'admin', name: currentAdmin.name } : { role: 'guest' };
  writeState(localStorage, accessKey, saved);
  writeState(sessionStorage, accessKey, saved);
  try { sessionStorage.removeItem('hubAccessSession'); } catch { }
}
function rememberPage(name) {
  if (!validPages.includes(name)) return;
  const state = { name, mode: admin && recordMode === 'pending' ? 'pending' : 'approved' };
  if (!writeState(sessionStorage, pageKey, state)) writeState(localStorage, pageKey, state);
}
function restoreAccess() {
  let saved = readState(localStorage, accessKey) || readState(sessionStorage, accessKey) || readState(sessionStorage, 'hubAccessSession');
  currentAdmin = saved?.role === 'admin' ? accounts.find(a => a.name === saved.name) || null : null;
  admin = !!currentAdmin;
  if (!admin && saved?.role !== 'guest') {
    syncAccess(); showPage('login'); return;
  }
  const page = readState(sessionStorage, pageKey) || readState(localStorage, pageKey);
  const name = validPages.includes(page?.name) ? page.name : 'home';
  if (admin) document.getElementById('accountName').textContent = currentAdmin.name;
  rememberAccess();
  syncAccess();
  recordMode = admin && page?.mode === 'pending' ? 'pending' : 'approved';
  if (name === 'records') renderRecords();
  showPage(name);
}
function isMainAdmin() { return admin && currentAdmin && currentAdmin.name === 'admin'; }
function publicName(h) { return h.details?.publishName === 'yes' ? (h.head || h.details?.headName || 'Household') : ('Household ' + h.details.householdNo); }
function saveAccounts() { localStorage.setItem('hubAdminAccounts', JSON.stringify(accounts)); }
document.getElementById('loginForm').addEventListener('submit', e => { e.preventDefault(); const v = new FormData(e.target); const found = accounts.find(a => a.name === v.get('username') && a.password === v.get('password')); if (found) { currentAdmin = found; admin = true; rememberAccess(); e.target.reset(); document.getElementById('loginError').textContent = ''; document.getElementById('accountName').textContent = found.name; syncAccess(); recordMode = 'pending'; renderRecords(); showPage('records'); } else document.getElementById('loginError').textContent = 'Incorrect username or password.'; });
const eyeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const eyeOff = eyeIcon.replace('</svg>', '<path d="M3 3l18 18"/></svg>');
document.querySelectorAll('input[type="password"]').forEach(input => {
  const wrap = document.createElement('span'); wrap.className = 'password-wrap'; input.before(wrap); wrap.append(input);
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'password-eye'; wrap.append(btn);
  function update(show) { input.type = show ? 'text' : 'password'; btn.innerHTML = show ? eyeOff : eyeIcon; btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); btn.setAttribute('aria-pressed', String(show)); }
  update(false); btn.addEventListener('click', () => update(input.type === 'password')); input.form?.addEventListener('reset', () => update(false)); input.closest('dialog')?.addEventListener('close', () => update(false));
});
document.getElementById('loginNav').onclick = () => showPage('login');
document.getElementById('recordsLogin').onclick = () => showPage('login');
document.getElementById('guestBtn').onclick = () => { admin = false; currentAdmin = null; rememberAccess(); syncAccess(); showPage('home'); };
const menu = document.getElementById('accountMenu'), dialog = document.getElementById('accountDialog'), af = document.getElementById('accountForm');
let accountAction = '';
document.getElementById('logoutBtn').onclick = () => { menu.hidden = !menu.hidden; };
document.addEventListener('click', e => { if (!e.target.closest('.admin-corner')) menu.hidden = true; });
menu.addEventListener('click', e => { const action = e.target.closest('[data-account]')?.dataset.account; if (!admin || !action) return; menu.hidden = true; if (action === 'logout') { if (editingId) exitEdit(); admin = false; currentAdmin = null; rememberAccess(); syncAccess(); showPage('home'); return; } if (action === 'pending') { recordMode = 'pending'; renderRecords(); showPage('records'); return; } if (action === 'profiles') { showProfiles(); return; } if (action === 'manage') { document.getElementById('manageName').textContent = currentAdmin.name; document.getElementById('manageAvatar').textContent = currentAdmin.name.charAt(0).toUpperCase(); manageDialog.querySelector('[data-manage=name]').disabled = isMainAdmin(); manageDialog.showModal(); return; } openAccountForm(action); });
function openAccountForm(action) { accountAction = action; af.reset(); document.getElementById('accountError').textContent = ''; document.getElementById('accountTitle').textContent = { name: 'Change Username', password: 'Change Password', create: 'Create Admin Account' }[action]; for (const [id, name, visible] of [['newNameLabel', 'newName', action !== 'password'], ['newPassLabel', 'newPass', action !== 'name']]) { document.getElementById(id).hidden = !visible; af.elements[name].required = visible; af.elements[name].disabled = !visible; } dialog.showModal(); }
const manageDialog = document.getElementById('manageDialog');
manageDialog.addEventListener('click', e => { const action = e.target.closest('[data-manage]')?.dataset.manage; if (!admin || !action) return; manageDialog.close(); openAccountForm(action); });
document.getElementById('manageClose').onclick = () => manageDialog.close();
document.getElementById('accountCancel').onclick = () => dialog.close();
af.onsubmit = e => { e.preventDefault(); if (!admin || !currentAdmin) return; const v = new FormData(af), err = document.getElementById('accountError'); if (v.get('current') !== currentAdmin.password) { err.textContent = 'Incorrect current password.'; return; } const name = (v.get('newName') || '').trim(), pass = v.get('newPass'); if (accountAction !== 'password' && (!name || accounts.some(a => a.name.toLowerCase() === name.toLowerCase() && (accountAction === 'create' || a !== currentAdmin)))) { err.textContent = 'Choose a unique username.'; return; } if (accountAction !== 'name' && (!pass || pass.length < 8)) { err.textContent = 'Use at least 8 characters.'; return; } if (accountAction !== 'password' && ((accountAction === 'name' && isMainAdmin() && name !== 'admin') || (name.toLowerCase() === 'admin' && (accountAction === 'create' || !isMainAdmin())))) { err.textContent = 'The main admin username is reserved.'; return; } if (accountAction === 'create') accounts.push({ name, password: pass }); else if (accountAction === 'name') currentAdmin.name = name; else currentAdmin.password = pass; saveAccounts(); rememberAccess(); document.getElementById('accountName').textContent = currentAdmin.name; dialog.close(); alert('Account updated successfully.'); };
document.getElementById('approvedTab').onclick = () => { recordMode = 'approved'; renderRecords(); };
document.getElementById('pendingTab').onclick = () => { recordMode = 'pending'; renderRecords(); };
syncAccess();

// Local prototype recovery and admin directory.
const forgotDialog = document.getElementById('forgotDialog'), profilesDialog = document.getElementById('profilesDialog');
document.getElementById('forgotBtn').onclick = () => { document.getElementById('forgotForm').reset(); document.getElementById('forgotError').textContent = ''; forgotDialog.showModal(); };
document.getElementById('forgotClose').onclick = () => forgotDialog.close();
function newRecoveryCode() { return Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''); }
document.getElementById('recoverySetup').onclick = () => { if (!admin || !currentAdmin) return; const pass = prompt('Confirm your current password'); if (pass !== currentAdmin.password) return; currentAdmin.recovery = newRecoveryCode(); saveAccounts(); alert('Save this recovery code privately. It replaces any previous code: ' + currentAdmin.recovery); };
document.getElementById('forgotForm').onsubmit = e => { e.preventDefault(); const v = new FormData(e.target), a = accounts.find(a => a.name === v.get('username').trim()), err = document.getElementById('forgotError'); if (!a || !a.recovery || a.recovery !== v.get('code').trim()) { err.textContent = 'Invalid username or recovery code. Recovery must be set up before losing access.'; return; } if (v.get('password').length < 8) { err.textContent = 'Use at least 8 characters.'; return; } a.password = v.get('password'); delete a.recovery; saveAccounts(); forgotDialog.close(); alert('Password reset. Log in and generate a new recovery code.'); };
function renderProfiles() {
  if (!admin || !currentAdmin) return;
  const list = document.getElementById('profilesList'); list.replaceChildren(); document.getElementById('profilesCount').textContent = accounts.length;
  accounts.forEach(a => {
    const row = document.createElement('div'); row.className = 'profile-row';
    const avatar = document.createElement('span'); avatar.className = 'account-avatar'; avatar.textContent = a.name.charAt(0).toUpperCase(); const info = document.createElement('div'); info.className = 'profile-info'; const name = document.createElement('strong'); name.textContent = a.name + (a === currentAdmin ? ' (You)' : ''); const sub = document.createElement('small'); sub.textContent = a.name === 'admin' ? 'Administrator · Protected account' : 'Administrator'; info.append(name, sub); row.append(avatar, info);
    if (isMainAdmin() && a !== currentAdmin && a.name !== 'admin' && accounts.length > 1) {
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-admin'; remove.textContent = 'Remove'; remove.setAttribute('aria-label', 'Remove admin ' + a.name);
      remove.onclick = () => {
        if (!isMainAdmin() || a === currentAdmin || a.name === 'admin' || accounts.length <= 1 || !accounts.includes(a)) return;
        if (!confirm('Remove admin account ' + a.name + '?')) return;
        const password = prompt('Confirm your current admin password');
        if (password === null) return;
        if (password !== currentAdmin.password) { alert('Incorrect password. Account was not removed.'); return; }
        accounts = accounts.filter(account => account !== a); saveAccounts(); renderProfiles();
      }; row.append(remove);
    } list.append(row);
  });
}
function showProfiles() { if (!admin) return; renderProfiles(); profilesDialog.showModal(); }
document.getElementById('profilesClose').onclick = () => profilesDialog.close();

restoreAccess();
