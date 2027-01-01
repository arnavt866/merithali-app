let installation
function installHelp(){
 if(typeof window.matchMedia!=='function'||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)return ''
 const local=location.protocol==='file:'
 return `<details class="install"><summary>${t('Install on a phone','फ़ोन पर इंस्टॉल करें')}</summary>
 ${local?t('Phone installation needs the HTTPS link. This file is the laptop preview.','फ़ोन के लिए HTTPS लिंक चाहिए। यह लैपटॉप का प्रीव्यू है।'):`<p>${t('iPhone · Open in Safari, tap Share, Add to Home Screen, turn on Open as Web App and tap Add.','iPhone · Safari में खोलें। Share → Add to Home Screen → Open as Web App → Add चुनें।')}</p>
 <p>${t('Android · Open in Chrome, tap ⋮, Add to Home screen, then Install.','Android · Chrome में खोलें। ⋮ → Add to Home screen → Install चुनें।')}</p>
 <p>${t('Open once online after installing. Back up an existing diary before switching browsers.','इंस्टॉल के बाद एक बार ऑनलाइन खोलें। ब्राउज़र बदलने से पहले बैकअप लें।')}</p>
 <p id="connection" role="status"></p><button id="installNow" hidden onclick="installApp()">${t('Install now','इंस्टॉल करें')}</button>`}</details>`
}
async function installApp(){
 if(!installation)return
 const event=installation;installation=null
 $('installNow').hidden=true
 await event.prompt()
}
function statusText(){
 if(!$('connection'))return
 $('connection').textContent=navigator.serviceWorker?.controller?t('Offline mode ready','ऑफ़लाइन मोड तैयार है'):t('Keep this open while it saves for offline use.','ऑफ़लाइन सेव होने तक खुला रखें।')
 $('installNow').hidden=!installation
}
if(typeof window.addEventListener==='function'){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installation=event;statusText()})
 navigator.serviceWorker?.addEventListener('controllerchange',statusText)
}
function favouriteMeals(){
 if(!db.favourites?.length)return ''
 return '<section><b>'+t('Saved meals','पसंदीदा भोजन')+'</b>'+db.favourites.map((f,j)=>btn(esc(f.name)+' · '+stats(f.items)[0]+' kcal','openFavourite('+j+')','wide')).join('')+'</section>'
}
function rememberMeal(j){
 const items=rows().filter(x=>x.meal===j)
 if(!items.length)return
 const name=prompt(t('Name this meal','भोजन को नाम दें'),names()[j])?.trim().slice(0,45)
 if(!name)return
 const favs=db.favourites??=[]
 if(favs.some(f=>f.name===name))return alert(t('Use another name','दूसरा नाम चुनें'))
 favs.push({name,items:items.map(x=>({...x}))});save();go(0)
}
function openFavourite(i){
 const f=db.favourites[i]
 main.innerHTML='<h1>'+esc(f.name)+'</h1>'+day+'<select id="favMeal">'+choices(names(),f.items[0].meal)+'</select>'+f.items.map(x=>'<section>'+desc(x)+' · '+x.k+' kcal</section>').join('')+btn(t('Log this meal','यह भोजन जोड़ें'),'logFavourite('+i+')','primary')+btn(t('Forget saved meal','पसंदीदा से हटाएँ'),'forgetFavourite('+i+')','wide')
 scrollTo(0,0)
}
function logFavourite(i){
 const meal=+$('favMeal').value
 db.items.push(...db.favourites[i].items.map(x=>({...x,day,meal})))
 db.done=db.done.filter(x=>x!==day)
 save();go(0)
}
function forgetFavourite(i){
 if(!confirm(t('Remove the shortcut? Logged meals stay.','शॉर्टकट हटाएँ? पुराने रिकॉर्ड रहेंगे।')))return
 db.favourites.splice(i,1);save();go(0)
}
// Low resolution colour comparison for repeat packets. Never infer servings or auto-log a match.
function packageSignature(pic){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=8
 const ctx=canvas.getContext('2d')
 ctx.drawImage(pic,0,0,8,8)
 const data=Array.from(ctx.getImageData(0,0,8,8).data).filter((_,i)=>i%4!==3)
 const spread=[0,1,2].map(c=>data.filter((_,i)=>i%3===c)).map(v=>Math.max(...v)-Math.min(...v))
 return Math.max(...spread)>55?data:null
}
function matchPackage(pic){
 const sig=packageSignature(pic)
 const area=$('photoMatch')
 area.innerHTML=''
 if(!sig)return
 area.dataset.signature=JSON.stringify(sig)
 const hits=db.custom.map((f,j)=>({j,dist:f[8]?.length===192?f[8].reduce((v,n,i)=>v+Math.abs(n-sig[i]),0)/192:Infinity})).filter(x=>x.dist<24).sort((a,b)=>a.dist-b.dist)
 if(hits.length){
 area.innerHTML='<p>'+t('Similar saved packet. Check the product and serving before using it.','मिलता-जुलता पैकेट। नाम और मात्रा जाँचें।')+'</p>'+hits.slice(0,3).map(({j})=>btn(nameOf(db.custom[j]),'portion('+(foods.length+j)+')','wide')).join('')
 }
 area.innerHTML+='<label><input type="checkbox" id="rememberPhoto">'+t(' Remember colours for similar packets on this device',' मिलते-जुलते पैकेट के लिए रंग याद रखें')+'</label>'
}
function selectedSignature(){
 return $('rememberPhoto')?.checked?JSON.parse($('photoMatch').dataset.signature):null
}
function servingGuide(f,unit,size,q){
 if(unit>=4||f[4]===1)return ''
 const amount=Math.round(f[4]*size*q)
 return `<div class="row"><span>${t('Estimated total','अनुमानित मात्रा')} ≈ ${amount} ${f[3]===2?'ml':'g'}</span>
 <svg width="96" height="44" viewBox="0 0 108 44" aria-hidden="true">${[.7,1,1.4].map((s,j)=>`<g fill="${size===s?'#edaa51':'#e4e7da'}" stroke="#235045" stroke-width="1.5" transform="translate(${16+35*j},22) scale(${Math.sqrt(s)})">${f[3]===0?'<circle r="13"/>':f[3]===2?'<path d="M-12 -14H12L9 14H-9Z"/>':'<path d="M-14 -5 Q0 23 14 -5 Z"/><ellipse cy="-5" rx="14" ry="4"/>'}</g>`).join('')}</svg></div>`
}
function searchCatalog(q,limit=24){
 const clean=x=>x.toLowerCase().replace(/parantha/g,'paratha').replace(/chhole|chole|choley/g,'chhola').replace(/paneer|panir/g,'paneer').replace(/aa/g,'a').replace(/oo/g,'u').replace(/ee/g,'i')
 q=q.toLowerCase().trim();const words=clean(q).split(/\s+/)

 const common=[0,1,2,3,6,7,11,13,14,25,26,27]
 const buttons=all().map((f,i)=>({f,i})).filter(({f})=>words.every(x=>clean(f.slice(0,3).join(' ')).includes(x)))
 const custom=i=>i>=foods.length&&i<foods.length+db.custom.length
 buttons.sort((a,b)=>Number(custom(b.i))-Number(custom(a.i))||Number(b.f[0].toLowerCase()===q)-Number(a.f[0].toLowerCase()===q)||nameOf(a.f).localeCompare(nameOf(b.f),hi?'hi':'en'))
 const render=({f,i})=>btn(nameOf(f)+(f[9]!=null?' · INDB':'')+(custom(i)?' ✓':' ≈'),'portion('+i+')','wide')
 if(!buttons.length&&q&&parseMeal(q).every(r=>r.i!=null))return ''
 if(!buttons.length)return btn(t('Estimate using a similar food','मिलते-जुलते खाने से अनुमान'),'similarFood()','wide')+'<p>'+t('No match. Try another spelling or save your own food.','नहीं मिला। दूसरा नाम खोजें या अपना खाना जोड़ें।')+'</p>'
 const more=btn(t('Show more','और देखें'),"document.getElementById('results').innerHTML=searchCatalog(document.getElementById('query').value,"+(limit+30)+")",'wide')
 if(q)return buttons.slice(0,limit).map(render).join('')+(buttons.length>limit?more:'')
 if(limit===100000)return buttons.filter(x=>!custom(x.i)).map(render).join('')
 const usual=common.map(i=>btn(nameOf(foods[i]),'portion('+i+')','chip')).join('')
 return '<div class="grid">'+usual+'</div>'+buttons.filter(x=>custom(x.i)).map(render).join('')+'<details><summary>'+t('All foods','सभी व्यंजन')+' · '+buttons.length+'</summary>'+buttons.filter(x=>!custom(x.i)).slice(0,limit).map(render).join('')+(limit<buttons.length?btn(t('Browse all','सभी देखें'),"this.parentElement.innerHTML=searchCatalog('',100000)"):'')+'</details>'
}
async function shareCsv(blob,name){
 try{
 const file=new File([blob],name,{type:'text/csv'})
 if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'MeriThali'});return}
 }catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function checkLatest(){
 if(typeof location==='undefined')return
 if(localStorage[diaryKey()]!==lastStored){
 alert(t('This diary changed in another window. Reloading the saved version.','दूसरी विंडो में डायरी बदली है। सेव की हुई डायरी खोल रहे हैं।'))
 location.reload()
 throw Error('Stale diary')
 }
}
function storeDiary(){
 checkLatest()
 const data=JSON.stringify(db)
 try{localStorage[diaryKey()]=data;lastStored=data}
 catch(e){
 db=JSON.parse(lastStored||'{"items":[],"custom":[],"done":[]}')
 alert(t('Storage full. This change was not saved. Export a backup before clearing any data.','जगह नहीं है। बदलाव सेव नहीं हुआ। डेटा हटाने से पहले बैकअप बनाएँ।'))
 go(0);throw e
 }
}


function similarFood(){
 const input=$('query').value.trim().slice(0,65)
 main.innerHTML=`<h2>${esc(input)}</h2><p>${t('Choose a similar dish. Its serving and nutrition will be copied as an estimate.','मिलता-जुलता खाना चुनें। उसी की मात्रा और पोषण अनुमान के लिए इस्तेमाल होंगे।')}</p>
 <input id="similar" type="search" placeholder="${t('Search for a similar food','मिलता-जुलता खाना खोजें')}"><div id="matches"></div>`
 $('similar').oninput=()=>{
 const query=$('similar').value.trim().toLowerCase()
 $('matches').replaceChildren()
 if(!query)return
 all().map((f,i)=>({f,i})).filter(({f})=>f.slice(0,3).join(' ').toLowerCase().includes(query)).slice(0,18).forEach(({f})=>{
 const b=document.createElement('button')
 b.className='wide'
 b.textContent=f[hi?1:0]+' · '+Math.round(f[5])+' kcal / '+f[4]+(f[3]===2||f[3]===5?' ml':' g')
 b.onclick=()=>{const name=input+' ≈ '+f[hi?1:0];addCustom([name,name,'',...f.slice(3,8)])}
 $('matches').append(b)
 })
 }
}
