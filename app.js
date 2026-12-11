// Merge the supplied levels without duplicates, keeping prior examples and progress keys.
for (const [levelName, entries] of Object.entries(EXAM_VOCABULARY)) {
  if (!VOCABULARY[levelName]) VOCABULARY[levelName] = [];
  const current = new Map(VOCABULARY[levelName].map(entry => [entry[0].toLowerCase(), entry]));
  for (const entry of entries) {
    const previous = current.get(entry[0]);
    if (previous) { previous[1] = entry[1]; }
    else { VOCABULARY[levelName].push(entry); current.set(entry[0], entry); }
  }
}
// Retain each source entry in the phrase library. Add only single words to spelling.
const existingWorkplaceWords = new Set(VOCABULARY.workplace.map(entry => entry[0].toLowerCase()));
for (const entry of IMPORTED_PHRASES.workplace) {
  if (!/^[a-z]+$/i.test(entry.text) || existingWorkplaceWords.has(entry.text.toLowerCase())) continue;
  const word = entry.text.toLowerCase();
  VOCABULARY.workplace.push([word, entry.translation, '', entry.category]);
  existingWorkplaceWords.add(word);
}
const phrases = [
  {text:'Every day is a fresh start.', translation:'每一天都是一个新的开始。'},
  {text:'Take your time and enjoy the journey.', translation:'慢慢来，享受这段旅程。'},
  {text:'Good things take time.', translation:'美好的事情需要时间。'},
  {text:'What a lovely day it is!', translation:'多么美好的一天！'},
  {text:'I am proud of how far I have come.', translation:'我为自己走到今天感到骄傲。'},
  {text:'A little progress is still progress.', translation:'一点点进步也是进步。'},
  {text:'Let’s make today a good day.', translation:'让我们把今天过得美好。'},
  {text:'There is beauty in everyday moments.', translation:'日常的点滴中藏着美好。'}
];
const $ = id => document.getElementById(id);
const today = () => {const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const read = (key, fallback) => {try {return JSON.parse(localStorage.getItem(key)) ?? fallback} catch {return fallback}};
const write = (key, value) => {try {localStorage.setItem(key, JSON.stringify(value)); return true} catch {alert('保存失败，请检查浏览器是否允许本地存储。'); return false}};
let progress = read('wordmoments-progress', {}), notes = read('wordmoments-notes', []), wordIndex = 0, phraseIndex = 0, recognition = null;
if (progress.date !== today()) progress = {date:today(), spelling:false, speaking:false, notes:false};
function updateProgress(){const count = ['spelling','speaking','notes'].filter(k => progress[k]).length; $('progressCount').textContent=count; $('progressRing').style.background=`conic-gradient(#d7e8c6 ${count*120}deg,#ffffff36 0deg)`; $('progressText').textContent=count===0?'完成一个练习，开启今天的学习吧':count===3?'太棒了，今天的三项练习都完成啦！':`已经完成 ${count} 项练习，继续保持好节奏`;}
function complete(type){if(progress.date!==today()) progress={date:today(),spelling:false,speaking:false,notes:false}; progress[type]=true; write('wordmoments-progress',progress); updateProgress()}
function openView(name){if(recognition){recognition.abort();recognition=null;$('recordButton').classList.remove('recording');$('recordStatus').textContent='点击开始跟读'} document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active',el.id===`${name}View`));document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.open===name));window.scrollTo(0,0)}
document.querySelectorAll('[data-open]').forEach(el=>el.addEventListener('click',()=>openView(el.dataset.open)));
function speak(text){if(!('speechSynthesis' in window)){alert('当前浏览器不支持语音播放。');return} speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-US';utterance.rate=.85;speechSynthesis.speak(utterance)}
let level = read('wordmoments-level', 'workplace');
if (!VOCABULARY[level]) level = 'workplace';
let wrongWords = read('wordmoments-wrong', {}), reviewMode = false, pool = [], checkedCorrect = false;
function updateScenes() { const select = $('sceneSelect'); select.replaceChildren(); const add = (value, label) => { const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option); }; add('all', '全部场景'); [...new Set(VOCABULARY.workplace.map(w => w[3]).filter(Boolean))].forEach(scene => add(scene, scene)); }
updateScenes();
$('levelSelect').value = level;
function keyFor(word) { return `${level}:${word[0]}`; }
function updatePool() {
  const scene = $('sceneSelect').value;
  $('sceneSelect').hidden = $('sceneLabel').hidden = level !== 'workplace';
  pool = VOCABULARY[level].filter(w => (level !== 'workplace' || scene === 'all' || w[3] === scene) && (!reviewMode || wrongWords[keyFor(w)]));
  wordIndex = 0; renderWord();
}
function renderWord() {
  const list = VOCABULARY[level];
  $('libraryCount').textContent = `当前词库 ${list.length} 词 · 内容持续扩充中`;
  $('reviewToggle').textContent = `${reviewMode ? '返回全部单词' : '错词复习'} · ${Object.keys(wrongWords).filter(k => k.startsWith(level + ':')).length}`;
  $('wordMode').textContent = reviewMode ? '错词复习' : '单词练习';
  const word = pool[wordIndex];
  $('wordIndex').textContent = word ? `${wordIndex + 1} / ${pool.length}` : '0 / 0';
  $('wordMeaning').textContent = word ? word[1] : '暂无待练单词';
  $('wordHint').textContent = word ? (word[3] || '根据中文释义拼写英文') : '切换词库或返回全部单词';
  $('letterCount').textContent = word ? `共 ${Array.from(word[0]).filter(c => /[a-z]/i.test(c)).length} 个字母` : '';
  $('wordExample').textContent = '';
  checkedCorrect = false; $('spellingInput').value = ''; $('spellingFeedback').textContent = ''; $('spellingFeedback').classList.remove('error');
  $('checkWord').disabled = $('wordSound').disabled = $('nextWord').disabled = !word;
}
$('levelSelect').onchange = () => { level = $('levelSelect').value; write('wordmoments-level', level); reviewMode = false; $('sceneSelect').value = 'all'; updatePool(); };
$('sceneSelect').onchange = updatePool;
$('reviewToggle').onclick = () => { reviewMode = !reviewMode; updatePool(); };
$('wordSound').onclick = () => { if (pool[wordIndex]) speak(pool[wordIndex][0]); };
$('checkWord').onclick = () => {
  const word = pool[wordIndex]; if (!word) return;
  const value = $('spellingInput').value.trim().toLowerCase();
  checkedCorrect = false;
  if (!value) { $('spellingFeedback').textContent = '先输入你的答案吧。'; $('spellingFeedback').classList.add('error'); return; }
  const correct = value === word[0];
  checkedCorrect = correct;
  $('spellingFeedback').textContent = correct ? '拼写正确！再按回车进入下一个单词 ✨' : `再试试看，正确拼写是 ${word[0]}`;
  $('spellingFeedback').classList.toggle('error', !correct);
  $('wordExample').textContent = word[2] ? `例句：${word[2]}` : '此词条的来源文档未提供例句。';
  if (correct) { if (wrongWords[keyFor(word)]) { delete wrongWords[keyFor(word)]; write('wordmoments-wrong', wrongWords); } complete('spelling'); }
  else { wrongWords[keyFor(word)] = true; write('wordmoments-wrong', wrongWords); }
  const count = Object.keys(wrongWords).filter(k => k.startsWith(level + ':')).length;
  $('reviewToggle').textContent = `${reviewMode ? '返回全部单词' : '错词复习'} · ${count}`;
};
$('spellingInput').addEventListener('input', () => { checkedCorrect = false; });
$('spellingInput').addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
  e.preventDefault();
  if (checkedCorrect && pool[wordIndex] && $('spellingInput').value.trim().toLowerCase() === pool[wordIndex][0]) $('nextWord').click();
  else $('checkWord').click();
});
$('nextWord').onclick = () => { if (reviewMode) { updatePool(); } else { wordIndex = (wordIndex + 1) % pool.length; renderWord(); } };
let phraseSource = 'original', phrasePool = [];
function stopRecognition() { if (recognition) { recognition.abort(); recognition = null; $('recordButton').classList.remove('recording'); } }
function updatePhraseCategories() {
  const select = $('phraseCategory'); select.replaceChildren();
  const add = (value, label) => { const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option); };
  add('all', '全部场景');
  if (phraseSource !== 'original') [...new Set(IMPORTED_PHRASES[phraseSource].map(item => item.category))].forEach(category => add(category, category));
  select.disabled = phraseSource === 'original';
}
function updatePhrasePool() {
  const category = $('phraseCategory').value;
  phrasePool = phraseSource === 'original' ? phrases : IMPORTED_PHRASES[phraseSource].filter(item => category === 'all' || item.category === category);
  phraseIndex = 0; renderPhrase();
}
function renderPhrase() {
  const item = phrasePool[phraseIndex];
  $('phraseIndex').textContent = item ? `${phraseIndex + 1} / ${phrasePool.length}` : '0 / 0';
  $('phraseMode').textContent = item?.category || '每日一句';
  $('phraseText').textContent = item?.text || '当前分类没有内容';
  $('phraseTranslation').textContent = item?.translation || '';
  $('recognitionResult').textContent = ''; $('recordStatus').textContent = '点击开始跟读';
  $('phraseSound').disabled = $('recordButton').disabled = $('nextPhrase').disabled = $('previousPhrase').disabled = !item;
}
$('phraseSource').onchange = () => { stopRecognition(); phraseSource = $('phraseSource').value; updatePhraseCategories(); updatePhrasePool(); };
$('phraseCategory').onchange = () => { stopRecognition(); updatePhrasePool(); };
$('phraseSound').onclick = () => { if (phrasePool[phraseIndex]) speak(phrasePool[phraseIndex].text); };
$('nextPhrase').onclick = () => { stopRecognition(); phraseIndex = (phraseIndex + 1) % phrasePool.length; renderPhrase(); };
$('previousPhrase').onclick = () => { stopRecognition(); phraseIndex = (phraseIndex - 1 + phrasePool.length) % phrasePool.length; renderPhrase(); };
$('recordButton').onclick=()=>{if(recognition){recognition.stop();return}const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SpeechRecognition){$('recordStatus').textContent='当前浏览器不支持语音识别，可先听示范并跟读。';return}recognition=new SpeechRecognition();recognition.lang='en-US';recognition.interimResults=false;recognition.maxAlternatives=1;recognition.onstart=()=>{$('recordButton').classList.add('recording');$('recordStatus').textContent='正在聆听，读完后稍等片刻…';$('recognitionResult').textContent=''};recognition.onresult=e=>{const result=e.results[0][0].transcript;$('recognitionResult').textContent=`听到你说：${result}`;$('recordStatus').textContent='完成一次跟读，继续加油！';complete('speaking')};recognition.onerror=e=>{$('recordStatus').textContent=e.error==='not-allowed'?'请允许浏览器使用麦克风后重试。':'没有听清，请再试一次。'};recognition.onend=()=>{$('recordButton').classList.remove('recording');if($('recordStatus').textContent.includes('正在聆听'))$('recordStatus').textContent='点击开始跟读';recognition=null};try{recognition.start()}catch{$('recordStatus').textContent='无法启动语音识别，请稍后重试。';recognition=null}};
function renderNotes(){const list=$('notesList');list.replaceChildren();$('noteCount').textContent=`${notes.length} 篇`;if(!notes.length){const empty=document.createElement('div');empty.className='empty-notes';empty.innerHTML='<span>✎</span>还没有随记，写下你的第一句话吧。';list.append(empty);return}notes.forEach(note=>{const item=document.createElement('article');item.className='note-item';const date=document.createElement('time');date.textContent=note.date;const content=document.createElement('p');content.textContent=note.text;const del=document.createElement('button');del.className='delete-note';del.textContent='删除';del.onclick=()=>{if(confirm('确定删除这篇随记吗？')){const next=notes.filter(n=>n.id!==note.id);if(write('wordmoments-notes',next)){notes=next;renderNotes()}}};item.append(date,content,del);list.append(item)})}
$('noteInput').addEventListener('input',()=>{$('charCount').textContent=`${$('noteInput').value.length} / 2000`});$('saveNote').onclick=()=>{const text=$('noteInput').value.trim();if(!text){$('noteInput').focus();return}const next=[{id:Date.now().toString()+Math.random().toString(36).slice(2),text,date:new Date().toLocaleString('zh-CN',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})},...notes];if(write('wordmoments-notes',next)){notes=next;$('noteInput').value='';$('charCount').textContent='0 / 2000';renderNotes();complete('notes')}};
$('resetBtn').onclick=()=>{if(confirm('确定重置今天的学习进度吗？随记不会删除。')){progress={date:today(),spelling:false,speaking:false,notes:false};write('wordmoments-progress',progress);updateProgress()}};
const date=new Date();$('dateMonth').textContent=date.toLocaleString('en-US',{month:'short'}).toUpperCase();$('dateDay').textContent=String(date.getDate()).padStart(2,'0');$('dateWeek').textContent=date.toLocaleString('zh-CN',{weekday:'long'});$('noteDate').textContent=date.toLocaleDateString('zh-CN');updatePool();updatePhraseCategories();updatePhrasePool();renderNotes();updateProgress();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) { window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('离线缓存注册失败', err))); }
if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone || read('wordmoments-hide-install', false)) $('installCard').hidden = true;
$('dismissInstall').onclick = () => { $('installCard').hidden = true; write('wordmoments-hide-install', true); };
