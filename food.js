const foods=`Roti|रोटी|chapati phulka fulka|0|35|105|3
Dal|दाल|daal arhar lentil|1|150|155|8
Rice|चावल|chawal bhaat|1|150|195|4
Besan cheela|बेसन चीला|chilla chila cheela cheela gram|0|85|150|7
Suji cheela|सूजी चीला|sooji chilla rava chila|0|85|145|4
Moong cheela|मूंग चीला|mung chilla chila|0|85|145|7
Chai|चाय|tea doodh|2|150|80|2
Curd|दही|dahi yoghurt yogurt|1|150|95|5
Greek yogurt|ग्रीक योगर्ट|amul yoghurt dahi generic|1|100|95|8
Paratha|पराठा|parantha|0|70|200|5
Aloo paratha|आलू पराठा|alu parantha|0|120|285|6
Poha|पोहा|pohe|1|150|210|4
Upma|उपमा|rava|1|150|195|5
Dosa|डोसा|dosai|0|100|175|4
Idli|इडली|idly|0|45|60|2
Sambar|सांभर|sambhar|1|150|100|5
Rajma|राजमा|beans|1|150|190|9
Chole|छोले|chana chickpeas|1|150|230|10
Mixed sabzi|मिक्स सब्ज़ी|sabji tarkari veg सब्जी|1|150|135|4
Bhindi|भिंडी|okra|1|150|145|4
Aloo gobi|आलू गोभी|gobhi|1|150|170|4
Paneer curry|पनीर करी|paneer masala|1|150|285|13
Chicken curry|चिकन करी|murgh|1|150|255|21
Biryani|बिरयानी|biriyani|3|300|540|20
Khichdi|खिचड़ी|khichri|1|180|200|7
Boiled egg|उबला अंडा|anda|0|50|78|6
Milk|दूध|doodh|2|200|125|6
Banana|केला|kela|0|100|89|1
Apple|सेब|seb|0|150|78|0.4
Biscuit|बिस्कुट|cookie biscuits|0|8|38|0.6
Samosa|समोसा|singara|0|90|250|5
Pizza slice|पिज़्ज़ा|pizza|0|105|280|11
Veg burger|वेज बर्गर|burger|0|150|360|10
Bread|ब्रेड|slice|0|30|80|3
Coffee|कॉफ़ी|coffee|2|150|90|3
Gulab jamun|गुलाब जामुन|mithai|0|45|150|2
Paneer|पनीर|cottage cheese|4|100|265|18
Oats|ओट्स|dry oats|4|40|152|5
Whey|व्हे|protein powder scoop|0|30|120|24`.split('\n').map(line=>line.split('|').map((x,i)=>i<3?x:+x))
function estimate(f,q,unit,size,oil,extra){
 const factor=q*(unit===4?1/f[4]:unit===5?1/f[4]:size)
 return [Math.round((f[5]+oil)*factor+extra),f[6]==null?null:Math.round(f[6]*factor*10)/10]
}
function stats(rows){
 return rows.reduce((a,r)=>[a[0]+r.k,a[1]+(r.p||0),a[2]+(r.p==null?1:0)],[0,0,0])
}
if(typeof module!=='undefined')module.exports={foods,estimate,stats}
