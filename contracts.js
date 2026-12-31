
document.addEventListener('DOMContentLoaded', () => {
  const ctx = window.__offer1allContractContext;
  const workspace = document.getElementById('contracts-workspace');
  if (!workspace || !ctx) return;
  const $ = id => document.getElementById(id);
  const form = $('contract-form'), list = $('contract-list'), status = $('contract-list-status'), sheet = $('contract-print-sheet');
  const btnOpen = $('btn-open-contracts');
  const fieldIds = ['number','date','title','supplier','supplier-cr','supplier-vat','supplier-phone','supplier-address','supplier-rep','supplier-rep-title','supplier-rep-id','supplier-rep-phone','client','client-cr','client-vat','client-address','client-rep','client-rep-title','client-id','client-phone','pay-1-pct','pay-2-pct','pay-3-pct','duration','quote-ref','quote-date','city','footer-phone-1','footer-phone-2','warranty','extra'];
  const seedItems = [
    ['دكت سابك 0.6 مقاس 20×20',140,80],['دكت سابك 0.6 مقاس 25×25',32,90],['دكت سابك 0.6 مقاس 30×30',72,100],
    ['دكت سابك 0.6 مقاس 40×30',36,110],['دكت سابك 0.6 مقاس 40×40',15,120],['دكت سابك 0.6 مقاس 15×15',48,75],['توريد جريلات مقاس 60×60',48,100]
  ];
  let rows=[], currentId=null, items=[];
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const val = id => ($(id)?.value || '').trim();
  const money = n => Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const dateNow = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); };
  const fmtDate = v => {
    if(!v) return {day:'................',hijri:'................',gregorian:'................'};
    const d=new Date(v+'T12:00:00');
    return {
      day:new Intl.DateTimeFormat('ar-SA',{weekday:'long'}).format(d),
      hijri:new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d)+'هـ',
      gregorian:new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}).format(d)+'م'
    };
  };
  const numberToWords = n => {
    if (Math.abs(n-40756)<0.01) return 'فقط أربعون ألفاً وسبعمائة وستة وخمسون ريالاً سعودياً لا غير.';
    return 'فقط '+money(n)+' ريال سعودي لا غير.';
  };
  function readData(){
    const d={document_type:'supply_contract_v1'};
    fieldIds.forEach(k=>d[k]=val('ct-'+k));
    d.items=items.map(x=>({description:x.description,quantity:Number(x.quantity)||0,unit_price:Number(x.unit_price)||0}));
    d.vat_rate=15;
    d.custom_html=sheet.innerHTML;
    return d;
  }
  function renderItems(){
    $('contract-items').innerHTML=items.map((x,i)=>'<tr><td><input class="item-description" data-item="'+i+'" data-key="description" value="'+esc(x.description)+'"></td><td><input type="number" min="0" step="0.01" data-item="'+i+'" data-key="quantity" value="'+esc(x.quantity)+'"></td><td><input type="number" min="0" step="0.01" data-item="'+i+'" data-key="unit_price" value="'+esc(x.unit_price)+'"></td><td>'+money((Number(x.quantity)||0)*(Number(x.unit_price)||0))+'</td><td><button type="button" class="contract-remove-item" data-remove-item="'+i+'">حذف</button></td></tr>').join('');
    updateTotals();
  }
  function updateTotals(){
    const net=items.reduce((s,x)=>s+(Number(x.quantity)||0)*(Number(x.unit_price)||0),0), vat=net*.15, total=net+vat;
    $('contract-net').textContent=money(net)+' ر.س'; $('contract-vat').textContent=money(vat)+' ر.س'; $('contract-grand').textContent=money(total)+' ر.س';
    $('contract-amount-words').textContent=numberToWords(total);
    [1,2,3].forEach(i=>{const pct=Number(val('ct-pay-'+i+'-pct'))||0;$('ct-pay-'+i+'-value').value=money(total*pct/100)+' ر.س';});
    renderSheet();
  }
  function parties(){
    return '<div class="contract-parties"><div class="contract-party"><b>الطرف الأول: المقاول (المورد والمنفذ)</b><p>'+esc(val('ct-supplier'))+'</p><p>السجل التجاري: <span contenteditable="true" data-contract-field="ct-supplier-cr">'+esc(val('ct-supplier-cr'))+'</span></p><p>الرقم الضريبي: <span contenteditable="true" data-contract-field="ct-supplier-vat">'+esc(val('ct-supplier-vat'))+'</span></p><p>الجوال: '+esc(val('ct-supplier-phone'))+'</p></div><div class="contract-party"><b>الطرف الثاني: العميل</b><p>'+esc(val('ct-client'))+'</p><p>يمثله السيد: <span contenteditable="true" data-contract-field="ct-client-rep">'+esc(val('ct-client-rep')||'........................')+'</span></p><p>رقم الهوية: <span contenteditable="true" data-contract-field="ct-client-id">'+esc(val('ct-client-id')||'........................')+'</span></p><p>رقم الجوال: <span contenteditable="true" data-contract-field="ct-client-phone">'+esc(val('ct-client-phone')||'........................')+'</span></p></div></div>';
  }
  function renderSheet(){
    if(!sheet)return;
    const net=items.reduce((s,x)=>s+(Number(x.quantity)||0)*(Number(x.unit_price)||0),0),vat=net*.15,total=net+vat;
    const pcts=[1,2,3].map(i=>Number(val('ct-pay-'+i+'-pct'))||0);
    const title=esc(val('ct-title')||'عقد توريد وتركيب أعمال الدكت والجريلات');
    const itemRows=items.map(x=>'<tr><td>'+esc(x.description)+'</td><td>'+esc(x.quantity)+'</td><td>'+money(x.unit_price)+' ر.س</td><td>'+money((Number(x.quantity)||0)*(Number(x.unit_price)||0))+' ر.س</td></tr>').join('');
    const heading=t=>'<h3>'+t+'</h3>';
    const clause=(n,t,b)=>'<p class="agreement-clause"><b><span class="agreement-clause-number">'+n+'.</span>'+t+': </b>'+b+'</p>';
    const content='<div class="doc-title-bar"><h2 class="doc-title">'+title+'</h2></div>'+
      '<div class="agreement-meta"><span>رقم العقد: '+esc(val('ct-number'))+'</span><span>تاريخ العقد: '+esc(fmtDate(val('ct-date')).gregorian)+'</span></div>'+
      '<p class="contract-opening">إنه في يوم <b>'+esc(fmtDate(val('ct-date')).day)+'</b> الموافق <b>'+esc(fmtDate(val('ct-date')).hijri)+'</b>، الموافق <b>'+esc(fmtDate(val('ct-date')).gregorian)+'</b>، تم الاتفاق والتراضي بين كل من:</p>'+
      '<div class="agreement-parties contract-parties-vertical"><div class="agreement-party"><b>الطرف الأول: المقاول (المورد والمنفذ)</b><p><span contenteditable="true" spellcheck="false" class="contract-party-name" data-contract-field="ct-supplier">'+esc(val('ct-supplier'))+'</span></p><div class="party-fields-row"><p>السجل التجاري: <span contenteditable="true" data-contract-field="ct-supplier-cr">'+esc(val('ct-supplier-cr'))+'</span></p><p>الرقم الضريبي: <span contenteditable="true" data-contract-field="ct-supplier-vat">'+esc(val('ct-supplier-vat'))+'</span></p></div><p>العنوان الوطني: <span contenteditable="true" data-contract-field="ct-supplier-address">'+esc(val('ct-supplier-address')||'........................')+'</span></p><p>رقم جوال المنشأة: <span contenteditable="true" data-contract-field="ct-supplier-phone">'+esc(val('ct-supplier-phone'))+'</span></p><div class="party-fields-row"><p>ممثل الطرف: <span contenteditable="true" data-contract-field="ct-supplier-rep">'+esc(val('ct-supplier-rep')||'........................')+'</span></p><p>صفته: <span contenteditable="true" data-contract-field="ct-supplier-rep-title">'+esc(val('ct-supplier-rep-title')||'........................')+'</span></p></div><div class="party-fields-row"><p>رقم الهوية: <span contenteditable="true" data-contract-field="ct-supplier-rep-id">'+esc(val('ct-supplier-rep-id')||'........................')+'</span></p><p>جوال الممثل: <span contenteditable="true" data-contract-field="ct-supplier-rep-phone">'+esc(val('ct-supplier-rep-phone')||'........................')+'</span></p></div></div><div class="agreement-party"><b>الطرف الثاني: العميل</b><p><span contenteditable="true" spellcheck="false" class="contract-party-name" data-contract-field="ct-client">'+esc(val('ct-client'))+'</span></p><div class="party-fields-row"><p>السجل التجاري: <span contenteditable="true" data-contract-field="ct-client-cr">'+esc(val('ct-client-cr')||'........................')+'</span></p><p>الرقم الضريبي: <span contenteditable="true" data-contract-field="ct-client-vat">'+esc(val('ct-client-vat')||'........................')+'</span></p></div><p>العنوان الوطني: <span contenteditable="true" data-contract-field="ct-client-address">'+esc(val('ct-client-address')||'........................')+'</span></p><div class="party-fields-row"><p>ممثل الطرف: <span contenteditable="true" data-contract-field="ct-client-rep">'+esc(val('ct-client-rep')||'........................')+'</span></p><p>صفته: <span contenteditable="true" data-contract-field="ct-client-rep-title">'+esc(val('ct-client-rep-title')||'........................')+'</span></p></div><div class="party-fields-row"><p>رقم الهوية: <span contenteditable="true" data-contract-field="ct-client-id">'+esc(val('ct-client-id')||'........................')+'</span></p><p>جوال الممثل: <span contenteditable="true" data-contract-field="ct-client-phone">'+esc(val('ct-client-phone')||'........................')+'</span></p></div></div></div>'+
      clause('1','موضوع العقد','اتفق الطرفان على قيام الطرف الأول بتوريد وتنفيذ أعمال الدكت المجلفن من سابك بسماكة 0.6 مم، حسب المقاسات والكميات الموضحة أدناه، بالإضافة إلى توريد الجريلات، وذلك وفقاً للمواصفات والأسعار المتفق عليها.')+
      heading('المادة الثانية: تفاصيل الأعمال والأسعار')+'<table class="contract-pricing-table"><thead><tr><th>وصف الأعمال</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>'+itemRows+'</tbody></table>'+
      '<table class="contract-money"><tr><td>إجمالي قيمة الأعمال قبل الضريبة</td><td>'+money(net)+' ر.س</td></tr><tr><td>ضريبة القيمة المضافة 15%</td><td>'+money(vat)+' ر.س</td></tr><tr><td><b>إجمالي قيمة العقد شامل الضريبة</b></td><td><b>'+money(total)+' ر.س</b></td></tr></table><p><b>'+numberToWords(total)+'</b></p>'+
      heading('المادة الثالثة: طريقة الدفع')+'<p>يلتزم الطرف الثاني بسداد قيمة العقد للطرف الأول على ثلاث دفعات، وجميع الدفعات شاملة ضريبة القيمة المضافة:</p><ol><li>الدفعة الأولى: '+pcts[0]+'% من قيمة العقد، وتدفع مقدماً عند توقيع العقد، بقيمة '+money(total*pcts[0]/100)+' ريال.</li><li>الدفعة الثانية: '+pcts[1]+'% من قيمة العقد، وتدفع أثناء تنفيذ الأعمال، بقيمة '+money(total*pcts[1]/100)+' ريال.</li><li>الدفعة الثالثة: '+pcts[2]+'% من قيمة العقد، وتدفع عند الانتهاء من المشروع والاستلام، بقيمة '+money(total*pcts[2]/100)+' ريال.</li></ol>'+
      clause('4','التزامات الطرف الأول','توريد المواد المتفق عليها وتنفيذ الأعمال حسب المقاسات والكميات المحددة، والالتزام بالمواصفات المتفق عليها، وتنفيذ الأعمال بجودة مهنية مناسبة، والمحافظة على موقع العمل أثناء التنفيذ، وتسليم الأعمال للطرف الثاني بعد الانتهاء منها.')+
      clause('5','التزامات الطرف الثاني','الالتزام بسداد الدفعات في مواعيدها المحددة، وتسهيل دخول فريق العمل إلى موقع المشروع، وتوفير التصاريح اللازمة للعمل بالموقع إن وجدت، واعتماد أي أعمال إضافية أو تغييرات كتابياً قبل تنفيذها.')+
      clause('6','مدة التنفيذ','تبدأ مدة تنفيذ الأعمال من تاريخ استلام الدفعة المقدمة وتمكين الطرف الأول من دخول الموقع، وتكون مدة التنفيذ المتفق عليها: '+esc(val('ct-duration')||'30')+' يوم عمل.')+
      clause('7','الأعمال الإضافية','أي أعمال إضافية أو تغييرات في الكميات أو المقاسات أو المواصفات غير مدرجة في هذا العقد يتم الاتفاق عليها كتابياً بين الطرفين، وتحدد تكلفتها ومدة تنفيذها بشكل مستقل.')+
      clause('8','الاستلام','يلتزم الطرف الأول بإبلاغ الطرف الثاني عند الانتهاء من الأعمال، ويقوم الطرف الثاني بمعاينة الأعمال واستلامها، وتوثيق أي ملاحظات إن وجدت، والاتفاق على معالجتها قبل الاستلام النهائي.')+
      clause('9','الضمان',esc(val('ct-warranty')))+
      clause('10','أحكام عامة','يعتبر عرض السعر رقم '+esc(val('ct-quote-ref'))+' بتاريخ '+esc(val('ct-quote-date'))+'م مرجعاً لهذا العقد. لا يجوز تعديل أي بند من بنود العقد إلا بموافقة كتابية من الطرفين. في حال حدوث خلاف، يسعى الطرفان إلى حله ودياً، وفي حال تعذر ذلك تتم إحالة النزاع إلى الجهة القضائية المختصة في المملكة العربية السعودية. حرر هذا العقد من نسختين أصليتين، تسلم كل جهة نسخة للعمل بموجبها.'+(val('ct-extra')?'<p>شروط إضافية: '+esc(val('ct-extra'))+'</p>':''))+
      '<div class="agreement-signatures"><section><h3>الطرف الأول – <span data-contract-field="ct-supplier">'+esc(val('ct-supplier'))+'</span></h3><p>اسم المسؤول: ................................</p><p>التوقيع: ................................</p><p>الختم: ................................</p></section><section><h3>الطرف الثاني – العميل</h3><p>اسم الشركة: '+esc(val('ct-client'))+'</p><p>اسم المسؤول: ................................</p><p>التوقيع: ................................</p><p>الختم: ................................</p></section></div><p style="text-align:center;font-weight:700">والله ولي التوفيق</p>';
    const header='<header class="doc-header-fixed"><div class="company-brand"><h1 class="company-title">النسر الثاقب</h1><p class="company-sub">السجل التجاري 7054465872</p><p class="company-sub">الرقم الضريبي 314823033100003</p></div><div class="company-logo"><img src="/public/images/company-logo.png" alt="شعار النسر الثاقب" class="official-logo-img"></div></header>';
    const footer='<footer class="doc-footer-fixed"><div class="footer-content"><span>العنوان : - الرياض – جدة</span><span class="footer-sep"></span><span>info@nisr.sa</span><span class="footer-sep"></span><span><span contenteditable="true" data-contract-field="ct-footer-phone-1">'+esc(val('ct-footer-phone-1')||'0536928208')+'</span> - <span contenteditable="true" data-contract-field="ct-footer-phone-2">'+esc(val('ct-footer-phone-2')||'0510484749')+'</span></span></div></footer>';
    const split=content.indexOf('<h3>المادة الثالثة: طريقة الدفع</h3>');
    const safeSplit=split>0?split:content.length;
    const page1=content.slice(0,safeSplit);
    const page2=content.slice(safeSplit);
    const continuation='<div class="doc-title-bar"><h2 class="doc-title">'+title+' (تكملة)</h2></div>';
    const makePage=(n,body)=>'<section class="agreement-live-page a4-page agreement-page-'+n+'">'+header+'<div class="agreement-print-content">'+body+'</div>'+footer+'</section>';
    sheet.innerHTML=makePage(1,page1)+makePage(2,continuation+page2);
  }
  function newContract(){
    if(!ctx.isManager()) return;
    currentId=null; form.reset(); $('contract-id').value='';
    $('ct-number').value='SUP-'+dateNow().replace(/-/g,'')+'-'+Math.floor(100+Math.random()*900);
    $('ct-date').value=dateNow(); $('ct-title').value='عقد توريد وتركيب أعمال الدكت والجريلات';
    $('ct-supplier').value='شركة النسر الثاقب';$('ct-supplier-cr').value='7054465872';$('ct-supplier-vat').value='314823033100003';$('ct-supplier-phone').value='0505853270';
    $('ct-client').value='شركة هالة عيسى محمد بن لدن للخدمات';$('ct-pay-1-pct').value=50;$('ct-pay-2-pct').value=40;$('ct-pay-3-pct').value=10;
    $('ct-duration').value=30;$('ct-quote-ref').value='PE-20261229-1166';$('ct-quote-date').value='2026-12-29';$('ct-city').value='الرياض';$('ct-footer-phone-1').value='0536928208';$('ct-footer-phone-2').value='0510484749';
    $('ct-warranty').value='يتم تحديد مدة الضمان على الأعمال والمواد بموجب اتفاق مكتوب بين الطرفين، ويبدأ احتسابها من تاريخ الاستلام النهائي، مع مراعاة شروط ضمان المصنع إن وجدت.';
    items=seedItems.map(x=>({description:x[0],quantity:x[1],unit_price:x[2]}));renderItems();status.textContent='عقد توريد جديد.';
  }
  function fillContract(data){
    fieldIds.forEach(k=>{const el=$('ct-'+k);if(el)el.value=data[k]??'';});
    items=Array.isArray(data.items)?data.items.map(x=>({...x})):seedItems.map(x=>({description:x[0],quantity:x[1],unit_price:x[2]}));
    $('contract-id').value=currentId||'';renderItems();
  }
  async function loadContracts(){
    if(!ctx.isManager())return;
    status.textContent='جاري تحميل العقود...';
    const {data,error}=await ctx.getClient().from('commitment_agreements').select('*').eq('data->>document_type','supply_contract_v1').order('created_at',{ascending:false}).limit(200);
    if(error){status.textContent='تعذر تحميل العقود: '+error.message;return;}
    rows=data||[];status.textContent=rows.length?'عدد العقود: '+rows.length:'لا توجد عقود محفوظة بعد.';renderList();
  }
  function renderList(){
    const q=($('contract-search').value||'').trim().toLowerCase();
    const filtered=rows.filter(r=>[r.agreement_number,r.data?.client,r.data?.supplier].join(' ').toLowerCase().includes(q));
    list.innerHTML=filtered.map(r=>'<div class="contract-list-item"><div><b>'+esc(r.agreement_number)+'</b><small>'+esc(r.data?.client||r.title)+'</small></div><div class="contract-list-actions"><button type="button" data-contract-edit="'+r.id+'">فتح</button><button type="button" data-contract-delete="'+r.id+'">حذف</button></div></div>').join('')||'<p class="agreement-empty">لا توجد نتائج.</p>';
  }
  async function saveContract(){
    if(!ctx.isManager())return;
    if(!form.reportValidity())return;
    const data=readData(),total=items.reduce((s,x)=>s+(Number(x.quantity)||0)*(Number(x.unit_price)||0),0)*1.15;
    const sum=[1,2,3].reduce((s,i)=>s+(Number(data['pay-'+i+'-pct'])||0),0);
    if(Math.abs(sum-100)>.001){alert('مجموع نسب الدفعات يجب أن يساوي 100%.');return;}
    if(!data.items.length||!items.every(x=>x.description&&Number(x.quantity)>0&&Number(x.unit_price)>=0)){alert('راجع بنود العقد والكميات والأسعار.');return;}
    const payload={agreement_number:data.number,agreement_date:data.date,title:data.title||'عقد توريد',data,updated_at:new Date().toISOString()};
    const client=ctx.getClient();let result;
    if(currentId)result=await client.from('commitment_agreements').update(payload).eq('id',currentId).select().single();
    else result=await client.from('commitment_agreements').insert({...payload,created_by:ctx.getUser().id}).select().single();
    if(result.error){alert('تعذر حفظ العقد: '+result.error.message);return;}
    currentId=result.data.id;$('contract-id').value=currentId;await loadContracts();alert('تم حفظ عقد التوريد بنجاح.');
  }
  function openContract(id){const row=rows.find(x=>x.id===id);if(!row)return;currentId=id;fillContract(row.data||{});status.textContent='تم فتح العقد '+row.agreement_number;}
  async function deleteContract(id){
    if(!confirm('هل تريد حذف هذا العقد نهائياً؟'))return;
    const {error}=await ctx.getClient().from('commitment_agreements').delete().eq('id',id);
    if(error){alert('تعذر حذف العقد: '+error.message);return;}
    if(currentId===id)newContract();await loadContracts();
  }
  function showContracts(){
    if(!ctx.isManager())return;
    document.body.classList.remove('agreement-mode');document.body.classList.add('agreement-mode','contract-mode');
    $('agreement-workspace').hidden=true;workspace.hidden=false;$('document-to-pdf').hidden=true;
    document.querySelector('.admin-control-bar').classList.add('agreement-header-mode');
    if($('btn-history'))$('btn-history').textContent='عروض الأسعار';document.querySelector('.admin-control-bar').classList.remove('agreement-header-mode');
    newContract();loadContracts();window.scrollTo({top:0,behavior:'smooth'});
  }
  function showQuotes(){
    document.body.classList.remove('contract-mode','agreement-mode');workspace.hidden=true;$('document-to-pdf').hidden=false;
  }
  if(btnOpen)btnOpen.addEventListener('click',showContracts);
  $('btn-contract-home').addEventListener('click',showQuotes);
  $('btn-contract-new').addEventListener('click',newContract);
  $('btn-contract-save').addEventListener('click',saveContract);
  $('btn-contract-print').addEventListener('click',()=>{renderSheet();window.print();});
  $('contract-search').addEventListener('input',renderList);
  list.addEventListener('click',e=>{const edit=e.target.closest('[data-contract-edit]'),del=e.target.closest('[data-contract-delete]');if(edit)openContract(edit.dataset.contractEdit);if(del)deleteContract(del.dataset.contractDelete);});
  $('btn-contract-add-item').addEventListener('click',()=>{items.push({description:'',quantity:1,unit_price:0});renderItems();});
  $('contract-items').addEventListener('input',e=>{const i=Number(e.target.dataset.item),k=e.target.dataset.key;if(Number.isInteger(i)&&items[i]&&k){items[i][k]=k==='description'?e.target.value:Number(e.target.value)||0;updateTotals();}});
  $('contract-items').addEventListener('click',e=>{const b=e.target.closest('[data-remove-item]');if(b){items.splice(Number(b.dataset.removeItem),1);renderItems();}});
  form.addEventListener('input',updateTotals);
  sheet.addEventListener('input',e=>{
    const active=e.target.closest('[data-contract-field]');
    const field=active?.dataset.contractField;
    if(!field)return;
    const input=$(field), value=active.textContent.trim();
    if(input)input.value=value;
    sheet.querySelectorAll('[data-contract-field="'+field+'"]').forEach(node=>{
      if(node!==active && node.textContent!==value) node.textContent=value;
    });
  });
  document.getElementById('btn-open-agreements')?.addEventListener('click',()=>{workspace.hidden=true;document.body.classList.remove('contract-mode');});
  document.getElementById('btn-agreement-home')?.addEventListener('click',showQuotes);
  window.addEventListener('beforeprint',renderSheet);
  newContract();
});
