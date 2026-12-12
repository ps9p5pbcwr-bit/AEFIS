(() => {
    const f = document.getElementById('householdForm'); f.noValidate = true;
    const photo = document.querySelector('#householdForm .photo-preview-box'), take = document.getElementById('takePhoto');
    let attempted = false, seq = 0;
    function mark(el, msg) {
        let error = el._hubError;
        if (msg) { if (!error) { error = document.createElement('small'); error.className = 'hub-field-error'; error.id = 'hub-error-' + (++seq); el.insertAdjacentElement('afterend', error); el._hubError = error; } error.textContent = msg; el.classList.add('hub-invalid'); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', error.id); }
        else { if (error) { error.remove(); delete el._hubError; el.removeAttribute('aria-describedby'); } el.classList.remove('hub-invalid'); el.removeAttribute('aria-invalid'); }
    }
    function validate() {
        let first = null;
        const missingPhoto = !headPhoto; mark(photo, missingPhoto ? 'Please take or upload a profile photo.' : ''); if (missingPhoto) first = take;
        const partial = new Set(); for (const row of f.querySelectorAll('#memberRows tr')) { const a = row.querySelector('[name=firstName]'), b = row.querySelector('[name=lastName]'); if (a.value.trim() || b.value.trim()) { partial.add(a); partial.add(b); } }
        for (const el of f.querySelectorAll('input,select,textarea')) { if (el.type === 'hidden' || el.readOnly) continue; let msg = ''; if ((el.required || partial.has(el)) && (!el.value.trim() || el.validity.valueMissing)) msg = 'This field is required.'; else if (!el.disabled && !el.validity.valid) msg = el.validationMessage; mark(el, msg); if (msg && !first && !el.disabled) first = el; }
        return first;
    }
    f.addEventListener('submit', e => { attempted = true; const first = validate(); if (first) { e.preventDefault(); e.stopImmediatePropagation(); first.focus({ preventScroll: true }); first.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); } }, true);
    for (const event of ['input', 'change', 'click']) f.addEventListener(event, () => { if (attempted) queueMicrotask(() => { if (attempted) validate(); }); });
    new MutationObserver(() => { if (attempted) validate(); }).observe(document.getElementById('headPreview'), { attributes: true, attributeFilter: ['hidden', 'src'] });
    f.addEventListener('reset', () => { attempted = false; for (const el of f.querySelectorAll('.hub-invalid')) mark(el, ''); });
})();
