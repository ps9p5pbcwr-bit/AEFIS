(() => {
    const dialog = document.getElementById('webcamDialog'), video = document.getElementById('webcamVideo'), still = document.getElementById('webcamStill'), status = document.getElementById('webcamStatus');
    const capture = document.getElementById('webcamCapture'), retake = document.getElementById('webcamRetake'), use = document.getElementById('webcamUse');
    let stream = null, generation = 0, shot = '';
    function stop() { generation++; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; capture.disabled = true; }
    function live() { shot = ''; still.hidden = true; still.removeAttribute('src'); video.hidden = false; capture.hidden = false; retake.hidden = true; use.hidden = true; capture.disabled = !video.videoWidth || !stream; }
    async function start() { stop(); live(); const token = generation; status.textContent = 'Allow camera access when your browser asks.'; try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable'); const incoming = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); if (token !== generation || !dialog.open) { incoming.getTracks().forEach(t => t.stop()); return; } stream = incoming; video.srcObject = stream; await video.play(); if (token !== generation) return; capture.disabled = !video.videoWidth; status.textContent = 'Position yourself in the frame, then capture.'; } catch (e) { if (token !== generation) return; stop(); status.textContent = 'Camera unavailable or permission denied. Check browser camera permissions, or cancel and use Upload Photo. Use localhost or HTTPS.'; } }
    document.getElementById('takePhoto').onclick = () => { if (!dialog.open) { dialog.showModal(); start(); } };
    video.addEventListener('loadeddata', () => { if (stream && dialog.open && !shot) capture.disabled = false; });
    capture.onclick = () => { if (!stream || !video.videoWidth) return; const c = document.createElement('canvas'), scale = Math.min(1, 480 / Math.max(video.videoWidth, video.videoHeight)); c.width = Math.max(1, Math.round(video.videoWidth * scale)); c.height = Math.max(1, Math.round(video.videoHeight * scale)); const ctx = c.getContext('2d'); ctx.translate(c.width, 0); ctx.scale(-1, 1); ctx.drawImage(video, 0, 0, c.width, c.height); shot = c.toDataURL('image/jpeg', .72); stop(); still.src = shot; still.hidden = false; video.hidden = true; capture.hidden = true; retake.hidden = false; use.hidden = false; status.textContent = 'Review your photo before using it.'; };
    retake.onclick = start;
    use.onclick = () => { if (!shot) return; photoVersion++; photoBusy = false; setHeadPhoto(shot); document.getElementById('photoStatus').textContent = 'Photo ready.'; dialog.close(); };
    document.getElementById('webcamCancel').onclick = () => dialog.close();
    dialog.addEventListener('close', () => { stop(); live(); });
    window.addEventListener('pagehide', stop);
})();
