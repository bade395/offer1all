(() => {
  const css = document.createElement('style');
  css.textContent = `
  #doc-ai-modal{position:fixed;inset:0;z-index:100001;display:none;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:Tajawal,Arial,sans-serif}
  #doc-ai-modal.open{display:flex}#doc-ai-modal .back{position:absolute;inset:0;background:#071426b8}
  #doc-ai-modal .panel{position:relative;background:#fff;width:min(900px,100%);max-height:92vh;overflow:auto;border-radius:16px;box-shadow:0 20px 70px #0004}
  #doc-ai-modal header{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;border-bottom:1px solid #e5e7eb}
  #doc-ai-modal h2{margin:0;color:#183451;font-size:1.2rem}#doc-ai-modal .body{padding:18px 20px}
  #doc-ai-modal .close{border:0;border-radius:8px;padding:5px 12px;font-size:23px;cursor:pointer}
  #doc-ai-modal .drop{display:block;border:2px dashed #b8960c;background:#fffcf2;border-radius:12px;padding:24px;text-align:center;cursor:pointer}
  #doc-ai-modal input[type=file]{display:none}#doc-ai-modal .muted{color:#64748b;font-size:.88rem}
  #doc-ai-modal .status{margin:14px 0;color:#334155}#doc-ai-modal .table-wrap{overflow:auto}
  #doc-ai-modal table{border-collapse:collapse;width:100%;min-width:550px}#doc-ai-modal th,#doc-ai-modal td{padding:8px;border-bottom:1px solid #e5e7eb;text-align:right}
  #doc-ai-modal td input{width:100%;min-width:65px;padding:7px;border:1px solid #cbd5e1;border-radius:7px;font:inherit}
  #doc-ai-modal td .desc{min-width:180px}#doc-ai-modal .actions{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}
  #doc-ai-modal button.action{border:0;border-radius:8px;padding:10px 16px;font:inherit;font-weight:700;cursor:pointer}
  #doc-ai-modal .primary{background:#183451;color:#fff}#doc-ai-modal .secondary{background:#f1f5f9;color:#334155}
  #doc-ai-modal .warning{background:#fff7e6;color:#8a5b0a;padding:10px;border-radius:8px;margin-top:10px}
  `;
  document.head.appendChild(css);
  const bar=document.querySelector('.control-actions'); if(!bar)return;
  const launch=document.createElement('button');launch.type='button';launch.className='btn';launch.textContent='✦ تحليل ملف واستخراج البنود';launch.style.cssText='background:#8a6b18;color:white';
  bar.insertBefore(launch,document.getElementById('btn-add-item'));
  const modal=document.createElement('div');modal.id='doc-ai-modal';
  modal.innerHTML='<div class="back"></div><section class="panel"><header><div><h2>تحليل المستند واستخراج البنود</h2><div class="muted">ارفع الملف، راجع البنود وعدّلها قبل إضافتها لعرض السعر.</div></div><button class="close" type="button">×</button></header><div class="body"><label class="drop" for="doc-ai-file"><strong>＋ اختر ملفًا للتحليل</strong><div class="muted">PDF، Word، Excel، CSV، TXT أو صورة JPG / PNG / WEBP — حتى 3 ميجابايت</div></label><input id="doc-ai-file" type="file" accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.jpg,.jpeg,.png,.webp"><div class="status">لم يتم اختيار ملف بعد.</div><div class="warning" hidden></div><div class="table-wrap"></div><div class="actions"><button class="action primary" disabled>إضافة البنود إلى العرض</button><button class="action secondary" type="button">اختيار ملف آخر</button></div></div></section>';
  document.body.appendChild(modal);
  const file=modal.querySelector('input'),status=modal.querySelector('.status'),wrap=modal.querySelector('.table-wrap'),warn=modal.querySelector('.warning'),add=modal.querySelector('.primary');let rows=[];
  const close=()=>modal.classList.remove('open');launch.onclick=()=>modal.classList.add('open');modal.querySelector('.close').onclick=close;modal.querySelector('.back').onclick=close;
  modal.querySelector('.secondary').onclick=()=>{file.value='';rows=[];wrap.innerHTML='';warn.hidden=true;add.disabled=true;status.textContent='اختر ملفًا جديدًا.';file.click();};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const b64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(f);});
  async function load(src){await new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
  async function officeText(f){
    const n=f.name.toLowerCase();
    if(n.endsWith('.docx')){await load('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.9.0/mammoth.browser.min.js');return (await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value;}
    if(n.endsWith('.xlsx')||n.endsWith('.xls')){await load('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');const w=XLSX.read(await f.arrayBuffer(),{type:'array'});return w.SheetNames.map(n=>'Sheet '+n+'\n'+XLSX.utils.sheet_to_csv(w.Sheets[n])).join('\n\n');}
    return f.text();
  }
  function render(data){
    rows=data||[];if(!rows.length){wrap.innerHTML='<p class="muted">لم يتم العثور على بنود واضحة.</p>';add.disabled=true;return;}
    wrap.innerHTML='<table><thead><tr><th>وصف البند</th><th>الكمية</th><th>سعر الوحدة</th><th>ملاحظات</th></tr></thead><tbody>'+rows.map((x,i)=>'<tr data-i="'+i+'"><td><input class="desc" data-k="description" value="'+esc(x.description)+'"></td><td><input data-k="quantity" type="number" step="any" value="'+(x.quantity??'')+'"></td><td><input data-k="unitPrice" type="number" step="any" value="'+(x.unitPrice??'')+'"></td><td><input data-k="notes" value="'+esc(x.notes||'')+'"></td></tr>').join('')+'</tbody></table>';add.disabled=false;
  }
  wrap.addEventListener('input',e=>{const tr=e.target.closest('tr[data-i]');if(!tr)return;const k=e.target.dataset.k;if(k)rows[Number(tr.dataset.i)][k]=['quantity','unitPrice'].includes(k)?(e.target.value===''?null:Number(e.target.value)):e.target.value;});
  file.addEventListener('change',async()=>{
    const f=file.files?.[0];if(!f)return;wrap.innerHTML='';warn.hidden=true;add.disabled=true;
    if(f.size>3*1024*1024){status.textContent='حجم الملف أكبر من 3 ميجابايت.';return;}
    status.textContent='جاري تجهيز الملف...';
    try{
      const n=f.name.toLowerCase(),p={fileName:f.name,mimeType:f.type||'application/octet-stream'};
      if(n.endsWith('.pdf')||f.type.startsWith('image/'))p.base64=await b64(f);else p.extractedText=await officeText(f);
      status.textContent='جاري تحليل الملف بالذكاء الاصطناعي...';
      const r=await fetch('/api/analyze-document',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)});const d=await r.json();
      if(!r.ok)throw new Error(d.error||'تعذر تحليل الملف.');
      render(d.items);status.textContent='تم استخراج '+rows.length+' بندًا من '+f.name;
      const notes=[d.summary,...(d.warnings||[])].filter(Boolean);if(notes.length){warn.textContent=notes.join(' — ');warn.hidden=false;}
    }catch(e){status.textContent=e.message||'حدث خطأ أثناء التحليل.';}
  });
  add.onclick=()=>{
    const valid=rows.filter(x=>String(x.description||'').trim());if(!valid.length)return;
    let existing=[...document.querySelectorAll('#items-tbody tr[data-row]')];
    const blank=existing.length===1&&!existing[0].querySelector('[data-key="carType"]')?.value.trim()&&!existing[0].querySelector('[data-key="quantity"]')?.value.trim()&&!existing[0].querySelector('[data-key="rentalPrice"]')?.value.trim();
    let start=blank?0:existing.length;
    valid.forEach((x,i)=>{
      if(!(blank&&i===0))document.getElementById('btn-add-item').click();
      const tr=document.querySelector('#items-tbody tr[data-row="'+(start+i)+'"]');if(!tr)return;
      [['carType',x.description],['quantity',x.quantity],['rentalPrice',x.unitPrice]].forEach(([k,v])=>{const el=tr.querySelector('[data-key="'+k+'"]');if(el){el.value=v==null?'':String(v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}});
    });
    status.textContent='تمت إضافة '+valid.length+' بندًا. راجعها قبل حفظ العرض.';add.disabled=true;setTimeout(close,800);
  };
})();