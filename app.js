const STREAM_RATE = 0.004;
const initialTracks = [
  { id: 't1', title: 'After the rain', artist: 'Ama K.', genre: 'AFRO SOUL', color: 'cover-peach', symbol: '☼', streams: 2840 },
  { id: 't2', title: 'Blue hour', artist: 'Kojo Waves', genre: 'ALT R&B', color: 'cover-blue', symbol: '◒', streams: 1976 },
  { id: 't3', title: 'Soft landing', artist: 'Nia Sol', genre: 'NEO SOUL', color: 'cover-lime', symbol: '✳', streams: 1652 },
  { id: 't4', title: 'City lights', artist: 'The Sunday Club', genre: 'INDIE POP', color: 'cover-violet', symbol: '✦', streams: 1208 }
];
let tracks = [...initialTracks];
let activeTrack = null;
let countedForCurrentPlay = false;
let earned = Number(localStorage.getItem('nelfa_earnings') || 0);
let payouts = JSON.parse(localStorage.getItem('nelfa_payouts') || '[]');
const audio = document.getElementById('audioPlayer');
const $ = (id) => document.getElementById(id);
const money = (value) => `$${Number(value).toFixed(2)}`;

function renderTracks(query = '') {
  const filtered = tracks.filter(track => `${track.title} ${track.artist} ${track.genre}`.toLowerCase().includes(query.toLowerCase()));
  $('trackGrid').innerHTML = filtered.length ? filtered.map(track => `
    <article class="track-card">
      <button class="cover-art ${track.color || 'cover-custom'}" data-play="${track.id}" aria-label="Play ${escapeHtml(track.title)} by ${escapeHtml(track.artist)}"><span>${escapeHtml(track.symbol || '♫')}</span><i class="cover-play">▶</i><small>${escapeHtml(track.genre || 'YOUR UPLOAD')}</small></button>
      <div class="track-meta"><div><h3>${escapeHtml(track.title)}</h3><p>${escapeHtml(track.artist)}</p></div><button class="track-more" aria-label="More options for ${escapeHtml(track.title)}">···</button></div>
      <div class="track-stats"><span>♫ ${Number(track.streams).toLocaleString()} streams</span><button data-play="${track.id}" class="play-text">▶ Play</button></div>
    </article>`).join('') : '<p class="empty-state">No tracks match that search. Try another artist or song.</p>';
  document.querySelectorAll('[data-play]').forEach(button => button.addEventListener('click', () => playTrack(button.dataset.play)));
}
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function refreshStats() {
  const uploaded = tracks.filter(track => track.uploaded);
  const streams = uploaded.reduce((sum, track) => sum + Number(track.streams || 0), 0);
  $('totalStreams').textContent = streams.toLocaleString();
  $('earnings').textContent = money(earned);
  $('balance').textContent = money(earned);
  $('modalBalance').textContent = money(earned);
  $('payoutList').innerHTML = payouts.length ? payouts.slice().reverse().map(item => `<div class="payout-row"><span><b>${escapeHtml(item.provider)}</b><small>${escapeHtml(item.phone)} · ${escapeHtml(item.date)}</small></span><span>${money(item.amount)} <i class="status-pending">Pending</i></span></div>`).join('') : '<p class="empty-state">No payout requests yet.</p>';
}
function playTrack(id) {
  const track = tracks.find(item => item.id === id);
  if (!track) return;
  activeTrack = track;
  countedForCurrentPlay = false;
  $('playerTitle').textContent = track.title;
  $('playerArtist').textContent = track.artist;
  $('playerCover').textContent = track.symbol || '♫';
  $('playerCover').className = `mini-cover ${track.color || 'cover-custom'}`;
  if (track.audioUrl) audio.src = track.audioUrl;
  else audio.removeAttribute('src');
  if (track.audioUrl) audio.play().catch(() => showToast('Use the play button to start your track.'));
  else showToast('Preview track selected. Upload audio to play a file.');
  $('playToggle').textContent = 'Ⅱ';
}
$('playToggle').addEventListener('click', () => {
  if (!activeTrack) { playTrack(tracks[0].id); return; }
  if (!activeTrack.audioUrl) { showToast('Upload your own audio file to try the player.'); return; }
  if (audio.paused) audio.play(); else audio.pause();
});
audio.addEventListener('play', () => $('playToggle').textContent = 'Ⅱ');
audio.addEventListener('pause', () => $('playToggle').textContent = '▶');
audio.addEventListener('timeupdate', () => {
  $('currentTime').textContent = formatTime(audio.currentTime);
  $('duration').textContent = formatTime(audio.duration || 0);
  $('progress').value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  // In production, validate streams server-side. This demo credits a local stream after 30 seconds.
  if (audio.currentTime >= 30 && !countedForCurrentPlay && activeTrack?.uploaded) {
    countedForCurrentPlay = true;
    activeTrack.streams = (activeTrack.streams || 0) + 1;
    earned += STREAM_RATE;
    localStorage.setItem('nelfa_earnings', earned.toFixed(3));
    renderTracks($('searchInput').value);
    refreshStats();
    showToast('Stream counted · demo earnings updated');
  }
});
$('progress').addEventListener('input', event => { if (audio.duration) audio.currentTime = (event.target.value / 100) * audio.duration; });
document.querySelector('.player-extra input').addEventListener('input', event => { audio.volume = event.target.value / 100; });
$('searchInput').addEventListener('input', event => renderTracks(event.target.value));

$('uploadOpen').addEventListener('click', () => $('uploadDialog').showModal());
$('studioOpen').addEventListener('click', () => { $('studioPanel').classList.add('visible'); $('studioPanel').scrollIntoView({ behavior: 'smooth' }); });
$('studioClose').addEventListener('click', () => $('studioPanel').classList.remove('visible'));
$('withdrawOpen').addEventListener('click', () => $('withdrawDialog').showModal());
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => $(button.dataset.close).close()));
$('audioFile').addEventListener('change', event => { $('fileName').textContent = event.target.files[0]?.name || 'Choose an audio file'; });
$('uploadForm').addEventListener('submit', event => {
  event.preventDefault();
  const file = $('audioFile').files[0];
  if (!file || !file.type.startsWith('audio/')) { $('uploadError').textContent = 'Choose a valid audio file.'; return; }
  if (file.size > 20 * 1024 * 1024) { $('uploadError').textContent = 'This demo accepts files up to 20 MB.'; return; }
  const track = { id: `u${Date.now()}`, title: $('trackTitle').value.trim(), artist: $('artistName').value.trim(), genre: 'YOUR UPLOAD', color: 'cover-custom', symbol: '♫', streams: 0, uploaded: true, audioUrl: URL.createObjectURL(file) };
  tracks.unshift(track);
  renderTracks($('searchInput').value);
  $('uploadDialog').close();
  event.target.reset(); $('fileName').textContent = 'Choose an audio file'; $('uploadError').textContent = '';
  showToast('Your song is ready to preview in this browser.');
  playTrack(track.id);
});
$('withdrawForm').addEventListener('submit', event => {
  event.preventDefault();
  const amount = Number($('payoutAmount').value);
  if (!Number.isFinite(amount) || amount <= 0) { $('withdrawError').textContent = 'Enter a valid payout amount.'; return; }
  if (amount > earned) { $('withdrawError').textContent = 'That amount is higher than your available demo balance.'; return; }
  const payout = { amount, provider: $('provider').value, phone: $('phoneNumber').value.trim(), date: new Date().toLocaleDateString() };
  payouts.push(payout); earned = Math.max(0, earned - amount);
  localStorage.setItem('nelfa_earnings', earned.toFixed(3));
  localStorage.setItem('nelfa_payouts', JSON.stringify(payouts));
  refreshStats(); $('withdrawDialog').close(); event.target.reset(); $('withdrawError').textContent = '';
  showToast('Demo payout request saved. No money was transferred.');
});
function formatTime(seconds) { if (!Number.isFinite(seconds)) return '0:00'; return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`; }
let toastTimer;
function showToast(message) { const toast = $('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 3200); }
renderTracks(); refreshStats();
