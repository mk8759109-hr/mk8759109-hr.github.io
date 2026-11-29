(function(){
'use strict';
var VER='37 - 2026-11-29',PKEY='hr.prev.v1',KEY='hr.vault.v1',app=document.getElementById('app');
var S={data:null,pass:null,tab:'home',emp:null,q:'',timer:null,flash:null,share:/[?&]shared=1/.test(location.search),ip:null,persist:null};
var enc=new TextEncoder(),dec=new TextDecoder();
function b64(u){var s='';u=new Uint8Array(u);for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
function ub64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function dk(pass,salt){var m=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:250000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(obj,pass){var salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 var k=await dk(pass,salt),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,enc.encode(JSON.stringify(obj)));
 return JSON.stringify({v:1,s:b64(salt),i:b64(iv),c:b64(ct)})}
async function open(txt,pass){var o=JSON.parse(txt),k=await dk(pass,ub64(o.s));
 var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(o.i)},k,ub64(o.c));return JSON.parse(dec.decode(pt))}
var MEM=null;function lget(){try{return localStorage.getItem(KEY)}catch(x){return MEM}}
function storageOk(){try{localStorage.setItem('hr.t','1');localStorage.removeItem('hr.t');return true}catch(x){return false}}
var DB=null,DM={};
function idb(){return new Promise(function(res){if(DB)return res(DB);try{var q=indexedDB.open('hr-docs',1);q.onupgradeneeded=function(){q.result.createObjectStore('d')};q.onsuccess=function(){DB=q.result;res(DB)};q.onerror=function(){res(null)}}catch(x){res(null)}})}
function dput(id,v){return idb().then(function(db){if(!db){DM[id]=v;S.nostore=true;return}return new Promise(function(res){var t=db.transaction('d','readwrite');t.objectStore('d').put(v,id);t.oncomplete=function(){res()};t.onerror=function(){DM[id]=v;S.nostore=true;res()}})})}
function dget(id){if(DM[id]!=null)return Promise.resolve(DM[id]);return idb().then(function(db){if(!db)return null;return new Promise(function(res){var q=db.transaction('d').objectStore('d').get(id);q.onsuccess=function(){res(q.result||null)};q.onerror=function(){res(null)}})})}
function ddel(id){delete DM[id];return idb().then(function(db){if(!db)return;return new Promise(function(res){var t=db.transaction('d','readwrite');t.objectStore('d').delete(id);t.oncomplete=function(){res()};t.onerror=function(){res()}})})}
function dclear(){DM={};return idb().then(function(db){if(!db)return;return new Promise(function(res){var t=db.transaction('d','readwrite');t.objectStore('d').clear();t.oncomplete=function(){res()};t.onerror=function(){res()}})})}
async function dkey(){if(S.dkey)return S.dkey;if(!S.data.dsalt)S.data.dsalt=b64(crypto.getRandomValues(new Uint8Array(16)));S.dkey=await dk(S.pass,ub64(S.data.dsalt));return S.dkey}
async function encDoc(str){var iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},await dkey(),enc.encode(str));return b64(iv)+'.'+b64(ct)}
async function decDoc(t){var a=t.split('.');return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(a[0])},await dkey(),ub64(a[1])))}
function shrink(file){return new Promise(function(res,rej){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var M=1400,w=im.naturalWidth,h=im.naturalHeight,k=Math.min(1,M/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',0.7))};im.onerror=function(){URL.revokeObjectURL(u);rej(new Error('الصورة مش مقروءة'))};im.src=u})}
function rid(){return b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[^a-z0-9]/gi,'x')}
function ndocs(){return S.data.emps.reduce(function(n,e){return n+(e.docs?e.docs.length:0)},0)}
async function save(){var t=await seal(S.data,S.pass);try{localStorage.setItem(KEY,t)}catch(x){MEM=t;S.nostore=true}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(n){return n==null||n===''?'-':Number(n).toLocaleString('en-US')}
/* dates */
function today(){var d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())}
function iso(ms){return ms==null?'':new Date(ms).toISOString().slice(0,10)}
function dmy(ms){if(ms==null)return '-';var s=iso(ms).split('-');return s[2]+'/'+s[1]+'/'+s[0]}
function ser(v){if(v==null||v==='')return null;if(typeof v==='number')return Math.round((v-25569)*86400000);
 var t=Date.parse(v);return isNaN(t)?null:t}
/* permits: end = start + days; alert from 7 days before */
function permit(start,days){if(start==null)return{st:'none',left:null,end:null};
 var end=start+(days||80)*86400000,left=Math.round((end-today())/86400000);
 return{end:end,left:left,st:left<0?'expired':left<=7?'soon':'ok'}}
function pBadge(p){if(p.st==='none')return'<span class="badge amb">بدون تصريح</span>';
 if(p.st==='expired')return'<span class="badge red">منتهي</span>';
 if(p.st==='soon')return'<span class="badge red">متبقي '+p.left+' يوم</span>';
 return'<span class="badge">متبقي '+p.left+' يوم</span>'}
/* import from workbook */
function norm(s){return String(s==null?'':s).replace(/\s+/g,' ').trim()}
function rowsOf(wb,name){var ws=wb.Sheets[name];if(!ws)return[];var rg=XLSX.utils.decode_range(ws['!ref']||'A1');rg.s.r=0;rg.s.c=0;return XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null,blankrows:true,range:rg})}
function findCol(h,txt,from){for(var i=from||0;i<h.length;i++)if(h[i]!=null&&norm(h[i]).indexOf(txt)===0)return i;return -1}
function importBook(buf){
 var wb=XLSX.read(buf,{type:'array',sheets:['لوحة التحكم','القوة والمغادرون','السلف','الجزاءات','التأمينات','الملخص','المصفوفة','الرواتب','السيارات','غير مدرجين بالكشف','إضافي القوة','بطاقات_الهوية','مسوغات_التعيين','حضور_الأقسام_اليومي']});
 var ctl=rowsOf(wb,'لوحة التحكم'),hr=-1,c0=-1;
 for(var i=0;i<12&&i<ctl.length;i++){var a=findCol(ctl[i],'الكود',9);if(a>=0&&findCol(ctl[i],'الاسم',9)>=0){hr=i;c0=a;break}}
 if(hr<0)throw new Error('ورقة لوحة التحكم مش بالشكل المتوقع');
 var h=ctl[hr],C={code:c0,name:findCol(h,'الاسم',c0),dept:findCol(h,'القسم',c0),job:findCol(h,'الوظيفة',c0),hire:findCol(h,'تاريخ التعيين',c0),
  nid:findCol(h,'الرقم القومي',c0),phone:findCol(h,'رقم التليفون',c0),pst:findCol(h,'تاريخ تجديد التص',c0),pdays:findCol(h,'مدة التصريح',c0),pno:findCol(h,'رقم التصريح',c0),mil:findCol(h,'الخدمة العسكرية',c0),phs:findCol(h,'تصريح الهواتف: تاريخ البداية',c0),phe:findCol(h,'تصريح الهواتف: تاريخ الانتهاء',c0),phx:findCol(h,'حالة تصريح الهواتف',c0),milend:findCol(h,'تاريخ انتهاء الخدمة',c0),polno:findCol(h,'رقم الشرطة',c0),eduorg:findCol(h,'الجهة المانحة',c0),edumaj:findCol(h,'التخصص',c0),edugr:findCol(h,'التقدير',c0),eduyr:findCol(h,'سنة التخرج',c0),milyr:findCol(h,'سنة التجنيد',c0),pgate:findCol(h,'رقم البوابة',c0),xveh:findCol(h,'رقم لوحة السيارة',c0),base:findCol(h,'الراتب الأساسي',c0),birth:findCol(h,'تاريخ الميلاد',c0),bplace:findCol(h,'محل الميلاد',c0),addr:findCol(h,'العنوان',c0),qual:findCol(h,'المؤهل',c0),note:findCol(h,'ملاحظات (الموظف)',c0),madv:findCol(h,'تعديل يدوي للسلفة',c0),bal:findCol(h,'الرصيد السنوي',c0)};
 var emps=[],by={};
 for(var r=hr+1;r<ctl.length;r++){var x=ctl[r],nm=norm(x[C.name]);if(!nm)break;
  var e={code:norm(x[C.code]),name:nm,dept:norm(x[C.dept]),job:norm(x[C.job]),hire:ser(x[C.hire]),nid:norm(x[C.nid]),phone:norm(x[C.phone]),
   pst:ser(x[C.pst]),pdays:Number(x[C.pdays])||80,pno:C.pno>=0?norm(x[C.pno]):'',mil:C.mil>=0?norm(x[C.mil]):'',phs:C.phs>=0?ser(x[C.phs]):null,phe:C.phe>=0?ser(x[C.phe]):null,phx:C.phx>=0?norm(x[C.phx]):'',milend:C.milend>=0?(typeof x[C.milend]==='number'?dmy(ser(x[C.milend])):norm(x[C.milend])):'',polno:C.polno>=0?norm(x[C.polno]):'',eduorg:C.eduorg>=0?norm(x[C.eduorg]):'',edumaj:C.edumaj>=0?norm(x[C.edumaj]):'',edugr:C.edugr>=0?norm(x[C.edugr]):'',eduyr:C.eduyr>=0?norm(x[C.eduyr]):'',milyr:C.milyr>=0?norm(x[C.milyr]):'',pgate:C.pgate>=0?norm(x[C.pgate]):'',xveh:C.xveh>=0?norm(x[C.xveh]):'',birth:C.birth>=0?ser(x[C.birth]):null,bplace:C.bplace>=0?norm(x[C.bplace]):'',addr:C.addr>=0?norm(x[C.addr]):'',qual:C.qual>=0?norm(x[C.qual]):'',note:C.note>=0?norm(x[C.note]):'',madv:C.madv>=0&&typeof x[C.madv]==='number'?x[C.madv]:null,base:Number(x[C.base])||null,sum:null,days:null,pay:null};
  emps.push(e);by[nm]=e}
 var sm=rowsOf(wb,'الملخص'),sh=sm[0]||[],K={name:2,pres:findCol(sh,'أيام حضور'),fri:findCol(sh,'جمعة'),rest:findCol(sh,'راحة'),ann:findCol(sh,'إجازة اعتيادي'),
  abs:findCol(sh,'غياب بدون'),exc:findCol(sh,'غياب بإذن'),ded:findCol(sh,'إجمالي أيام الخص'),bal:findCol(sh,'الرصيد المتبقي')};
 for(i=1;i<sm.length;i++){var s=sm[i],n=norm(s[2]);if(by[n])by[n].sum={pres:s[K.pres],fri:s[K.fri],rest:s[K.rest],ann:s[K.ann],exc:s[K.exc],abs:s[K.abs],ded:s[K.ded],bal:s[K.bal]}}
 var mx=rowsOf(wb,'المصفوفة'),mh=mx[0]||[],dates=[];
 for(i=3;i<mh.length;i++)dates.push(norm(mh[i]).split(' ')[0]);
 for(i=1;i<mx.length;i++){var m=mx[i],n2=norm(m[2]);if(by[n2])by[n2].days=m.slice(3,3+dates.length).map(function(v){return norm(v)})}
 var py=rowsOf(wb,'الرواتب'),ph=py[0]||[],P={name:1,mon:findCol(ph,'الشهر'),base:findCol(ph,'الراتب الأساسي'),abs:findCol(ph,'خصم الغياب'),adv:findCol(ph,'سلفة شهرية'),ins:findCol(ph,'التأمينات'),net:findCol(ph,'الصافي')};
 var P2={ovt:findCol(ph,'إضافي'),late:findCol(ph,'تأخير'),cadv:findCol(ph,'سلفة تراكمية'),gross:findCol(ph,'إجمالي الاستحقاقات'),ded:findCol(ph,'إجمالي الاستقطاعات'),note:findCol(ph,'ملاحظة')},bc={};emps.forEach(function(e){if(/^\d+$/.test(e.code))bc[String(Number(e.code))]=e});
 for(i=1;i<py.length;i++){var q=py[i],n3=norm(q[1]),cq=norm(q[0]),te=(/^\d+$/.test(cq)&&bc[String(Number(cq))])||by[n3];if(te){var pr={mon:norm(q[P.mon]),base:q[P.base],abs:q[P.abs],adv:q[P.adv],ins:q[P.ins],net:q[P.net],ovt:q[P2.ovt],late:q[P2.late],cadv:q[P2.cadv],gross:q[P2.gross],ded:q[P2.ded],note:norm(q[P2.note])};(te.pays=te.pays||[]).push(pr);if(!te.pay||pr.mon>=te.pay.mon)te.pay=pr}}
 var ad=rowsOf(wb,'السلف');for(i=1;i<ad.length;i++){var ar=ad[i],ac=norm(ar[0]);if(!/^\d+$/.test(ac)||!bc[String(Number(ac))])continue;(bc[String(Number(ac))].advs=bc[String(Number(ac))].advs||[]).push({t:norm(ar[2]),d:ser(ar[3]),a:ar[4],k:norm(ar[5]),st:norm(ar[7]),n:norm(ar[8])})}
 var pn=rowsOf(wb,'الجزاءات');for(i=3;i<pn.length;i++){var pr2=pn[i],pc=norm(pr2[1]);if(!/^\d+$/.test(pc)||!bc[String(Number(pc))])continue;(bc[String(Number(pc))].pens=bc[String(Number(pc))].pens||[]).push({d:ser(pr2[3]),n:pr2[4],r:norm(pr2[5])})}
 var ins=rowsOf(wb,'التأمينات');for(i=1;i<ins.length;i++){var ir=ins[i],ic=norm(ir[7]);if(!/^\d+$/.test(ic)||!bc[String(Number(ic))])continue;bc[String(Number(ic))].ins={no:norm(ir[2]),job:norm(ir[5]),st:norm(ir[6])}}
 var cr=rowsOf(wb,'السيارات'),ch=cr[0]||[],Q={plate:findCol(ch,'رقم السيارة'),type:findCol(ch,'النوع'),color:findCol(ch,'اللون'),use:findCol(ch,'الاستخدام'),gate:findCol(ch,'رقم البوابة'),pst:findCol(ch,'تاريخ تجديد'),pdays:findCol(ch,'مدة التصريح'),pno:findCol(ch,'رقم التصريح'),dcode:findCol(ch,'كود السائق'),dname:findCol(ch,'اسم السائق')},cars=[];
 for(i=1;i<cr.length;i++){var cx=cr[i];if(!norm(cx[Q.plate]))continue;cars.push({plate:norm(cx[Q.plate]),type:norm(cx[Q.type]),color:norm(cx[Q.color]),use:norm(cx[Q.use]),gate:norm(cx[Q.gate]),pst:ser(cx[Q.pst]),pdays:Number(cx[Q.pdays])||80,pno:Q.pno>=0?norm(cx[Q.pno]):'',dcode:Q.dcode>=0?norm(cx[Q.dcode]):'',dname:Q.dname>=0?norm(cx[Q.dname]):''})}
 var cd=rowsOf(wb,'بطاقات_الهوية'),ch2=-1,CC={};
 for(i=0;i<Math.min(12,cd.length);i++){var hh=cd[i].map(function(v){return norm(v)});var a1=-1;hh.forEach(function(t,j){if(t.indexOf('الرقم القومي')===0)a1=j});if(a1>=0&&findCol(cd[i],'الاسم كما')>=0){ch2=i;CC={bn:findCol(cd[i],'الاسم في الكشف'),nm:findCol(cd[i],'الاسم كما'),nid:a1,birth:findCol(cd[i],'تاريخ الميلاد'),gen:findCol(cd[i],'النوع'),addr:findCol(cd[i],'العنوان'),job:findCol(cd[i],'الوظيفة'),no:findCol(cd[i],'رقم البطاقة'),iss:findCol(cd[i],'تاريخ الإصدار'),exp:findCol(cd[i],'تاريخ الانتهاء'),note:findCol(cd[i],'ملاحظات')};break}}
 var warn=[],ncard=0;
 if(ch2>=0){for(i=0;i<emps.length;i++){var cx2=cd[ch2+1+i];if(!cx2)continue;var cn=norm(cx2[CC.nm]);if(CC.bn>=0){var bn=norm(cx2[CC.bn]);if(bn&&bn!==emps[i].name)warn.push('صف '+(i+1)+': الاسم في ورقة البطاقات مختلف عن الكشف')}
  if(!cn)continue;var ex=ser(cx2[CC.exp]),nid=norm(cx2[CC.nid]);ncard++;
  emps[i].card={nm:cn,nid:nid,birth:ser(cx2[CC.birth]),gen:norm(cx2[CC.gen]),addr:norm(cx2[CC.addr]),job:norm(cx2[CC.job]),no:norm(cx2[CC.no]),iss:norm(cx2[CC.iss]),exp:ex,note:norm(cx2[CC.note])}}}
 var ck=rowsOf(wb,'مسوغات_التعيين'),kh=-1,k0=-1,docNames=[];
 for(i=0;i<Math.min(12,ck.length);i++){var a2=findCol(ck[i],'صورة البطاقة');if(a2>=0&&findCol(ck[i],'الاسم')>=0){kh=i;k0=a2;break}}
 if(kh>=0){var k1=findCol(ck[kh],'عدد المستلم',k0);if(k1<0)k1=k0+12;for(var q2=k0;q2<k1;q2++)docNames.push(norm(ck[kh][q2]));
  for(i=0;i<emps.length;i++){var kx=ck[kh+1+i]||[];emps[i].ck=docNames.map(function(_,q3){var v=norm(kx[k0+q3]);return q3===0?(emps[i].card?'✓':''):(v.indexOf('✓')===0?v:'')})}}
 var reg=false;try{var lr=rowsOf(wb,'القوة والمغادرون'),st=-1;for(var q=0;q<lr.length;q++){if(norm(lr[q][0]).indexOf('سجل تركوا العمل')>=0){st=q;break}}
  if(st>=0){reg=true;var tdy=today(),byc={};emps.forEach(function(e){if(/^\d+$/.test(e.code))byc[String(Number(e.code))]=e});
   for(var q2=st+2;q2<lr.length;q2++){var cd=norm(lr[q2][0]);if(!cd||!/^\d+$/.test(cd))break;var em=byc[String(Number(cd))],dt=ser(lr[q2][2]);if(!em||dt==null||dt>tdy)continue;em.inactive=true;em.inactiveAt=dt;em.reason=/استقال/.test(norm(lr[q2][3]))?'res':'term'}}}catch(x){reg=false}
 var ext=[];try{var xr=rowsOf(wb,'إضافي القوة');if(!xr.length)xr=rowsOf(wb,'غير مدرجين بالكشف');var xh=-1;for(i=0;i<6&&i<xr.length;i++){if(findCol(xr[i],'الاسم')>=0&&findCol(xr[i],'الرقم القومي')>=0){xh=i;break}}
 if(xh>=0){var XH=xr[xh],XC={name:findCol(XH,'الاسم'),nid:findCol(XH,'الرقم القومي'),birth:findCol(XH,'تاريخ الميلاد'),bplace:findCol(XH,'محل الميلاد'),addr:findCol(XH,'العنوان'),qual:findCol(XH,'المؤهل'),job:findCol(XH,'الوظيفة'),phone:findCol(XH,'التليفون'),freq:findCol(XH,'جهة التردد'),gate:findCol(XH,'رقم البوابة'),note:findCol(XH,'ملاحظات'),pst:findCol(XH,'تاريخ تجديد'),pdays:findCol(XH,'مدة التصريح')};
  for(i=xh+1;i<xr.length;i++){var xx=xr[i],g=function(k){return XC[k]>=0&&xx[XC[k]]!=null?norm(xx[XC[k]]):''};if(!g('name'))continue;ext.push({name:g('name'),nid:g('nid'),birth:XC.birth>=0?ser(xx[XC.birth]):null,bplace:g('bplace'),addr:g('addr'),qual:g('qual'),job:g('job'),phone:g('phone'),freq:g('freq'),gate:g('gate'),note:g('note'),pst:XC.pst>=0?ser(xx[XC.pst]):null,pdays:XC.pdays>=0?(Number(xx[XC.pdays])||80):80})}}}catch(xe){}
 var xdays={};try{var dr=rowsOf(wb,'حضور_الأقسام_اليومي');if(dr.length){var H0=dr[0],cD=findCol(H0,'التاريخ'),cP=findCol(H0,'القسم'),cN=findCol(H0,'الاسم (كما'),cS=findCol(H0,'الحالة'),cC=findCol(H0,'الكود'),ecm={};emps.forEach(function(e){if(/^\d+$/.test(e.code))ecm[String(Number(e.code))]=e});for(i=1;i<dr.length;i++){var rr=dr[i],dms=ser(rr[cD]);if(dms==null||cS<0)continue;var sk=stKey(n1(norm(rr[cS])))||(norm(rr[cS])?'oth':'');if(!sk)continue;var cdv=cC>=0?norm(rr[cC]):'',em3=/^\d+$/.test(cdv)?ecm[String(Number(cdv))]:null,dk3=iso(dms);(xdays[dk3]=xdays[dk3]||[]).push({n:norm(rr[cN]),d:norm(rr[cP]),s:sk,k:em3?ekey(em3):null,src:'x'})}}}catch(xe){}
 return{v:1,at:Date.now(),dates:dates,emps:emps,cars:cars,ext:ext,xdays:xdays,docNames:docNames,hasCards:ch2>=0,warn:warn,reg:reg}}
/* demo data (invented) */
function demo(){
 var N=['أحمد سامي','محمود حسن','سارة علي','خالد يوسف','منى إبراهيم','ياسر فاروق','هدى مصطفى','عمر طارق','نادية كمال','كريم رضا','إيمان سعيد','طه عادل'],
 D=['الإداري','الغلايات','الكي','الغسيل'],J=['مشرف','فني','عامل','محاسب'],t=today(),dates=[],emps=[],i,d;
 for(d=0;d<30;d++){var dt=new Date(t-(29-d)*86400000);dates.push(('0'+dt.getUTCDate()).slice(-2)+'/'+('0'+(dt.getUTCMonth()+1)).slice(-2))}
 for(i=0;i<N.length;i++){var days=dates.map(function(_,k){return k%7===5?'راحة':(i*7+k*3)%23===0?'غياب':(i+k)%19===0?'اعتيادي':'حضور'});
  var ab=days.filter(function(x){return x==='غياب'}).length,bs=6000+i*400;
  emps.push({code:String(1000+i),name:N[i],dept:D[i%4],job:J[i%4],hire:t-(300+i*90)*86400000,nid:'',phone:'',pst:t-(i===2?78:i===5?85:i*5)*86400000,pdays:80,base:bs,
   sum:{pres:days.filter(function(x){return x==='حضور'}).length,rest:days.filter(function(x){return x==='راحة'}).length,ann:days.filter(function(x){return x==='اعتيادي'}).length,abs:ab,ded:ab,bal:21},days:days,
   pay:{mon:'demo',base:bs,abs:Math.round(bs/30*ab),adv:i%3?0:500,ins:300,net:bs-Math.round(bs/30*ab)-(i%3?0:500)-300}})}
 var cars=[];for(i=0;i<4;i++)cars.push({plate:'ت ج '+(1200+i*111),type:['سيارة','ميكروباص','ملاكي','نقل'][i],color:['أبيض','فضي','أسود','رمادي'][i],use:N[i],gate:String(i%2+1),pst:t-(i===1?79:i*10)*86400000,pdays:80});
 return{v:1,at:Date.now(),dates:dates,emps:emps,cars:cars,demo:true}}

/* daily attendance: parse + match */
var ST={pres:'حضور',abs:'غياب',absx:'غياب بإذن',lv:'إجازة اعتيادي',lvb:'إجازة بدل سهر',lvj:'إجازة جواز',rest:'راحة',restn:'راحة مبيت'};
var STO=['pres','abs','absx','lv','lvb','lvj','rest','restn'];
function n1(t){return String(t).replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,function(c){return String(c.charCodeAt(0)-1632)}).replace(/[۰-۹]/g,function(c){return String(c.charCodeAt(0)-1776)})}
function stripT(t){return String(t).replace(/[\u064B-\u065F\u0670\u0640]/g,'')}
var SRE=/(غياب\s*(?:بدون\s*اذن|ب?\s*اذن)?|اجازه\s*(?:بدل(?:\s*(?:سهر\w*))?|بيات|بايت|مبيت|جواز)?|راحه\s*(?:مبيت|بيات|بايت)?|اعتياد[يى]|ثانو[يى]|بدل\s*سهر\w*|بدل(?!\s*(?:مبيت|بيات|بايت))|حضور)/;
function stKey(x){if(!/غياب/.test(x)&&/(مبيت|بيات|بايت|ميبت)/.test(x))return'restn';if(/راحه/.test(x))return /مبيت|بيات|بايت/.test(x)?'restn':'rest';if(/غياب/.test(x))return /بدون/.test(x)?'abs':(/اذن/.test(x)?'absx':'abs');
 if(/(اعتياد|ثانو)[يى]/.test(x)&&!/بدل|جواز/.test(x))return'lv';if(/بدل/.test(x)&&!/اجازه/.test(x))return'lvb';if(/اجازه/.test(x))return /بدل/.test(x)?'lvb':/جواز/.test(x)?'lvj':'lv';if(/حضور/.test(x))return'pres';return null}
var TITLES={'المسؤول':1,'مسؤول':1,'المسئول':1,'مسئول':1,'مشرف':1,'المشرف':1,'مهندس':1,'رئيس':1,'القسم':1,'استاذ':1,'دكتور':1,'م':1,'د':1};
function cleanName(t){t=t.replace(/\([^)]*\)/g,' ').replace(/[^\u0600-\u06FFa-zA-Z\s\/]/g,' ');
 var segs=t.split('/').map(function(sg){return sg.split(/\s+/).filter(function(w){return w&&!TITLES[n1(w)]}).join(' ')}).filter(Boolean);
 segs.sort(function(a,b){return b.length-a.length});return segs[0]||''}
var NUMRE=/^[\s\.\-\/\)\(:،]*\d+[\s\.\-\/\)\(:،]*/,HDRE=/^[\s\.\-\/\)\(:،]*(?:\d+[\s\.\-\/\)\(:،]*)?(?:حضور\s+)?قسم(?![ا-ي])/;
function stem(w){w=n1(w);return w.replace(/^ال/,'')}
function toks(t){return n1(t).replace(/[^\u0600-\u06FFa-zA-Z\s]/g,' ').split(/\s+/).filter(function(w){return w&&!TITLES[w]}).map(stem).filter(Boolean)}
function knownDepts(){var o={};(S.data?S.data.emps:[]).forEach(function(e){if(e.dept)o[e.dept]=1});return Object.keys(o)}
function canonDept(raw){var rt=toks(raw),best=null,bs=0,kd=knownDepts();kd.forEach(function(k){var kt=toks(k),sc=0;kt.forEach(function(w){if(rt.indexOf(w)>=0)sc++});if(sc>bs){bs=sc;best=k}});
 if(best)return best;var cl=raw.replace(/\([^)]*\)/g,' ').replace(/[^\u0600-\u06FFa-zA-Z\s]/g,' ').split(/\s+/).filter(function(w){return w&&!TITLES[n1(w)]&&!/^(حضور|عدد)$/.test(n1(w))}).slice(0,2).join(' ');return cl||'بدون قسم'}
function parseReport(text){var ds=[],cur=null,skip=[],lines=String(text).split(/\r?\n/);
 function dept(raw){cur={name:canonDept(raw),raw:raw.trim(),rows:[]};ds.push(cur)}
 lines.forEach(function(L){var l0=stripT(L);if(!l0.trim())return;var n=n1(l0);
  if(HDRE.test(n)){var rest=l0.slice(n.search(/قسم/)+3),m=SRE.exec(n1(rest)),dn=rest;
   if(m){var idx=m.index;dn=rest.slice(0,idx)}dept(dn);
   if(m){var after=rest,mg=/(?:مسؤول|المسؤول|مسئول)\s*(?:القسم|قسم)?/.exec(n1(rest));var nm=cleanName(mg?rest.slice(mg.index+mg[0].length,m.index):'');
    if(nm)cur.rows.push({raw:L.trim(),name:nm,st:stKey(m[0]),mgr:true,inc:false})}return}
  if(!NUMRE.test(n))return;
  var m2=SRE.exec(n);if(!m2){skip.push(L.trim());return}
  var nr=n.replace(NUMRE,''),cut=n.length-nr.length,body=l0.slice(cut),bn=n.slice(cut),m3=SRE.exec(bn);
  var nm2=cleanName(body.slice(0,m3.index)+' '+body.slice(m3.index+m3[0].length));
  if(!cur)dept('');cur.rows.push({raw:L.trim(),name:nm2,st:stKey(m3[0]),inc:true})});
 return{depts:ds,skip:skip}}
function matchEmp(name,dept){var emps=S.data.emps,nt=toks(name);if(!nt.length)return{k:null,how:'none'};var pre=[],lo=[],part=[];
 emps.forEach(function(e,i){var et=toks(e.name);if(!et.length)return;
  if(nt.length>=2&&nt.length<=et.length&&nt.every(function(w,x){return et[x]===w}))pre.push(i);
  else if(nt.length>=2&&et.length>=2&&et[0]===nt[0]&&et[et.length-1]===nt[nt.length-1])lo.push(i);
  else if(nt.every(function(w){return et.indexOf(w)>=0}))part.push(i)});
 function pick(l){if(l.length===1)return l[0];var sd=l.filter(function(i){return canonDept(emps[i].dept||'')===dept});if(sd.length===1)return sd[0];var ac=l.filter(function(i){return !emps[i].inactive});if(ac.length===1)return ac[0];return -1}
 if(pre.length){var i1=pick(pre);return i1>=0?{k:i1,how:'ok'}:{k:null,how:'amb',cand:pre}}
 if(lo.length){var i2=pick(lo);return i2>=0?{k:i2,how:'chk'}:{k:null,how:'amb',cand:lo}}
 if(part.length)return{k:null,how:'amb',cand:part};
 return{k:null,how:'none'}}
function ekey(e){return e.code+'|'+e.name}
function dayAgg(day){var A={pres:0,abs:0,absx:0,lv:0,lvb:0,lvj:0,rest:0,restn:0,tot:0},D={},order=[];
 (day.recs||[]).forEach(function(r){if(r.s==='lvy')r.s='restn';A[r.s]++;A.tot++;var d=r.d||'بدون قسم';if(!D[d]){D[d]={pres:0,abs:0,absx:0,lv:0,lvb:0,lvj:0,rest:0,restn:0};order.push(d)}D[d][r.s]++});return{A:A,D:D,order:order}}
function nabs(o){return o.abs+o.absx}function nlv(o){return o.lv+o.lvb+o.lvj}function nrest(o){return o.rest+o.restn}
function dayDmy(k){var a=k.split('-');return a[2]+'/'+a[1]+'/'+a[0]}

/* fingerprint import */
function fpTime(v){if(v==null||v==='')return null;if(typeof v==='number'){return Math.round((v-25569)*86400)*1000}
 var t=String(v).trim(),m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(t);
 if(m){var a=+m[1],b=+m[2],mo=a,d=b;if(a>12){d=a;mo=b}return Date.UTC(+m[3],mo-1,d,+m[4],+m[5],+(m[6]||0))}
 m=/^(\d{4})-(\d{2})-(\d{2})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(t);if(m)return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0));return null}
function fpCode(v){var t=String(v==null?'':v).trim();if(/^\d+(\.0+)?$/.test(t))return String(Number(t));return t}
function parseFp(buf){var wb=XLSX.read(buf,{type:'array',raw:true}),rows=null,hr=-1,cc=-1,ct=-1,cn=-1;
 for(var si=0;si<wb.SheetNames.length&&hr<0;si++){var rs=rowsOf(wb,wb.SheetNames[si]);for(var i=0;i<Math.min(15,rs.length);i++){var h=rs[i].map(function(x){return n1(String(x==null?'':x)).toLowerCase().replace(/[\s\.\-]/g,'')});
  var a=h.indexOf('acno'),b=h.indexOf('time');if(a>=0&&b>=0){hr=i;cc=a;ct=b;cn=h.indexOf('name');rows=rs;break}}}
 if(hr<0)throw new Error('مش لاقي أعمدة AC-No. و Time في الملف');
 var per={},nm={},bad=0,tot=0;
 for(var r2=hr+1;r2<rows.length;r2++){var x=rows[r2],cd=fpCode(x[cc]);if(!cd)continue;var t=fpTime(x[ct]);if(t==null){bad++;continue}tot++;(per[cd]=per[cd]||[]).push(t);if(cn>=0&&x[cn]&&!nm[cd])nm[cd]=String(x[cn]).trim()}
 var codes={},mn=null,mx=null,valid=0;
 Object.keys(per).forEach(function(cd){var l=per[cd].sort(function(a,b){return a-b}),days={},prev=null;
  l.forEach(function(t){if(prev===null||t-prev>120000){var k=iso(t);days[k]=(days[k]||0)+1;valid++}prev=t;if(mn===null||t<mn)mn=t;if(mx===null||t>mx)mx=t});
  codes[cd]={name:nm[cd]||'',days:days}});
 return{codes:codes,from:mn,to:mx,rows:tot,valid:valid,bad:bad}}
function mergeFp(nf){var old=S.data.fp||{codes:{}},lo=iso(nf.from),hi=iso(nf.to),out={codes:{}};
 Object.keys(old.codes).forEach(function(cd){var d={};Object.keys(old.codes[cd].days).forEach(function(k){if(k<lo||k>hi)d[k]=old.codes[cd].days[k]});out.codes[cd]={name:old.codes[cd].name,days:d}});
 Object.keys(nf.codes).forEach(function(cd){var o=out.codes[cd]||(out.codes[cd]={name:'',days:{}});if(nf.codes[cd].name)o.name=nf.codes[cd].name;Object.keys(nf.codes[cd].days).forEach(function(k){o.days[k]=nf.codes[cd].days[k]})});
 var a=null,b=null;Object.keys(out.codes).forEach(function(cd){Object.keys(out.codes[cd].days).forEach(function(k){if(a===null||k<a)a=k;if(b===null||k>b)b=k})});
 out.from=a;out.to=b;out.at=Date.now();return out}
function fpMonths(){var fp=S.data.fp,o={};if(!fp)return[];Object.keys(fp.codes).forEach(function(cd){Object.keys(fp.codes[cd].days).forEach(function(k){o[k.slice(0,7)]=1})});return Object.keys(o).sort()}
var MNA=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function vFp(){var fp=S.data.fp,ms=fpMonths(),h='';
 if(!ms.length)return shell('البصمة','<div class="card"><div class="empty">مفيش بصمة مستوردة</div><div style="padding:8px 14px"><button class="btn" data-a="fpimp">استيراد ملف البصمة</button><input type="file" id="f" hidden></div></div>','x');
 var m=S.fpm&&ms.indexOf(S.fpm)>=0?S.fpm:ms[ms.length-1],y=+m.slice(0,4),mo=+m.slice(5),nd=new Date(Date.UTC(y,mo,0)).getUTCDate(),known={};
 h+='<div class="card"><div style="padding:8px 14px"><select id="fpsel">'+ms.map(function(k){return'<option value="'+k+'"'+(k===m?' selected':'')+'>'+MNA[+k.slice(5)-1]+' '+k.slice(0,4)+'</option>'}).join('')+'</select><p class="note">من '+dayDmy(fp.from)+' إلى '+dayDmy(fp.to)+'. كل خانة = عدد البصمات الصالحة في اليوم (بعد استبعاد المكرر خلال دقيقتين). الجمعة بلون مميز، والأيام بعدد فردي بالأصفر.</p></div></div>';
 var th='<tr><th class="sc">الموظف</th><th>كود</th>',fr=[];for(var d=1;d<=nd;d++){var f5=new Date(Date.UTC(y,mo-1,d)).getUTCDay()===5;fr[d]=f5;th+='<th class="'+(f5?'fr':'')+'">'+d+(f5?'<br>ج':'')+'</th>'}th+='<th>إجمالي</th><th>أيام</th></tr>';
 var tb='';S.data.emps.forEach(function(e){if(e.code&&/^\d+$/.test(e.code))known[String(Number(e.code))]=1;if(e.inactive||!e.code||!/^\d+$/.test(e.code))return;var cd=String(Number(e.code)),dd=(fp.codes[cd]||{days:{}}).days,tot=0,dys=0,tr='<tr><td class="sc">'+esc(e.name)+'</td><td>'+esc(e.code)+'</td>';
  for(var d=1;d<=nd;d++){var k=m+'-'+('0'+d).slice(-2),v=dd[k]||0;tot+=v;if(v)dys++;tr+='<td class="'+(fr[d]?'fr':'')+(v%2?' od':'')+'">'+(v||'')+'</td>'}
  tb+=tr+'<td><b>'+tot+'</b></td><td>'+dys+'</td></tr>'});
 h+='<div class="card"><div class="mx"><table class="mxt">'+th+tb+'</table></div></div>';
 var un=[];Object.keys(fp.codes).forEach(function(cd){if(known[cd])return;var n=0,dy=0;Object.keys(fp.codes[cd].days).forEach(function(k){if(k.slice(0,7)===m){n+=fp.codes[cd].days[k];dy++}});if(n)un.push([cd,fp.codes[cd].name,n,dy])});
 if(un.length)h+='<div class="card"><h2>أكواد مش في الكشف ('+un.length+')</h2>'+un.map(function(u){return'<div class="kv"><span>'+esc(u[0])+(u[1]?' - '+esc(u[1]):'')+'</span><b>'+u[2]+' بصمة / '+u[3]+' يوم</b></div>'}).join('')+'</div>';
 h+='<div style="padding:8px 14px"><button class="btn sec" data-a="fpimp">استيراد ملف بصمة تاني</button><input type="file" id="f" hidden></div>';
 return shell('البصمة',h,'x')}

/* ID cards: images from the workbook zip (on the phone only) */
function u16(b,o){return b[o]|b[o+1]<<8}function u32(b,o){return (b[o]|b[o+1]<<8|b[o+2]<<16|b[o+3]<<24)>>>0}
function zipIdx(b){var e=b.length-22,m={};while(e>=0&&u32(b,e)!==0x06054b50)e--;if(e<0)throw new Error('zip');var n=u16(b,e+10),o=u32(b,e+16),td=new TextDecoder();
 for(var i=0;i<n;i++){if(u32(b,o)!==0x02014b50)break;var nl=u16(b,o+28),el=u16(b,o+30),cl=u16(b,o+32);m[td.decode(b.subarray(o+46,o+46+nl))]={meth:u16(b,o+10),cs:u32(b,o+20),lh:u32(b,o+42)};o+=46+nl+el+cl}return m}
async function zipGet(b,m,name){var x=m[name];if(!x)return null;var o=x.lh,ds=o+30+u16(b,o+26)+u16(b,o+28),raw=b.subarray(ds,ds+x.cs);
 if(x.meth===0)return raw;if(typeof DecompressionStream==='undefined')throw new Error('nods');
 return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}
function b64u8(u){var s='',k=0x8000;for(var i=0;i<u.length;i+=k)s+=String.fromCharCode.apply(null,u.subarray(i,i+k));return btoa(s)}
function relTarget(base,t){if(t.charAt(0)==='/')return t.slice(1);var p=base.split('/');p.pop();t.split('/').forEach(function(x){if(x==='..')p.pop();else if(x!=='.')p.push(x)});return p.join('/')}
function relMap(txt){var o={};(txt.match(/<Relationship\b[^>]*>/g)||[]).forEach(function(t){var id=/\bId="([^"]+)"/.exec(t),tg=/\bTarget="([^"]+)"/.exec(t),ty=/\bType="([^"]+)"/.exec(t);if(id&&tg)o[id[1]]={t:tg[1],ty:ty?ty[1]:''}});return o}
async function cardImages(buf){var b=new Uint8Array(buf),m=zipIdx(b),td=new TextDecoder(),T=async function(n){var u=await zipGet(b,m,n);return u?td.decode(u):''};
 var wbx=await T('xl/workbook.xml'),rid=null;(wbx.match(/<sheet\b[^>]*>/g)||[]).forEach(function(t){var nm=/\bname="([^"]*)"/.exec(t);if(nm&&nm[1]==='صور_البطاقات'){var r2=/\br:id="([^"]+)"/.exec(t);if(r2)rid=r2[1]}});
 if(!rid)return{};var wr=relMap(await T('xl/_rels/workbook.xml.rels'));if(!wr[rid])return{};var sh=relTarget('xl/workbook.xml',wr[rid].t),sp=sh.split('/'),sf=sp.pop();
 var sr=relMap(await T(sp.join('/')+'/_rels/'+sf+'.rels')),dr=null;for(var k in sr)if(/\/drawing$/.test(sr[k].ty))dr=relTarget(sh,sr[k].t);if(!dr)return{};
 var dp=dr.split('/'),df=dp.pop(),dx=await T(dr),drl=relMap(await T(dp.join('/')+'/_rels/'+df+'.rels')),out={};
 var parts=dx.split(/<(?:xdr:)?(?:oneCellAnchor|twoCellAnchor)\b/).slice(1);
 for(var i=0;i<parts.length;i++){var pt=parts[i],c=/<(?:xdr:)?col>(\d+)</.exec(pt),rw=/<(?:xdr:)?row>(\d+)</.exec(pt),em=/r:embed="([^"]+)"/.exec(pt);if(!c||!rw||!em||!drl[em[1]])continue;
  var blk=Math.floor((+rw[1]-2)/17),mn=relTarget(dr,drl[em[1]].t),im=await zipGet(b,m,mn);if(!im)continue;
  var mime=/\.png$/i.test(mn)?'image/png':'image/jpeg';(out[blk]=out[blk]||{})[+c[1]<3?'f':'b']='data:'+mime+';base64,'+b64u8(im)}
 return out}
function cardStatus(e){var c=e.card;if(!c)return null;return{st:c.exp==null?'':(c.exp>=today()?'سارية':'منتهية'),mt:!c.nid?'':(String(c.nid)===String(e.nid||'')?'مطابق':'مختلف عن الكشف')}}
function ckCount(e){var n=0;(e.ck||[]).forEach(function(v){if(v&&v.indexOf('✓')===0)n++});return n}
function imgIds(e){var a=[];if(e.cimg){if(e.cimg.f)a.push(e.cimg.f);if(e.cimg.b)a.push(e.cimg.b)}if(e.photo)a.push(e.photo);(e.pent||[]).forEach(function(x){if(x.img)a.push(x.img)});return a}
function vIds(){var d=S.data,E=d.emps,N=E.length,names=d.docNames||[],f=S.idf||'all',h='';
 if(!d.hasCards&&!E.some(function(e){return e.ck}))return shell('بطاقات الهوية والمسوغات','<div class="card"><div class="empty">الملف المستورد مفيهوش ورقة البطاقات والمسوغات. استورد ملف الإكسل الأحدث.</div></div>','x');
 var reg=E.filter(function(e){return e.card}).length;
 h+='<div class="card"><h2>بطاقات الهوية</h2>'+kv('المسجل بطاقاتهم',reg+' من '+N+' موظف')+kv('الناقص',N-reg)+'</div>';
 h+='<div class="card"><h2>المسوغات: المستلم والناقص</h2>'+names.map(function(nm,q){var c=E.filter(function(e){return e.ck&&e.ck[q]&&e.ck[q].indexOf('✓')===0}).length;return'<div class="kv"><span>'+esc(nm)+'</span><b>'+c+' مستلم / '+(N-c)+' ناقص</b></div>'}).join('')+'</div>';
 h+='<div class="card"><div style="padding:8px 14px"><select id="idsel"><option value="all"'+(f==='all'?' selected':'')+'>كل الموظفين</option><option value="nocard"'+(f==='nocard'?' selected':'')+'>بدون بطاقة مسجلة</option><option value="miss"'+(f==='miss'?' selected':'')+'>ناقص مسوغات</option></select></div>';
 E.forEach(function(e,i){var c=ckCount(e),miss=names.length-c;if(f==='nocard'&&e.card)return;if(f==='miss'&&!miss)return;
  h+='<div class="row" data-emp="'+i+'"><div class="g"><div class="n">'+esc(e.name)+(e.inactive?' (غير نشط)':'')+'</div><div class="s">'+esc(e.code||'بدون كود')+(e.dept?' - '+esc(e.dept):'')+' - مستلم '+c+' من '+names.length+'</div></div>'+(e.card?'<span class="badge">بطاقة ✓</span>':'<span class="badge amb">بدون بطاقة</span>')+'</div>'});
 return shell('بطاقات الهوية والمسوغات',h+'</div>','x')}
function empIdCard(e){var c=e.card,h='<div class="card"><h2>بطاقة الهوية</h2>';
 if(!c)h+='<div class="kv"><span>الحالة</span><span class="badge amb">غير مسجلة</span></div>';
 else{var s=cardStatus(e);h+=kv('الاسم كما في البطاقة',c.nm)+kv('الرقم القومي',c.nid)+kv('تاريخ الميلاد',dmy(c.birth))+kv('النوع - الديانة - الحالة',c.gen)+kv('العنوان في البطاقة',c.addr)+kv('الوظيفة على البطاقة',c.job)+kv('رقم البطاقة المطبوع',c.no)+kv('تاريخ الإصدار',c.iss)+kv('تاريخ الانتهاء',dmy(c.exp))+
  '<div class="kv"><span>حالة البطاقة</span>'+(s.st?'<span class="badge'+(s.st==='سارية'?'':' red')+'">'+s.st+'</span>':'<b>-</b>')+'</div><div class="kv"><span>مطابقة الرقم القومي للكشف</span>'+(s.mt?'<span class="badge'+(s.mt==='مطابق'?'':' red')+'">'+s.mt+'</span>':'<b>-</b>')+'</div>'+(c.note?kv('ملاحظات',c.note):'')}
 if(e.cimg&&(e.cimg.f||e.cimg.b))h+='<div style="padding:8px 14px">'+(e.cimg.f?'<button class="btn" data-a="vdoc" data-id="'+e.cimg.f+'">عرض وش البطاقة</button>':'')+(e.cimg.b?'<button class="btn sec" data-a="vdoc" data-id="'+e.cimg.b+'">عرض ضهر البطاقة</button>':'')+'</div>';
 else if(c)h+='<div class="note" style="margin:8px 14px">صور البطاقة مش موجودة في التطبيق (تتحمل مع استيراد ملف الإكسل).</div>';
 h+='</div>';
 var nm=S.data.docNames||[];if(e.ck&&nm.length){var n=ckCount(e);h+='<div class="card"><h2>مسوغات التعيين: مستلم '+n+' من '+nm.length+'</h2>'+nm.map(function(x,q){var v=e.ck[q]&&e.ck[q].indexOf('✓')===0;return'<div class="kv"><span>'+esc(x)+'</span>'+(v?'<span class="badge"'+(/البطاقة/.test(x)&&e.cimg&&e.cimg.f?' data-a="vdoc" data-id="'+e.cimg.f+'" style="cursor:pointer"':'')+'>'+esc(e.ck[q])+'</span>':'<span class="badge amb">ناقص</span>')+'</div>'}).join('')+'</div>'}
 return h}

/* Google Drive sync (read-only): newest xlsx in the folder */
var GCID='659440002514-i9anar2g198b4gckei119qfb739t03ut.apps.googleusercontent.com',GFOLDER='1-bNOpgGXCOzsZkqHO6aJysAvUJzLSDYW',GSCOPE='https://www.googleapis.com/auth/drive.readonly',GBASE='https://www.googleapis.com/drive/v3/';
function gLoad(){return new Promise(function(res,rej){if(window.google&&google.accounts&&google.accounts.oauth2)return res();var sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.onload=function(){res()};sc.onerror=function(){rej(new Error('تعذر الاتصال بجوجل. اتأكد من الإنترنت'))};document.head.appendChild(sc)})}
function gCached(){try{var o=JSON.parse(sessionStorage.getItem('hr.gt')||'null');if(o&&o.exp>Date.now()+60000)return o.t}catch(x){}return null}
function gToken(auto){var c=gCached();if(c)return Promise.resolve(c);
 return gLoad().then(function(){return new Promise(function(res,rej){var done=false,tm=setTimeout(function(){if(!done){done=true;rej(new Error('auth'))}},auto?9000:120000);
  var tc=google.accounts.oauth2.initTokenClient({client_id:GCID,scope:GSCOPE,callback:function(r){if(done)return;done=true;clearTimeout(tm);if(r&&r.access_token){try{sessionStorage.setItem('hr.gt',JSON.stringify({t:r.access_token,exp:Date.now()+(+r.expires_in||3600)*1000}))}catch(x){}res(r.access_token)}else rej(new Error('auth'))},error_callback:function(){if(done)return;done=true;clearTimeout(tm);rej(new Error('auth'))}});
  tc.requestAccessToken({prompt:auto?'none':''})})})}
async function gApi(path,tok,bin){var r=await fetch(GBASE+path,{headers:{Authorization:'Bearer '+tok}});if(r.status===401){try{sessionStorage.removeItem('hr.gt')}catch(x){}throw new Error('auth')}if(!r.ok){var e=new Error('http'+r.status);e.status=r.status;throw e}return bin?r.arrayBuffer():r.json()}
var GXL='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
async function gNewest(tok){var fid=GFOLDER,base='&supportsAllDrives=true&includeItemsFromAllDrives=true';
 async function lst(f){return (await gApi('files?q='+encodeURIComponent("'"+f+"' in parents and trashed=false")+'&orderBy='+encodeURIComponent('modifiedTime desc')+'&pageSize=50&fields='+encodeURIComponent('files(id,name,modifiedTime,md5Checksum,size,mimeType)')+base,tok)).files||[]}
 var fl;try{fl=await lst(fid)}catch(x){if(x.message==='auth')throw x;fl=null}
 if(fl===null){var fd=(await gApi('files?q='+encodeURIComponent("name='النسخة الحالية' and mimeType='application/vnd.google-apps.folder' and trashed=false")+'&fields='+encodeURIComponent('files(id)')+base,tok)).files||[];if(!fd.length)throw new Error('nofolder');fl=await lst(fd[0].id)}
 var ok=fl.filter(function(f){return f.name.indexOf('~$')!==0&&(/\.xlsx$/i.test(f.name)||f.mimeType===GXL)});ok.sort(function(a,b){return a.modifiedTime<b.modifiedTime?1:a.modifiedTime>b.modifiedTime?-1:0});return ok[0]||null}
async function gSync(auto){if(S.gbusy)return;S.gbusy=true;
 try{if(!GCID){S.gmsg='الربط مع Drive لسه مش مفعّل';return}
  S.gmsg='جاري الاتصال بـ Drive...';if(S.tab==='more')render();
  var tok=await gToken(auto),f=await gNewest(tok);
  if(!f){S.gmsg='مفيش ملف xlsx في المجلد';return}
  var g=S.data.gsync;
  if(g&&g.id===f.id&&g.mt===f.modifiedTime&&g.ver===VER){S.gmsg='البيانات محدّثة (آخر ملف: '+f.name+')';g.chk=Date.now();return}
  S.gmsg='جاري تحميل '+f.name+'...';if(S.tab==='more')render();
  var buf=await gApi('files/'+encodeURIComponent(f.id)+'?alt=media&supportsAllDrives=true',tok,true),nd=await applyImport(buf);
  nd.gsync={id:f.id,mt:f.modifiedTime,name:f.name,at:Date.now(),chk:Date.now(),ver:VER};await save();try{localStorage.setItem('hr.glink','1')}catch(x){}
  S.gmsg='اتحدّثت البيانات من: '+f.name;S.flash='اتحدّثت البيانات من ملف Drive: '+f.name+' ('+nd.emps.length+' موظف). لو في مشكلة: المزيد > رجوع للنسخة قبل آخر استيراد'}
 catch(x){S.gmsg=x.message==='auth'?(auto?'محتاج تسجيل دخول جوجل: اضغط «تحديث من Drive الآن»':'تسجيل الدخول لجوجل ما تمش أو اتلغى'):x.message==='nofolder'?'مش لاقي مجلد «النسخة الحالية» في Drive بتاعك':x.status===403?'جوجل رفضت الصلاحية (403). راجع الموافقة':x.status===404?'المجلد أو الملف مش متاح للحساب ده':'تعذر التحديث من Drive: '+x.message}
 finally{S.gbusy=false;if(S.data)try{await save()}catch(x){}if(S.data&&!S.rev)render()}}
function gCard(){var g=S.data.gsync;return'<div class="card"><h2>التحديث من Google Drive</h2><div style="padding:8px 14px"><p class="note">بيقرا أحدث ملف xlsx في مجلد «النسخة الحالية» (قراءة فقط). بياناتك وباسوردك وصور البطاقات بتفضل زي ما هي.</p>'+(g?'<p class="note">آخر تحديث: '+dmy(g.at)+' - '+esc(g.name)+'</p>':'')+(S.gmsg?'<p class="note">'+esc(S.gmsg)+'</p>':'')+'<button class="btn" data-a="gsync"'+(S.gbusy?' disabled':'')+'>تحديث من Drive الآن</button></div></div>'}
/* views */
function shell(title,body,back,extra){body=(S.flash?'<div class="card"><p class="note" style="margin:10px 14px">'+esc(S.flash)+'</p></div>':'')+body;return'<header class="top">'+(back?'<button data-a="back">‹ رجوع</button>':'')+'<h1>'+esc(title)+'</h1><button data-a="lock">قفل</button></header><main>'+body+(back?'<div class="bb">'+(extra||'')+'<button class="btn sec" data-a="back">‹ رجوع</button></div>':'')+'</main>'+tabs()}
function tabs(){var T=[['home','⌂','الرئيسية'],['emps','☰','الموظفين'],['cars','▣','السيارات'],['att','✓','الحضور'],['more','⋯','المزيد']];
 return'<nav class="tabs">'+T.map(function(t){return'<button data-tab="'+t[0]+'" class="'+(S.tab===t[0]&&!S.emp?'on':'')+'"><i>'+t[1]+'</i>'+t[2]+'</button>'}).join('')+'</nav>'}
function phSt(e){if(e.phe==null)return e.phs!=null?{st:'none',t:'بدون تاريخ انتهاء'}:null;var dd=Math.round((e.phe-today())/86400000);return dd<0?{st:'expired',t:'منتهي',dd:dd}:dd<=7?{st:'soon',t:'قرب الانتهاء',dd:dd}:{st:'ok',t:'ساري',dd:dd}}
function idExp(){var t=today(),L=[];S.data.emps.forEach(function(e,i){if(e.inactive||!e.card||e.card.exp==null)return;var dd=Math.round((e.card.exp-t)/864e5);if(dd<=60)L.push([e,i,dd])});return L.sort(function(a,b){return a[2]-b[2]})}
function idTxt(dd){return dd<0?'منتهية من '+(-dd)+' يوم':dd===0?'تنتهي النهاردة':'باقي '+dd+' يوم'}
function alerts(){var a={e:[],c:[]};S.data.emps.forEach(function(e){if(e.inactive)return;var p=permit(e.pst,e.pdays);if(p.st==='soon'||p.st==='expired')a.e.push([e,p])});
 S.data.cars.forEach(function(c){var p=permit(c.pst,c.pdays);if(p.st==='soon'||p.st==='expired')a.c.push([c,p])});return a}

function opts(sel){return STO.map(function(k){return'<option value="'+k+'"'+(k===sel?' selected':'')+'>'+ST[k]+'</option>'}).join('')}
function vDay(){if(S.rev)return vReview();
 return shell('إدخال حضور يوم','<div class="card"><h2>الصق تقرير الحضور</h2><div style="padding:8px 14px"><p class="note">الصق رسايل الأقسام كلها زي ما وصلتلك. هتتحلل وتتراجع قبل الحفظ.</p><label class="note">تاريخ اليوم</label><input type="date" id="ddate" value="'+esc(S.ddate||iso(today()-86400000))+'"><textarea id="dtx" rows="12" placeholder="الصق هنا">'+esc(S.dtext||'')+'</textarea><div class="err" id="derr"></div><button class="btn" data-a="parse">تحليل ومراجعة</button></div></div>','x')}
function vReview(){var R=S.rev,emps=S.data.emps,tot=0,ok=0,chk=0,bad=0,seen={},dup=0,h='';
 R.depts.forEach(function(d){d.rows.forEach(function(w){if(!w.inc)return;tot++;if(w.k!=null){if(w.how==='chk')chk++;else ok++;if(seen[w.k])dup++;seen[w.k]=1}else bad++})});
 h+='<div class="card"><h2>'+dayDmy(R.date)+'</h2><div class="kv"><span>سطور مختارة</span><b>'+tot+'</b></div><div class="kv"><span>مربوطة تمام</span><b>'+ok+'</b></div><div class="kv"><span>تقريبية (راجعها)</span><b>'+chk+'</b></div><div class="kv"><span>غير مربوطة</span><b>'+bad+'</b></div>'+(dup?'<div class="kv"><span>اسم مكرر</span><b>'+dup+'</b></div>':'')+(R.exists?'<p class="note" style="margin:8px 14px">فيه بيانات محفوظة لليوم ده، الحفظ هيستبدلها.</p>':'')+'</div>';
 R.depts.forEach(function(d,di){h+='<div class="card"><div style="padding:10px 14px"><label class="note">القسم</label><input type="text" data-rv="dn" data-d="'+di+'" value="'+esc(d.name)+'"></div>';
  d.rows.forEach(function(w,ri){var e=w.k!=null?emps[w.k]:null,a=' data-d="'+di+'" data-r="'+ri+'"',lab='';
   if(e){lab='<div class="s">'+(w.how==='chk'?'<span class="badge amb">تقريبي</span> ':'')+esc(e.name)+(e.inactive?' <span class="badge red">مؤرشف</span>':'')+(canonDept(e.dept||'')!==d.name?' <span class="badge amb">قسمه: '+esc(e.dept||'-')+'</span>':'')+'</div>'}
   else{var cs=w.cand||[],o='<option value="">بدون ربط (حفظ بالاسم)</option>';cs.forEach(function(i){o+='<option value="'+i+'">'+esc(emps[i].name)+' - '+esc(emps[i].dept||'')+'</option>'});
    emps.forEach(function(x,i){if(cs.indexOf(i)<0)o+='<option value="'+i+'">'+esc(x.name)+' - '+esc(x.dept||'')+'</option>'});
    lab='<div class="s"><span class="badge red">'+(w.how==='amb'?'أكتر من احتمال':'مش لاقيه')+'</span></div><select data-rv="lk"'+a+'>'+o+'</select>'}
   h+='<div class="rvr"><label class="rvn"><input type="checkbox" data-rv="inc"'+a+(w.inc?' checked':'')+'> <b>'+esc(w.name)+'</b>'+(w.mgr?' <span class="badge">مسؤول القسم</span>':'')+'</label>'+lab+'<select data-rv="st"'+a+'>'+opts(w.st)+'</select></div>'});
  h+='</div>'});
 var miss=emps.filter(function(e,i){return !e.inactive&&!seen[i]});
 if(R.skip.length)h+='<div class="card"><h2>سطور مش مفهومة (اتجاهلت)</h2>'+R.skip.map(function(x){return'<div class="kv"><span>'+esc(x)+'</span></div>'}).join('')+'</div>';
 h+='<div class="card"><h2>موظفين نشطين مش في التقرير ('+miss.length+')</h2><p class="note" style="margin:8px 14px">'+miss.map(function(e){return esc(e.name)}).join('، ')+'</p></div>';
 h+='<button class="btn" data-a="dsave">حفظ اليوم</button><button class="btn sec" data-a="back">إلغاء</button>';
 return shell('مراجعة التقرير',h,'x')}
function cell(o){return'حضور '+o.pres+' - غياب '+nabs(o)+' - إجازة '+nlv(o)+' - راحة '+nrest(o)}
function vDaily(){var d=S.data,days=d.days||{},ks=Object.keys(days).sort().reverse(),h='<div class="card"><h2>ملخص الحضور اليومي</h2>';
 if(!ks.length)return h+'<div class="empty">مفيش أيام متسجلة</div><div style="padding:8px 14px"><button class="btn" data-a="dayadd">إدخال حضور يوم</button></div></div>';
 var want=S.hday&&/^\d{4}-\d{2}-\d{2}$/.test(S.hday)?S.hday:ks[0];
 var inp='<div style="padding:8px 14px"><input type="date" id="dsel" value="'+want+'" style="width:100%;font-size:18px;padding:10px;box-sizing:border-box"><p class="note" style="margin:6px 0 0">اكتب أو اختار التاريخ - الأيام المسجلة من '+dayDmy(ks[ks.length-1])+' لـ '+dayDmy(ks[0])+'</p></div></div>';
 if(!days[want])return h+inp+'<div class="card"><div class="empty">مفيش حضور متسجل ليوم '+dayDmy(want)+'</div></div><div style="padding:0 0 8px"><button class="btn" data-a="dayadd">إدخال حضور يوم</button></div>';
 var sel=want,g=dayAgg(days[sel]),A=g.A;
 h+=inp;
 h+='<div class="tiles"><div class="tile" data-dl="pres" data-dd="'+sel+'" data-dn="حضور"><b>'+A.pres+'</b><span>حضور</span></div><div class="tile'+(nabs(A)?' alert':'')+'" data-dl="abs,absx" data-dd="'+sel+'" data-dn="غياب"><b>'+nabs(A)+'</b><span>غياب</span></div><div class="tile" data-dl="lv,lvb,lvj" data-dd="'+sel+'" data-dn="إجازات"><b>'+nlv(A)+'</b><span>إجازات</span></div><div class="tile" data-dl="rest,restn" data-dd="'+sel+'" data-dn="راحات"><b>'+nrest(A)+'</b><span>راحات</span></div></div>';
 h+='<div class="card"><h2>تفصيل '+dayDmy(sel)+'</h2>'+kvd('غياب بدون إذن','abs',A.abs,sel)+kvd('غياب بإذن','absx',A.absx,sel)+kvd('إجازة اعتيادي','lv',A.lv,sel)+kvd('إجازة بدل سهر','lvb',A.lvb,sel)+kvd('إجازة جواز','lvj',A.lvj,sel)+kvd('راحة','rest',A.rest,sel)+kvd('راحة مبيت','restn',A.restn,sel)+kvd('إجمالي المسجلين','pres,abs,absx,lv,lvb,lvy,lvj,rest,restn',A.tot,sel)+'<div class="kv" data-miss="'+sel+'" style="cursor:pointer"><span><b>لم يُسجَّل لهم موقف</b></span><b>'+missList(sel).length+' ‹</b></div></div>';
 h+='<div class="card"><h2>الأقسام</h2>'+g.order.map(function(k){return'<div class="row"><div class="g"><div class="n">'+esc(k)+'</div><div class="s">'+cell(g.D[k])+'</div></div></div>'}).join('')+'</div>';
 h+='<div class="card"><h2>آخر الأيام</h2>'+ks.slice(0,14).map(function(k){var a=dayAgg(days[k]).A;return'<div class="row" data-day="'+k+'"><div class="g"><div class="n">'+dayDmy(k)+'</div><div class="s">'+cell(a)+'</div></div></div>'}).join('')+'</div>';
 h+='<div style="padding:0 0 8px"><button class="btn" data-a="dayadd">إدخال حضور يوم</button><button class="btn sec" data-a="dayedit">تعديل / إعادة إدخال '+dayDmy(sel)+'</button><button class="btn dng" data-a="daydel">حذف بيانات '+dayDmy(sel)+'</button></div>';return h}
function deptRep(dk){var o={},day=(S.data.days||{})[dk];((day&&day.recs)||[]).forEach(function(r){if(r.d)o[n1(r.d)]=(o[n1(r.d)]||0)+1});return o}
function repTag(R,dept){return R[n1(dept)]>0?'تقرير المشرف: وصل ✓':'تقرير المشرف: لم يصل ✗'}
function missList(dk){var d=S.data,day=(d.days||{})[dk],seen={},mi=(d.dates||[]).indexOf(dk.slice(8,10)+'/'+dk.slice(5,7));((day&&day.recs)||[]).forEach(function(r){if(r.k!=null)seen[r.k]=1});var L=[];d.emps.forEach(function(e,i){if(e.inactive||seen[ekey(e)])return;if(mi>=0&&e.days&&e.days[mi])return;L.push([e,i])});return L}
function missText(dk){var L=missList(dk),g={},o=[];L.forEach(function(x){var k=x[0].dept||'بدون قسم';if(!g[k]){g[k]=[];o.push(k)}g[k].push(x[0])});var RP=deptRep(dk),t='مطلوب موقف يوم '+dayDmy(dk)+' (عدد: '+L.length+')\n';o.sort().forEach(function(k){t+='\n'+k+' - '+repTag(RP,k)+':\n';g[k].forEach(function(e){t+='- '+e.name+(e.code?' ('+e.code+')':'')+'\n'})});return t}
function hrAl(){var d=S.data,act=[],L=[];d.emps.forEach(function(e,i){if(!e.inactive)act.push([e,i])});
 var pk=function(f){return act.filter(function(x){return f(x[0])})},add=function(k,t,l,n){L.push({k:k,t:t,L:l,n:n||''})};
 if(d.hasCards)add('card','بدون بطاقة هوية مسجلة',pk(function(e){return !e.card}));
 if(d.docNames&&d.docNames.length)add('docs','ناقص مسوغات',pk(function(e){return ckCount(e)<d.docNames.length}));
 add('photo','بدون صورة شخصية',pk(function(e){return !e.photo}));
 var A=alerts();add('perm','تصريح موظف قارب أو انتهى',A.e.map(function(x){return[x[0],d.emps.indexOf(x[0]),x[1].st==='expired'?'منتهي':'قارب']}));
 add('idx','بطاقة الهوية تنتهي خلال 60 يوم أو منتهية',idExp().map(function(x){return[x[0],x[1],idTxt(x[2])+' ('+dmy(x[0].card.exp)+')']}));
 add('phone','تصريح الهواتف قرب الانتهاء أو منتهي',pk(function(e){var q=phSt(e);return q&&(q.st==='soon'||q.st==='expired')}).map(function(x){var q=phSt(x[0]);return[x[0],x[1],q.t+(q.dd!=null?' ('+dmy(x[0].phe)+')':'')]}));
 add('car','تصريح سيارة قارب أو انتهى',A.c.map(function(x){return[null,null,x[0].plate+' - '+(x[1].st==='expired'?'منتهي':'قارب')]}));
 var ks=Object.keys(d.days||{}).sort(),dk=S.hday&&d.days[S.hday]?S.hday:ks[ks.length-1];if(dk){var ml=missList(dk),RPa=deptRep(dk),nr={};ml.forEach(function(x){var k=x[0].dept||'بدون قسم';if(!(RPa[n1(k)]>0))nr[k]=1});add('miss','لم يُسجَّل لهم موقف يوم '+dayDmy(dk)+(Object.keys(nr).length?' (تقرير لم يصل: '+Object.keys(nr).length+' قسم)':''),ml.map(function(x){var k=x[0].dept||'بدون قسم';return[x[0],x[1],RPa[n1(k)]>0?'':'لم يصل تقرير القسم']}),dk)}
 add('nid','بدون رقم قومي',pk(function(e){return !e.nid}));add('phone','بدون تليفون',pk(function(e){return !e.phone}));add('hire','بدون تاريخ تعيين',pk(function(e){return e.hire==null}));add('dept','بدون قسم',pk(function(e){return !e.dept}));add('job','بدون وظيفة',pk(function(e){return !e.job}));
 return L}
function alNum(){return hrAl().reduce(function(s,x){return s+(x.L.length?1:0)},0)}
function vAl(){var L=hrAl(),h='<div class="card"><h2>تنبيهات الموارد البشرية</h2><p class="note" style="margin:10px 14px">بيانات ناقصة أو حاجات محتاجة متابعة. اضغط على أي تنبيه تشوف الأسماء.</p>';
 L.forEach(function(x){h+=x.L.length?'<div class="row" data-al="'+x.k+'"><div class="g"><div class="n">'+esc(x.t)+'</div></div><span class="badge amb">'+x.L.length+' ‹</span></div>':'<div class="row"><div class="g"><div class="n" style="color:#6b7780">'+esc(x.t)+'</div></div><span class="badge">✓ مفيش</span></div>'});
 h+='<div class="row" data-tab="ph"><div class="g"><div class="n">تصريح الهواتف: معاهم / ليس معهم</div></div><span class="badge">عرض</span></div>';
 h+='<div class="row" data-a="ids"><div class="g"><div class="n">تفاصيل بطاقات الهوية والمسوغات</div></div><span class="badge">فتح</span></div></div>';return shell('تنبيهات الموارد البشرية',h,'x')}
function alItem(k){return hrAl().filter(function(x){return x.k===k})[0]}
function alText(k){var x=alItem(k);if(!x)return'';var g={},o=[],t=x.t+' (عدد: '+x.L.length+')\n';x.L.forEach(function(r){var kk=r[0]?(r[0].dept||'بدون قسم'):'أخرى';if(!g[kk]){g[kk]=[];o.push(kk)}g[kk].push(r[0]?r[0].name+(r[0].code?' ('+r[0].code+')':'')+(r[2]?' - '+r[2]:''):r[2])});o.sort().forEach(function(kk){t+='\n'+kk+':\n';g[kk].forEach(function(n){t+='- '+n+'\n'})});return t}
function vAlx(){var x=alItem(S.alk);if(!x)return vAl();var g={},o=[],h='<div class="card"><h2>'+esc(x.t)+' ('+x.L.length+')</h2>';
 x.L.forEach(function(r){var kk=r[0]?(r[0].dept||'بدون قسم'):'أخرى';if(!g[kk]){g[kk]=[];o.push(kk)}g[kk].push(r)});
 o.sort().forEach(function(kk){h+='<h3 class="sec">'+esc(kk)+' ('+g[kk].length+')</h3>';g[kk].forEach(function(r){h+=r[0]?'<div class="row" data-emp="'+r[1]+'"><div class="g"><div class="n">'+esc(r[0].name)+'</div><div class="s">'+esc(r[0].code||'بدون كود')+(r[2]?' - '+esc(r[2]):'')+'</div></div><span class="badge">فتح</span></div>':'<div class="row"><div class="g"><div class="n">'+esc(r[2])+'</div></div></div>'})});
 if(!x.L.length)h+='<div class="empty">مفيش</div>';
 return shell(x.t,h+'</div>','x','<button class="btn" data-a="alcopy">نسخ القائمة</button>')}
function phList(f){var o=[];S.data.emps.forEach(function(e,i){if(e.inactive)return;var q=phSt(e),k=!q||q.st==='none'?'none':q.st;if(f==='with'?(k==='ok'||k==='soon'):f==='expired'?k==='expired':f==='soon'?k==='soon':k==='none')o.push([e,i,q?q.t:'ليس معه تصريح'])});return o}
function phText(f){var L=phList(f),g={},o=[],T={with:'معاهم تصريح هواتف',none:'ليس معهم تصريح هواتف',expired:'تصريح الهواتف منتهي',soon:'تصريح الهواتف قرب الانتهاء'},t=T[f]+' (عدد: '+L.length+')\n';L.forEach(function(x){var k=x[0].dept||'بدون قسم';(g[k]=g[k]||(o.push(k),[])).push(x)});o.sort().forEach(function(k){t+='\n'+k+':\n';g[k].forEach(function(x){t+='- '+x[0].name+(x[0].code?' ('+x[0].code+')':'')+(x[0].phe!=null?' - ينتهي '+dmy(x[0].phe):'')+'\n'})});return t}
function vPh(){var f=S.phf||'with',c={with:phList('with').length,none:phList('none').length,expired:phList('expired').length,soon:phList('soon').length},T={with:'معاهم تصريح',none:'ليس معهم تصريح',expired:'منتهي',soon:'قرب الانتهاء'},h='<div class="card"><h2>تصريح دخول الهواتف</h2>';
 ['with','none','expired','soon'].forEach(function(k){h+='<div class="kv" data-a="phf" data-v="'+k+'" style="cursor:pointer;'+(f===k?'background:#e6f0f3;':'')+'"><span><b>'+T[k]+'</b></span><b>'+c[k]+' ‹</b></div>'});h+='</div>';
 var L=phList(f),g={},o=[];h+='<div class="card"><h2>'+T[f]+' ('+L.length+')</h2>';L.forEach(function(x){var k=x[0].dept||'بدون قسم';(g[k]=g[k]||(o.push(k),[])).push(x)});
 o.sort().forEach(function(k){h+='<h3 class="sec">'+esc(k)+' ('+g[k].length+')</h3>';g[k].forEach(function(x){h+='<div class="row" data-emp="'+x[1]+'"><div class="g"><div class="n">'+esc(x[0].name)+'</div><div class="s">'+esc(x[0].code||'بدون كود')+(x[0].phe!=null?' - ينتهي '+dmy(x[0].phe):'')+'</div></div><span class="badge'+(x[2]==='منتهي'?' red':x[2]==='قرب الانتهاء'?' amb':'')+'">'+esc(x[2])+'</span></div>'})});
 if(!L.length)h+='<div class="empty">مفيش</div>';h+='</div>';
 return shell('تصريح الهواتف',h,'x','<button class="btn" data-a="phcopy">نسخ القائمة</button><button class="btn sec" data-a="phpdf">تصدير PDF</button>')}
function vMiss(){var dk=S.miss,L=missList(dk),g={},o=[],h='<div class="card"><h2>لم يُسجَّل لهم موقف - '+dayDmy(dk)+' ('+L.length+')</h2><p class="note" style="margin:10px 14px">دول موظفين نشطين مفيش لهم أي حالة (حضور أو غياب أو إجازة أو راحة) في اليوم ده. ابعت لي حالة كل واحد في الشات.</p>';
 L.forEach(function(x){var k=x[0].dept||'بدون قسم';if(!g[k]){g[k]=[];o.push(k)}g[k].push(x)});
 var RP=deptRep(dk);o.sort().forEach(function(k){var ok=RP[n1(k)]>0;h+='<div class="kv"><span><b>'+esc(k)+'</b><br><small style="color:'+(ok?'#2e7d4f':'#c0392b')+'">'+repTag(RP,k)+'</small></span><b>'+g[k].length+'</b></div>';g[k].forEach(function(x){h+='<div class="row" data-emp="'+x[1]+'"><div class="g"><div class="n">'+esc(x[0].name)+'</div><div class="s">'+esc(x[0].job||'')+(x[0].code?' - '+esc(x[0].code):'')+'</div></div><span class="badge">فتح</span></div>'})});
 if(!L.length)h+='<div class="empty">كل الموظفين النشطين عليهم موقف</div>';
 return shell('مواقف ناقصة ('+L.length+')',h+'</div>','x','<button class="btn" data-a="misscopy">نسخ القائمة</button>')}
function vDl(){var D=S.dl,day=(S.data.days||{})[D.d],h='',n=0,ix={};S.data.emps.forEach(function(e,i){ix[ekey(e)]=i});
 var lab={pres:'حضور',abs:'غياب بدون إذن',absx:'غياب بإذن',lv:'إجازة اعتيادي',lvb:'إجازة بدل سهر',lvj:'إجازة جواز',rest:'راحة',restn:'راحة مبيت',oth:'حالة أخرى (من الإكسل)'};
 h+='<div class="card"><h2>'+esc(D.n)+' - '+dayDmy(D.d)+'</h2>';
 ((day&&day.recs)||[]).forEach(function(r){if(r.s==='lvy')r.s='restn';if(D.s.indexOf(r.s)<0)return;n++;var i=r.k!=null?ix[r.k]:undefined;h+='<div class="row"'+(i!=null?' data-emp="'+i+'"':'')+'><div class="g"><div class="n">'+esc(r.n)+'</div><div class="s">'+esc(r.d||'')+(D.s.length>1?' - '+esc(lab[r.s]||''):'')+(i==null?' - مش مربوط بملف موظف':'')+'</div></div>'+(i!=null?'<span class="badge">فتح</span>':'')+'</div>'});
 if(!n)h+='<div class="empty">مفيش أسماء</div>';
 return shell(D.n+' ('+n+')',h+'</div>','x')}
function vDep(){var D=S.dep,h='',n=0;h+='<div class="card"><h2>'+(D==='*'?'كل الموظفين':esc(D))+'</h2>';
 S.data.emps.forEach(function(e,i){if(e.inactive)return;if(D!=='*'&&(e.dept||'بدون قسم')!==D)return;n++;h+='<div class="row" data-emp="'+i+'"><div class="g"><div class="n">'+esc(e.name)+'</div><div class="s">'+esc(e.job||'')+(D==='*'&&e.dept?' - '+esc(e.dept):'')+(e.code?' - '+esc(e.code):'')+'</div></div><span class="badge">فتح</span></div>'});
 if(!n)h+='<div class="empty">مفيش موظفين</div>';
 return shell((D==='*'?'كل الموظفين':D)+' ('+n+')',h+'</div>','x')}
function vHome(){var d=S.data,a=alerts(),act=d.emps.filter(function(e){return !e.inactive}),ded=act.reduce(function(s,e){return s+(e.sum&&e.sum.ded||0)},0),
 h='<div class="tiles"><div class="tile"><b>'+act.length+'</b><span>موظف</span></div><div class="tile"><b>'+ded+'</b><span>أيام خصم الفترة</span></div>'+
 '<div class="tile'+(a.e.length?' alert':'')+'"><b>'+a.e.length+'</b><span>تصاريح موظفين قاربت تنتهي</span></div><div class="tile'+(a.c.length?' alert':'')+'"><b>'+a.c.length+'</b><span>تصاريح عربيات قاربت تنتهي</span></div></div>';
 if(pcLast())h+='<div class="card"><p class="note" style="margin:10px 14px">الفترة اتقفلت حتى '+dayDmy(pcLast().end)+' - الفترة الحالية من '+dayDmy(pcNext(pcLast().end))+' (مفتوحة)'+(pcLast().st==='pending'?' - لسه مستني الإكسل':'')+'</p></div>';
 h+=vDaily();
 var ix=idExp();if(ix.length){h+='<div class="card"><h2>بطاقات هوية قاربت تنتهي ('+ix.length+')</h2>';ix.forEach(function(x){h+='<div class="row" data-emp="'+x[1]+'"><div class="g"><div class="n">'+esc(x[0].name)+'</div><div class="s">'+esc(x[0].dept||'')+' - تنتهي '+dmy(x[0].card.exp)+'</div></div><span class="badge'+(x[2]<0?'':' amb')+'">'+idTxt(x[2])+'</span></div>'});h+='</div>'}
 var an=alNum();h+='<div class="card"><h2>تنبيهات الموارد البشرية</h2><div class="row" data-tab="al"><div class="g"><div class="n">'+(an?an+' تنبيه محتاج متابعة':'مفيش تنبيهات')+'</div><div class="s">بطاقات، صور، تصاريح، مواقف، بيانات ناقصة</div></div><span class="badge'+(an?' amb':'')+'">'+(an?an:'✓')+'</span></div></div>';
 var dc={},dk2=[];act.forEach(function(e){var k=e.dept||'بدون قسم';if(!(k in dc)){dc[k]=0;dk2.push(k)}dc[k]++});
 h+='<div class="card"><h2>عدد الموظفين في كل قسم</h2><div class="kv" data-dep="*" style="cursor:pointer"><span><b>الإجمالي</b></span><b>'+act.length+' ‹</b></div>';dk2.sort(function(x,y){return dc[y]-dc[x]}).forEach(function(k){h+='<div class="kv" data-dep="'+esc(k)+'" style="cursor:pointer"><span>'+esc(k)+'</span><b>'+dc[k]+' ‹</b></div>'});if(!dk2.length)h+='<div class="empty">مفيش موظفين</div>';h+='</div>';
 var MN2=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],nw=new Date(),per=S.per||'cur',o2='',R=0,T=0;
 for(var k=0;k<12;k++){var dm=new Date(Date.UTC(nw.getFullYear(),nw.getMonth()-k,1)),v=dm.getUTCFullYear()+'-'+('0'+(dm.getUTCMonth()+1)).slice(-2);o2+='<option value="'+v+'"'+(per===v||(per==='cur'&&k===0)?' selected':'')+'>'+MN2[dm.getUTCMonth()]+' '+dm.getUTCFullYear()+'</option>'}
 o2+='<option value="all"'+(per==='all'?' selected':'')+'>كل الفترات</option>';
 var pv=per==='cur'?o2.match(/value="([^"]+)"/)[1]:per;
 d.emps.forEach(function(e){if(!e.inactive||!e.reason||e.inactiveAt==null)return;if(pv!=='all'&&iso(e.inactiveAt).slice(0,7)!==pv)return;if(e.reason==='res')R++;else T++});
 h+='<div class="card"><h2>استقالات واستغناءات</h2><div style="padding:8px 14px"><select id="per">'+o2+'</select></div><div class="kv"><span>الإجمالي</span><b>'+(R+T)+'</b></div><div class="kv"><span>استقالات</span><b>'+R+'</b></div><div class="kv"><span>استغناءات</span><b>'+T+'</b></div></div>';
 h+='<div class="card"><h2>تنبيهات التصاريح</h2>';
 if(!a.e.length&&!a.c.length)h+='<div class="empty">مفيش تصاريح قربت تنتهي</div>';
 a.e.forEach(function(x){h+='<div class="row" data-emp="'+d.emps.indexOf(x[0])+'"><div class="g"><div class="n">'+esc(x[0].name)+'</div><div class="s">ينتهي '+dmy(x[1].end)+'</div></div>'+pBadge(x[1])+'</div>'});
 a.c.forEach(function(x){h+='<div class="row"><div class="g"><div class="n">'+esc(x[0].plate)+'</div><div class="s">عربية - ينتهي '+dmy(x[1].end)+'</div></div>'+pBadge(x[1])+'</div>'});
 h+='</div>';if(d.emps.length>act.length)h+='<p class="note">في الأرشيف: '+(d.emps.length-act.length)+' (مش محسوبين هنا)</p>';if(d.demo)h+='<p class="note">بيانات تجريبية وهمية. من «المزيد» تقدر تستورد ملفك.</p>';
 return shell('شؤون العاملين',h)}
function vEmps(){var q=S.q,d=S.data,h='<input type="search" id="q" placeholder="بحث بالاسم أو الكود" value="'+esc(q)+'"><div class="card" id="list">';
 h+=listEmps()+'</div>';return shell('الموظفين',h)}
function isOwner(e){return !!e&&String(e.code)==='2032'}
function listEmps(){var q=S.q.trim(),o='';S.data.emps.forEach(function(e,i){if(e.inactive||q&&(e.name+e.code).indexOf(q)<0)return;var p=permit(e.pst,e.pdays);
 o+='<div class="row'+(isOwner(e)?' vipr':'')+'" data-emp="'+i+'"><div class="g"><div class="n">'+(isOwner(e)?'<span class="vst">\u2605</span> ':'')+esc(e.name)+'</div><div class="s">'+esc(e.job)+(e.dept?' - '+esc(e.dept):'')+'</div></div>'+pBadge(p)+'</div>'});
 return o||'<div class="empty">لا توجد نتائج</div>'}
function kvd(k,st,v,d){return'<div class="kv" data-dl="'+st+'" data-dd="'+d+'" data-dn="'+k+'" style="cursor:pointer"><span>'+k+'</span><b>'+esc(v==null||v===''?'-':v)+' ‹</b></div>'}
function kv(k,v){return'<div class="kv"><span>'+k+'</span><b>'+esc(v==null||v===''?'-':v)+'</b></div>'}
function vEmp(){var e=S.data.emps[S.emp],p=permit(e.pst,e.pdays),s=e.sum||{},h=(e.inactive?'<div class="card"><div class="kv"><span>الحالة</span><span class="badge red">غير نشط - في الأرشيف'+(e.inactiveAt?' من '+dmy(e.inactiveAt):'')+(e.reason?' - '+(e.reason==='res'?'استقالة':'استغناء'):'')+'</span></div></div>':'')+'<div class="card"><h2>بيانات الموظف</h2>'+kv('الكود',e.code)+kv('الوظيفة',e.job)+(e.dept?'<div class="kv" data-dep="'+esc(e.dept)+'" style="cursor:pointer"><span>القسم</span><b>'+esc(e.dept)+' ‹</b></div>':kv('القسم',e.dept))+kv('تاريخ التعيين',dmy(e.hire))+kv('التليفون',e.phone)+kv('الرقم القومي',e.nid)+kv('تاريخ الميلاد',dmy(e.birth))+kv('محل الميلاد',e.bplace)+kv('العنوان',e.addr)+kv('المؤهل',e.qual)+(e.pay&&e.pay.base!=null?kv('الراتب الأساسي',fmt(e.pay.base)):'')+(e.note?kv('ملاحظات',e.note):'')+'</div>';
 h+='<!--P--><div class="card"><h2>التصريح</h2>'+kv('تاريخ الاستلام',dmy(e.pst))+kv('المدة (يوم)',e.pdays)+kv('تاريخ الانتهاء',dmy(p.end))+'<div class="kv"><span>الحالة</span>'+pBadge(p)+'</div></div>';
 h+='<!--H--><div class="card"><h2>ملخص الفترة</h2>'+kv('أيام الحضور',s.pres)+kv('إجازة اعتيادي',s.ann)+kv('غياب بدون إذن',s.abs)+kv('أيام الخصم',s.ded)+kv('رصيد الإجازات',s.bal)+'</div>';
 if(e.days){h+='<div class="card"><h2>أيام الفترة</h2><div class="strip">'+e.days.map(function(v,i){var c=v.indexOf('غياب')===0?'x':(v.indexOf('حضور')===0?'':(v.indexOf('راحة')===0||v.indexOf('جمعة')===0?'r':'l'));
  return'<div class="d '+c+'" title="'+esc(v)+'">'+esc((S.data.dates[i]||'').split('/')[0])+'</div>'}).join('')+'</div></div>'}
 var MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 if(e.pay){var y=e.pay,mm=/^(\d{4})-(\d{2})/.exec(y.mon||''),ml=mm?MN[+mm[2]-1]+' '+mm[1]:esc(y.mon);
  h+='<!--F-->';h+='<div class="card"><h2>المرتب - '+ml+'</h2><div class="note" style="margin:8px 14px">مرجع فقط، مش مرتب الشهر الحالي</div>'+kv('الأساسي',fmt(y.base))+kv('خصم الغياب',fmt(y.abs))+kv('سلفة',fmt(y.adv))+kv('تأمينات',fmt(y.ins))+kv('الصافي',fmt(y.net))+'</div>'}
 else h+='<div class="card"><h2>المرتب</h2><div class="kv"><span>مرتب الشهر السابق</span><b>غير متاح</b></div></div>';
 if(e.pays&&e.pays.length>1)h+=e.pays.filter(function(y){return y!==e.pay}).map(function(y){return'<div class="card"><h2>المرتب - '+esc(y.mon)+'</h2>'+kv('الأساسي',fmt(y.base))+kv('صافي',fmt(y.net))+'</div>'}).join('');
 if(e.pay){var y2=e.pay;h+='<div class="card"><h2>تفاصيل المرتب (باقي الخانات)</h2>'+kv('إضافي',fmt(y2.ovt))+kv('تأخير',fmt(y2.late))+kv('سلفة تراكمية',fmt(y2.cadv))+kv('إجمالي الاستحقاقات',fmt(y2.gross))+kv('إجمالي الاستقطاعات',fmt(y2.ded))+(y2.note?kv('ملاحظة',y2.note):'')+'</div>'}
 if(e.advs&&e.advs.length)h+='<div class="card"><h2>السلف ('+e.advs.length+')</h2>'+e.advs.map(function(v){return'<div class="row"><div class="g"><div class="n">'+esc(v.t||'سلفة')+' - '+fmt(v.a)+'</div><div class="s">'+esc(v.k)+' - '+esc(v.st)+(v.d?' - '+dmy(v.d):'')+(v.n?' - '+esc(v.n):'')+'</div></div></div>'}).join('')+'</div>';
 h+='<!--H-->'+'<div class="card"><h2>الجزاءات ('+(e.pens||[]).length+')</h2>'+((e.pens||[]).length?e.pens.map(function(v){return'<div class="row"><div class="g"><div class="n">'+esc(v.n)+' يوم'+(v.d?' - '+dmy(v.d):'')+'</div><div class="s">'+esc(v.r)+'</div></div></div>'}).join(''):'<div class="empty">مفيش جزاءات مسجلة</div>')+'</div><!--F-->';
 if(e.ins)h+='<div class="card"><h2>التأمينات</h2>'+kv('الرقم التأميني',e.ins.no)+kv('الوظيفة بالتأمينات',e.ins.job)+kv('الحالة',e.ins.st)+'</div>';
 if(e.phe!=null||e.phs!=null){var ph=phSt(e);h+='<div class="card"><h2>تصريح دخول الهواتف</h2>'+kv('تاريخ البداية',e.phs!=null?dmy(e.phs):'غير مسجل')+kv('تاريخ الانتهاء',e.phe!=null?dmy(e.phe):'غير مسجل')+(ph?'<div class="kv"><span>الحالة</span><span class="badge'+(ph.st==='ok'?'':ph.st==='soon'?' amb':' red')+'">'+ph.t+'</span></div>':'')+'</div>'}
 if(e.eduorg||e.edumaj||e.edugr||e.eduyr)h+='<div class="card"><h2>المؤهل الدراسي (من الإكسل)</h2>'+kv('المؤهل',e.qual)+kv('الجهة المانحة',e.eduorg)+kv('التخصص',e.edumaj)+kv('التقدير',e.edugr)+kv('سنة التخرج',e.eduyr)+'</div>';
 if(e.mil||e.milend||e.polno||e.milyr)h+='<div class="card"><h2>الخدمة العسكرية (من الإكسل)</h2>'+kv('الموقف',e.mil)+kv('تاريخ انتهاء الخدمة',e.milend)+kv('رقم الشرطة',e.polno)+kv('سنة التجنيد',e.milyr)+'</div>';
 h+='<!--D-->';h+=empIdCard(e);var dl2=e.docs||[];h+='<div class="card"><h2>صور المسوغات المصورة ('+dl2.length+')</h2>'+dl2.map(function(d,i){return'<div class="row"><div class="g"><div class="n">مستند '+(i+1)+'</div><div class="s">'+dmy(d.at)+'</div></div><button class="badge" data-a="vdoc" data-id="'+d.id+'">عرض</button><button class="badge red" data-a="ddoc" data-id="'+d.id+'">حذف</button></div>'}).join('')+(dl2.length?'':'<div class="empty">مفيش صور</div>')+'<div style="padding:8px 14px">'+(dl2.length>=12?'<p class="note">وصلت للحد الأقصى (12 صورة)</p>':'<button class="btn" data-a="pcam">تصوير بالكاميرا</button><button class="btn sec" data-a="pgal">اختيار من المعرض</button>')+'<input type="file" id="dcam" accept="image/*" capture="environment" hidden><input type="file" id="dgal" accept="image/*" multiple hidden><div id="dmsg" class="note"></div></div></div>';
 h+='<!--Z-->';h+='<div class="card" style="padding:8px 14px"><div class="kv"><span>الحالة</span><b>'+(e.inactive?'غير نشط':'نشط')+'</b></div>'+(e.inactive?'<button class="btn" data-a="toggle">تفعيل الموظف (استرجاع من الأرشيف)</button>':(S.deact?'<select id="rs"><option value="res">استقالة</option><option value="term">استغناء</option></select><input type="date" id="dt" value="'+iso(today())+'"><button class="btn dng" data-a="toggle">تأكيد النقل للأرشيف</button><button class="btn sec" data-a="cancel">إلغاء</button>':'<button class="btn dng" data-a="deact">تحويل لغير نشط (نقل للأرشيف)</button>'))+'</div>';
 var ini=(e.name||'').trim().split(/\s+/).slice(0,2).map(function(w){return w.charAt(0)}).join(' ');
 var vp=isOwner(e),av='<div class="card avc'+(vp?' vip':'')+'">'+(vp?'<div class="vcr">\u265B</div>':'')+'<div class="av" id="avc" data-a="avset" data-id="'+(e.photo||'')+'">'+esc(ini)+'</div><div class="avt">'+(vp?'<div class="vtag">مطور التطبيق</div>':'')+'<div class="avn">'+esc(e.name)+'</div><div class="avs">'+(e.code?'كود '+esc(e.code):'')+(vp?' - مدير الموارد البشرية':(e.job?' - '+esc(e.job):''))+'</div><button class="badge" data-a="avset">'+(e.photo?'تغيير الصورة':'إضافة صورة')+'</button></div></div>';
 var drv=isDrv(e)?drvCard(e):'';
 var seg={},cur='B';h.split(/(<!--[PHFDZ]-->)/).forEach(function(x){var m=x.match(/^<!--([PHFDZ])-->$/);if(m){cur=m[1];seg[cur]=seg[cur]||'';return}seg[cur]=(seg[cur]||'')+x});
 var sec=function(t){return'<h3 class="sec">'+t+'</h3>'};
 h=sec('الموظف')+(seg.B||'')+(seg.D||'')+sec('التصريح والسيارة')+(seg.P||'')+drv+sec('الموارد البشرية (حضور وإجازات)')+(seg.H||'')+sec('المالية (مرتب وسلف وجزاءات وتأمينات)')+(seg.F||'')+(seg.Z||'');
 var MP=[[/^(بيانات الموظف)/,'info'],[/^(ملخص الفترة|أيام الفترة)/,'att,abs,lv,rest'],[/^(الجزاءات)/,'pen'],[/^(السلف)/,'adv'],[/^(المرتب|تفاصيل المرتب)/,'sal'],[/^(التصريح)/,'perm']],SP=[[/^الموظف/,'info'],[/^التصريح والسيارة/,'perm'],[/^الموارد البشرية/,'att,abs,lv,rest,pen'],[/^المالية/,'adv,sal']],pb=function(k){return' <button class="badge" style="float:left" data-a="pexp" data-s="'+k+'">PDF</button>'};
 h=h.replace(/<h2>([^<]*)<\/h2>/g,function(m,t){for(var i=0;i<MP.length;i++)if(MP[i][0].test(t))return'<h2>'+t+pb(MP[i][1])+'</h2>';return m}).replace(/<h3 class="sec">([^<]*)<\/h3>/g,function(m,t){for(var i=0;i<SP.length;i++)if(SP[i][0].test(t))return'<h3 class="sec">'+t+pb(SP[i][1])+'</h3>';return m});
 return shell(e.name,'<button class="back" data-a="back">‹ رجوع للقائمة</button>'+av+h,true,'<button class="btn" data-a="eall">تصدير PDF للملف كله</button><button class="btn sec" data-a="eexp">تصدير PDF (اختيار الأجزاء والفترة)</button>')}
function isDrv(e){return /سواق|سائق|driver/i.test(e.job||'')}
function evh(e){return e.xveh||e.veh||''}
function carOf(pl){return pl?(S.data.cars||[]).filter(function(c){return c.plate===pl})[0]:null}
function drvCard(e){var c=carOf(evh(e)),h='<div class="card"><h2>السيارة</h2>'+(e.xveh?kv('السيارة (من الإكسل)',e.xveh):'<div class="kv"><span>السيارة</span><select id="vsel" style="max-width:62%;font:inherit;padding:6px"><option value="">- بدون -</option>'+(S.data.cars||[]).map(function(x){return'<option value="'+esc(x.plate)+'"'+(x.plate===e.veh?' selected':'')+'>'+esc(x.plate)+' - '+esc(x.type)+'</option>'}).join('')+(e.veh&&!c?'<option value="'+esc(e.veh)+'" selected>'+esc(e.veh)+' (مش في القائمة)</option>':'')+'</select></div>');
 if(e.xveh&&!c)h+='<div class="kv"><span>تنبيه</span><b>اللوحة مش موجودة في شيت السيارات</b></div>';
 if(c){var p=permit(c.pst,c.pdays);h+='<div class="kv" data-tab="cars" style="cursor:pointer"><span>فتح قائمة السيارات</span><b>‹</b></div>'+kv('نوع السيارة',c.type+' '+c.color)+kv('رقم تصريح السيارة',c.pno)+kv('البوابة',c.gate)+kv('تاريخ تجديد تصريح السيارة',dmy(c.pst))+kv('ينتهي',dmy(p.end))+'<div class="kv"><span>حالة تصريح السيارة</span>'+pBadge(p)+'</div>'}
 h+='</div>';if(e.pno||e.pgate){var pp=permit(e.pst,e.pdays);h+='<div class="card"><h2>تصريح السواق (من الإكسل)</h2>'+kv('رقم التصريح',e.pno)+kv('البوابة',e.pgate)+kv('تاريخ التجديد',dmy(e.pst))+kv('ينتهي',dmy(pp.end))+'<div class="kv"><span>الحالة</span>'+pBadge(pp)+'</div></div>'}
 h+='<div class="card"><h2>صور وملاحظات التصريح - على التليفون فقط</h2>';var pe=(e.pent||[]).slice().sort(function(a,b){return b.to-a.to});
 pe.forEach(function(x,i){var left=Math.round((x.to-today())/86400000),st=left<0?'<span class="badge red">منتهي</span>':left<=7?'<span class="badge amb">قارب</span>':'<span class="badge">ساري</span>';h+='<div class="row"><div class="g"><div class="n">تصريح '+esc(x.no||'-')+' - بوابة '+esc(x.gate||'-')+'</div><div class="s">من '+dmy(x.from)+' إلى '+dmy(x.to)+' ('+left+' يوم)</div></div>'+st+(x.img?'<button class="badge" data-a="vdoc" data-id="'+x.img+'">صورة</button>':'')+'<button class="badge red" data-a="pdel" data-id="'+x.at+'">حذف</button></div>'});
 if(!pe.length)h+='<div class="empty">مفيش تصاريح متسجلة</div>';
 return h+'<div style="padding:8px 14px"><button class="btn" data-a="padd">إضافة تصريح جديد</button></div></div>'}
function cleanImg(src,rot){return new Promise(function(res,rej){var im=new Image();im.onload=function(){var W=im.naturalWidth,H=im.naturalHeight,k=Math.min(1,1600/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k),sw=rot%180?h:w,sh=rot%180?w:h,c=document.createElement('canvas');c.width=sw;c.height=sh;var x=c.getContext('2d');x.translate(sw/2,sh/2);x.rotate(rot*Math.PI/180);x.drawImage(im,-w/2,-h/2,w,h);
 try{var d=x.getImageData(0,0,sw,sh),p=d.data,hist=new Array(256).fill(0),n=sw*sh;for(var i=0;i<p.length;i+=4)hist[Math.round(.299*p[i]+.587*p[i+1]+.114*p[i+2])]++;var a=0,lo=0,hi=255,t1=n*.01,t2=n*.99;for(var v=0;v<256;v++){a+=hist[v];if(a<t1)lo=v;if(a<=t2)hi=v}
 if(hi-lo>20){var sc=255/(hi-lo);for(i=0;i<p.length;i+=4){p[i]=Math.max(0,Math.min(255,(p[i]-lo)*sc));p[i+1]=Math.max(0,Math.min(255,(p[i+1]-lo)*sc));p[i+2]=Math.max(0,Math.min(255,(p[i+2]-lo)*sc))}x.putImageData(d,0,0)}}catch(z){}
 res(c.toDataURL('image/jpeg',0.88))};im.onerror=function(){rej(new Error('img'))};im.src=src})}
function pSheet(){var e=S.data.emps[S.emp],ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:20;display:flex;align-items:flex-end';var I='style="width:100%;font:inherit;padding:8px;margin:4px 0 8px;box-sizing:border-box"';
 ov.innerHTML='<div style="background:#fff;width:100%;border-radius:16px 16px 0 0;padding:14px;max-height:90vh;overflow:auto"><b>تصريح جديد</b><br>رقم التصريح<input id="pn" '+I+'>البوابة<input id="pg" value="2" '+I+'>تاريخ الإصدار<input id="pf" type="date" '+I+'>تاريخ الانتهاء<input id="pt" type="date" '+I+'>صورة التصريح (اختياري)<input id="pi" type="file" accept="image/*" '+I+'>تدوير الصورة<select id="pr" '+I+'><option value="0">بدون</option><option value="90">90 يمين</option><option value="180">180</option><option value="270">90 شمال</option></select><button class="btn" id="ps">حفظ</button> <button class="btn sec" id="px">إلغاء</button></div>';document.body.appendChild(ov);
 ov.querySelector('#px').onclick=function(){ov.remove()};
 ov.querySelector('#ps').onclick=async function(){var f=ov.querySelector('#pf').value,t=ov.querySelector('#pt').value;if(!t)return alert('اكتب تاريخ الانتهاء');var x={no:ov.querySelector('#pn').value.trim(),gate:ov.querySelector('#pg').value.trim(),from:f?Date.parse(f+'T00:00:00Z'):null,to:Date.parse(t+'T00:00:00Z'),at:Date.now()};
  var fl=ov.querySelector('#pi').files[0];if(fl){try{var u0=await new Promise(function(r,j){var fr=new FileReader();fr.onload=function(){r(fr.result)};fr.onerror=j;fr.readAsDataURL(fl)});var id=rid();u0=await cleanImg(u0,+ov.querySelector('#pr').value);await dput(id,await encDoc(u0));x.img=id}catch(z){return alert('تعذر قراءة الصورة')}}
  (e.pent=e.pent||[]).push(x);await save();ov.remove();render()}}
async function loadAv(){var el=document.getElementById('avc');if(!el||S.emp==null)return;var e=S.data.emps[S.emp];if(!e||!e.photo)return;try{var tx=await dget(e.photo);if(!tx)return;var u=await decDoc(tx);if(document.getElementById('avc')===el){el.textContent='';el.style.backgroundImage='url('+u+')'}}catch(x){}}
function toSq(src,crop){return new Promise(function(res,rej){var im=new Image();im.onload=function(){var W=im.naturalWidth,H=im.naturalHeight,sx,sy,sw,sh;if(crop){sw=W*0.30;sh=sw;sx=W*0.04;sy=H*0.06;if(sy+sh>H)sh=H-sy}else{sw=sh=Math.min(W,H);sx=(W-sw)/2;sy=(H-sh)/2}var c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(im,sx,sy,sw,sh,0,0,256,256);res(c.toDataURL('image/jpeg',0.85))};im.onerror=function(){rej(new Error('img'))};im.src=src})}
async function setPhoto(e,u){var id=rid();await dput(id,await encDoc(u));if(e.photo)await ddel(e.photo);e.photo=id;await save();render()}
function avSheet(){var e=S.data.emps[S.emp],ov=document.createElement('div');ov.id='ovs';ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:20;display:flex;align-items:flex-end';ov.innerHTML='<div style="background:#fff;width:100%;border-radius:16px 16px 0 0;padding:14px;display:flex;flex-direction:column;gap:10px"><div id="avp" style="display:none;text-align:center"></div><button class="btn" id="avg">اختيار من المعرض / الكاميرا</button>'+(e.cimg&&e.cimg.f?'<button class="btn sec" id="avk">قص الصورة من البطاقة</button>':'')+(e.photo?'<button class="btn sec" id="avd">حذف الصورة</button>':'')+'<button class="btn sec" id="avx">إغلاق</button></div>';document.body.appendChild(ov);
 var cl=function(){ov.remove()};ov.querySelector('#avx').onclick=cl;
 ov.querySelector('#avg').onclick=function(){var f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async function(){var fl=f.files[0];if(!fl)return;try{var u0=await new Promise(function(r,j){var fr=new FileReader();fr.onload=function(){r(fr.result)};fr.onerror=j;fr.readAsDataURL(fl)});await setPhoto(e,await toSq(u0,false));cl()}catch(x){alert('تعذر قراءة الصورة')}};f.click()};
 var k=ov.querySelector('#avk');if(k)k.onclick=async function(){try{var tx=await dget(e.cimg.f);var u=await toSq(await decDoc(tx),true),p=ov.querySelector('#avp');p.style.display='block';p.innerHTML='<img src="'+u+'" style="width:140px;height:140px;border-radius:50%;object-fit:cover"><div style="margin:6px 0"><button class="btn" id="avok">استخدم الصورة دي</button></div>';p.querySelector('#avok').onclick=async function(){await setPhoto(e,u);cl()}}catch(x){alert('الصورة محتاجة تحديث من Drive (المزيد > تحديث من Drive الآن)')}};
 var d=ov.querySelector('#avd');if(d)d.onclick=async function(){if(e.photo)await ddel(e.photo);delete e.photo;await save();cl();render()}}
function vArch(){var h='<div class="card"><h2>الأرشيف (موظفين غير نشطين)</h2>',n=0;S.data.emps.forEach(function(e,i){if(!e.inactive)return;n++;h+='<div class="row" data-emp="'+i+'"><div class="g"><div class="n">'+esc(e.name)+'</div><div class="s">'+esc(e.job)+(e.dept?' - '+esc(e.dept):'')+(e.reason?' - '+(e.reason==='res'?'استقالة':'استغناء'):'')+(e.inactiveAt?' - '+dmy(e.inactiveAt):'')+'</div></div><span class="badge">عرض</span></div>'});
 if(!n)h+='<div class="empty">الأرشيف فاضي</div>';return shell('الأرشيف',h+'</div>','x')}
function nTok(x){return norm(x).replace(/^م\s+/,'').split(/\s+/).filter(function(w){return w.length>1})}
function extCars(x){var nt=norm(x.name).split(/\s+/);return(S.data.cars||[]).filter(function(c){var u=nTok(c.use);return u.length>=2&&u.every(function(w){return nt.indexOf(w)>=0})})}
function vExt(){var L=S.data.ext||[],h='';if(S.xi!=null&&L[S.xi]){var x=L[S.xi],p=x.pst!=null?permit(x.pst,x.pdays):null,cs=extCars(x);h+='<button class="back" data-a="xlist">‹ رجوع للقائمة</button><div class="card"><h2>'+esc(x.name)+'</h2>'+kv('الوظيفة',x.job)+kv('الرقم القومي',x.nid)+kv('تاريخ الميلاد',dmy(x.birth))+kv('محل الميلاد',x.bplace)+kv('العنوان',x.addr)+kv('المؤهل',x.qual)+kv('التليفون',x.phone)+kv('جهة التردد',x.freq)+kv('رقم البوابة',x.gate)+(x.note?kv('ملاحظات',x.note):'')+'</div>';
  if(p)h+='<div class="card"><h2>التصريح</h2>'+kv('تاريخ التجديد',dmy(x.pst))+kv('ينتهي',dmy(p.end))+'<div class="kv"><span>الحالة</span>'+pBadge(p)+'</div></div>';
  if(cs.length){h+='<div class="card"><h2>السيارة (مربوطة بالاسم - راجعها)</h2><div class="kv" data-tab="cars" style="cursor:pointer"><span>فتح قائمة السيارات</span><b>‹</b></div>';cs.forEach(function(c){var q=permit(c.pst,c.pdays);h+=kv('رقم السيارة',c.plate)+kv('النوع',c.type+' '+c.color)+kv('البوابة',c.gate)+kv('تاريخ تجديد تصريح السيارة',dmy(c.pst))+kv('ينتهي',dmy(q.end))+'<div class="kv"><span>الحالة</span>'+pBadge(q)+'</div>'});h+='</div>'}
  return shell(x.name,h,true,'<button class="btn" data-a="xexp">تصدير PDF</button>')}
 h+='<div class="card"><h2>إضافي القوة ('+L.length+')</h2><p class="note" style="margin:10px 14px">مش محسوبين في عدد الموظفين ولا الحضور ولا الخصومات. للقراءة بس من الإكسل.</p>';
 L.forEach(function(x,i){var cs=extCars(x);h+='<div class="row" data-xi="'+i+'"><div class="g"><div class="n">'+esc(x.name)+'</div><div class="s">'+esc(x.job)+(cs.length?' - سيارة '+esc(cs[0].plate):'')+'</div></div><span class="badge">فتح</span></div>'});
 if(!L.length)h+='<div class="empty">مفيش بيانات. حدّث من Drive</div>';
 return shell('إضافي القوة',h+'</div>',true)}
function rpOpts(L,sel){return L.map(function(x){return'<option value="'+x[0]+'"'+(String(x[0])===String(sel)?' selected':'')+'>'+esc(x[1])+'</option>'}).join('')}
function vRep(){var R=S.rp||(S.rp={t:'emp',emp:'',car:'',from:'',to:''}),d=S.data,h='<div class="card"><h2>تقارير PDF</h2><div style="padding:8px 14px"><label>نوع التقرير</label><select id="rt" style="width:100%;font:inherit;padding:8px;margin:4px 0 8px">'+rpOpts([['emp','تقرير عن موظف'],['car','تقرير عن سيارة'],['res','الاستقالات'],['term','الاستغناءات'],['dep','تقرير عن قسم'],['all','تقرير عن كل الموظفين النشطين'],['allv','الاستقالات والاستغناءات']],R.t)+'</select>';
 if(R.t==='emp')h+='<label>الموظف</label><select id="re" style="width:100%;font:inherit;padding:8px;margin:4px 0 8px"><option value="">- اختار -</option>'+rpOpts(d.emps.map(function(e,i){return[i,e.name+(e.code?' - '+e.code:'')+(e.inactive?' (أرشيف)':'')]}),R.emp)+'</select>';
 if(R.t==='dep'){var dpn=[];d.emps.forEach(function(e){if(!e.inactive){var k=e.dept||'بدون قسم';if(dpn.indexOf(k)<0)dpn.push(k)}});h+='<label>القسم</label><select id="rd" style="width:100%;font:inherit;padding:8px;margin:4px 0 8px"><option value="">- اختار -</option>'+rpOpts(dpn.map(function(k){return[k,k]}),R.dep)+'</select>'}
 if(R.t==='car')h+='<label>السيارة</label><select id="rc" style="width:100%;font:inherit;padding:8px;margin:4px 0 8px"><option value="">- اختار -</option>'+rpOpts((d.cars||[]).map(function(c){return[c.plate,c.plate+' - '+c.type]}),R.car)+'</select>';
 h+='<label>من تاريخ</label><input type="date" id="rf" value="'+esc(R.from)+'" style="width:100%;font:inherit;padding:8px;margin:4px 0 8px;box-sizing:border-box"><label>إلى تاريخ</label><input type="date" id="rto" value="'+esc(R.to)+'" style="width:100%;font:inherit;padding:8px;margin:4px 0 8px;box-sizing:border-box">'+((R.t==='emp'||R.t==='dep'||R.t==='all')?secBoxes(R):'')+'<p class="note">بعد العرض اضغط «طباعة / حفظ PDF» واختار «حفظ كـ PDF».</p></div></div>';
 return shell('تقارير PDF',h,true,'<button class="btn" data-a="rgo">عرض التقرير / PDF</button>')}
var SECS=[['info','البيانات الأساسية'],['att','ملخص الحضور (أعداد الأيام)'],['abs','الغياب (تفصيل الأيام)'],['lv','الإجازات (تفصيل الأيام)'],['rest','الراحات (تفصيل الأيام)'],['pen','الجزاءات'],['adv','السلف'],['perm','التصريح والسيارة'],['sal','المرتب (مرجع)']],SDEF={info:1,att:1,abs:1,lv:1,rest:1,pen:1,adv:0,perm:1,sal:0},SG={abs:['abs','absx'],lv:['lv','lvb','lvj'],rest:['rest','restn']};
function secBoxes(R){R.sec=R.sec||Object.assign({},SDEF);return'<label>الأجزاء اللي تدخل في التقرير</label>'+SECS.map(function(x){return'<label style="display:flex;gap:10px;align-items:center;padding:6px 0"><input type="checkbox" data-sec="'+x[0]+'"'+(R.sec[x[0]]?' checked':'')+' style="width:22px;height:22px"> '+x[1]+'</label>'}).join('')}
function readSec(root,R){R.sec=R.sec||Object.assign({},SDEF);root.querySelectorAll('[data-sec]').forEach(function(c){R.sec[c.dataset.sec]=c.checked})}
function secReport(EL,R,single,f,t,per,lab,tb){var d=S.data,sec=R.sec||SDEF,inR=function(ms){return ms!=null&&(f==null||ms>=f)&&(t==null||ms<=t)},rb={};
 Object.keys(d.days||{}).sort().forEach(function(dk){var ms=Date.parse(dk+'T00:00:00Z');if(!inR(ms))return;((d.days[dk].recs)||[]).forEach(function(r){(rb[r.k]=rb[r.k]||[]).push({ms:ms,s:r.s,d:r.d||''})})});
 var rows=function(e,tp){var rc=rb[ekey(e)]||[],p=permit(e.pst,e.pdays),o=[];
  if(tp==='info')return[[e.code,e.dept,e.job,dmy(e.hire),e.inactive?'غير نشط':'نشط',e.nid,e.phone,dmy(e.birth),e.addr,e.qual,e.mil,e.milend]];
  if(tp==='att'){var cn={};rc.forEach(function(r){cn[r.s]=(cn[r.s]||0)+1});return[Object.keys(lab).map(function(x){return cn[x]||0})]}
  if(SG[tp]){rc.forEach(function(r){if(SG[tp].indexOf(r.s)>=0)o.push([dmy(r.ms),lab[r.s]||r.s,r.d])});return o}
  if(tp==='pen')return(e.pens||[]).filter(function(v){return v.d==null||inR(v.d)}).map(function(v){return[dmy(v.d),v.n,v.r]});
  if(tp==='adv')return(e.advs||[]).filter(function(v){return v.d==null||inR(v.d)}).map(function(v){return[v.t||'سلفة',fmt(v.a),v.k,v.st,dmy(v.d),v.n]});
  if(tp==='perm')return[[e.pno,e.pgate,dmy(e.pst),dmy(p.end),p.st==='expired'?'منتهي':p.st==='soon'?'قارب':p.st==='ok'?'ساري':'بدون تصريح',evh(e)]];
  if(tp==='sal')return(e.pays&&e.pays.length?e.pays:(e.pay?[e.pay]:[])).map(function(y){return[y.mon,fmt(y.base),fmt(y.abs),fmt(y.adv),fmt(y.ins),fmt(y.net)]});return o};
 var hd={info:['الكود','القسم','الوظيفة','تاريخ التعيين','الحالة','الرقم القومي','التليفون','تاريخ الميلاد','العنوان','المؤهل','الخدمة العسكرية','انتهاء الخدمة'],att:Object.keys(lab).map(function(x){return lab[x]}),abs:['التاريخ','الحالة','القسم في التقرير'],lv:['التاريخ','الحالة','القسم في التقرير'],rest:['التاريخ','الحالة','القسم في التقرير'],pen:['التاريخ','الأيام','السبب'],adv:['النوع','المبلغ','الفئة','الحالة','التاريخ','ملاحظة'],perm:['رقم التصريح','البوابة','تاريخ التجديد','ينتهي','الحالة','السيارة'],sal:['الشهر','الأساسي','خصم الغياب','سلفة','تأمينات','الصافي']};
 var chosen=SECS.filter(function(x){return sec[x[0]]});if(!chosen.length)return null;
 var H=single?'<h1>تقرير موظف</h1><h2>'+esc(EL[0].name)+'</h2>':'<h1>'+(R.t==='dep'?'تقرير قسم: '+esc(R.dep):'تقرير كل الموظفين النشطين')+'</h1><h2>عدد الموظفين: '+EL.length+'</h2>';
 H+='<p>'+per+'</p><p class="small">الأجزاء: '+chosen.map(function(x){return x[1]}).join(' - ')+'</p>';
 chosen.forEach(function(x){var tp=x[0],T=[];
  if(single){T=rows(EL[0],tp);H+='<h3>'+x[1]+'</h3>';if(!T.length)H+='<p>لا يوجد</p>';else if(T.length===1&&(tp==='info'||tp==='att'||tp==='perm'))H+=tb(hd[tp].map(function(h,i){return[h,T[0][i]]}),['البند','القيمة']);else H+=tb(T,hd[tp])}
  else{EL.forEach(function(e){rows(e,tp).forEach(function(r){T.push([e.name].concat(r))})});H+='<h3>'+x[1]+' ('+T.length+')</h3>';if(!T.length)H+='<p>لا يوجد</p>';else H+=tb(T,['الاسم'].concat(hd[tp]))}});
 return H}
function rpHtml(){var R=S.rp,d=S.data,f=R.from?Date.parse(R.from+'T00:00:00Z'):null,t=R.to?Date.parse(R.to+'T00:00:00Z'):null,per=(R.from||R.to)?'الفترة: '+(f!=null?dmy(f):'من البداية')+' إلى '+(t!=null?dmy(t):'النهاردة'):'كل الفترات',H='',tb=function(rows,hd){return'<table><tr>'+hd.map(function(x){return'<th>'+x+'</th>'}).join('')+'</tr>'+rows.map(function(r){return'<tr>'+r.map(function(x){return'<td>'+esc(x==null||x===''?'-':x)+'</td>'}).join('')+'</tr>'}).join('')+'</table>'};
 var inR=function(ms){return ms!=null&&(f==null||ms>=f)&&(t==null||ms<=t)};
 var lab={pres:'حضور',abs:'غياب بدون إذن',absx:'غياب بإذن',lv:'إجازة اعتيادي',lvb:'إجازة بدل سهر',lvj:'إجازة جواز',rest:'راحة',restn:'راحة مبيت',oth:'حالة أخرى (من الإكسل)'};
 if(R.t==='emp'||R.t==='dep'||R.t==='all'){var EL=R.t==='emp'?(d.emps[+R.emp]?[d.emps[+R.emp]]:[]):d.emps.filter(function(e){return !e.inactive&&(R.t==='all'||(e.dept||'بدون قسم')===R.dep)});if(!EL.length)return null;H=secReport(EL,R,R.t==='emp',f,t,per,lab,tb)}
 else if(R.t==='ext'){var x=(d.ext||[])[+R.xi];if(!x)return null;var xp=x.pst!=null?permit(x.pst,x.pdays):null,xc=extCars(x);H='<h1>تقرير إضافي القوة</h1><h2>'+esc(x.name)+'</h2>'+tb([['الوظيفة',x.job],['الرقم القومي',x.nid],['تاريخ الميلاد',dmy(x.birth)],['محل الميلاد',x.bplace],['العنوان',x.addr],['المؤهل',x.qual],['التليفون',x.phone],['تاريخ تجديد التصريح',dmy(x.pst)],['ينتهي',xp?dmy(xp.end):'-'],['السيارة',xc.map(function(c){return c.plate}).join('، ')]],['البند','القيمة'])}
 else if(R.t==='ph'){var PL=phList(R.phf),PT={with:'معاهم تصريح هواتف',none:'ليس معهم تصريح هواتف',expired:'تصريح الهواتف منتهي',soon:'تصريح الهواتف قرب الانتهاء'};H='<h1>تصريح دخول الهواتف</h1><h2>'+PT[R.phf]+' - العدد: '+PL.length+'</h2>'+tb(PL.map(function(x,i){return[i+1,x[0].name,x[0].code,x[0].dept,x[0].phs!=null?dmy(x[0].phs):'-',x[0].phe!=null?dmy(x[0].phe):'-',x[2]]}),['م','الاسم','الكود','القسم','البداية','النهاية','الحالة'])}
 else if(R.t==='car'){var c=(d.cars||[]).filter(function(x){return x.plate===R.car})[0];if(!c)return null;var q=permit(c.pst,c.pdays),dn=d.emps.filter(function(e){return evh(e)===c.plate}).map(function(e){return e.name});if(c.dname&&dn.indexOf(c.dname)<0)dn.push(c.dname);
  H='<h1>تقرير سيارة</h1><h2>'+esc(c.plate)+'</h2>'+tb([['النوع',c.type],['اللون',c.color],['الاستخدام',c.use],['البوابة',c.gate],['رقم التصريح',c.pno],['تاريخ التجديد',dmy(c.pst)],['المدة (يوم)',c.pdays],['ينتهي',dmy(q.end)],['الحالة',q.st==='expired'?'منتهي':q.st==='soon'?'قارب':q.st==='ok'?'ساري':'بدون تصريح'],['السواقين',dn.join('، ')]],['البند','القيمة'])}
 else{var L=d.emps.filter(function(e){return e.inactive&&e.reason&&inR(e.inactiveAt)&&(R.t==='allv'||(R.t==='res')===(e.reason==='res'))}).sort(function(a,b){return a.inactiveAt-b.inactiveAt});
  H='<h1>'+(R.t==='res'?'تقرير الاستقالات':R.t==='term'?'تقرير الاستغناءات':'تقرير الاستقالات والاستغناءات')+'</h1><p>'+per+' - العدد: '+L.length+'</p>'+tb(L.map(function(e,i){return[i+1,e.name,e.code,e.dept,e.job,dmy(e.inactiveAt),e.reason==='res'?'استقالة':'استغناء']}),['م','الاسم','الكود','القسم','الوظيفة','التاريخ','النوع'])}
 return H+'<p class="small">طُبع في '+dmy(today())+'</p>'}
function expSheet(){var e=S.data.emps[S.emp],R={t:'emp',emp:S.emp,from:'',to:'',sec:{info:1,att:1,abs:1,lv:1,rest:1,pen:1,adv:1,perm:1,sal:1}},ov=document.createElement('div');ov.id='xsh';ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:20;display:flex;align-items:flex-end;direction:rtl';var I='style="width:100%;font:inherit;padding:8px;margin:4px 0 8px;box-sizing:border-box"';
 ov.innerHTML='<div style="background:#fff;width:100%;border-radius:16px 16px 0 0;max-height:92vh;overflow:auto;padding:14px 14px 0"><b>تصدير PDF - '+esc(e.name)+'</b><br><label>من تاريخ (اختياري)</label><input type="date" id="xf" '+I+'><label>إلى تاريخ (اختياري)</label><input type="date" id="xt" '+I+'>'+secBoxes(R)+'<div style="position:sticky;bottom:0;background:#fff;padding:10px 0;display:flex;gap:8px"><button class="btn" id="xgo">عرض التقرير / PDF</button><button class="btn sec" id="xcl">إلغاء</button></div></div>';document.body.appendChild(ov);
 ov.querySelector('#xcl').onclick=function(){ov.remove()};ov.querySelector('#xgo').onclick=function(){readSec(ov,R);R.from=ov.querySelector('#xf').value;R.to=ov.querySelector('#xt').value;S.rp=R;repShow()}}
function repShow(){var H=rpHtml();if(!H)return alert('اختار الموظف أو السيارة أو القسم الأول، وعلّم جزء واحد على الأقل');var ov=document.createElement('div');ov.id='rep';ov.style.cssText='position:fixed;inset:0;background:#fff;z-index:30;overflow:auto;padding:14px;direction:rtl';ov.innerHTML='<div class="rbody">'+H+'</div><div class="noprint" style="position:sticky;bottom:0;display:flex;gap:8px;padding:10px 0;background:#fff"><button class="btn" id="rpp">طباعة / حفظ PDF</button><button class="btn sec" id="rpx">إغلاق</button></div>';document.body.appendChild(ov);ov.querySelector('#rpx').onclick=function(){ov.remove()};ov.querySelector('#rpp').onclick=function(){window.print()}}
function vCars(){var h='<div class="card"><h2>تصاريح العربيات</h2>';S.data.cars.forEach(function(c){var p=permit(c.pst,c.pdays);
 h+='<div class="row"><div class="g"><div class="n">'+esc(c.plate)+'</div><div class="s">'+esc(c.type)+' '+esc(c.color)+' - '+esc(c.use)+'<br>ينتهي '+dmy(p.end)+(function(){var dn=[],nm={};S.data.emps.forEach(function(e,i){if(!e.inactive&&evh(e)===c.plate){nm[e.name]=1;dn.push('<span data-emp="'+i+'" style="color:#1b6b8a;text-decoration:underline">'+esc(e.name)+'</span>')}});if(c.dname&&!nm[c.dname])dn.push(esc(c.dname));return dn.length?'<br>السواق: '+dn.join('، '):''})()+'</div></div>'+pBadge(p)+'<button class="badge" data-a="cexp" data-plate="'+esc(c.plate)+'">PDF</button></div>'});
 return shell('السيارات',h+'</div>')}
function vAtt(){var h='<div class="card"><h2>ملخص الحضور والخصم</h2>';S.data.emps.forEach(function(e,i){if(e.inactive)return;var s=e.sum||{};
 h+='<div class="row" data-emp="'+i+'"><div class="g"><div class="n">'+esc(e.name)+'</div><div class="s">حضور '+fmt(s.pres)+' - اعتيادي '+fmt(s.ann)+' - غياب '+fmt(s.abs)+'</div></div>'+(s.ded?'<span class="badge red">خصم '+s.ded+'</span>':'<span class="badge">0</span>')+'</div>'});
 return shell('الحضور',h+'</div>')}
function isStandalone(){try{return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(x){return false}}
function pcLast(){var a=(S.data.pclose||[]).slice().sort(function(x,y){return x.end<y.end?-1:1});return a[a.length-1]||null}
function pcNext(e){return iso(Date.parse(e+'T00:00:00Z')+86400000)}
function pcSync(nd){try{var f=(nd.dates&&nd.dates[0]||'').split('/');if(f.length<2)return;(nd.pclose||[]).forEach(function(c){if(c.st!=='pending')return;var y=+c.end.slice(0,4),st=(f[2]||y)+'-'+('0'+f[1]).slice(-2)+'-'+('0'+f[0]).slice(-2);if(f.length<3&&Date.parse(st+'T00:00:00Z')<Date.parse(c.end+'T00:00:00Z')-180*86400000)st=(y+1)+st.slice(4);if(st>c.end)c.st='applied'})}catch(x){}}
function pcCard(){var L=pcLast(),h='<div class="card"><h2>إقفال الفترة</h2><div style="padding:8px 14px">';
 if(L)h+='<p class="note">آخر إقفال: حتى '+dayDmy(L.end)+' - الفترة الحالية بتبدأ '+dayDmy(pcNext(L.end))+' ومفتوحة (من غير تاريخ نهاية). '+(L.st==='applied'?'اتطبق في الإكسل.':'<b>لسه مستني يتطبق في الإكسل.</b>')+'</p>';
 else h+='<p class="note">مفيش إقفال متسجل في التطبيق. الفترة بتتحدد من الإكسل.</p>';
 h+='<label class="note">تاريخ آخر يوم في الفترة اللي هتتقفل</label><input type="date" id="pce" value="'+(L?'':iso(today()-86400000))+'" style="width:100%;font-size:18px;padding:10px;box-sizing:border-box"><button class="btn" data-a="pcl">إقفال الفترة</button>';
 if(L)h+='<button class="btn sec" data-a="pcs">إرسال طلب الإقفال على واتساب</button>'+(L.st==='pending'?'<button class="btn dng" data-a="pcu">إلغاء آخر إقفال</button>':'');
 return h+'<p class="note">الإقفال بيتسجل في التطبيق فورًا. الإكسل بيتحدث لما تبعت الطلب وتتأكد منه، والتطبيق بيعرف بنفسه لما الملف الجديد يتحمل.</p></div></div>'}
function vMore(){return shell('المزيد',gCard()+pcCard()+'<div class="card"><h2>الملفات</h2><div style="padding:8px 14px"><button class="btn" data-a="dayadd">إدخال حضور يوم (لصق التقرير)</button><button class="btn" data-a="fp">البصمة: عرض / استيراد</button><button class="btn" data-tab="ph">تصريح الهواتف: مين معاه ومين لا</button><button class="btn" data-tab="al">تنبيهات الموارد البشرية ('+alNum()+')</button><button class="btn" data-a="ids">بطاقات الهوية والمسوغات</button><p class="note">صور المسوغات: '+ndocs()+'</p><button class="btn sec" data-a="rep">تقارير PDF</button><button class="btn sec" data-a="ext">إضافي القوة ('+(S.data.ext||[]).length+')</button><button class="btn sec" data-a="arch">الأرشيف ('+S.data.emps.filter(function(e){return e.inactive}).length+')</button><button class="btn" data-a="import">استيراد من ملف Excel</button><button class="btn sec" data-a="export">نسخة احتياطية مشفرة</button><button class="btn sec" data-a="restore">استرجاع نسخة احتياطية</button>'+(prevInfo()?'<button class="btn sec" data-a="prev">رجوع للنسخة قبل آخر استيراد ('+dmy(prevInfo().at)+')</button>':'')+'<input type="file" id="f" hidden></div></div>'+
 '<div class="card"><h2>التطبيق والتخزين</h2><div style="padding:8px 14px">'+(isStandalone()?'<p class="note">التطبيق مثبت وبيفتح من الأيقونة ✓</p>':(S.ip?'<button class="btn" data-a="install">تثبيت التطبيق على الشاشة الرئيسية</button>':'<p class="note">للتثبيت: من قايمة Chrome (⋮) اختار «تثبيت التطبيق» أو «Add to Home screen».</p>'))+'<p class="note">التخزين: '+(S.persist?'دائم ✓':'غير مضمون. ثبّت التطبيق عشان البيانات متتمسحش.')+'</p><p class="note">يشتغل من: '+esc(location.protocol==='file:'||location.protocol==='content:'?'ملف محلي (مش الأفضل)':location.host)+'</p></div></div><div class="card"><h2>الأمان</h2><div style="padding:8px 14px"><p class="note">'+(S.nostore?'تنبيه: المتصفح مش بيسمح بالحفظ هنا، والبيانات هتتمسح لما تقفل الصفحة. خد نسخة احتياطية مشفرة.':'')+'</p><p class="note">البيانات متشفرة على الموبايل ده بس، ومبتتبعتش لأي مكان. لو نسيت الباسورد مفيش طريقة لاسترجاعها.</p><button class="btn sec" data-a="demo">تحميل بيانات تجريبية</button><button class="btn dng" data-a="wipe">مسح كل البيانات من الموبايل</button></div></div>'+devCard()+'<div class="note" style="text-align:center">الإصدار: '+VER+'</div><div id="msg" class="note"></div>')}
function devCard(){var o=S.data&&S.data.emps.filter(isOwner)[0];return o?'<div class="devc"><span class="vtag">مطور التطبيق</span><div class="devn">'+esc(o.name)+'</div><div class="devs">مدير الموارد البشرية - تصميم وتطوير التطبيق</div></div>':''}
function warnBox(){var w='';if(S.nostore)w+='المتصفح مش بيحفظ بيانات هنا، فأي حاجة هتتمسح لما تقفل الصفحة. ';if(/; wv\)|FBAN|FBAV|Instagram|Line\//.test(navigator.userAgent))w+='انت فاتح التطبيق جوه تطبيق تاني (زي واتساب)، وده بيمسح البيانات. افتح الرابط في Chrome نفسه. ';if(/^(file|content):/.test(location.protocol))w+='ده نسخة ملف مش العنوان الصح. افتح التطبيق من الأيقونة أو من https://mk8759109-hr.github.io/ ';return w?'<div class="warn">'+esc(w)+'</div>':''}
function vLogin(){if(!(window.crypto&&crypto.subtle))return'<div class="login"><h1>شؤون العاملين</h1><p class="note">المتصفح ده مش بيدعم التشفير في الوضع ده. افتح الملف من تطبيق الملفات بمتصفح Chrome، أو من الرابط على الإنترنت.</p></div>';var has=!!lget();
 return'<div class="login"><h1>شؤون العاملين</h1>'+warnBox()+(S.share?'<p class="note">الملف المشترك جاهز. افتح بالباسورد وهيتستورد تلقائي.</p>':'')+'<p class="note">'+(has?'اكتب الباسورد لفتح البيانات':'أول مرة: اختار باسورد للتطبيق. هتحتاجه كل مرة، ومش هينفع نسترجعه.')+'</p><input type="password" id="pw" placeholder="الباسورد" autocomplete="'+(has?'current-password':'new-password')+'">'+
 (has?'':'<input type="password" id="pw2" placeholder="أعد كتابة الباسورد">')+'<div class="err" id="err"></div><button class="btn" data-a="login">'+(has?'فتح':'إنشاء')+'</button></div>'}
function mig(){var d=S.data,ch=false;if(d&&d.days)Object.keys(d.days).forEach(function(k){(d.days[k].recs||[]).forEach(function(r){if(r.s==='lvy'){r.s='restn';ch=true}})});if(ch)save()}
var NK=null,OVD=0,OVSKIP=0,POPRM=false;
function navSnap(){return{hrn:1,tab:S.tab,emp:S.emp,xi:S.xi,dep:S.dep,dl:S.dl,miss:S.miss,alk:S.alk,phf:S.phf,rev:!!S.rev}}
function navSync(){if(!S.data){return}var sn=navSnap(),k=JSON.stringify(sn);if(k===NK)return;var first=NK===null;NK=k;try{if(first)history.replaceState(sn,'');else history.pushState(sn,'')}catch(x){}}
function ovList(){var r=[];for(var i=0;i<document.body.children.length;i++){var c=document.body.children[i];if(c.tagName==='DIV'&&c.id!=='app'&&c.style&&c.style.position==='fixed')r.push(c)}return r}
try{new MutationObserver(function(ms){ms.forEach(function(m){for(var i=0;i<m.addedNodes.length;i++){var n=m.addedNodes[i];if(n.tagName==='DIV'&&n.style&&n.style.position==='fixed'){OVD++;try{history.pushState({hrov:1},'')}catch(x){}}}
for(var j=0;j<m.removedNodes.length;j++){var r=m.removedNodes[j];if(r.tagName==='DIV'&&r.style&&r.style.position==='fixed'){if(POPRM){POPRM=false;continue}if(OVD>0){OVD--;OVSKIP++;try{history.back()}catch(x){}}}}})}).observe(document.body,{childList:true})}catch(x){}
window.addEventListener('popstate',function(e){if(OVSKIP>0){OVSKIP--;return}var o=ovList();if(o.length){OVD=Math.max(0,OVD-1);POPRM=true;o[o.length-1].remove();return}
var st=e.state;if(!S.data)return;if(st&&st.hrn){S.tab=st.tab;S.emp=st.emp;S.xi=st.xi;S.dep=st.dep;S.dl=st.dl;S.miss=st.miss;S.alk=st.alk;S.phf=st.phf;if(!st.rev)S.rev=null;NK=JSON.stringify(navSnap());window.scrollTo(0,0);render()}else{S.tab='home';S.emp=null;S.xi=null;S.rev=null;NK=JSON.stringify(navSnap());render();try{history.replaceState(navSnap(),'')}catch(x){}}});function render(){mig();
var h;if(!S.data)h=vLogin();else if(S.emp!=null)h=vEmp();else h={home:vHome,ph:vPh,al:vAl,alx:vAlx,miss:vMiss,dl:vDl,dep:vDep,ext:vExt,rep:vRep,emps:vEmps,cars:vCars,att:vAtt,more:vMore,arch:vArch,day:vDay,fp:vFp,ids:vIds}[S.tab]();app.innerHTML=h;document.body.classList.toggle('vipp',!!(S.data&&S.emp!=null&&isOwner(S.data.emps[S.emp])));navSync();touch();loadAv()}
function msg(t){var m=document.getElementById('msg');if(m)m.textContent=t}
function lock(){var ov=document.getElementById('ov');if(ov)ov.remove();S.dkey=null;S.data=null;S.pass=null;S.emp=null;S.tab='home';S.q='';render()}
function touch(){clearTimeout(S.timer);if(S.data)S.timer=setTimeout(lock,120000)}
function dl(name,txt){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},500)}
async function keepPrev(){if(S.data&&S.pass){try{localStorage.setItem(PKEY,JSON.stringify({at:Date.now(),t:await seal(S.data,S.pass)}))}catch(x){}}}
function prevInfo(){try{var o=JSON.parse(localStorage.getItem(PKEY)||'null');return o&&o.at?o:null}catch(x){return null}}
async function applyImport(buf){var old=S.data,nd=importBook(buf),imgs={},inote='';
 try{imgs=await cardImages(buf)}catch(x){inote=x.message==='nods'?'المتصفح مش بيدعم قراءة صور البطاقات':'تعذر قراءة صور البطاقات'}
 if(old&&old.emps){var m={};old.emps.forEach(function(o){m[o.code+'|'+o.name]=o});nd.dsalt=old.dsalt;if(old.pclose)nd.pclose=old.pclose;pcSync(nd);if(old.days)nd.days=old.days;if(old.fp)nd.fp=old.fp;nd.emps.forEach(function(e){var o=m[e.code+'|'+e.name];if(!o)return;if(o.docs)e.docs=o.docs;if(o.cimg)e.cimg=o.cimg;if(o.photo)e.photo=o.photo;if(o.veh)e.veh=o.veh;if(o.pent)e.pent=o.pent;if(o.inactive&&!nd.reg){e.inactive=true;if(o.inactiveAt!=null)e.inactiveAt=o.inactiveAt;if(o.reason)e.reason=o.reason}});if(!nd.dsalt)delete nd.dsalt}
 nd.days=nd.days||{};if(nd.xdays){Object.keys(nd.xdays).forEach(function(dk4){var xr4=nd.xdays[dk4],xk={};xr4.forEach(function(r){if(r.k)xk[r.k]=1});var dy=nd.days[dk4]||{recs:[],at:Date.now()};dy.recs=(dy.recs||[]).filter(function(r){return r.src!=='x'&&!(r.k&&xk[r.k])}).concat(xr4);nd.days[dk4]=dy});delete nd.xdays}
 await dkey();nd.dsalt=S.data.dsalt;
 for(var bi in imgs){var ee2=nd.emps[+bi];if(!ee2)continue;var old2=ee2.cimg;ee2.cimg={};for(var sd in imgs[bi]){var nid2=rid();await dput(nid2,await encDoc(imgs[bi][sd]));ee2.cimg[sd]=nid2;if(old2&&old2[sd])await ddel(old2[sd])}}
 nd.imgNote=inote;await keepPrev();S.data=nd;await save();return nd}
async function importShared(){S.share=false;try{history.replaceState(null,'',location.pathname)}catch(x){}
 try{var c=await caches.open('hr-share'),rs=await c.match('shared.xlsx');if(!rs){S.flash='مفيش ملف مشترك';return}var nd=await applyImport(await rs.arrayBuffer());await c.delete('shared.xlsx');S.flash='تم استيراد الملف المشترك: '+nd.emps.length+' موظف. لو في مشكلة: المزيد > رجوع للنسخة السابقة'}
 catch(x){S.flash='تعذر استيراد الملف المشترك: '+x.message}}
function pick(mode){var f=document.getElementById('f');f.value='';f.accept=mode==='import'?'.xlsx':(mode==='fp'?'.xls,.xlsx,.csv':'*/*');f.onchange=async function(){var fl=f.files[0];if(!fl)return;
 try{msg('جاري القراءة...');if(mode==='fp'){var T0=Date.now();var nf=parseFp(await fl.arrayBuffer());await keepPrev();S.data.fp=mergeFp(nf);await save();window.__fpms=Date.now()-T0;S.tab='fp';S.flash='تم استيراد البصمة: '+nf.rows+' صف، '+nf.valid+' بصمة صالحة، '+Object.keys(nf.codes).length+' كود'+(nf.bad?'، '+nf.bad+' صف مش مفهوم وقته':'')}else if(mode==='import'){await applyImport(await fl.arrayBuffer())}else{var ob=await open(await fl.text(),S.pass);await dclear();S.dkey=null;if(ob&&ob.v===2&&ob.docs){S.data=ob.data;for(var k4 in ob.docs)await dput(k4,await encDoc(ob.docs[k4]))}else S.data=ob}
  await save();if(mode!=='fp')S.tab='home';render()}catch(x){msg('تعذر: '+x.message)}};f.click()}
app.addEventListener('change',async function(e){var tg=e.target;if(tg.id==='dsel'){S.hday=tg.value;return render()}
 if(tg.id==='fpsel'){S.fpm=tg.value;return render()}
 if(tg.id==='idsel'){S.idf=tg.value;return render()}
 if(tg.id==='rt'){S.rp=S.rp||{};S.rp.t=tg.value;return render()}
 if(tg.id==='re'){S.rp.emp=tg.value;return}
 if(tg.id==='rc'){S.rp.car=tg.value;return}
 if(tg.id==='rd'){S.rp.dep=tg.value;return}
 if(tg.dataset&&tg.dataset.sec!=null){S.rp.sec=S.rp.sec||Object.assign({},SDEF);S.rp.sec[tg.dataset.sec]=tg.checked;return}
 if(tg.id==='rf'){S.rp.from=tg.value;return}
 if(tg.id==='rto'){S.rp.to=tg.value;return}
 if(tg.id==='vsel'){var ev=S.data.emps[S.emp];if(tg.value)ev.veh=tg.value;else delete ev.veh;await save();return render()}
 if(tg.dataset&&tg.dataset.rv){var Rv2=S.rev,d2=Rv2.depts[+tg.dataset.d],w2=d2.rows[+tg.dataset.r],k2=tg.dataset.rv;
  if(k2==='dn')d2.name=tg.value;else if(k2==='inc'){w2.inc=tg.checked}else if(k2==='st')w2.st=tg.value;else if(k2==='lk'){w2.k=tg.value===''?null:+tg.value;if(w2.k!=null)w2.how='chk'}
  if(k2==='lk'||k2==='inc')render();return}
 if(e.target.id==='dcam'||e.target.id==='dgal'){var ee=S.data.emps[S.emp],fl=Array.prototype.slice.call(e.target.files),dm=document.getElementById('dmsg'),ok=0;ee.docs=ee.docs||[];
 for(var q=0;q<fl.length;q++){if(ee.docs.length>=12){dm.textContent='وصلت للحد الأقصى (12 صورة)';break}try{dm.textContent='جاري الحفظ '+(q+1)+'/'+fl.length;var du=await shrink(fl[q]),id=rid();await dput(id,await encDoc(du));ee.docs.push({id:id,at:today()});ok++}catch(x){dm.textContent='تعذر: '+x.message}}
 if(ok){await save();render()}return}
 if(e.target.id==='per'){S.per=e.target.value;render()}});
app.addEventListener('input',function(e){if(e.target.id==='dtx')S.dtext=e.target.value;if(e.target.id==='q'){S.q=e.target.value;document.getElementById('list').innerHTML=listEmps()}touch()});
app.addEventListener('click',async function(e){touch();S.flash=null;var t=e.target.closest('[data-tab],[data-emp],[data-a],[data-day],[data-dl],[data-dep],[data-xi],[data-miss],[data-al]');if(!t)return;
 if(t.dataset.al!=null&&!t.dataset.emp&&!t.dataset.a){S.alk=t.dataset.al;S.tab='alx';S.emp=null;window.scrollTo(0,0);return render()}
 if(t.dataset.miss!=null){S.miss=t.dataset.miss;S.tab='miss';S.emp=null;window.scrollTo(0,0);return render()}
 if(t.dataset.xi!=null){S.xi=+t.dataset.xi;return render()}
 if(t.dataset.dep!=null&&!t.dataset.emp&&!t.dataset.a&&!t.dataset.tab){S.dep=t.dataset.dep;S.tab='dep';S.emp=null;window.scrollTo(0,0);return render()}
 if(t.dataset.dl){S.dl={s:t.dataset.dl.split(','),d:t.dataset.dd,n:t.dataset.dn};S.tab='dl';S.emp=null;window.scrollTo(0,0);return render()}
 if(t.dataset.tab){S.tab=t.dataset.tab;S.emp=null;S.rev=null;return render()}
 if(t.dataset.day){S.hday=t.dataset.day;return render()}
 if(t.dataset.emp!=null){S.emp=+t.dataset.emp;S.deact=false;return render()}
 var a=t.dataset.a;
 if(a==='back'){if(S.tab==='alx'&&S.emp==null){S.tab='al';S.deact=false;return render()}
 if(S.tab==='ext'&&S.xi!=null&&S.emp==null){S.xi=null;return render()}if(S.emp==null&&S.tab==='ids')S.tab=S.idb||'more';else if(S.emp==null&&(S.tab==='fp'||S.tab==='ext'||S.tab==='rep'))S.tab='more';if(S.tab==='day'){if(S.rev)S.rev=null;else S.tab='home'}if((S.tab==='dl'||S.tab==='dep'||S.tab==='miss'||S.tab==='al'||S.tab==='ph')&&S.emp==null)S.tab='home';S.emp=null;S.deact=false;return render()}
 if(a==='pcam'||a==='pgal'){var fi=document.getElementById(a==='pcam'?'dcam':'dgal');fi.value='';return fi.click()}
 if(a==='avset'){return avSheet()}
 if(a==='padd'){return pSheet()}
 if(a==='pdel'){if(!confirm('حذف التصريح؟'))return;var ee=S.data.emps[S.emp];ee.pent=(ee.pent||[]).filter(function(x){if(String(x.at)===t.dataset.id){if(x.img)ddel(x.img);return false}return true});await save();return render()}
 if(a==='vdoc'){var tx=await dget(t.dataset.id);if(!tx)return alert('الصورة مش موجودة. حدّث من Drive من تحت المزيد');var im2;try{im2=await decDoc(tx)}catch(x){return alert('الصورة محتاجة تحديث من Drive (المزيد > تحديث من Drive الآن)')}var ov=document.createElement('div');ov.id='ov';ov.style.cssText='position:fixed;inset:0;background:#000;z-index:20;display:flex;flex-direction:column';ov.innerHTML='<button style="color:#fff;background:#222;border:0;padding:14px;font:inherit" id="ovx">إغلاق</button><img style="flex:1;min-height:0;object-fit:contain;width:100%">';ov.querySelector('img').src=im2;document.body.appendChild(ov);ov.querySelector('#ovx').onclick=function(){ov.remove()};return}
 if(a==='ddoc'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='تأكيد؟';return}var ee=S.data.emps[S.emp];ee.docs=ee.docs.filter(function(d){return d.id!==t.dataset.id});await ddel(t.dataset.id);await save();return render()}
 if(a==='install'&&S.ip){S.ip.prompt();S.ip=null;return render()}
 if(a==='prev'){var po=prevInfo();if(!po)return msg('مفيش نسخة سابقة');try{var pd=await open(po.t,S.pass);S.data=pd;await save();S.tab='home';S.flash='تم الرجوع للنسخة اللي قبل آخر استيراد';return render()}catch(x){return msg('تعذر: '+x.message)}}
 if(a==='fp'){S.tab='fp';S.emp=null;return render()}

 if(a==='pcl'){var pv=document.getElementById('pce').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(pv)){S.flash='اختار تاريخ آخر يوم في الفترة';return render()}var Lp=pcLast();if(Lp&&pv<=Lp.end){S.flash='التاريخ لازم يكون بعد آخر إقفال ('+dayDmy(Lp.end)+')';return render()}if(!t.dataset.sure){t.dataset.sure=1;t.textContent='هتتقفل الفترة حتى '+dayDmy(pv)+' - اضغط تاني للتأكيد';return}(S.data.pclose=S.data.pclose||[]).push({end:pv,at:Date.now(),st:'pending'});await save();S.flash='اتقفلت الفترة حتى '+dayDmy(pv)+'. الفترة الجديدة بتبدأ '+dayDmy(pcNext(pv))+'. ابعت الطلب على واتساب.';return render()}
 if(a==='pcu'){var Lu=pcLast();if(Lu&&Lu.st==='pending'){S.data.pclose=S.data.pclose.filter(function(c){return c!==Lu});await save();S.flash='اتلغى آخر إقفال'}return render()}
 if(a==='pcs'){var Ls=pcLast();if(!Ls)return;var tx='إقفال الفترة: آخر يوم في الفترة '+dayDmy(Ls.end)+'، والفترة الجديدة تبدأ '+dayDmy(pcNext(Ls.end))+' ومفتوحة. محتاج تطبيق الإقفال في ملف الإكسل.';if(navigator.share){try{await navigator.share({text:tx});return}catch(x){}}window.open('https://wa.me/?text='+encodeURIComponent(tx),'_blank');return}
 if(a==='gsync'){gSync(false);return}
 if(a==='ids'){S.idb=(S.tab==='al'?'al':'more');S.tab='ids';S.emp=null;S.idf='all';return render()}
 if(a==='fpimp')return pick('fp');
 if(a==='dayadd'){S.tab='day';S.rev=null;S.emp=null;return render()}
 if(a==='dayedit'){var dd0=S.hday&&S.data.days[S.hday]?S.hday:Object.keys(S.data.days).sort().reverse()[0];S.ddate=dd0;S.dtext='';S.tab='day';S.rev=null;return render()}
 if(a==='daydel'){if(!t.dataset.sure){t.dataset.sure=1;t.textContent='اضغط تاني للتأكيد';return}var dk0=S.hday&&S.data.days[S.hday]?S.hday:Object.keys(S.data.days).sort().reverse()[0];delete S.data.days[dk0];S.hday=null;await save();return render()}
 if(a==='parse'){S.dtext=document.getElementById('dtx').value;S.ddate=document.getElementById('ddate').value;var er3=document.getElementById('derr');if(!S.ddate){er3.textContent='اختار تاريخ اليوم';return}
  var pr=parseReport(S.dtext),n3=0;pr.depts.forEach(function(d){n3+=d.rows.length});if(!n3){er3.textContent='مفيش سطور حضور مفهومة في النص';return}
  pr.depts.forEach(function(d){d.rows.forEach(function(w){var m=matchEmp(w.name,d.name);w.k=m.k;w.how=m.how;w.cand=m.cand})});
  S.rev={date:S.ddate,depts:pr.depts,skip:pr.skip,exists:!!(S.data.days&&S.data.days[S.ddate])};window.scrollTo(0,0);return render()}
 if(a==='dsave'){var Rv=S.rev;if(Rv.exists&&!t.dataset.sure){t.dataset.sure=1;t.textContent='اضغط تاني لاستبدال بيانات اليوم';return}
  var recs=[];Rv.depts.forEach(function(d){d.rows.forEach(function(w){if(w.inc)recs.push({n:w.name,d:d.name,s:w.st,k:w.k!=null?ekey(S.data.emps[w.k]):null})})});
  if(!recs.length){return}S.data.days=S.data.days||{};var ex0=((S.data.days[Rv.date]||{}).recs||[]).filter(function(r){return r.src==='x'}),exk={};ex0.forEach(function(r){if(r.k)exk[r.k]=1});S.data.days[Rv.date]={recs:ex0.concat(recs.filter(function(r){return !(r.k&&exk[r.k])})),at:Date.now()};S.hday=Rv.date;S.rev=null;S.tab='home';S.dtext='';await save();window.scrollTo(0,0);return render()}
 if(a==='arch'){S.tab='arch';return render()}
 if(a==='misscopy'){var tx0=missText(S.miss);try{await navigator.clipboard.writeText(tx0);alert('تم النسخ')}catch(z){window.prompt('انسخ القائمة',tx0)}return}
 if(a==='rep'){S.tab='rep';return render()}
 if(a==='rgo'){readSec(app,S.rp);return repShow()}
 if(a==='eexp'){return expSheet()}
 if(a==='phf'){S.phf=t.dataset.v;return render()}
 if(a==='phcopy'){var tx2=phText(S.phf||'with');try{await navigator.clipboard.writeText(tx2);alert('تم النسخ')}catch(z){window.prompt('انسخ القائمة',tx2)}return}
 if(a==='phpdf'){S.rp={t:'ph',phf:S.phf||'with',from:'',to:''};return repShow()}
 if(a==='eall'){var al0={};SECS.forEach(function(x){al0[x[0]]=1});S.rp={t:'emp',emp:S.emp,from:'',to:'',sec:al0};return repShow()}
 if(a==='pexp'){var ps={};t.dataset.s.split(',').forEach(function(k){ps[k]=1});S.rp={t:'emp',emp:S.emp,from:'',to:'',sec:ps};return repShow()}
 if(a==='xexp'){S.rp={t:'ext',xi:S.xi,from:'',to:''};return repShow()}
 if(a==='cexp'){S.rp={t:'car',car:t.dataset.plate,from:'',to:''};return repShow()}
 if(a==='alcopy'){var tx1=alText(S.alk);try{await navigator.clipboard.writeText(tx1);alert('تم النسخ')}catch(z){window.prompt('انسخ القائمة',tx1)}return}
 if(a==='ext'){S.tab='ext';S.xi=null;return render()}
 if(a==='xlist'){S.xi=null;return render()}
 if(a==='deact'){S.deact=true;return render()}
 if(a==='cancel'){S.deact=false;return render()}
 if(a==='toggle'){var e2=S.data.emps[S.emp];
  if(e2.inactive){delete e2.inactive;delete e2.inactiveAt;delete e2.reason}else{var dv=document.getElementById('dt').value,ms=dv?Date.parse(dv+'T00:00:00Z'):today();e2.inactive=true;e2.inactiveAt=ms;e2.reason=document.getElementById('rs').value}
  S.deact=false;await save();S.emp=null;return render()}
 if(a==='lock')return lock();
 if(a==='login'){var pw=document.getElementById('pw').value,er=document.getElementById('err'),has=lget();
  if(pw.length<6){er.textContent='الباسورد لازم 6 حروف على الأقل';return}
  try{if(has){S.data=await open(has,pw)}else{if(pw!==document.getElementById('pw2').value){er.textContent='الباسوردين مش متطابقين';return}S.data={v:1,at:Date.now(),dates:[],emps:[],cars:[]};S.pass=pw;await save()}
   S.pass=pw;S.tab=S.data.emps.length?'home':'more';try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().then(function(v){S.persist=v})}catch(x){}if(S.share)await importShared();if(S.data.emps.length)S.tab='home';render();try{if(GCID&&localStorage.getItem('hr.glink'))gSync(true)}catch(x){}}catch(x){er.textContent='الباسورد غلط'}return}
 if(a==='import')return pick('import');
 if(a==='restore')return pick('restore');
 if(a==='export'){var dm2={};for(var i3=0;i3<S.data.emps.length;i3++){var dd=(S.data.emps[i3].docs||[]).map(function(x){return x.id}).concat(imgIds(S.data.emps[i3]));for(var j3=0;j3<dd.length;j3++){var tx2=await dget(dd[j3]);if(tx2)dm2[dd[j3]]=await decDoc(tx2)}}dl('hr-backup-'+iso(today())+'.hrbak',await seal({v:2,data:S.data,docs:dm2},S.pass));return msg('تم حفظ نسخة مشفرة. احفظها في مكان آمن.')}
 if(a==='demo'){S.data=demo();await save();S.tab='home';return render()}
 if(a==='wipe'){if(t.dataset.sure){try{localStorage.removeItem(KEY)}catch(x){}MEM=null;await dclear();return lock()}t.dataset.sure=1;t.textContent='اضغط تاني للتأكيد: هيتمسح كل شيء';}
});
['touchstart','keydown'].forEach(function(n){document.addEventListener(n,touch,{passive:true})});
var hid=0;document.addEventListener('visibilitychange',function(){if(document.hidden)hid=Date.now();else if(S.data&&hid&&Date.now()-hid>60000)lock()});
if('serviceWorker' in navigator&&location.protocol!=='file:'){var hadSw=!!navigator.serviceWorker.controller,rl=false;navigator.serviceWorker.addEventListener('controllerchange',function(){if(hadSw&&!rl){rl=true;location.reload()}});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(g){g.update();document.addEventListener('visibilitychange',function(){if(!document.hidden)g.update()})}).catch(function(){})}
S.nostore=!storageOk();
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();S.ip=e});window.addEventListener('appinstalled',function(){S.ip=null});
try{if(navigator.storage&&navigator.storage.persisted)navigator.storage.persisted().then(function(v){S.persist=v})}catch(x){}
window.__hr={importBook:importBook,permit:permit,cardImages:cardImages};
render();
})();
