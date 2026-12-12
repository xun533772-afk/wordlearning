'use strict';
const SONG_KEY = 'wordmoments-songs-v1';
let songItems = read(SONG_KEY, []);
if (!Array.isArray(songItems)) songItems = [];
let selectedSong = null, songObjectUrl = null, songDirty = false;
const songPlayer = $('songPlayer');
function songClearAudio() {
  songPlayer.pause(); songPlayer.removeAttribute('src'); songPlayer.load();
  if (songObjectUrl) URL.revokeObjectURL(songObjectUrl);
  songObjectUrl = null; $('songFile').value = ''; $('songAudioName').textContent = '尚未选择音频';
}
function songCanLeave() { return !songDirty || confirm('当前歌曲笔记尚未保存，确定放弃修改吗？'); }
function songRenderList() {
  const list = $('songList'); list.replaceChildren();
  if (!songItems.length) { const p = document.createElement('p'); p.className = 'song-muted'; p.textContent = '还没有歌曲笔记。选择音频，写下你的第一首歌吧。'; list.append(p); return; }
  for (const song of songItems) {
    const row = document.createElement('div'); row.className = 'song-list-row';
    const button = document.createElement('button'); button.className = 'song-list-open'; button.textContent = song.title; button.setAttribute('aria-label', `打开 ${song.title}`);
    button.onclick = () => { if (!songCanLeave()) return; songClearAudio(); selectedSong = song.id; $('songTitle').value = song.title; $('songNotes').value = song.notes; songDirty = false; $('songStatus').textContent = '笔记已打开，请重新选择这首歌的音频。'; };
    const del = document.createElement('button'); del.className = 'song-list-delete'; del.textContent = '删除'; del.setAttribute('aria-label', `删除 ${song.title} 的笔记`);
    del.onclick = () => { if (!confirm(`删除「${song.title}」的歌曲笔记？`)) return; if (selectedSong === song.id && !songCanLeave()) return; const next = songItems.filter(s => s.id !== song.id); if (!write(SONG_KEY,next)) return; songItems = next; if (selectedSong === song.id) songReset(); songRenderList(); };
    row.append(button,del); list.append(row);
  }
}
function songReset() { songClearAudio(); selectedSong = null; songDirty = false; $('songTitle').value = ''; $('songNotes').value = ''; $('songStatus').textContent = '选择音频后，在这里记录学习笔记。'; }
$('newSong').onclick = () => { if (songCanLeave()) songReset(); };
$('songTitle').oninput = $('songNotes').oninput = () => { songDirty = true; };
$('songFile').onchange = e => {
  const file = e.target.files[0]; if (!file) return;
  songClearAudio(); songObjectUrl = URL.createObjectURL(file); songPlayer.src = songObjectUrl;
  $('songAudioName').textContent = file.name;
  if (!selectedSong && !$('songTitle').value.trim()) { $('songTitle').value = file.name.replace(/\.[^.]+$/, ''); songDirty = true; }
  $('songStatus').textContent = '音频已选择，点击播放器开始播放。';
};
songPlayer.onerror = () => { if (songObjectUrl) $('songStatus').textContent = '无法播放此文件，请尝试设备支持的音频格式。'; };
$('songRate').onchange = () => { songPlayer.playbackRate = Number($('songRate').value); };
$('songLoop').onchange = () => { songPlayer.loop = $('songLoop').checked; };
$('saveSong').onclick = () => {
  const title = $('songTitle').value.trim(), notes = $('songNotes').value.trim();
  if (!title) { $('songStatus').textContent = '请先填写歌曲名称。'; $('songTitle').focus(); return; }
  const id = selectedSong || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
  const entry = {id, title, notes, updatedAt: Date.now()};
  const next = [entry, ...songItems.filter(s => s.id !== id)];
  if (!write(SONG_KEY,next)) { $('songStatus').textContent = '保存失败，请检查设备存储空间。'; return; }
  songItems = next; selectedSong = id; songDirty = false; $('songStatus').textContent = '歌曲笔记已保存在此设备。音频需要下次重新选择。'; songRenderList();
};
songRenderList();
