const $=id=>document.getElementById(id),main=document.querySelector('main')
const appPrefix=typeof location!=='undefined'&&location.protocol==='https:'?'MeriThali/':''
const family=JSON.parse(localStorage[appPrefix+'thaliFamily']||'{"names":[""],"active":0}')
const diaryKey=()=>appPrefix+(family.active?'thaliDiary'+family.active:'thali')
let db=JSON.parse(localStorage[diaryKey()]||'{"items":[],"custom":[],"done":[]}'),hi=Boolean(db.hi),page=0
const t=(a,b)=>hi?b:a,esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
let day=dateKey(new Date()),meal=0,period=1,lastDay=day
let lastStored=localStorage[diaryKey()]
function save(){storeDiary()}
const btn=(s,fn,c='')=>`<button class="${c}" onclick="${fn}">${s}</button>`
const choices=(list,i)=>list.map((x,j)=>`<option value="${j}" ${i==j?'selected':''}>${x}</option>`).join('')
const field=(s,id,v='',type='number')=>`<label>${s}<input id="${id}" type="${type}" value="${esc(v)}" step="any" min="0"></label>`
const names=()=>t(['Breakfast','Lunch','Snacks','Dinner'],['नाश्ता','दोपहर','स्नैक्स','रात'])
const units=()=>t(['piece','katori','cup','plate','g','ml'],['पीस','कटोरी','कप','प्लेट','ग्राम','मिली'])
const all=()=>foods.concat(db.custom,additions),nameOf=f=>esc(f[hi?1:0])
const rows=()=>db.items.filter(r=>r.day===day)
function updateTheme(toggle=false){
 const k=appPrefix+'appearance'
 let dark=localStorage[k]?localStorage[k]==='dark':window.matchMedia?.('(prefers-color-scheme: dark)').matches
 if(toggle){dark=!dark;localStorage[k]=dark?'dark':'light'}
 document.documentElement.classList.toggle('dark',!!dark)
 $('theme').textContent=dark?t('☀ Light','☀ हल्का'):t('☾ Dark','☾ गहरा')
}
function go(n=page){
 let now=dateKey(new Date())
 if(day===lastDay)day=now
 lastDay=now
 page=n;document.documentElement.lang=hi?'hi':'en'
 $('activeName').innerHTML=esc(family.names[family.active]||'')+btn(t('How to use','ऐप कैसे चलाएँ'),'showGuide()','wide')+'<button id="theme" onclick="updateTheme(true)"></button>'
 updateTheme()
 $('language').textContent=t('हिन्दी','English')
 document.querySelector('nav').innerHTML=t(['Home','＋ Food','Reports','Plan'],['होम','＋ खाना','रिपोर्ट','योजना']).map((s,i)=>btn(s,'go('+i+')',i===n?'on':'')).join('')
 ;[home,search,report,plan][n]();statusText();scrollTo(0,0)
}
$('language').onclick=()=>{db.hi=hi=!hi;save();go()}
function summary(list,target){
 let [k,p,u]=stats(list)
 return `<div class="hero">${t('Estimated intake','अनुमानित खपत')}<br><strong>${k}</strong> kcal
 ${target?`<progress value="${k}" max="${target}"></progress>${t("Target","लक्ष्य")} ${target} kcal · ${Math.abs(target-k)} ${k>target?t('above target','लक्ष्य से अधिक'):t('remaining','बाकी')}`:''}
 <p>${t('Protein','प्रोटीन')} ≈ ${+p.toFixed(1)} g ${u?t('(partial)','(अधूरा)'):''}</p></div>`
}
function desc(r){return `${nameOf(all()[r.i])} · ${r.q} ${!hi&&r.q!==1&&r.unit<4?units()[r.unit]+'s':units()[r.unit]}${r.size===.7?t(' small',' छोटा'):r.size===1.4?t(' large',' बड़ा'):''}`}
function familyPicker(){
 return '<section><label>'+t('Whose diary?','किसकी डायरी?')+'<select id="person" onchange="switchDiary(+this.value)">'+choices(family.names.map(n=>esc(n||t('My diary','मेरी डायरी'))),family.active)+'</select></label><details><summary>'+t('Add or rename a profile','प्रोफ़ाइल जोड़ें या नाम बदलें')+'</summary>'+field(t('First name','नाम'),'personName','','text')+btn(t('Add profile','प्रोफ़ाइल जोड़ें'),'setName(true)')+btn(t('Rename current','नाम बदलें'),'setName(false)')+'<p>'+t('This device only. Anyone using this browser can open any profile.','सिर्फ इसी डिवाइस पर। इस ब्राउज़र में सभी प्रोफ़ाइल देख सकते हैं।')+'</p></details></section>'
}
function setName(add){
 const n=$('personName').value.trim().slice(0,40)
 if(!n||family.names.some(x=>x.toLowerCase()===n.toLowerCase()))return alert(t('Choose a new name','दूसरा नाम चुनें'))
 if(add)family.names.push(n)
 else family.names[family.active]=n
 switchDiary(add?family.names.length-1:family.active)
}
function switchDiary(index){
 const meta={names:family.names,active:index}
 try{localStorage[appPrefix+'thaliFamily']=JSON.stringify(meta)}catch{return alert(t('Storage full','जगह नहीं है'))}
 family.active=index;lastStored=localStorage[diaryKey()]
 db=JSON.parse(localStorage[diaryKey()]||'null')||{hi,items:[],custom:[],done:[]}
 hi=Boolean(db.hi);meal=0;day=dateKey(new Date());period=1
 save();go(0)
}
function home(){
 main.innerHTML=familyPicker()+`<div class="row"><b>${day===dateKey(new Date())?t('Today','आज'):t('Diary','डायरी')}</b><input style="width:auto" type=date value="${day}" max="${dateKey(new Date())}" onchange="if(this.value&&this.value<=this.max){day=this.value;go()}else{go()}"></div>`+summary(rows(),dailyGoal(day))+reviewDay()+favouriteMeals()+usual()+btn(t('＋ Add food','＋ खाना जोड़ें'),'go(1)','primary')+names().map((m,j)=>`<section><div class="row"><b>${m}</b>${btn(t('＋ Add','＋ जोड़ें'),'meal='+j+';go(1)')}</div>${rows().filter(r=>r.meal===j).map(r=>`<div class="item">${desc(r)}<br>${r.k} kcal · ${btn(t('Edit','बदलें'),'edit('+db.items.indexOf(r)+')')}</div>`).join('')}${rows().some(r=>r.meal===j)?btn(t('Save as favourite','पसंदीदा में रखें'),'rememberMeal('+j+')','wide'):''}</section>`).join('')+('<p><small>'+t('Meals and reports save automatically. Confirm only if the whole day is logged.','भोजन और रिपोर्ट अपने आप सेव होते हैं। सब दर्ज हो तो ही पुष्टि करें।')+'</small></p>')+btn(db.done.includes(day)?t('✓ Complete · Reopen','✓ पूरा · फिर खोलें'):t('Confirm full day (optional)','पूरा दिन दर्ज है (वैकल्पिक)'),'finish()','wide')+installHelp()
}
function finish(){if(!rows().length)return alert(t("Add a meal first","पहले भोजन जोड़ें"));db.done=db.done.includes(day)?db.done.filter(x=>x!==day):db.done.concat(day);save();go()}
function search(){
 main.innerHTML=`<h1>${t('What did you eat?','आपने क्या खाया?')}</h1>${day}<select id="mealSlot" aria-label="Meal" onchange="meal=+this.value">${choices(names(),meal)}</select>
 <p><input id="query" aria-label="${t('Search food','भोजन खोजें')}" type="search" placeholder="${t('Search cheela, curd, दाल…','चीला, दाल, roti…')}" oninput="results()"></p>
 ${btn(t('＋ New food or packet label','＋ नया खाना या पैकेट'),'custom()','wide')}
 <div class="row">${btn(t('Speak a food','बोलकर खोजें'),'voiceSearch()')}${btn(t('Photo or label','फोटो या लेबल'),'custom()')}</div>${mealHint()}<aside id="notice"></aside>${btn(t('Make a home recipe','घर की रेसिपी बनाएँ'),'recipe()','wide')}<div id="results"></div>`;results()
}
function results(){
 if($('notice'))$('notice').innerHTML='' 
 let q=$('query').value.trim().toLowerCase().replace(/\b(chilla|chila|cheela|chela|chhilla|cheella)\b/g,'cheela').replace(/\b(rotis|biscuits|idlis|dosas|parathas)\b/g,x=>x.slice(0,-1)),seen=new Set()
 $('results').innerHTML=(q?'':'<h2>'+t('Recent · tap to repeat','हाल में खाया · दोहराएँ')+'</h2>'+db.items.map((r,j)=>({r,j})).reverse().filter(({r})=>!seen.has(r.i)&&seen.add(r.i)).slice(0,4).map(({r,j})=>btn(desc(r),'repeat('+j+')','on')).join(''))+'<h2>'+t('Foods','खाना')+'</h2>'+searchCatalog(q)
}
function custom(){
 main.innerHTML=`<h2>${t('Save your own food','अपना खाना सेव करें')}</h2>
 ${t('Read the label. If 4 biscuits give 160 kcal, enter 4 and 160.','लेबल देखें। यदि 4 बिस्कुट में 160 kcal हैं तो 4 और 160 भरें।')}
 <label>${t('Optional photo · check label','फ़ोटो · लेबल जाँचें')}<input type=file accept="image/*" onchange="readPhoto(this.files[0])"></label><img id=pic><div id="photoMatch"></div><aside id=reading></aside><details><summary>${t('Paste nutrition label text','लेबल का टेक्स्ट डालें')}</summary><textarea style="width:100%;font:inherit" id="labelText" rows="5" placeholder="Energy 160 kcal&#10;Protein 3 g"></textarea>${btn(t('Read values','जानकारी पढ़ें'),'fillLabel()','wide')}</details>
 ${field(t('Food or brand','नाम'),'foodname','','text')}
 <select id=unit>${choices(units(),0)}</select>
 ${field(t('Amount on label','लेबल की मात्रा'),'amt',1)}
 ${field('kcal','energy')}${field(t('Protein (g), optional','प्रोटीन (ग्राम), वैकल्पिक') ,'protein')}${nutritionFields()}
 ${btn(t('Save and choose quantity','सेव करें और मात्रा चुनें'),'createFood()','primary')}`
}
function createFood(){
 let n=$('foodname').value.trim(),a=+$('amt').value,u=+$('unit').value,k=+$('energy').value,p=$('protein').value
 if(!n||!(a>0)||!(k>0)||+p<0||!Number.isFinite(k/a + (+p)/a))return alert(t('Check name, amount and calories','नाम, मात्रा और कैलोरी जाँचें'))
 let scale=u>=4?100:1
 const more=nutrientLabels().map((_,i)=>$('extra'+i).value).map(v=>v===''?null:+v*scale/a)
 if(more.some(v=>v!=null&&(v<0||!Number.isFinite(v))))return alert(t('Check label values','लेबल की जानकारी जाँचें'))
 addCustom([n,n,'',u,scale,k*scale/a,p===''?null:+p*scale/a,more,selectedSignature()]);
}
function repeat(j){commit({...db.items[j],day,meal})}
function edit(j){portion(db.items[j].i,db.items[j],j)}
function commit(r,j=-1){
 if(j<0)db.items.push(r);else db.items[j]=r
 db.done=db.done.filter(x=>x!==day);save();go(0)
}
function portion(i,r={},j=-1){
 const f=all()[i],u=f[3],solid=u<4&&!(f[4]===1&&i>=foods.length&&i<foods.length+db.custom.length),oil=[3,4,5].includes(i)
 main.innerHTML=`<h1>${nameOf(f)}</h1>${day}
 ${f[9]!=null?`<small>INDB · ${f[9]?esc(f[9])+' · ':''}${f[4]} ${u===2?'ml':'g'} ≈ ${Math.round(f[5])} kcal</small>`:''}
 <section><select id="slot">${choices(names(),r.meal??meal)}</select>
 ${field(t('How much?','कितना?'),'qty',r.q??(u<4?1:100))}
 <div class="row">${btn("−","stepQty(-1)")}${btn("+","stepQty(1)")}</div><select id="unit"><option value="${u}">${units()[u]}</option>${solid?`<option value="${u===2?5:4}">${units()[u===2?5:4]}</option>`:''}</select>
 <div id="guide"></div><div id="sizes"><label>${t('Size','आकार')}<select id="size">${choices(t(['◦ Small','○ Regular','◯ Large'],['◦ छोटा','○ सामान्य','◯ बड़ा']),[.7,1,1.4].indexOf(r.size??1))}</select></label></div>
 <small>${(i<foods.length||i>=foods.length+db.custom.length)?t('Approximate · regular serving','अनुमान · सामान्य मात्रा')+' '+f[4]+(u===2?' ml':' g'):t('Your saved values','आपकी दी हुई जानकारी')}</small>
 <details><summary>${t('Optional adjustments','चाहें तो बदलाव करें')}</summary>
 ${oil?`<label>${t('Oil per cheela','प्रति चीला तेल')}<select id=oil>${choices(t(['None','Light','Regular','Extra'],['बिना तेल','कम','सामान्य','अधिक']),r.o??2)}</select></label>`:''}
 ${field(t('Extra ghee or oil (tsp, total)','अतिरिक्त घी या तेल (कुल चम्मच)'),'fat',r.fat||0)}
 ${field(t('Extra sugar (tsp, total)','अतिरिक्त चीनी (कुल चम्मच)'),'sugar',r.sugar||0)}
 </details></section><h2 id=preview></h2>${btn(t('Save meal','सेव करें'),'','primary')}${j>=0?btn(t('Remove','हटाएँ'),'removeItem('+j+')'):''}`
 window.stepQty=d=>{$('qty').value=Math.max(.5,+$('qty').value+d);calc()};function calc(){
 let q=+$('qty').value,unit=+$('unit').value,size=unit>=4?1:[.7,1,1.4][+$('size').value],o=oil?+$('oil').value:2,fat=+$('fat').value,sugar=+$('sugar').value
 $('sizes').hidden=unit>=4||!solid; $('guide').innerHTML=servingGuide(f,unit,size,q)
 let [k,p]=estimate(f,q,unit,size,[-40,-20,0,40][o],fat*40+sugar*16)
 let valid=q>0&&Number.isFinite(p||0)&&fat>=0&&sugar>=0&&Number.isFinite(k)
 $('preview').textContent=valid?'≈ '+k+' kcal':t('Check quantity','मात्रा जाँचें')
 if(valid)return {i,q,unit,size,o,fat,sugar,k,p,day,meal:+$('slot').value}
 }
 $('unit').onchange=()=>{$('qty').value=+$('unit').value>=4?f[4]:1;calc()}
 main.querySelectorAll('input,select').forEach(el=>el.oninput=calc)
 main.querySelector('.primary').onclick=()=>{let entry=calc();if(entry)commit(entry,j)}
 if(r.unit!=null)$('unit').value=r.unit
 calc();scrollTo(0,0)
}
function removeItem(j){if(confirm(t('Remove this food?','हटाएँ?'))){db.items.splice(j,1);db.done=db.done.filter(x=>x!==day);save();go(0)}}
function report(){
 let dates=Array.from({length:period===0?Number(day.slice(-2)):period},(_,j)=>{let d=new Date(day+'T12:00');d.setDate(d.getDate()-j);return dateKey(d)})
 let list=db.items.filter(r=>dates.includes(r.day)),complete=dates.filter(x=>db.done.includes(x)&&list.some(r=>r.day===x))
 let avg=complete.length?Math.round(stats(list.filter(r=>complete.includes(r.day)))[0]/complete.length):null
 main.innerHTML=`<h1>${t('Reports','रिपोर्ट')}</h1>${reportDates()}${dates.at(-1)} — ${day}<p>${[1,7,30,0].map(n=>btn(n?n+t(' day(s)',' दिन'):t('Month to date','इस महीने'),'period='+n+';report()',period===n?'on':'')).join(' ')}</p>`+summary(list,period===1?dailyGoal(day):0)+reportStats(dates,list,complete)+
 t('Confirmed full days','पुष्ट पूरे दिन')+' '+complete.length+'/'+dates.length+(avg==null?'':` · ${t('Daily average','दैनिक औसत')} ${avg} kcal`)+
 '<p>'+btn(t('Print / PDF','प्रिंट / PDF'),'print()')+btn('CSV','exportReport()')+(navigator.share?btn(t('Share','साझा करें'),'exportReport(true)'):'')+'</p>'+
 dates.map(d=>{let l=list.filter(r=>r.day===d);return l.length?`<section><b>${d} · ${stats(l)[0]} kcal</b><br>${complete.includes(d)?t('✓ Confirmed','✓ पुष्ट'):t('Auto-saved · unconfirmed','अपने आप सेव · पुष्टि बाकी')}<p>${comparePlan(stats(l)[0],dailyGoal(d),complete.includes(d))}</p>${l.map(r=>`<div class=item>${names()[r.meal]} · ${desc(r)} · ${r.k} kcal</div>`).join('')}</section>`:''}).join('')
 const byMeal=names().map((name,i)=>'<div class="row"><span>'+name+'</span><b>'+stats(list.filter(r=>r.meal===i))[0]+' kcal</b></div>').join('')
 main.innerHTML='<h2>'+esc(family.names[family.active]||t('My diary','मेरी डायरी'))+'</h2>'+main.innerHTML+'<section><b>'+t('Meal totals','भोजन का कुल योग')+'</b>'+byMeal+'</section>'+weightHistory(dates)+nutrientsReport(list)+dayChart(dates,list);window.exportReport=(share=false)=>{
 let csv=[['Date','Meal','Food','Quantity','Unit','Portion multiplier','Oil setting (cheela)','Extra fat tsp','Extra sugar tsp','kcal','Protein g',...nutrientLabels(),'Day target kcal','Confirmed full day'],...list.map(r=>[r.day,names()[r.meal],all()[r.i][hi?1:0],r.q,units()[r.unit],r.size,[3,4,5].includes(r.i)?['None','Light','Regular','Extra'][r.o]:'',r.fat,r.sugar,r.k,r.p??'',...nutrients(r).map(x=>x??''),dailyGoal(r.day)||'',complete.includes(r.day)])].map(row=>row.map(x=>'"'+String(x).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 if(share)return shareCsv(new Blob(['\ufeff',csv],{type:'text/csv'}),'MeriThali-'+day+'.csv')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv'}));a.download='MeriThali-'+day+'.csv';a.click()
 }
}
function usual(){
 let prior=new Date(day+'T12:00');prior.setDate(prior.getDate()-1)
 const yesterday=db.items.filter(r=>r.day===dateKey(prior))
 return yesterday.length?'<details><summary>'+t("Repeat yesterday’s meal","कल का खाना दोहराएँ")+'</summary>'+names().map((name,j)=>{
 let set=yesterday.filter(r=>r.meal===j)
 return set.length?btn(name+' · '+stats(set)[0]+' kcal','repeatSet('+j+')','wide'):''
 }).join('')+'</details>':''
}
function repeatSet(j){
 const d=new Date(day+'T12:00');d.setDate(d.getDate()-1)
 const set=db.items.filter(r=>r.meal===j&&r.day===dateKey(d))
 if(confirm(set.map(desc).join('\n')))for(const r of set)commit({...r,day})
}
function voiceSearch(){
 const Rec=window.SpeechRecognition||window.webkitSpeechRecognition
 const msg=$('notice'),fallback=t('Try the microphone on your keyboard or type a name.','कीबोर्ड का माइक इस्तेमाल करें या नाम लिखें।')
 if(!Rec){msg.textContent=fallback;return}
 if(!confirm(t('Your browser may send audio to its speech service. Continue?','ब्राउज़र आवाज़ अपनी सेवा को भेज सकता है। जारी रखें?')))return
 try{
 const rec=new Rec();rec.lang=hi?'hi-IN':'en-IN';rec.onerror=()=>msg.textContent=fallback
 rec.onresult=e=>{if($('query')){$('query').value=e.results[0][0].transcript.replace(/[.।]/g,'');results();quickMeal()}}
 rec.start();msg.textContent=t('Say your meal','अपना भोजन बोलें')
 }catch{msg.textContent=fallback}
}
async function readPhoto(file){
 if(!file)return
 const pic=$('pic'),msg=$('reading')
 $('photoMatch').innerHTML='';delete $('photoMatch').dataset.signature
 const source=URL.createObjectURL(file)
 pic.src=source
 msg.textContent=t('Use the label to enter the values below.','लेबल देखकर नीचे जानकारी भरें।')
 try{
 await pic.decode()
 if(pic!==$('pic')||pic.src!==source)return
 matchPackage(pic)
 if(!window.TextDetector){
 msg.textContent=t('For text recognition, copy text from the photo in Photos or Lens, then paste it below.','फ़ोटो या Lens से लेबल का टेक्स्ट कॉपी करके नीचे डालें।')
 $('labelText').closest('details').open=true
 return
 }
 const text=(await new TextDetector().detect(pic)).map(x=>x.rawValue).join('\n')
 if(pic!==$('pic')||pic.src!==source)return; if(text&&$('labelText')){$('labelText').value=text;$('labelText').closest('details').open=true;fillLabel()} if(text)msg.textContent=t('Verify the text before entering values · ','जानकारी भरने से पहले जाँचें · ')+text
 }catch{}finally{URL.revokeObjectURL(source)}
}
function weightHistory(dates){
 let data=dates.filter(d=>db.weights?.[d])
 return data.length?'<section><b>'+t('Weight','वज़न')+'</b>'+data.map(d=>`<p>${d} · ${db.weights[d]} kg</p>`).join('')+'</section>':''
}
function plan(message=''){
 main.innerHTML=`<h1>${t('My plan','मेरी योजना')}</h1><div role="status" id="saved">${esc(message)}</div><section>
 <label>${t('Goal','लक्ष्य')}<select id="goal">${choices(t(['Track only','Lose weight','Maintain weight','Gain weight'],['केवल रिकॉर्ड','वज़न घटाना','वज़न बनाए रखना','वज़न बढ़ाना']),db.goal||0)}</select></label>
 ${field(t('Daily kcal · leave blank to estimate','कैलोरी · अनुमान के लिए खाली छोड़ें'),'target',db.target||'')}
 <small>${t('Save plan estimates a target when eligible. A manually entered target takes priority.','योजना सेव करने पर पात्र होने पर लक्ष्य मिलता है। हाथ से भरा लक्ष्य प्राथमिक है।')}</small>
 <label>${t('Health and diet','स्वास्थ्य और खानपान')}
 <select id="risk">${choices(t(['Unsure / skip','Health concern or special diet','None','Food allergy only','Doctor approved general estimate'],['पता नहीं','बीमारी या खास आहार','कोई नहीं','केवल खाने से एलर्जी','डॉक्टर ने सामान्य अनुमान की अनुमति दी']),db.risk||0)}</select></label>
 <small>${t('Pregnant or breastfeeding? Choose Health concern. For a medical condition, use a target from your clinician or select doctor approval only if they confirmed a general estimate suits this goal.','गर्भावस्था या स्तनपान में बीमारी या खास आहार चुनें। बीमारी होने पर डॉक्टर का लक्ष्य भरें। इस लक्ष्य के लिए डॉक्टर ने सामान्य अनुमान की अनुमति दी हो तभी अंतिम विकल्प चुनें।')}</small>
 <label>${t('Food preferences','भोजन पसंद')}<select id="diet">${choices(t(['Vegetarian','Include eggs and chicken','Vegan'],['शाकाहारी','अंडे और चिकन सहित','वीगन']),db.diet||0)}</select></label>
 ${field(t('Weight in kg','वज़न किलो में')+' · '+day,'weight',planWeight())}
 ${calculator()}${btn(t('Save plan','सेव करें'),'setTarget()','primary')}</section>
 ${suggestions()}${transferPanel()}
 <section><b>${t('Daily reminder','रोज़ याद दिलाएँ')}</b>
 ${notifyHelp()}<select id="remMeal">${choices(names(),0)}</select><input type=time id="at" value="08:30">
 ${btn(t('Download calendar reminder','कैलेंडर रिमाइंडर डाउनलोड करें'),'calendarReminder()','wide')}
 ${btn(t('All 4 reminders · 8:30, 13:30, 17:00, 20:30','चारों रिमाइंडर · 8:30, 13:30, 17:00, 20:30'),'calendarReminder(true)','wide')}
 <small>${t('Import the file into your calendar and enable alerts.','फ़ाइल कैलेंडर में जोड़ें और अलर्ट चालू करें।')}</small></section>
 <small>${t('Estimates only. This browser stores your diary locally. Clearing site data deletes it. Export regularly.','सिर्फ अनुमान। डेटा इसी ब्राउज़र में है। डेटा साफ करने से रिकॉर्ड हट जाएगा। रिपोर्ट डाउनलोड करते रहें।')}</small>`
 $('weight').oninput=()=>{$('weight').dataset.edited='1'}
 $('goal').onchange=()=>{if(+$('goal').value>0)$('age').closest('details').open=true}

}
function suggestions(){
 
 let text=db.target?`<p>${t('Daily target','दैनिक लक्ष्य')} · ${db.target} kcal</p>`:''
 if(db.risk!==2)return text+'<section>'+t('Food suggestions are off. Ask your clinician about suitable meals.','भोजन सुझाव बंद हैं। अपने डॉक्टर से सलाह लें।')+'</section>'
 const menu=db.diet===1?[[25,33],[21,2],[27],[0,1,18]]:db.diet===2?[[11],[2,16],[27],[0,1,18]]:[[3,26],[0,1,18],[7,28],[24,7]]
 return text+'<section><details><summary>'+t('Meal ideas · check ingredients','भोजन के विकल्प · सामग्री जाँचें')+'</summary>'+menu.map((set,j)=>{
 let other=[[12],[2,17],[28],[13,15]][j]
 let list=[set,other].map(ids=>ids.map(i=>nameOf(foods[i])).join(' + ')+' ≈ '+ids.reduce((k,i)=>k+foods[i][5],0)+' kcal')
 return '<p><b>'+names()[j]+'</b><br>'+list.join(t('<br>or ','<br>या '))+'</p>'
 }).join('')+'<small>'+t('One regular serving each. Ideas only, not a prescribed daily intake.','हर चीज़ की एक सामान्य सर्विंग। ये केवल विकल्प हैं।')+'</small></details></section>'
}
function setTarget(forceEstimate=false){
 if(!$('target').checkValidity()||!$('weight').checkValidity())return alert(t('Check your goal and weight','लक्ष्य और वज़न जाँचें'))
 const a=measures(), proposed=energyPlan(a),entered=+$('target').value
 const manual=!!entered&&(!db.autoTarget||entered!==db.target)&&!forceEstimate
 db.measure={age:a.age,height:a.height,sex:a.sex,activity:a.activity}
 db.originalTarget??=db.target||0
 for(const key of ['goal','diet','risk'])db[key]=+$(key).value
 db.autoTarget=!!(!manual&&proposed)
 db.target=manual?entered:proposed?.target||0
 ;(db.targetHistory??={})[dateKey(new Date())]=db.target
 if(a.weight>0&&(a.weight!==planWeight()||$('weight').dataset?.edited))(db.weights??={})[day]=a.weight
 save()
 const msg=t('Plan saved. ','योजना सेव हुई। ')+(db.target?(manual?t('Manual target','अपना लक्ष्य'):t('Estimated target','अनुमानित लक्ष्य'))+' · '+db.target+' kcal':db.goal?estimateIssue(a):t('Tracking only.','केवल रिकॉर्ड।'))
 plan(msg);scrollTo(0,0)
}
function calendarReminder(bundle=false){
 if(!$('at').value)return alert(t('Choose a reminder time','समय चुनें'))
 const dt=dateKey(new Date()).replaceAll('-','')+'T'+$('at').value.replace(':','')+'00'
 const label='MeriThali - '+t('Log ','दर्ज करें ')+names()[+$('remMeal').value]
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 let body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MeriThali//Meals//EN','BEGIN:VEVENT','UID:meal-'+$('remMeal').value+'-'+$('at').value.replace(':','')+'@merithali','DTSTAMP:'+stamp,'DTSTART:'+dt,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:'+label,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+label,'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 if(bundle){
 const event=body.slice(body.indexOf('BEGIN:VEVENT'),body.indexOf('END:VCALENDAR'))
 body=body.slice(0,body.indexOf('BEGIN:VEVENT'))+names().map((name,i)=>{
 const time=['0830','1330','1700','2030'][i]
 return event.replace(/UID:.*?\r/,'UID:daily-'+i+'@merithali\r').replace(dt,dt.slice(0,9)+time+'00').replaceAll(label,'MeriThali - '+t('Log ','दर्ज करें ')+name)
 }).join('')+'END:VCALENDAR\r\n'
 }
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));a.download='MeriThali.ics';a.click()
}
go()
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{if($('connection'))$('connection').textContent=t('Offline setup failed. Reopen online.','ऑफ़लाइन सेटअप विफल। ऑनलाइन खोलें।')})

