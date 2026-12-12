const $=s=>document.querySelector(s),KEY='jananee-invoices-v1',DRAFT='jananee-draft-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let records=[],model,dirty=false,versions=new Map(),userEmail='';
const defaults=()=>({id:crypto.randomUUID(),number:'JN-'+String(Math.max(0,...records.map(r=>Number(r.number?.match(/\d+$/)?.[0])||0))+1).padStart(3,'0'),date:today(),customer:'',customerPhone:'',customerDetails:'',shop:'Sweet Whisk',tagline:'by Jananee',phone:'+94 767759606',email:'jcskumara05@gmail.com',location:'Kadawatha',footer1:'We appreciate your support!',footer2:'Hope to serve you again soon.',discount:0,advance:0,note:'',items:[{name:'',detail:'',qty:1,price:0}]});
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function persistDraft(){} // Drafts remain in memory until explicitly saved to the account.
function totals(m=model){const subtotal=m.items.reduce((s,i)=>s+Math.round(i.qty*i.price*100)/100,0);const total=Math.max(0,subtotal-Number(m.discount));return{subtotal,total,balance:Math.max(0,total-Number(m.advance))}}
function text(x,y,s,size=10,extra=''){return `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${esc(s)}</text>`}
function lines(s,max=42){const out=[];for(const p of String(s).split('\n')){let row='';for(const w of p.split(' ')){if((row+' '+w).length>max&&row){out.push(row);row=w}else row+=(row?' ':'')+w}out.push(row)}return out}
function invoiceWatermarks(height,footerY,summaryY){
 const cake='<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 73h106M18 69V40q0-7 7-7h72q7 0 7 7v29M18 44q7 12 14 0q7 16 14 0q7 12 14 0q7 16 14 0q7 12 14 0q8 12 16 0M17 69h89v7H17zM26 33V18h69v15M26 23q6 10 12 0q6 12 12 0q6 10 12 0q6 12 12 0q7 10 14 0M44 18V8M77 18V8M44 4q-6-6 0-11q6 5 0 11M77 4q-6-6 0-11q6 5 0 11"/></g>';
 const whisk='<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M47 68l-6 47q-1 10 6 10t6-10l-6-47M47 68C6 61 8 8 47 4C86 8 88 61 47 68zM47 4C24 20 23 58 47 68M47 4C70 20 71 58 47 68M47 4v64M40 76h14"/></g>';
 const cupcake='<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 43h72L79 87H25zM30 48l5 32M44 48l2 32M59 48l-2 32M73 48l-5 32M15 42C5 28 18 19 31 23C26 10 42 4 51 11C57-4 70 0 70 13C92 10 101 32 88 42M46 10q-7-9 1-15q8 6 3 13"/></g>';
 const stars='<path d="M0-7v14M-7 0H7M24 15v8M20 19h8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
 return '<g aria-hidden="true" style="pointer-events:none">'+
 '<g transform="translate(421 281) rotate(-8 60 40)" color="#c484a4" opacity=".15">'+cake+'</g>'+
 '<g transform="translate(101 '+(summaryY+15)+') rotate(-28 45 65)" color="#a38abf" opacity=".15">'+whisk+'</g>'+
 '<g transform="translate(203 '+(summaryY+37)+') scale(.55) rotate(12 50 45)" color="#c484a4" opacity=".12">'+cupcake+'</g>'+
 '<g transform="translate(450 '+(footerY-4)+') scale(.7) rotate(8 50 45)" color="#a38abf" opacity=".14">'+cupcake+'</g>'+
 '<g transform="translate(397 291)" color="#bb925e" opacity=".24">'+stars+'</g>'+
 '<g transform="translate(203 '+(summaryY+19)+')" color="#bb925e" opacity=".22">'+stars+'</g></g>';
}
function render(){const m={...model,shop:model.shop==='JANANEE'?'Sweet Whisk':model.shop,tagline:model.shop==='JANANEE'&&model.tagline==='CAKE SHOP'?'by Jananee':model.tagline},t=totals();let body='';let y=455;for(const i of m.items){const nl=lines(i.name,36),dl=lines(i.detail,48);const h=Math.max(69,25+nl.length*15+dl.length*12);body+=`<rect x="36" y="${y}" width="523.2756" height="${h}" rx="4" fill="#fffafb"/>`;nl.forEach((l,j)=>body+=text(55,y+25+j*15,l,12,'font-weight="700"'));dl.forEach((l,j)=>body+=text(55,y+27+nl.length*15+j*12,l,9,'fill="#776975"'));body+=text(375,y+h/2+4,i.qty,11,'text-anchor="middle"')+text(540,y+h/2+4,money(i.qty*i.price),11,'text-anchor="end"');y+=h+4}
let sy=y+42;let sums=`<path d="M310 ${sy}H557" stroke="#dcd1dc"/>`+text(318,sy+24,'SUBTOTAL (LKR)')+text(540,sy+24,money(t.subtotal),11,'text-anchor="end"');let ty=sy+62;if(+m.discount){sums+=text(318,ty-10,'DISCOUNT (LKR)')+text(540,ty-10,'− '+money(m.discount),11,'text-anchor="end"');ty+=28} sums+=`<rect x="307" y="${ty-19}" width="250" height="43" rx="5" fill="#efe7f7"/>`+text(320,ty+8,'TOTAL (LKR)',14,'font-weight="700"')+text(540,ty+8,money(t.total),14,'font-weight="700" text-anchor="end"');let end=ty+24;if(+m.advance){sums+=text(318,end+25,'PAID (LKR)')+text(540,end+25,money(m.advance),11,'text-anchor="end"')+text(318,end+50,'BALANCE (LKR)',11,'font-weight="700"')+text(540,end+50,money(t.balance),12,'font-weight="700" text-anchor="end"');if(+m.advance>t.total)sums+=text(318,end+70,'OVERPAID: LKR '+money(m.advance-t.total),9,'fill="#776975"');end+=80}
let note='';if(m.note){let ny=Math.max(690,end+30);lines(m.note,75).forEach((l,i)=>note+=text(44,ny+i*14,l,10,'fill="#776975"'));end=ny+lines(m.note,75).length*14}
const footerY=Math.max(737,end+65),height=Math.max(841.8898,footerY+105);const heart=(x,y,k=1)=>`<path d="M${x} ${y} c${-20*k} ${-11.5*k} ${-8*k} ${-21.5*k} 0 ${-11*k} c${8*k} ${-10.5*k} ${20*k} ${-.5*k} 0 ${11*k}" fill="#dca328"/>`;
$('#preview').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 595.2756 ${height}" fill="#352b35" role="img" aria-label="Invoice ${esc(m.number)} for ${esc(m.customer)}"><style>@font-face{font-family:InvoiceSans;src:url('/DejaVuSans.ttf')}@font-face{font-family:InvoiceSans;src:url('/DejaVuSans-Bold.ttf');font-weight:700}@font-face{font-family:InvoiceSerif;src:url('/DejaVuSerif.ttf')}text{font-family:InvoiceSans,Arial,sans-serif} .serif{font-family:InvoiceSerif,Georgia,serif}</style><rect width="596" height="${height}" fill="white"/>${invoiceWatermarks(height,footerY,sy)}<rect x="36" y="35" width="75" height="6" rx="3" fill="#efbfd0"/><rect x="116" y="35" width="42" height="6" rx="3" fill="#d9caed"/><rect x="163" y="35" width="26" height="6" rx="3" fill="#f4df9c"/>${text(40,94,m.shop,Math.min(37,310/Math.max(m.shop.length,1)*1.3),'class="serif"')}${text(42,119,m.tagline,14,'class="serif" fill="#8d6079"')}${text(42,155,m.phone,10,'fill="#776975"')}${text(42,173,m.email,10,'fill="#776975"')}${text(42,191,m.location,10,'fill="#776975"')}${text(553,89,'INVOICE',27,'class="serif" text-anchor="end"')}<rect x="404" y="109" width="149" height="88" rx="10" fill="#f5effa"/>${text(418,132,'INVOICE NO.',8,'fill="#776975"')}${text(418,150,m.number,12,'font-weight="700"')}${text(418,174,'DATE',8,'fill="#776975"')}${text(541,174,m.date,10,'text-anchor="end"')}<path d="M40 221H553" stroke="#dcd1dc"/>${text(42,253,'BILL TO',9,'fill="#8d6079" font-weight="700"')}${lines(m.customer,24).map((l,i)=>text(42,279+i*20,l,15,'font-weight="700"')).join('')}${lines([m.customerPhone,m.customerDetails].filter(Boolean).join('\n'),32).map((l,i)=>text(42,327+i*13,l,10,'fill="#776975"')).join('')}<rect x="36" y="413" width="523.2756" height="42" rx="8" fill="#f6dce6"/>${text(55,439,'DESCRIPTION',10,'font-weight="700"')}${text(375,439,'QTY',10,'font-weight="700" text-anchor="middle"')}${text(540,439,'AMOUNT (LKR)',10,'font-weight="700" text-anchor="end"')}${body}${sums}${note}${text(44,footerY,'Thank You!',29,'class="serif"')}${text(44,footerY+27,m.footer1,10,'fill="#776975"')}${text(44,footerY+44,m.footer2,10,'fill="#776975"')}<path d="M40 ${height-22}H555" stroke="#efbfd0" stroke-width="3"/><path d="M40 ${height-22}H190" stroke="#d9caed" stroke-width="3"/></svg>`;
$('#count').textContent=records.length;$('#state').textContent=dirty?'Unsaved changes · save to your account':'Ready to edit';persistDraft()}
function bindForm(){document.querySelectorAll('[data-field]').forEach(e=>e.value=model[e.dataset.field]??'');renderItems();render()}
function renderItems(){$('#items').innerHTML=model.items.map((i,n)=>`<div class="item"><div class="item-top"><strong>ITEM ${String(n+1).padStart(2,'0')}</strong><button class="remove" data-remove="${n}" aria-label="Remove item ${n+1}">Remove ×</button></div><label>Item name<input data-item="${n}" data-prop="name" value="${esc(i.name)}" maxlength="100" required></label><label>Description<input data-item="${n}" data-prop="detail" value="${esc(i.detail)}" maxlength="150"></label><div class="grid"><label>Quantity<input data-item="${n}" data-prop="qty" type="number" min="0.01" step="0.01" value="${i.qty}" required></label><label>Unit price (LKR)<input data-item="${n}" data-prop="price" type="number" min="0" step="0.01" value="${i.price}" required></label></div></div>`).join('')}
document.addEventListener('input',e=>{const a=e.target;if(a.dataset.field){model[a.dataset.field]=a.type==='number'?Math.max(0,+a.value||0):a.value;dirty=true;render()}if(a.dataset.item!==undefined){model.items[+a.dataset.item][a.dataset.prop]=a.type==='number'?Math.max(0,+a.value||0):a.value;dirty=true;render()}});
$('#items').onclick=e=>{if(e.target.dataset.remove!==undefined){if(model.items.length===1)return toast('Keep at least one item.');model.items.splice(+e.target.dataset.remove,1);dirty=true;renderItems();render()}};
$('#add').onclick=()=>{if(model.items.length>=10)return toast('Maximum 10 items per invoice.');model.items.push({name:'',detail:'',qty:1,price:0});dirty=true;renderItems();render()};
function valid(){for(const e of document.querySelectorAll('#editor input'))if(!e.reportValidity())return false;return true}
async function api(path,options={}){const response=await fetch(path,{cache:'no-store',...options,headers:{'Content-Type':'application/json',...options.headers}});let data;try{data=await response.json()}catch{throw Error('The server could not be reached. Try again.')}if(response.status===401&&path!=='/api/auth/password'){$('#signinAgain').hidden=false;toast('Session expired. Export your draft backup, then select Sign in again.');throw Error(data.error||'Please sign in again.')}if(!response.ok)throw Error(data.error||'Unable to complete the request.');return data}
async function loadRecords(){const data=await api('/api/invoices');records=data.invoices.map(r=>r.invoice);versions=new Map(data.invoices.map(r=>[r.invoice.id,r.revision]));userEmail=data.email;$('#accountEmail').textContent=userEmail;$('#count').textContent=records.length;if($('#invoiceStat'))$('#invoiceStat').textContent=records.length;return records}
async function uploadInvoice(invoice){
  const result=await api('/api/invoices/'+encodeURIComponent(invoice.id),{method:'PUT',body:JSON.stringify({invoice,revision:versions.get(invoice.id)||0})});
  if(!Number.isInteger(result.revision)||result.revision<1)throw Error('The server did not confirm this invoice. Your entries are still here. Please try saving again.');
  versions.set(invoice.id,result.revision);
  const check=await api('/api/invoices');
  const saved=check.invoices?.find(row=>row.invoice?.id===invoice.id&&row.invoice.number===invoice.number&&row.revision>=result.revision);
  if(!saved)throw Error('This invoice could not be verified in Saved invoices. Your entries are still here. Please try saving again.');
  return invoice;
}
function saveMessage(message,error=false){const el=$('#invoiceSaveMessage');if(el){el.textContent=message;el.hidden=!message;el.setAttribute?.('role',error?'alert':'status');} }
async function save({reset=true}={}){
  if($('#save').disabled)return false;
  if(!valid()){saveMessage('Please complete the highlighted invoice field before saving.',true);return false;}
  if(records.some(r=>r.number===model.number&&r.id!==model.id)){saveMessage('Invoice number already exists. Use a unique number.',true);return false;}
  const copy=JSON.parse(JSON.stringify(model));$('#save').disabled=true;saveMessage('Saving and verifying invoice…');
  try{
    await uploadInvoice(copy);const idx=records.findIndex(r=>r.id===copy.id);if(idx>=0)records[idx]=copy;else records.unshift(copy);
    dirty=JSON.stringify(model)!==JSON.stringify(copy);
    if(!dirty&&reset){model=defaults();bindForm();document.title='JANANEE · Invoice Studio';saveMessage(copy.number+' saved and verified. Open Saved invoices to view it. Ready for '+model.number+'.');toast(copy.number+' saved. Ready for '+model.number);}
    else{render();saveMessage(copy.number+' saved and verified.'+(dirty?' Your latest changes still need saving.':' Ready to print.'));toast(copy.number+' saved.');}
    return true;
  }catch(e){saveMessage(e.message,true);toast(e.message);return false}finally{$('#save').disabled=false}
}
$('#save').onclick=()=>save();
$('#print').onclick=async()=>{
  if($('#print').disabled||$('#save').disabled)return;
  const printable=JSON.stringify(model);$('#print').disabled=true;
  try{
    if(!await save({reset:false}))return;
    await document.fonts.ready;
    if(dirty||JSON.stringify(model)!==printable){saveMessage('The invoice changed while saving. Save & Print again to include your latest changes.',true);return;}
    document.title=model.number+' · '+model.customer+' · JANANEE';window.print();
  }catch(error){saveMessage(error.message,true)}finally{$('#print').disabled=false}
};
function tab(history){document.querySelectorAll('.management-panel').forEach(e=>e.hidden=true);$('#ingredientsTab').classList.remove('active');$('#oneByOneTab').classList.remove('active');$('#costingTab').classList.remove('active');$('#financeTab').classList.remove('active');$('#customersTab').classList.remove('active');$('#galleryTab').classList.remove('active');$('#settingsTab').classList.remove('active');$('#adminTitle').textContent=history?'Saved invoices.':'Your invoice, beautifully made.';$('#adminSubtitle').textContent='Your Sweet Whisk invoice, ready for your next customer.';$('#new').hidden=false;$('#editor').hidden=history;$('#history').hidden=!history;$('#historyTab').classList.toggle('active',history);$('#editorTab').classList.toggle('active',!history);if(history)historyList()}
$('#historyTab').onclick=async()=>{try{await loadRecords();tab(true)}catch(e){toast(e.message)}};$('#editorTab').onclick=()=>tab(false);$('#new').onclick=()=>{if(dirty&&!confirm('Start a new invoice? The current draft will be replaced. Save it first if you want to keep it.'))return;model=defaults();model.customer='';model.items=[{name:'',detail:'',qty:1,price:0}];dirty=false;bindForm();tab(false)};
function historyList() {
  const query = $('#search').value.toLowerCase();
  const rows = records.filter(invoice => (invoice.customer + ' ' + invoice.number).toLowerCase().includes(query));
  $('#records').innerHTML = rows.length ? `
    <div class="studio-table-scroll" role="region" aria-label="Saved invoices list" tabindex="0">
      <table class="studio-table studio-invoice-table">
        <caption class="studio-sr-only">Saved invoices</caption>
        <thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col">Date</th><th scope="col" class="studio-number">Total (LKR)</th><th scope="col" class="studio-number">Balance (LKR)</th><th scope="col" class="studio-actions-heading">Actions</th></tr></thead>
        <tbody>${rows.map(invoice => `<tr>
          <td><strong class="studio-reference">${esc(invoice.number)}</strong></td>
          <td>${esc(invoice.customer)}</td>
          <td class="studio-date">${esc(invoice.date)}</td>
          <td class="studio-number">${money(totals(invoice).total)}</td>
          <td class="studio-number">${money(totals(invoice).balance)}</td>
          <td><div class="studio-row-actions"><button type="button" data-open="${esc(invoice.id)}" aria-label="Edit invoice ${esc(invoice.number)}">Edit invoice</button><button type="button" class="studio-delete" data-delete="${esc(invoice.id)}" aria-label="Delete invoice ${esc(invoice.number)}">Delete</button></div></td>
        </tr>`).join('')}</tbody>
      </table>
    </div>` : '<div class="empty">' + (records.length ? 'No invoices match your search.' : 'No saved invoices yet. Save your first invoice in the editor.') + '</div>';
}

$('#search').oninput=historyList;$('#records').onclick=async e=>{if(e.target.dataset.open){if(dirty&&!confirm('Open saved invoice and replace the current draft?'))return;model=JSON.parse(JSON.stringify(records.find(r=>r.id===e.target.dataset.open)));dirty=false;bindForm();tab(false)}if(e.target.dataset.delete&&confirm('Delete this saved invoice? Export a backup first if you want to keep it.')){const id=e.target.dataset.delete;try{await api('/api/invoices/'+encodeURIComponent(id),{method:'DELETE',headers:{'If-Match':String(versions.get(id))}});records=records.filter(r=>r.id!==id);versions.delete(id);historyList();$('#count').textContent=records.length}catch(error){toast(error.message)}}};
$('#backup').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,invoices:records,draft:model},null,2)],{type:'application/json'}));a.download='JANANEE-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
async function importRecords(incoming){let added=0;for(const invoice of incoming){if(records.some(r=>r.id===invoice.id))continue;await uploadInvoice(invoice);records.push(invoice);added++}render();return added}
$('#restore').onclick=()=>$('#backupFile').click();$('#backupFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>10000000)throw Error('Backup is too large.');const backup=JSON.parse(await file.text());if(backup.version!==1||!Array.isArray(backup.invoices)||backup.invoices.length>2000)throw Error('Choose a valid JANANEE backup.');$('#restore').disabled=true;const added=await importRecords(backup.invoices);toast(added+' invoices restored to your account. Existing records kept.')}catch(error){toast(error.message)}finally{$('#restore').disabled=false;e.target.value=''}};
$('#legacyImport').onclick=async()=>{try{const old=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(old)||!old.length)return toast('No earlier browser invoices were found.');if(!confirm('Move '+old.length+' earlier browser invoices into this account? After a successful copy, those saved browser records will be removed.'))return;$('#legacyImport').disabled=true;await loadRecords();for(const invoice of old){const existing=records.find(r=>r.id===invoice.id);if(existing&&JSON.stringify(existing)!==JSON.stringify(invoice))throw Error('An earlier invoice has changed. Export a browser backup before importing.')}const count=await importRecords(old);localStorage.removeItem(KEY);toast(count+' invoices moved to your account.')}catch(error){toast(error.message)}finally{$('#legacyImport').disabled=false}};
$('#account').onclick=()=>$('#accountDialog').showModal();$('#closeAccount').onclick=()=>$('#accountDialog').close();$('#passwordForm').onsubmit=async e=>{e.preventDefault();const current=$('#currentPassword'),next=$('#newPassword'),again=$('#repeatPassword'),message=$('#passwordMessage');message.textContent='';if(next.value!==again.value){message.textContent='New passwords do not match.';return}$('#updatePassword').disabled=true;try{await api('/api/auth/password',{method:'POST',body:JSON.stringify({currentPassword:current.value,password:next.value})});current.value=next.value=again.value='';message.textContent='Password changed. Other sessions have been signed out.'}catch(error){message.textContent=error.message}finally{$('#updatePassword').disabled=false}};
$('#logout').onclick=async()=>{if(dirty&&!confirm('Sign out? Unsaved changes will be lost. Save your invoice or export a backup first.'))return;try{await api('/api/auth/logout',{method:'POST',body:'{}'});dirty=false;records=[];model=null;$('#preview').innerHTML='';location.replace('/admin/login')}catch(error){toast(error.message)}};
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
async function boot(){try{await loadRecords();model=defaults();dirty=false;bindForm();$('#loading').hidden=true}catch(error){$('#loadingMessage').textContent=error.message;$('#retry').hidden=false}}
$('#signinAgain').onclick=()=>{if(dirty&&!confirm('Sign in again? Unsaved changes will be lost. Export a backup first if needed.'))return;dirty=false;location.replace('/admin/login')};$('#retry').onclick=()=>location.reload();boot();
