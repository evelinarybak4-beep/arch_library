const $=s=>document.querySelector(s), main=$('main')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const read=(k,d)=>JSON.parse(localStorage.getItem(k)??'null')??d
function write(k,v){
 try{localStorage.setItem(k,JSON.stringify(v));return true}
 catch{alert('Не вдалося зберегти. Перевір вільне місце.');return false}
}
let songs=read('ae.songs',[]), sites=read('ae.sites',['ultimate-guitar.com','chordify.net','pisni.org.ua'])
const direct={
 'ultimate-guitar.com':'https://www.ultimate-guitar.com/search.php?search_type=title&value={q}',
 'chordify.net':'https://chordify.net/',
 'pisni.org.ua':'https://www.pisni.org.ua/searchform.php?obj=1',
 'diez.net.ua':'https://diez.net.ua/songs'
}
let templates=read('ae.templates',{})
function validURL(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function searchURL(host,query){
 const pattern=templates[host]||direct[host]||'https://'+host+'/'
 return validURL(pattern.replaceAll('{q}',encodeURIComponent(query)))
}
function sourceNote(host){
 return (templates[host]||direct[host]||'').includes('{q}')?'Пошук за назвою':'Власний пошук сайту · встав назву'
}
async function copyQuery(){
 try{await navigator.clipboard.writeText(q.trim());alert('Назву скопійовано')}catch{prompt('Скопіюй назву',q.trim())}
}
async function clipboardInto(){
 const field=$('#body')
 try{
 const value=await navigator.clipboard.readText()
 if(!value.trim())return alert('Буфер порожній')
 if(validURL(value.trim())){ $('#source').value=value.trim();return }
 if(field.value.trim()&&!confirm('Замінити поточний текст?'))return
 field.value=value
 }catch{field.focus();alert('Доступ до буфера недоступний. Встав скопійований матеріал у поле.')}
}
let q=new URLSearchParams(location.search).get('q')||'', fav=false, timer, audioURL
const save=()=>write('ae.songs',songs)
function theme(d){document.body.classList.toggle('dark',d);$('#theme').textContent=d?'☀':'☾'}
theme(read('ae.dark',false))
$('#theme').onclick=()=>{theme(!document.body.classList.contains('dark'));write('ae.dark',document.body.classList.contains('dark'))}
$('#add').onclick=()=>edit()
function clear(){
 cancelAnimationFrame(timer)
 if(audioURL)URL.revokeObjectURL(audioURL)
 main.replaceChildren();window.scrollTo(0,0)
}
function home(){
 clear()
 main.innerHTML='<div class="hero"><img src="dogs.svg" alt="Дві такси й жовте сердечко"><h1>Що зіграємо?</h1></div><input id="query" type="search" placeholder="Пісня або виконавець" aria-label="Пошук"><section></section><nav><button id="all">Пісенник</button><button id="likes">♥ Улюблені</button></nav><div id="list"></div><details><summary>Мої сайти та резервна копія</summary><form id="site"><input required placeholder="Домен або URL пошуку з {q}"><button>Додати сайт</button></form><div id="domains"></div><hr><button id="export">Зберегти копію JSON</button><label>Додати версії з копії<input id="restore" type="file" accept=".json"></label></details>'
 $('#query').value=q
 $('#query').oninput=e=>{q=e.target.value;list()}
 $('#all').onclick=()=>{fav=false;list()}
 $('#likes').onclick=()=>{fav=true;list()}
 $('#site').onsubmit=e=>{
 e.preventDefault()
 try{
 let raw=$('#site input').value.trim(); const address='https://'+raw.replace(/^https?:\/\//i,''); let host=new URL(address).hostname.replace(/^www\./,'')
 if(!host.includes('.')||!/^[-a-z0-9.]+$/.test(host))throw Error()
 if(raw.includes('{q}')){if(!validURL(address.replaceAll('{q}','test')))throw Error();templates[host]=address;write('ae.templates',templates)}
 sites=[...new Set([...sites,host])];write('ae.sites',sites);e.target.reset();list()
 }catch{alert('Вкажи домен сайту')}
 }
 $('#export').onclick=()=>{
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(songs)],{type:'application/json'}));a.download='AE.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 $('#restore').onchange=async e=>{
 try{
 const data=JSON.parse(await e.target.files[0].text())
 if(!Array.isArray(data)||!data.every(x=>typeof x?.title==='string'&&typeof x.body==='string'))throw Error()
 const old=songs
 songs=data.map(x=>({title:x.title,body:x.body,artist:String(x.artist||''),version:String(x.version||''),source:validURL(x.source||''),fav:!!x.fav,shift:Math.trunc(+x.shift||0)%13,size:Math.min(36,Math.max(12,+x.size||19)),speed:Math.min(200,Math.max(10,+x.speed||60))})).concat(old)
 if(!save())songs=old
 q='';fav=false;home()
 }catch{alert('Перевір формат копії')}
 }
 list()
}
function list(){
 const search=q.trim().toLowerCase()
 $('section').innerHTML=search?'<h2>Знайти акорди</h2>'+sites.map(site=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(searchURL(site,q.trim()))+'">'+esc(site)+' ↗<small>'+esc(sourceNote(site))+'</small></a>').join('')+'<div class="row" style="flex-wrap:wrap"><button id="copyquery">Скопіювати назву</button><button class="primary" id="import">＋ Імпорт / посилання</button></div>':''
 if(search){$('#import').onclick=()=>edit();$('#copyquery').onclick=copyQuery}
 $('#domains').innerHTML=sites.map(s=>'<article class="row"><span class="grow">'+esc(s)+'</span><button>Прибрати</button></article>').join('')
 document.querySelectorAll('#domains button').forEach((b,i)=>b.onclick=()=>{delete templates[sites[i]];write('ae.templates',templates);sites.splice(i,1);write('ae.sites',sites);list()})
 $('#all').classList.toggle('active',!fav);$('#likes').classList.toggle('active',fav)
 const items=songs.filter(x=>(!fav||x.fav)&&search.split(/\s+/).every(term=>[x.title,x.artist,x.version].join(' ').toLowerCase().includes(term)))
 $('#list').innerHTML=items.map(x=>'<article class="row"><button class="grow">'+esc(x.title)+'<small>'+esc([x.artist,x.version].filter(Boolean).join(' · '))+'</small></button><button class="star" aria-label="Улюблене">'+(x.fav?'♥':'♡')+'</button></article>').join('')||'<p>'+(search?'У пісеннику збігів немає.':fav?'Натисни ♡ біля пісні, щоб додати її сюди.':'Додай першу пісню з файлу або встав текст з акордами.')+'</p>'
 document.querySelectorAll('#list article').forEach((a,i)=>{
 const x=items[i];a.firstChild.onclick=()=>play(x);a.lastChild.onclick=()=>{x.fav=!x.fav;save();list()}
 })
}
function edit(x){
 clear()
 main.innerHTML='<button id="back">← Назад</button><h2>'+(x?'Редагувати':'Нова версія')+'</h2><form><input id="title" required placeholder="Назва"><input id="artist" placeholder="Виконавець"><input id="version" placeholder="Версія або джерело"><input id="source" type="url" placeholder="https://… посилання на версію"><button type="button" id="paste">Вставити з буфера</button><label>Власний TXT, ChordPro або LRC<input type="file" id="file" accept=".txt,.cho,.chordpro,.pro,.lrc"></label><textarea id="body" placeholder="Встав слова з акордами над рядками або в квадратних дужках"></textarea><p>Додай текст, який маєш право зберігати, або тільки посилання на версію. Для синхронізації додай час на початку рядка, наприклад [00:12.50].</p><button class="primary">Зберегти й відкрити</button> '+(x?'<button type="button" id="copy">Як нову версію</button><p><button type="button" id="delete">Видалити</button></p>':'')+'</form>'
 $('#back').onclick=()=>x?play(x):home()
 for(const k of ['title','artist','version','source','body'])$('#'+k).value=x?.[k]??(k==='title'?q:'')
 $('#paste').onclick=clipboardInto
 $('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 if(f.size>500000)return alert('Файл завеликий')
 $('#body').value=await f.text()
 $('#title').value=$('#body').value.match(/\{title:\s*([^}]+)}/i)?.[1]||$('#title').value||f.name.replace(/\.\w+$/,'')
 }
 function submit(copy){
 const y={size:19,shift:0,speed:60,fav:false,...x}
 for(const k of ['title','artist','version','source','body'])y[k]=$( '#'+k).value.trimEnd()
 if(y.source&&!validURL(y.source))return alert('Вкажи коректне HTTPS-посилання')
 y.source=validURL(y.source)
 if(!y.title.trim()||(!y.body.trim()&&!y.source))return alert('Додай назву та текст або посилання')
 const old=songs;songs=x&&!copy?songs.map(t=>t===x?y:t):[y,...songs]
 if(!save()){songs=old;return}
 q='';fav=false;play(y)
 }
 $('form').onsubmit=e=>{e.preventDefault();submit(false)}
 if(x){
 $('#copy').onclick=()=>submit(true)
 $('#delete').onclick=()=>{if(confirm('Видалити цю версію?')){songs=songs.filter(t=>t!==x);save();home()}}
 }
}
const chord=/^[A-G][#b♯♭]?(?:(?:maj|min|dim|aug|sus|add|m|M|[0-9+#b()°-])*)(?:\/[A-G][#b♯♭]?)?$/
function transpose(c,n){
 if(!n||!chord.test(c))return c
 return c.replace(/(^|\/)([A-G])([#b♯♭]?)/g,(_,slash,note,acc)=>slash+'C C# D D# E F F# G G# A A# B'.split(' ')[({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[note]+({b:-1,'♭':-1,'#':1,'♯':1}[acc]||0)+n+24)%12])
}
function render(x){
 const out=$('#sheet');out.style.fontSize=x.size+'px';out.replaceChildren()
 let marks=[], pending=[]
 function line(text,parts){
 const el=document.createElement('div');out.append(el)
 if(!parts.length){el.textContent=text;return el}
 el.append(text.slice(0,parts[0].i))
 parts.forEach(({i,c},j)=>{
 const s=document.createElement('span'),b=document.createElement('b')
 b.textContent=transpose(c,x.shift)+' ';s.append(b,text.slice(i,parts[j+1]?.i));el.append(s)
 })
 return el
 }
 for(let raw of x.body.split(/\r?\n/)){
 if(/^\{(title|artist):/i.test(raw))continue
 const t=raw.match(/^\[(\d+):(\d+(?:\.\d+)?)\]/)
 if(t)raw=raw.slice(t[0].length)
 const tokens=[...raw.matchAll(/\S+/g)]
 if(tokens.length&&tokens.every(m=>chord.test(m[0]))&&!t){
 if(pending.length)line('',pending)
 pending=tokens.map(m=>({i:m.index,c:m[0]}));continue
 }
 let removed=0
 const text=raw.replace(/\[([^\]]+)\]/g,(all,c,i)=>{
 if(!chord.test(c))return all
 pending.push({i:i-removed,c});removed+=all.length;return ''
 })
 const el=line(text,pending.sort((a,b)=>a.i-b.i));pending=[]
 if(t)marks.push({time:+t[1]*60+Number(t[2]),el})
 }
 if(pending.length)line('',pending)
 return marks.sort((a,b)=>a.time-b.time)
}
function play(x){
 clear()
 if(!x.body.trim()){
 main.innerHTML='<nav><button id="back">← Пісенник</button><button id="edit">Додати текст / редагувати</button><button id="heart">'+(x.fav?'♥':'♡')+'</button></nav><h1>'+esc(x.title)+'</h1><small>'+esc(x.artist||'')+'</small><p>Збережене посилання. Для гри офлайн додай власний текст з акордами.</p>'
 if(validURL(x.source))main.insertAdjacentHTML('beforeend','<a target="_blank" rel="noopener noreferrer" href="'+esc(validURL(x.source))+'">Відкрити версію ↗</a>')
 $('#back').onclick=home;$('#edit').onclick=()=>edit(x);$('#heart').onclick=()=>{x.fav=!x.fav;save();play(x)}
 return
 }
 main.innerHTML='<nav><button id="back">← Пісенник</button><button id="edit">Редагувати</button><button id="heart"></button></nav><h1>'+esc(x.title)+'</h1><small>'+esc([x.artist,x.version].filter(Boolean).join(' · '))+'</small><details><summary>Грати під власний аудіофайл</summary><input id="track" type="file" accept="audio/*"><audio controls></audio><p id="status"></p><label>Темп аудіо <select id="rate">'+[0.5,0.75,1,1.25,1.5,2].map(r=>'<option '+(r===1?'selected':'')+'>'+r+'</option>').join('')+'</select> ×</label></details><div class="controls"><div class="row"><button id="down">−</button><span id="key" class="grow"></span><button id="up">＋</button><button id="smaller">А−</button><button id="larger">А＋</button></div><div class="row"><button class="primary" id="go">▶ Скрол</button><input aria-label="Швидкість прокручування" type="range" min="10" max="200" id="speed"><small id="pct"></small><button id="top">↑</button></div></div><div id="sheet"></div>'
 if(validURL(x.source))$('#sheet').insertAdjacentHTML('beforebegin','<a target="_blank" rel="noopener noreferrer" href="'+esc(validURL(x.source))+'">Джерело ↗</a>')
 const audio=$('audio')
 let marks,running=false
 $('#back').onclick=home;$('#edit').onclick=()=>edit(x)
 function refresh(){
 $('#key').textContent='Тон '+(x.shift>0?'+':'')+x.shift
 $('#heart').textContent=x.fav?'♥':'♡'
 $('#speed').value=x.speed;$('#pct').textContent=x.speed+'%'
 marks=render(x)
 $('#status').textContent=marks.length?'Рядки з часовими мітками рухаються за аудіо.':'Без міток використовуй кнопку «Скрол».'
 }
 refresh()
 for(const [id,k,d,min,max] of [['up','shift',1,-12,12],['down','shift',-1,-12,12],['larger','size',1,12,36],['smaller','size',-1,12,36]])
 $('#'+id).onclick=()=>{x[k]=Math.max(min,Math.min(max,x[k]+d));save();refresh()}
 $('#heart').onclick=()=>{x.fav=!x.fav;save();refresh()}
 $('#speed').oninput=e=>{x.speed=+e.target.value;$('#pct').textContent=x.speed+'%';save()}
 function stop(){cancelAnimationFrame(timer);running=false;$('#go').textContent='▶ Скрол'}
 $('#go').onclick=()=>{
 if(running)return stop()
 if(marks.length)audio.pause()
 running=true;$('#go').textContent='Ⅱ Пауза'
 let last=performance.now(),y=scrollY
 function tick(now){
 if(Math.abs(y-scrollY)>3)y=scrollY
 y+=Math.min(80,now-last)*x.speed/4000;last=now;window.scrollTo(0,y)
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-1)return stop()
 timer=requestAnimationFrame(tick)
 }
 timer=requestAnimationFrame(tick)
 }
 $('#top').onclick=()=>{stop();audio.pause();if(audio.src)audio.currentTime=0;scrollTo(0,0)}
 $('#track').onchange=e=>{
 const f=e.target.files[0];if(!f)return
 if(audioURL)URL.revokeObjectURL(audioURL)
 audio.src=audioURL=URL.createObjectURL(f)
 }
 $('#rate').onchange=()=>audio.playbackRate=+$('#rate').value
 audio.onloadedmetadata=()=>$('#rate').onchange()
 audio.onplay=()=>{if(marks.length)stop()}
 let current
 audio.ontimeupdate=()=>{
 if(!marks.length||running||!audio.isConnected)return
 const m=marks.findLast(m=>m.time<=audio.currentTime)
 if(current===m)return
 current=m
 if(m)scrollTo(0,m.el.offsetTop-$('.controls').offsetHeight-40)
 else scrollTo(0,0)
 }
}
home()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(console.warn)
