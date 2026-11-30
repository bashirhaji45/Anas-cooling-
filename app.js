const KEY='anasCoolingDataV1';
const blank=()=>({customers:[],devices:[],jobs:[],parts:[],expenses:[],settings:{name:'Anas Cooling System',phone:'',address:''},seq:1});
let db=load();
function load(){try{return {...blank(),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return blank()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));render()}catch(e){toast('تعذر الحفظ: مساحة التخزين ممتلئة. نزّل نسخة احتياطية.')}}
const $=id=>document.getElementById(id);
const money=n=>(Number(n)||0).toLocaleString('en-US')+' ج.س';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toISOString().slice(0,10);
const customerName=id=>db.customers.find(x=>x.id===id)?.name||'عميل غير محدد';
const deviceName=id=>{let d=db.devices.find(x=>x.id===id);return d?`${d.type} ${d.brand||''}`:'جهاز غير محدد'};
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function toast(msg){let t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function showPage(name){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+name));document.querySelectorAll('.nav-link[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===name));$('pageTitle').textContent=({dashboard:'لوحة التحكم',jobs:'طلبات الصيانة',customers:'العملاء',devices:'الأجهزة',inventory:'قطع الغيار',expenses:'المصروفات',reports:'التقارير',settings:'الإعدادات'})[name]||'لوحة التحكم';$('sidebar').classList.remove('open');render()}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.goto)));
$('menuBtn').onclick=()=>$('sidebar').classList.toggle('open');
$('today').textContent=new Date().toLocaleDateString('ar-SD',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
$('year').textContent=new Date().getFullYear();
const field=(name,label,type='text',opts={})=>({name,label,type,...opts});
function openForm(kind,id=null){
 const configs={
 customer:{title:'بيانات العميل',arr:'customers',fields:[field('name','اسم العميل','text',{required:true}),field('phone','رقم الهاتف','tel',{required:true}),field('address','العنوان'),field('notes','ملاحظات','textarea',{wide:true})]},
 device:{title:'بيانات الجهاز',arr:'devices',fields:[field('type','نوع الجهاز','select',{required:true,options:['مكيف سبليت','مكيف شباك','ثلاجة','فريزر','مبرد مياه','أخرى']}),field('brand','الماركة / الموديل'),field('customerId','العميل','select',{required:true,options:db.customers.map(c=>({value:c.id,label:c.name}))}),field('serial','الرقم التسلسلي'),field('notes','ملاحظات','textarea',{wide:true})]},
 job:{title:'طلب صيانة جديد',arr:'jobs',fields:[field('customerId','العميل','select',{required:true,options:db.customers.map(c=>({value:c.id,label:c.name}))}),field('deviceId','الجهاز','select',{required:true,options:db.devices.map(d=>({value:d.id,label:deviceName(d.id)+' - '+customerName(d.customerId)}))}),field('date','تاريخ الاستلام','date',{required:true}),field('technician','الفني المسؤول'),field('problem','وصف العطل','textarea',{required:true,wide:true}),field('status','حالة الطلب','select',{options:['تم الاستلام','قيد الفحص','قيد الصيانة','مكتملة','تم التسليم','ملغاة']}),field('cost','التكلفة المتوقعة','number',{min:0}),field('paid','المبلغ المدفوع','number',{min:0}),field('notes','ملاحظات فنية','textarea',{wide:true})]},
 part:{title:'إضافة قطعة غيار',arr:'parts',fields:[field('name','اسم القطعة','text',{required:true}),field('code','كود القطعة'),field('qty','الكمية','number',{min:0}),field('buy','سعر الشراء','number',{min:0}),field('sell','سعر البيع','number',{min:0})]},
 expense:{title:'تسجيل مصروف',arr:'expenses',fields:[field('date','التاريخ','date',{required:true}),field('name','بند المصروف','text',{required:true}),field('details','التفاصيل','textarea',{wide:true}),field('amount','المبلغ','number',{min:0,required:true})]}
 };
 const cfg=configs[kind],old=id?db[cfg.arr].find(x=>x.id===id):null;
 $('modalTitle').textContent=(old?'تعديل ':'إضافة ')+cfg.title;
 $('modalFields').innerHTML=cfg.fields.map(f=>{let val=old?.[f.name]??(f.name==='date'?today():f.name==='status'?'تم الاستلام':'');let common=`name="${f.name}" ${f.required?'required':''} ${f.min!==undefined?`min="${f.min}"`:''}`;
 let el=f.type==='select'?`<select ${common}><option value="">اختر…</option>${(f.options||[]).map(o=>typeof o==='string'?`<option ${val===o?'selected':''}>${esc(o)}</option>`:`<option value="${esc(o.value)}" ${val===o.value?'selected':''}>${esc(o.label)}</option>`).join('')}</select>`:f.type==='textarea'?`<textarea ${common}>${esc(val)}</textarea>`:`<input type="${f.type||'text'}" ${common} value="${esc(val)}">`;
 return `<label class="field ${f.wide?'wide':''}">${f.label}${el}</label>`}).join('');
 $('modal').classList.remove('hidden');
 // Keep the device selector limited to the selected customer's registered devices.
 const customerSelect=$('modalFields').querySelector('[name="customerId"]');
 const deviceSelect=$('modalFields').querySelector('[name="deviceId"]');
 if(kind==='job' && customerSelect && deviceSelect){
   const refreshDevices=()=>{const chosen=customerSelect.value;const current=old?.deviceId||deviceSelect.value;deviceSelect.innerHTML='<option value="">اختر الجهاز…</option>'+db.devices.filter(d=>d.customerId===chosen).map(d=>`<option value="${esc(d.id)}" ${d.id===current?'selected':''}>${esc(deviceName(d.id))}</option>`).join('');};
   customerSelect.addEventListener('change',refreshDevices);refreshDevices();
 }
 $('modalForm').onsubmit=e=>{e.preventDefault();let obj=Object.fromEntries(new FormData(e.target).entries());for(let f of cfg.fields)if(f.type==='number')obj[f.name]=Number(obj[f.name]||0);if(kind==='job'){
   if(!db.devices.some(d=>d.id===obj.deviceId && d.customerId===obj.customerId)){toast('اختر جهازاً تابعاً للعميل المحدد');return;}
   if(Number(obj.paid||0)>Number(obj.cost||0)){toast('المبلغ المدفوع لا يمكن أن يتجاوز تكلفة الصيانة');return;}
   if(!old){obj.code='AC-'+String(db.seq++).padStart(4,'0');obj.payments=obj.paid>0?[{date:today(),amount:obj.paid,note:'دفعة عند الاستلام'}]:[];}
   else if(!old.payments)old.payments=[];
 }
 if(old)Object.assign(old,obj);else db[cfg.arr].unshift({id:uid(),...obj});$('modal').classList.add('hidden');save();toast(old?'تم تحديث البيانات':'تمت الإضافة بنجاح')};
}
function closeModal(){$('modal').classList.add('hidden')}
document.querySelectorAll('[data-close]').forEach(x=>x.addEventListener('click',closeModal));
$('addCustomer').onclick=()=>openForm('customer');$('addDevice').onclick=()=>{if(!db.customers.length)return toast('أضف عميلاً أولاً');openForm('device')};
function newJob(){if(!db.customers.length)return toast('أضف عميلاً أولاً قبل تسجيل الصيانة');if(!db.devices.length)return toast('أضف جهازاً أولاً قبل تسجيل الصيانة');openForm('job')}
$('addJob').onclick=newJob;$('quickJob').onclick=newJob;$('addPart').onclick=()=>openForm('part');$('addExpense').onclick=()=>openForm('expense');
function statusClass(s){return s==='مكتملة'?'done':s==='تم التسليم'?'delivered':s==='ملغاة'?'cancel':'progress'}
function actions(type,id){return `<button class="table-action" data-edit="${type}:${id}">تعديل</button><button class="table-action delete" data-del="${type}:${id}">حذف</button>`}
function rowEmpty(id,emptyId,has){$(emptyId).style.display=has?'none':'block';$(id).closest('.table-wrap').style.display=has?'block':'none'}
function render(){
 const pending=db.jobs.filter(j=>!['مكتملة','تم التسليم','ملغاة'].includes(j.status));
 const paid=db.jobs.reduce((s,j)=>s+Number(j.paid||0),0),total=db.jobs.reduce((s,j)=>s+Number(j.cost||0),0),due=Math.max(0,total-paid),expenses=db.expenses.reduce((s,e)=>s+Number(e.amount||0),0);
 $('statJobs').textContent=db.jobs.length;$('statPending').textContent=pending.length;$('statCustomers').textContent=db.customers.length;$('statRevenue').textContent=money(paid);$('statDevices').textContent=db.devices.length;$('statDone').textContent=db.jobs.filter(j=>['مكتملة','تم التسليم'].includes(j.status)).length;$('statDue').textContent=money(due);$('statExpenses').textContent=money(expenses);$('navJobs').textContent=pending.length;
 let recent=db.jobs.slice(0,6);$('recentJobs').innerHTML=recent.map(j=>`<tr><td>${esc(j.code)}</td><td>${esc(customerName(j.customerId))}</td><td>${esc(deviceName(j.deviceId))}</td><td><span class="status ${statusClass(j.status)}">${esc(j.status)}</span></td><td>${money(j.cost)}</td></tr>`).join('');$('recentEmpty').style.display=recent.length?'none':'block';
 let js=db.jobs.filter(j=>(!$('jobFilter').value||j.status===$('jobFilter').value)&&(`${j.code} ${customerName(j.customerId)} ${deviceName(j.deviceId)} ${j.problem}`).toLowerCase().includes(($('jobSearch').value||'').toLowerCase()));
 $('jobsTable').innerHTML=js.map(j=>`<tr><td><b>${esc(j.code)}</b></td><td>${esc(j.date)}</td><td>${esc(customerName(j.customerId))}</td><td>${esc(deviceName(j.deviceId))}<br><small>${esc(j.problem)}</small></td><td>${esc(j.technician||'—')}</td><td><span class="status ${statusClass(j.status)}">${esc(j.status)}</span></td><td>${money(j.cost)}<br><small>مدفوع: ${money(j.paid)}</small></td><td>${actions('job',j.id)}<button class="table-action" data-payment="${j.id}">دفعة</button><button class="table-action" data-invoice="${j.id}">فاتورة</button></td></tr>`).join('');$('jobsEmpty').style.display=js.length?'none':'block';
 let cs=db.customers.filter(c=>(`${c.name} ${c.phone}`).includes($('customerSearch').value||''));$('customersTable').innerHTML=cs.map(c=>`<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.phone)}</td><td>${esc(c.address||'—')}</td><td>${db.jobs.filter(j=>j.customerId===c.id).length}</td><td>${esc(c.notes||'—')}</td><td><button class="table-action" data-customer-view="${c.id}">السجل</button>${actions('customer',c.id)}</td></tr>`).join('');$('customersEmpty').style.display=cs.length?'none':'block';
 let ds=db.devices.filter(d=>(`${d.type} ${d.brand} ${customerName(d.customerId)}`).toLowerCase().includes(($('deviceSearch').value||'').toLowerCase()));$('devicesTable').innerHTML=ds.map(d=>`<tr><td>${esc(d.type)}</td><td>${esc(d.brand||'—')}</td><td>${esc(customerName(d.customerId))}</td><td>${esc(d.serial||'—')}</td><td>${esc(d.notes||'—')}</td><td>${actions('device',d.id)}</td></tr>`).join('');$('devicesEmpty').style.display=ds.length?'none':'block';
 $('partsTable').innerHTML=db.parts.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.code||'—')}</td><td>${x.qty}</td><td>${money(x.buy)}</td><td>${money(x.sell)}</td><td>${actions('part',x.id)}</td></tr>`).join('');$('partsEmpty').style.display=db.parts.length?'none':'block';
 $('expensesTable').innerHTML=db.expenses.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.name)}</td><td>${esc(x.details||'—')}</td><td>${money(x.amount)}</td><td>${actions('expense',x.id)}</td></tr>`).join('');$('expensesEmpty').style.display=db.expenses.length?'none':'block';
 $('reportTotal').textContent=total.toLocaleString();$('reportPaid').textContent=paid.toLocaleString();$('reportDue').textContent=due.toLocaleString();$('reportExpense').textContent=expenses.toLocaleString();$('reportNet').textContent=money(paid-expenses);$('reportCompleted').textContent=db.jobs.filter(j=>['مكتملة','تم التسليم'].includes(j.status)).length;$('reportOpen').textContent=pending.length;
 $('shopName').value=db.settings.name||'';$('shopPhone').value=db.settings.phone||'';$('shopAddress').value=db.settings.address||'';
}
document.addEventListener('click',e=>{let edit=e.target.closest('[data-edit]')?.dataset.edit;if(edit){let [type,id]=edit.split(':');openForm(type,id)}let del=e.target.closest('[data-del]')?.dataset.del;if(del){let [type,id]=del.split(':');let arr={customer:'customers',device:'devices',job:'jobs',part:'parts',expense:'expenses'}[type];if(type==='customer'&&db.devices.some(x=>x.customerId===id)){toast('لا يمكن حذف العميل لوجود أجهزة مرتبطة به');return}if(type==='device'&&db.jobs.some(x=>x.deviceId===id)){toast('لا يمكن حذف الجهاز لوجود طلبات صيانة مرتبطة به');return}if(confirm('هل أنت متأكد من حذف هذا السجل؟')){db[arr]=db[arr].filter(x=>x.id!==id);save();toast('تم الحذف')}}let inv=e.target.closest('[data-invoice]')?.dataset.invoice;if(inv)printInvoice(inv);
 let pay=e.target.closest('[data-payment]')?.dataset.payment;if(pay){const j=db.jobs.find(x=>x.id===pay);const remaining=Math.max(0,Number(j.cost||0)-Number(j.paid||0));if(!remaining){toast('تم سداد كامل المبلغ');return}const raw=prompt(`المتبقي ${money(remaining)}. أدخل مبلغ الدفعة:`);if(raw===null)return;const amount=Number(raw);if(!Number.isFinite(amount)||amount<=0||amount>remaining){toast('أدخل مبلغاً صحيحاً لا يتجاوز المتبقي');return}j.paid=Number(j.paid||0)+amount;j.payments=j.payments||[];j.payments.push({date:today(),amount,note:'دفعة مسجلة'});save();toast('تم تسجيل الدفعة بنجاح')}
 let cv=e.target.closest('[data-customer-view]')?.dataset.customerView;if(cv){const c=db.customers.find(x=>x.id===cv);const devices=db.devices.filter(d=>d.customerId===cv);const jobs=db.jobs.filter(j=>j.customerId===cv);const detail=[`العميل: ${c.name}`,`الهاتف: ${c.phone}`,`العنوان: ${c.address||'—'}`,`
الأجهزة (${devices.length}):`,...devices.map(d=>'• '+deviceName(d.id)),`
طلبات الصيانة (${jobs.length}):`,...jobs.map(j=>`${j.code} | ${j.status} | ${money(j.cost)} | متبقي ${money(Math.max(0,j.cost-j.paid))}`)];alert(detail.join('\n'))}
});
['jobSearch','jobFilter','customerSearch','deviceSearch'].forEach(id=>$(id).addEventListener('input',render));
function printInvoice(id){let j=db.jobs.find(x=>x.id===id);if(!j)return;let w=window.open('','_blank');if(!w)return toast('اسمح بالنوافذ المنبثقة لطباعة الفاتورة');w.document.write(`<html lang="ar" dir="rtl"><meta charset="utf-8"><title>فاتورة ${j.code}</title><style>body{font-family:Arial,sans-serif;padding:35px;color:#172033}h1{color:#087da0}table{width:100%;border-collapse:collapse;margin-top:25px}td,th{border:1px solid #ddd;padding:12px;text-align:right}.muted{color:#667}</style><h1>${esc(db.settings.name)}</h1><p>${esc(db.settings.phone||'')} · ${esc(db.settings.address||'')}</p><hr><h2>فاتورة صيانة رقم ${esc(j.code)}</h2><p>التاريخ: ${esc(j.date)} | العميل: ${esc(customerName(j.customerId))}</p><p>الجهاز: ${esc(deviceName(j.deviceId))}</p><p>العطل: ${esc(j.problem)}</p><table><tr><th>البيان</th><th>المبلغ</th></tr><tr><td>تكلفة الصيانة</td><td>${money(j.cost)}</td></tr><tr><td>المدفوع</td><td>${money(j.paid)}</td></tr><tr><td>المتبقي</td><td>${money(Math.max(0,j.cost-j.paid))}</td></tr></table><p class="muted">شكراً لثقتكم بـ ${esc(db.settings.name)}</p><script>window.print()<\/script></html>`);w.document.close()}
$('saveSettings').onclick=()=>{db.settings={name:$('shopName').value,phone:$('shopPhone').value,address:$('shopAddress').value};save();toast('تم حفظ بيانات المحل')};
$('backupBtn').onclick=()=>{let blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='anas-cooling-backup-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);toast('تم تجهيز النسخة الاحتياطية')};
$('restoreFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let d=JSON.parse(await f.text());if(!confirm('سيتم استبدال البيانات الحالية. هل تريد المتابعة؟'))return;db={...blank(),...d};save();toast('تمت استعادة النسخة الاحتياطية')}catch{toast('الملف غير صالح')}e.target.value=''};
$('resetBtn').onclick=()=>{if(confirm('تحذير: سيتم حذف جميع بيانات النظام نهائياً من هذا الجهاز. هل أنت متأكد؟')){db=blank();save();toast('تمت إعادة ضبط النظام')}};
$('printReport').onclick=()=>window.print();
render();

document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
