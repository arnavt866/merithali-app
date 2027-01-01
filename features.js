// Deliberately conservative eligibility for generic planning. Individual targets stay editable.
function energyPlan({age,height,weight,sex,activity,goal,risk}){
 if(![2,3,4].includes(risk)||!Number.isInteger(age)||age<19||age>65||!(height>=130&&height<=220&&weight>=40&&weight<=220)||![1,2].includes(sex)||![1,2,3].includes(activity)||![1,2,3].includes(goal))return null
 const bmi=weight/(height/100)**2
 if(bmi<18.5||bmi>=35||(goal===1&&bmi<25)||(goal===3&&bmi>=25))return null
 const rest=10*weight+6.25*height-5*age+(sex===1?5:-161)
 const maintain=rest*[0,1.4,1.6,1.8][activity]
 const target=Math.round((maintain+[0,-250,0,300][goal])/50)*50
 if(target<Math.max(rest,sex===1?1600:1400)||target>4000)return null
 return {target,maintain:Math.round(maintain)}
}
function calculator(){
 const a=db.measure||{}
 return `<details><summary>${t('Estimate a daily target','दैनिक लक्ष्य का अनुमान')}</summary>
 <p>${t('Optional for healthy adults 19–65. Select a goal and answer the health question above. Use your current weight.','19–65 वर्ष के स्वस्थ वयस्कों के लिए। ऊपर लक्ष्य, स्वास्थ्य की जानकारी और मौजूदा वज़न भरें।')}</p>
 ${field(t('Age','आयु'),'age',a.age||'')}
 ${field(t('Height in cm','लंबाई (सेमी)'),'height',a.height||'')}
 <details><summary>${t('Use feet and inches','फ़ीट और इंच में भरें')}</summary>
 <div oninput="inchesToCm()">${field(t('Feet','फ़ीट'),'ft')}${field(t('Inches','इंच'),'inch')}</div></details>
 <label>${t('Sex for calculation','गणना के लिए लिंग')}<select id="sex">${choices(t(['Select','Male','Female'],['चुनें','पुरुष','महिला']),a.sex||0)}</select></label>
 <label>${t('Usual activity','दैनिक गतिविधि')}<select id="activity">${choices(t(['Select','Mostly sitting','Light exercise','Regular exercise'],['चुनें','अधिकतर बैठे','हल्का व्यायाम','नियमित व्यायाम']),a.activity||0)}</select></label>
 ${btn(t('Calculate estimate','अनुमान देखें'),'calculateGoal()','wide')}
 <div id="calculated"></div>
 <small>${t('Mifflin–St Jeor × estimated activity. Approximate starting point only. Discuss weight changes with a clinician.','मिफ्लिन सूत्र और गतिविधि पर आधारित अनुमान। वज़न बदलने के लिए डॉक्टर से सलाह लें।')}</small>
 </details>`
}
function measures(){
 return Object.fromEntries(['age','height','weight','sex','activity','goal','risk'].map(id=>[id,+$(id).value]))
}
function calculateGoal(apply=false){
 let a=measures(),plan=energyPlan(a)
 if(!plan){$('calculated').textContent=estimateIssue(a);return}
 $('calculated').innerHTML=`<p>${t('Estimated maintenance','वज़न बनाए रखने के लिए')} ≈ ${plan.maintain} kcal</p>${btn(t('Use and save','सेव करें')+' '+plan.target+' kcal','calculateGoal(true)','primary')}`
 if(apply){$('target').value=plan.target;db.measure={age:a.age,height:a.height,sex:a.sex,activity:a.activity};setTarget(true)}
}
function transferPanel(){
 return `<section><details><summary>${t('Back up or transfer this diary','डायरी का बैकअप या ट्रांसफ़र')}</summary>
 <p>${t('The file includes personal data and is not encrypted. Keep it private. Import creates a new profile.','फ़ाइल में निजी जानकारी है और कोई पासवर्ड नहीं है। सुरक्षित रखें। आयात से नई प्रोफ़ाइल बनेगी।')}</p>
 ${btn(t('Save backup','बैकअप बनाएँ'),'backup()','wide')}
 <label>${t('Import backup','बैकअप खोलें')}<input type=file accept=".json,application/json" onchange="restoreDiary(this.files[0])"></label></details></section>`
}
function backup(){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,name:family.names[family.active],data:{...db,custom:db.custom.map(f=>f.slice(0,8))}})],{type:'application/json'}))
 a.download='MeriThali-'+dateKey(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function validateDiary(raw){
 const {version,name,data:d}=JSON.parse(raw)
 const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&dateKey(new Date(x+'T12:00'))===x
 const num=x=>Number.isFinite(x)&&x>=0&&x<1e8
 const idx=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
 const check=ok=>{if(!ok)throw Error('Invalid diary')}
 check(version===1&&typeof name==='string'&&Array.isArray(d.items)&&Array.isArray(d.custom)&&Array.isArray(d.done)&&d.done.every(date))
 for(const f of d.custom)check(Array.isArray(f)&&(f[7]==null||Array.isArray(f[7])&&f[7].every(v=>v===null||num(v)))&&f.length>=7&&(f[8]==null||Array.isArray(f[8])&&f[8].length===192&&f[8].every(x=>idx(x,256)))&&f.slice(0,3).every(x=>typeof x==='string')&&idx(f[3],6)&&num(f[4])&&f[4]>0&&num(f[5])&&(f[6]===null||num(f[6])))
 const favourites=d.favourites??[]
 check(Array.isArray(favourites)&&favourites.every(f=>typeof f.name==='string'&&Array.isArray(f.items)&&f.items.length))
 for(const r of [...d.items,...favourites.flatMap(f=>f.items)])check(date(r.day)&&idx(r.meal,4)&&idx(r.i,foods.length+d.custom.length+additions.length)&&idx(r.unit,6)&&num(r.q)&&r.q>0&&num(r.k)&&(num(r.p)||r.p===null)&&num(r.size)&&num(r.fat)&&num(r.sugar)&&idx(r.o,4))
 for(const [day,w] of Object.entries(d.weights||{}))check(date(day)&&num(w))
 for(const key of ['target','goal','risk','diet'])check(d[key]==null||num(d[key]))
 check(d.hi==null||typeof d.hi==='boolean')
 for(const [dt,value] of Object.entries(d.targetHistory||{}))check(date(dt)&&num(value))
 const measure={}
 for(const key of ['height','age','sex','activity'])if(num(d.measure?.[key]))measure[key]=d.measure[key]
 return {name:name.slice(0,35),data:{measure,originalTarget:num(d.originalTarget)?d.originalTarget:d.target||0,targetHistory:d.targetHistory||{},autoTarget:d.autoTarget===true,favourites,items:d.items,custom:d.custom,done:d.done,weights:d.weights||{},target:d.target||0,goal:d.goal||0,risk:d.risk||0,diet:d.diet||0,hi:!!d.hi}}
}
async function restoreDiary(file){
 if(!file)return
 try{
 if(file.size>4000000)throw Error('large')
 const {name,data}=validateDiary(await file.text())
 const n=(name||t('Diary','डायरी'))+' ('+(family.names.length+1)+')'
 if(!confirm(t('Import as ','आयात करें ')+n+'?'))return
 const idx=family.names.length
 localStorage[appPrefix+'thaliDiary'+idx]=JSON.stringify(data)
 family.names.push(n);switchDiary(idx)
 }catch{alert(t('Could not import. Check the file and free space.','फ़ाइल और खाली जगह जाँचें।'))}
}
if(typeof module!=='undefined')module.exports={energyPlan,validateDiary}

// New built-ins follow user foods. Their IDs are stable across changes to a profile's custom list.
const additions=`Ragi dosa|रागी डोसा|nachni|0|100|165|4
Masala dosa|मसाला डोसा|masala dosai|0|180|320|7
Uttapam|उत्तपम|uthappam|0|125|200|5
Medu vada|मेदु वड़ा|vadai|0|50|145|4
Pongal|पोंगल|ven pongal|1|160|220|6
Lemon rice|नींबू चावल|nimbu chawal|1|150|235|4
Curd rice|दही चावल|thayir sadam|1|160|210|6
Rasam|रसम|rasam|1|150|55|2
Coconut chutney|नारियल चटनी|nariyal chutney|1|30|85|1
Thepla|थेपला|methi|0|45|125|3
Dhokla|ढोकला|khaman|0|40|75|3
Pav bhaji|पाव भाजी|pao bhaji|3|300|455|12
Vada pav|वड़ा पाव|vada pao|0|130|315|7
Puri|पूरी|poori|0|30|105|2
Bhatura|भटूरा|bhature|0|90|295|7
Naan|नान|naan|0|90|270|8
Dal makhani|दाल मखनी|dal makhni|1|150|240|8
Palak paneer|पालक पनीर|saag|1|150|230|11
Paneer bhurji|पनीर भुर्जी|bhurjee|1|120|260|15
Egg bhurji|अंडा भुर्जी|anda bhurji|1|110|195|12
Omelette|ऑमलेट|omelet egg|0|110|190|12
Fish curry|मछली करी|machli|1|150|205|18
Butter chicken|बटर चिकन|murgh makhani|1|150|310|20
Chicken tikka|चिकन टिक्का|tandoori|0|35|65|8
Soy chunks cooked|सोया बड़ी|soya|1|100|120|16
Sprouts|अंकुरित मूंग|ankurit mung|1|100|70|5
Roasted chana|भुना चना|bhuna chana|1|30|115|6
Peanuts|मूंगफली|moongfali|1|30|170|7
Almond|बादाम|badam almonds|0|1.2|7|0.25
Makhana|मखाना|fox nuts|1|20|75|2
Orange|संतरा|santra|0|130|62|1
Mango|आम|aam|0|150|90|1
Papaya|पपीता|papita|1|150|65|1
Watermelon|तरबूज|tarbuj|1|150|45|1
Buttermilk|छाछ|chaas mattha|2|200|65|4
Sweet lassi|मीठी लस्सी|lassi|2|200|220|7
Coconut water|नारियल पानी|nariyal pani|2|200|38|1
Juice|जूस|fruit juice|2|200|95|1
Cola|कोला|cold drink soda|2|250|105|0
Kheer|खीर|payasam|1|120|190|5
Jalebi|जलेबी|jalebi|0|30|115|1
Laddu|लड्डू|ladoo|0|40|180|3
Ice cream|आइसक्रीम|scoop|0|70|145|2
Pani puri|पानी पूरी|golgappa puchka|0|25|35|1
Veg momo|मोमो|steamed momos|0|30|45|2
Noodles|नूडल्स|chowmein|3|240|390|9
Veg sandwich|सैंडविच|sandwich|0|150|260|8
French fries|फ्राइज़|fries|3|100|310|3
Potato chips|चिप्स|crisps|4|100|535|7
Chocolate|चॉकलेट|chocolate|4|100|535|7
Atta|आटा|wheat flour|4|100|340|13
Besan flour|बेसन|gram flour|4|100|387|22
Suji|सूजी|sooji semolina rava|4|100|360|13
Oil|तेल|tel cooking oil|4|100|884|0
Ghee|घी|ghee|4|100|900|0
Sugar|चीनी|chini|4|100|400|0
Onion|प्याज|pyaz|0|100|40|1
Tomato|टमाटर|tamatar|0|100|18|1
Potato|आलू|aloo|0|150|115|3
Cucumber|खीरा|kheera|0|100|15|1
Carrot|गाजर|gajar|0|75|31|0.7`.split('\n').map(row=>row.split('|').map((x,i)=>i<3?x:+x))
function addCustom(food){
 const firstExtra=foods.length+db.custom.length
 for(const r of [...db.items,...(db.favourites||[]).flatMap(f=>f.items)])if(r.i>=firstExtra)r.i++
 db.custom.push(food);save();portion(firstExtra)
}
function recipe(){
 main.innerHTML=`<h1>${t('Home recipe','घर की रेसिपी')}</h1>
 <p>${t('Add everything cooked together. Enter the number of bowls or pieces the whole batch made.','सारी सामग्री डालें। कुल कितनी कटोरी या पीस बने, नीचे भरें।')}</p>
 ${field(t('Recipe name','नाम'),'recipeName','','text')}
 <div id="ingredients"></div>${btn(t('＋ Ingredient','＋ सामग्री'),'ingredient()','wide')}
 ${field(t('Total servings made','कुल कितनी सर्विंग बनीं'),'yieldCount',2)}
 <select id="serving">${choices(units().slice(0,4),1)}</select>
 ${btn(t('Save recipe and log','रेसिपी सेव करें'),'saveRecipe()','primary')}`
 ingredient()
}
function ingredient(){
 const el=document.createElement('section')
 el.innerHTML=`<select aria-label="Ingredient">${all().map((f,i)=>[nameOf(f),i,f]).sort((a,b)=>a[0].localeCompare(b[0])).map(([n,i,f])=>`<option value="${i}">${n} · ${units()[f[3]]}</option>`).join('')}</select>
 <label>${t('Quantity in the unit shown','ऊपर दी इकाई में मात्रा')}<input type=number min="0" step="any" value="1"></label>${btn(t('Remove','हटाएँ'),'this.parentElement.remove()')}`
 $('ingredients').append(el)
}
function saveRecipe(){
 const n=$('recipeName').value.trim(),count=+$('yieldCount').value
 const parts=Array.from($('ingredients').children)
 let k=0,p=0,known=true
 if(!n||!(count>0)||!parts.length)return alert(t('Check name and portions','नाम और मात्रा जाँचें'))
 for(const el of parts){
 const f=all()[+el.querySelector('select').value],q=+el.querySelector('input').value
 if(!(q>0))return alert(t('Check amount','मात्रा जाँचें'))
 const factor=f[3]>=4?q/f[4]:q
 k+=f[5]*factor;p+=(f[6]||0)*factor;if(f[6]==null)known=false
 }
 if(!Number.isFinite((k+p)/count))return
 addCustom([n,n,'',+$('serving').value,1,k/count,known?p/count:null])
}
const nutrientLabels=()=>t(['Carbs (g)','Fat (g)','Fibre (g)','Sugar (g)','Sodium (mg)'],['कार्ब (ग्राम)','वसा (ग्राम)','फाइबर (ग्राम)','चीनी (ग्राम)','सोडियम (मिग्रा)'])
function nutritionFields(){
 return '<details><summary>'+t('More label values (optional)','अन्य पोषक तत्व (वैकल्पिक)')+'</summary>'+nutrientLabels().map((x,i)=>field(x,'extra'+i)).join('')+'</details>'
}
function nutrients(r){
 const f=all()[r.i]
 const mult=r.q*(r.unit>=4?1/f[4]:r.size)
 return nutrientLabels().map((_,i)=>f[7]?.[i]==null?null:Math.round((f[7][i]*mult+(i===1?r.fat*4.5:i===3||i===0?r.sugar*4:0))*100)/100)
}
function nutrientsReport(list){
 const data=list.map(nutrients)
 return '<section><b>'+t('Label nutrients','लेबल के पोषक तत्व')+'</b><p>'+t('1/3 means only one of three entries has this value. Missing values are unknown, not zero.','केवल उपलब्ध जानकारी शामिल है। साथ में प्रविष्टियों की संख्या है।')+'</p>'+nutrientLabels().map((label,i)=>{
 const values=data.map(x=>x[i]).filter(x=>x!=null)
 return `<div class="row"><span>${label}</span><b>${values.length?+values.reduce((a,b)=>a+b,0).toFixed(1):'—'} <small>(${values.length}/${list.length})</small></b></div>`
 }).join('')+'</section>'
}
function parseLabel(text){
 const read=exp=>{const m=text.match(exp);return m?Number(m[1]):null}
 return [read(/(\d+(?:\.\d+)?)\s*kcal\b/i),...['protein','(?:total )?carbohydrates?','(?:total )?fat','(?:dietary )?fib(?:re|er)','(?:total )?sugars?','sodium'].map((label,i)=>read(new RegExp('(?:^|[\\n,;])\\s*'+label+'\\s*[:=-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*'+(i===5?'mg':'g')+'\\b','i')))]
}
function fillLabel(){
 const values=parseLabel($('labelText').value)
 const fields=['energy','protein','extra0','extra1','extra2','extra3','extra4']
 values.forEach((v,i)=>{if(v!=null&&!$(fields[i]).value)$(fields[i]).value=v})
 $('reading').textContent=values.some(x=>x!=null)?t('Review the amounts and serving units before saving.','सेव करने से पहले मात्रा और इकाई जाँचें।'):t('No values found. Enter them below.','जानकारी नहीं मिली। नीचे भरें।')
}
function reviewDay(){
 const list=rows()
 if(!list.length)return ''
 return '<section><b>'+t('Saved automatically','अपने आप सेव हुआ')+'</b><p>'+comparePlan(stats(list)[0],dailyGoal(day),db.done.includes(day))+'</p>'+btn(t('View report','रिपोर्ट देखें'),'period=1;go(2)','wide')+'</section>'
}
function parseMeal(input){
 const words={'ek':1,'one':1,'एक':1,'do':2,'two':2,'दो':2,'teen':3,'three':3,'तीन':3,'char':4,'chaar':4,'four':4,'चार':4,'half':0.5,'aadha':0.5,'आधा':0.5,'आधी':0.5}
 return input.toLowerCase().replace(/[०-९]/g,c=>String('०१२३४५६७८९'.indexOf(c))).split(/[,;+]|\s+(?:and|aur|और)\s+/).map(raw=>{
 const parts=raw.trim().split(/\s+/)
 const amount=words[parts[0]]??Number(parts[0])
 const q=Number.isFinite(amount)?(parts.shift(),amount):1
 const unit=parts[0]||''
 const mass=/^(?:g|gm|grams?|gram|ग्राम|ml|मिली)$/.test(unit)
 if(mass||/^(?:bowls?|katori|कटोरी|कप|cups?|pieces?|पीस)$/.test(unit))parts.shift()
 const name=parts.join(' ').replace(/^(roti|biscuit|idli|dosa|paratha)s$/,'$1').replace(/\b(chilla|cheela|chila|chela)s?$/,'cheela').replace(/\bsooji\b/,'suji').replace(/^chapati$|^phulka$/,'roti').replace(/^daal$/,'dal').replace(/^chawal$/,'rice')
 const options=all().map((f,i)=>({i,f})).filter(({f})=>name&&f.slice(0,3).some(s=>s.toLowerCase()===name))
 if(options.length!==1||!(q>0&&q<=5000))return {raw}
 const {f,i}=options[0]
 let u=f[3]
 if(/^(?:bowls?|katori|कटोरी)$/.test(unit)&&u!==1||/^(?:कप|cups?)$/.test(unit)&&u!==2||/^(?:pieces?|पीस)$/.test(unit)&&u!==0)return {raw}
 if(mass){
 const liquid=unit==='ml'||unit==='मिली'
 if(liquid!==(u===2||u===5)||f[4]===1)return {raw}
 u=liquid?5:4
 }else if(u>=4||q>30)return {raw}
 const [k,p]=estimate(f,q,u,1,0,0)
 return {i,q,unit:u,size:1,o:2,fat:0,sugar:0,k,p,day,meal}
 })
}
function quickMeal(){
 const items=parseMeal($('query').value)
 const good=items.every(r=>r.i!=null)
 if(good)$('results').innerHTML=''
 $('notice').innerHTML=items.map(r=>r.i==null?'<p>'+t('Check name or quantity','नाम या मात्रा जाँचें')+' · '+esc(r.raw)+'</p>':'<p>'+desc(r)+' ≈ '+r.k+' kcal</p>').join('')+(good?btn(t('Save all','सब सेव करें')+' · '+stats(items)[0]+' kcal','saveQuick()','primary'):'')
}
function saveQuick(){
 const items=parseMeal($('query').value)
 if(items.some(r=>r.i==null))return
 db.items.push(...items);db.done=db.done.filter(x=>x!==day);save();go(0)
}
function mealHint(){
 return `<small>${t('Try “2 roti, 1 katori dal, 1 chai”','“दो रोटी और एक कटोरी दाल” आज़माएँ')}</small>${btn(t('Review full meal','पूरा भोजन देखें'),'quickMeal()','wide')}`
}
function dayChart(dates,list){
 if(dates.length===1)return ''
 const max=Math.max(1,...dates.map(d=>stats(list.filter(x=>x.day===d))[0]))
 return '<section><b>'+t('Logged calories by day','दिन के अनुसार कैलोरी')+'</b>'+dates.map(d=>{
 const rs=list.filter(r=>r.day===d)
 if(!rs.length)return ''
 const k=stats(rs)[0]
 return `<div class="row"><small>${d.slice(5)} ${db.done.includes(d)?'✓':'·'}</small><span style="flex:1"><span style="display:block;background:${db.done.includes(d)?'#33836a':'#efa548'};width:${100*k/max}%;height:10px;border-radius:6px"></span></span><small>${k}</small></div>`
 }).join('')+'<small>'+t('✓ complete · partial days in amber','✓ पूरा · अधूरे दिन पीले रंग में')+'</small></section>'
}
function estimateIssue(a){
 const issues=[]
 if(!a.goal)issues.push(t('Track only is selected. Choose Lose, Maintain or Gain for an estimate.','केवल रिकॉर्ड चुना है। अनुमान के लिए वज़न घटाना, बनाए रखना या बढ़ाना चुनें।'))
 if(a.risk===0)issues.push(t('Answer the health question. If unsure, keep tracking without an estimate.','स्वास्थ्य के सवाल का जवाब दें। संदेह हो तो बिना अनुमान के रिकॉर्ड करें।'))
 if(a.risk===1)issues.push(t('A health concern was selected. Ask your clinician for a target. You can still save your details.','स्वास्थ्य संबंधी कारण से अनुमान बंद है। डॉक्टर से लक्ष्य पूछें। जानकारी सेव कर सकते हैं।'))
 if(!a.sex)issues.push(t('Select sex for the equation.','गणना के लिए लिंग चुनें।'))
 if(!a.activity)issues.push(t('Select your activity level.','गतिविधि चुनें।'))
 if(!Number.isInteger(a.age)||a.age<19||a.age>65)issues.push(t('This calculator supports whole ages 19–65 only.','इस अनुमान के लिए आयु 19–65 पूर्ण वर्ष होनी चाहिए।'))
 if(!(a.weight>=40&&a.weight<=220))issues.push(t('Enter weight in kg. Supported range 40–220 kg.','वज़न किलो में भरें। सीमा 40–220 किलो।'))
 if(!(a.height>=130&&a.height<=220))issues.push(t('Enter height in centimetres (130–220), or use feet and inches.','लंबाई सेमी (130–220) या फ़ीट और इंच में भरें।'))
 if(issues.length)return issues.join(' ')
 const bmi=a.weight/(a.height/100)**2
 if(bmi<18.5||bmi>=35)return t('Your calculated BMI is outside this app’s estimate range (18.5 to under 35). Use a clinician’s target.','बीएमआई इस ऐप की अनुमान सीमा (18.5 से 35 से कम) से बाहर है। डॉक्टर से लक्ष्य पूछें।')
 if(a.goal===1&&bmi<25)return t('This app does not set a weight-loss target below BMI 25. You can estimate maintenance or enter a clinician’s target.','बीएमआई 25 से कम होने पर ऐप वज़न घटाने का लक्ष्य नहीं देता। रखरखाव का अनुमान लें या डॉक्टर का लक्ष्य भरें।')
 if(a.goal===3&&bmi>=25)return t('This app does not set a weight-gain target at BMI 25 or above.','बीएमआई 25 या अधिक पर ऐप वज़न बढ़ाने का लक्ष्य नहीं देता।')
 return t('The calculated calories fall outside this app’s safety limits. Use a clinician’s target.','अनुमान ऐप की सीमा से बाहर है। डॉक्टर से लक्ष्य पूछें।')
}
function inchesToCm(){
 const ft=+$('ft').value,inc=+$('inch').value
 $('height').value=Number.isInteger(ft)&&ft>0&&inc>=0&&inc<12?Math.round((ft*12+inc)*254)/100:''
 $('calculated').textContent=''
}
function planWeight(){
 const keys=Object.keys(db.weights||{}).filter(x=>x<=day).sort()
 return db.weights?.[keys.at(-1)]||''
}
function dateMove(delta){
 const d=new Date(day+'T12:00');d.setDate(d.getDate()+delta)
 const date=dateKey(d)
 if(date<=dateKey(new Date())){day=date;go()}
}
function reportDates(){
 return `<div class="row">${btn(t('← Earlier','← पिछला'),'dateMove(-1)')}<input style="width:auto" aria-label="Report date" type="date" value="${day}" max="${dateKey(new Date())}" onchange="if(this.value&&this.value<=this.max){day=this.value;report()}">${day<dateKey(new Date())?btn(t('Later →','अगला →'),'dateMove(1)'):''}</div>`
}
function dailyGoal(d){
 const keys=Object.keys(db.targetHistory||{}).filter(x=>x<=d).sort()
 return keys.length?db.targetHistory[keys.at(-1)]:(db.originalTarget??db.target??0)
}
function comparePlan(k,target,confirmed){
 if(!target)return t('Tracking only · No daily target','केवल रिकॉर्ड · लक्ष्य नहीं है')
 const diff=Math.round(k-target)
 const status=diff===0?t('At target','लक्ष्य पूरा'):Math.abs(diff)+' kcal '+(diff>0?t('above target','लक्ष्य से अधिक'):t('below target','लक्ष्य से कम'))
 if(!confirmed)return status+' · '+t('Based on entries so far','अब तक की जानकारी')
 const note=Math.abs(diff)<=target*.1?t('Close to plan','लक्ष्य के करीब'):diff>0?t('Above plan. Check the weekly trend.','लक्ष्य से अधिक। साप्ताहिक रुझान देखें।'):t('Below plan. Check for missing meals.','लक्ष्य से कम। छूटे भोजन जाँचें।')
 return note+' · '+status
}
function reportStats(dates,list,complete){
 const days=[...new Set(list.map(r=>r.day))]
 if(!days.length)return '<p>'+t('No meals logged. Empty days do not count as zero.','भोजन दर्ज नहीं है। खाली दिन शून्य नहीं माने जाते।')+'</p>'
 const count=days.length,avg=Math.round(stats(list)[0]/count)
 let s=`<section><b>${t('Logged days','दर्ज दिन')} ${count}/${dates.length}</b><p>${t('Average logged','दर्ज औसत')} ${avg} kcal · ${t('Includes partial logs','अधूरी जानकारी सहित')}</p>`
 if(dates.length>1&&complete.length){
 const subset=complete.filter(d=>dailyGoal(d)>0)
 if(subset.length){
 const intake=stats(list.filter(r=>subset.includes(r.day)))[0]/subset.length
 const target=subset.reduce((acc,d)=>acc+dailyGoal(d),0)/subset.length
 s+='<p>'+t('Confirmed days with targets','लक्ष्य वाले पुष्ट दिन')+' ('+subset.length+') · '+comparePlan(intake,target,true)+'</p>'
 }}
 return s+'</section>'
}
function notifyHelp(){
 return `<p>${t('For automatic iPhone alerts, use Apple Reminders. This app cannot send background alerts on its own.','iPhone पर अलर्ट के लिए Reminders इस्तेमाल करें। यह ऐप अपने आप अलर्ट नहीं भेजता।')}</p>
 <details><summary>${t('Set up on iPhone','iPhone पर सेट करें')}</summary><p>${t('Say “Hey Siri, remind me every day at 8:30 AM to log breakfast in MeriThali.” Repeat for each meal.','Siri से कहें “Remind me every day at 8:30 AM to log breakfast in MeriThali.” हर भोजन के लिए दोहराएँ।')}</p>
 <p>${t('Settings → Notifications → Reminders → Allow Notifications.','Settings → Notifications → Reminders → Allow Notifications चुनें।')}</p></details>`
}
if(typeof window.addEventListener==='function'){
 const updateDay=()=>{
 if(day===lastDay&&lastDay!==dateKey(new Date())&&(page===0||page===2))go()
 }
 window.addEventListener('pageshow',updateDay)
 window.addEventListener('focus',updateDay)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDay()})
 setInterval(updateDay,30000)
}

function showGuide(){
 const dlg=document.createElement('dialog')
 dlg.style.cssText='width:min(90vw,420px);max-height:82vh;border:none;border-radius:18px;color:inherit;padding:16px;line-height:1.45'
 const title=t('How to use','ऐप कैसे चलाएँ')
 dlg.setAttribute('aria-label',title)
 const steps=t([
 ['Check the name and date','Open Home. Choose the right person and day before adding food.'],
 ['Add food anytime','Tap + Add food. Choose Breakfast, Lunch, Snacks or Dinner. You can add Snacks as often as you like.'],
 ['Choose how much','Search for cheela, tap the food, choose the quantity and tap Save meal. For several foods try “2 roti, 1 chai”, then Review full meal and Save all.'],
 ['Check your day','Tap Reports, then 1 day(s). Each saved meal counts immediately. Confirm full day is optional. Add forgotten food on the same date.'],
 ['Read your totals','Calories and protein are estimates. Other nutrients depend on label details. Check how many entries have data.'],
 ['Set a goal','In Plan, choose your goal and health setting. Enter your details and tap Save plan, or enter your clinician’s target. Home compares saved meals with your target.'],
 ['Keep a copy','Your diary stays on this device. Back it up in Plan before clearing data or changing phones.']
 ],[
 ['नाम और तारीख देखें','घर पर सही व्यक्ति और तारीख चुनें।'],
 ['कभी भी खाना जोड़ें','खाना जोड़ें दबाएँ। नाश्ता, दोपहर, स्नैक्स या रात चुनें। स्नैक्स कई बार जोड़ सकते हैं।'],
 ['मात्रा चुनें','चीला खोजें, उस पर दबाएँ और मात्रा चुनकर सेव करें। एक साथ कई चीज़ों के लिए “दो रोटी और एक चाय” लिखें, जाँचें और सब सेव करें।'],
 ['दिन का हिसाब देखें','रिपोर्ट में एक दिन चुनें। खाना सेव करते ही जुड़ जाता है। दिन पूरा होने की पुष्टि ज़रूरी नहीं है। भूला हुआ खाना उसी तारीख पर जोड़ें।'],
 ['पोषण समझें','कैलोरी और प्रोटीन अनुमान हैं। बाकी पोषक तत्व लेबल की जानकारी पर निर्भर हैं। देखें कितनी चीज़ों की जानकारी मिली है।'],
 ['लक्ष्य चुनें','योजना में लक्ष्य, स्वास्थ्य और अपनी जानकारी भरकर सेव करें। डॉक्टर का लक्ष्य भी भर सकते हैं। घर पर लक्ष्य से तुलना देखें।'],
 ['कॉपी रखें','डायरी इसी फ़ोन पर है। फ़ोन बदलने या डेटा मिटाने से पहले योजना में बैकअप लें।']
 ])
 dlg.innerHTML='<div style="position:sticky;top:0;background:white">'+btn(t('Close guide','बंद करें'),'this.closest(&quot;dialog&quot;).close()','wide')+'</div><h2>'+title+'</h2>'+steps.map(([a,b],i)=>`<p><b>${i+1}. ${a}</b><br>${b}</p>`).join('')
 document.body.append(dlg)
 dlg.onclose=()=>dlg.remove()
 dlg.showModal()
}
