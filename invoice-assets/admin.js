let galleryItems=[],shopConfig={},shopRevision=0,editingCake=null,uploadBusy=false;
function managementPanel(name){document.querySelectorAll('.management-panel').forEach(p=>p.hidden=true);$('#editor').hidden=true;$('#history').hidden=true;document.querySelectorAll('.nav').forEach(n=>n.classList.remove('active'));$('#'+name+'Panel').hidden=false;$('#'+name+'Tab').classList.add('active');$('#adminTitle').textContent=name==='gallery'?'Cake gallery':'Website settings';$('#adminSubtitle').textContent=name==='gallery'?'Manage the cakes shown on your website.':'Update your shop and contact details.';$('#new').hidden=true}
function showAdminError(message){$('#galleryAdminError').textContent=message;$('#galleryAdminError').hidden=!message}
async function loadGalleryAdmin(){const [g,s]=await Promise.all([api('/api/admin/gallery'),api('/api/admin/settings')]);galleryItems=g.cakes;shopConfig=s.settings;shopRevision=s.revision;renderGalleryAdmin();const f=$('#shopSettingsForm');for(const [key,value]of Object.entries(shopConfig))if(f.elements[key])f.elements[key].value=value;$('#contactStat').textContent=shopConfig.phone;$('#invoiceStat').textContent=records.length;showAdminError('')}
function renderGalleryAdmin() {
  $('#visibleCakes').textContent = galleryItems.filter(cake => cake.active).length;
  const query = $('#gallerySearch').value.trim().toLowerCase();
  const visibility = $('#galleryStatus').value;
  const shown = galleryItems.filter(cake =>
    (cake.name + ' ' + cake.category).toLowerCase().includes(query) &&
    (visibility === 'all' || cake.active === (visibility === 'published'))
  );
  $('#galleryResultCount').textContent = shown.length + ' of ' + galleryItems.length + ' cakes';
  $('#adminCakes').innerHTML = shown.length ? `
    <div class="studio-table-scroll" role="region" aria-label="Cake gallery list" tabindex="0">
      <table class="studio-table">
        <caption class="studio-sr-only">Cake gallery</caption>
        <thead><tr><th scope="col">Cake</th><th scope="col">Category</th><th scope="col">Visibility</th><th scope="col" class="studio-actions-heading">Actions</th></tr></thead>
        <tbody>${shown.map(cake => `
          <tr>
            <td><div class="studio-cake-cell"><img src="${esc(cake.image)}" alt="" width="52" height="52" loading="lazy"><div><strong>${esc(cake.name)}</strong><p>${esc(cake.description)}</p>${cake.featured ? '<span class="studio-featured">Featured</span>' : ''}</div></div></td>
            <td>${esc(cake.category)}</td>
            <td><span class="studio-status ${cake.active ? 'published' : 'draft'}">${cake.active ? 'Published' : 'Hidden'}</span></td>
            <td><div class="studio-row-actions">
              <button type="button" data-edit-cake="${esc(cake.id)}" aria-label="Edit ${esc(cake.name)}">Edit</button>
              <button type="button" data-toggle-cake="${esc(cake.id)}" aria-label="${cake.active ? 'Hide' : 'Publish'} ${esc(cake.name)}">${cake.active ? 'Hide' : 'Publish'}</button>
              <button type="button" data-invoice-cake="${esc(cake.id)}" aria-label="Create invoice for ${esc(cake.name)}">Create invoice</button>
            </div></td>
          </tr>`).join('')}</tbody>
      </table>
    </div>` : '<div class="empty">' + (galleryItems.length ? 'No cakes match your search and visibility filter.' : 'Add your first cake photo to start your gallery.') + '</div>';
  $('#cakeCategories').innerHTML = [...new Set(galleryItems.map(cake => cake.category))]
    .map(category => '<option value="' + esc(category) + '"></option>').join('');
}
$('#gallerySearch').oninput = renderGalleryAdmin;
$('#galleryStatus').onchange = renderGalleryAdmin;

function editCake(cake){editingCake=cake?JSON.parse(JSON.stringify(cake)):{id:crypto.randomUUID(),name:'',description:'',category:'Celebration cakes',image:'',active:true,featured:false,sortOrder:Math.min(9999,Math.max(0,...galleryItems.map(c=>c.sortOrder||0))+10),revision:0};const f=$('#cakeEditForm');for(const key of ['name','description','category','sortOrder'])f.elements[key].value=editingCake[key];for(const key of ['active','featured'])f.elements[key].checked=editingCake[key];$('#cakeDialogTitle').textContent=cake?'Edit cake':'Add a cake';$('#cakeEditMessage').hidden=true;$('#cakeImageFile').value='';updatePhotoPreview();$('#cakeEditDialog').showModal()}
function updatePhotoPreview(){const image=$('#cakeImagePreview');image.hidden=!editingCake.image;image.src=editingCake.image||'';$('#uploadHint').textContent=editingCake.image?'Change photo':'＋ Upload a cake photo'}
$('#galleryTab').onclick=async()=>{managementPanel('gallery');try{await loadGalleryAdmin()}catch(error){showAdminError(error.message)}};$('#settingsTab').onclick=async()=>{managementPanel('settings');try{await loadGalleryAdmin()}catch(error){$('#settingsMessage').textContent=error.message}};$('#newCake').onclick=()=>editCake(null);$('#closeCakeEdit').onclick=()=>$('#cakeEditDialog').close();
$('#cakeImageFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){$('#cakeEditMessage').textContent='Choose a JPG, PNG or WebP image smaller than 5 MB.';$('#cakeEditMessage').hidden=false;return}uploadBusy=true;$('#saveCake').disabled=true;$('#uploadHint').textContent='Uploading photo…';try{const r=await fetch('/api/admin/images',{method:'POST',headers:{'Content-Type':file.type},body:file}),data=await r.json();if(!r.ok)throw Error(data.error||'Upload failed.');editingCake.image=data.url;$('#cakeEditMessage').hidden=true;updatePhotoPreview()}catch(error){$('#cakeEditMessage').textContent=error.message;$('#cakeEditMessage').hidden=false;$('#uploadHint').textContent='Try another photo'}finally{uploadBusy=false;$('#saveCake').disabled=false}};
$('#cakeEditForm').onsubmit=async e=>{e.preventDefault();if(uploadBusy)return;const f=e.target;const cake={id:editingCake.id,image:editingCake.image,name:f.elements.name.value.trim(),description:f.elements.description.value,category:f.elements.category.value.trim(),sortOrder:Number(f.elements.sortOrder.value),active:f.elements.active.checked,featured:f.elements.featured.checked};if(!cake.image){$('#cakeEditMessage').textContent='Upload a cake photo first.';$('#cakeEditMessage').hidden=false;return}$('#saveCake').disabled=true;try{await api('/api/admin/gallery/'+cake.id,{method:'PUT',body:JSON.stringify({cake,revision:editingCake.revision})});$('#cakeEditDialog').close();await loadGalleryAdmin();toast('Cake gallery updated')}catch(error){$('#cakeEditMessage').textContent=error.message;$('#cakeEditMessage').hidden=false}finally{$('#saveCake').disabled=false}};
$('#adminCakes').onclick=async e=>{const button=e.target.closest('button');if(!button)return;const id=button.dataset.editCake||button.dataset.toggleCake||button.dataset.invoiceCake,cake=galleryItems.find(c=>c.id===id);if(!cake)return;if(button.dataset.editCake)return editCake(cake);if(button.dataset.toggleCake){button.disabled=true;try{const {revision,...p}=cake;await api('/api/admin/gallery/'+id,{method:'PUT',body:JSON.stringify({cake:{...p,active:!p.active},revision})});await loadGalleryAdmin();toast(cake.active?'Cake hidden from website':'Cake published')}catch(error){toast(error.message)}finally{button.disabled=false}}if(button.dataset.invoiceCake){if(dirty&&!confirm('Start an invoice for this cake? Unsaved invoice changes will be replaced.'))return;model=defaults();model.items=[{name:cake.name,detail:cake.category,qty:1,price:0}];model.shop=shopConfig.name.slice(0,24);model.tagline=shopConfig.tagline.slice(0,35);model.phone=shopConfig.phone.slice(0,40);model.email=shopConfig.email.slice(0,65);model.location=shopConfig.location.slice(0,65);dirty=true;bindForm();tab(false);window.scrollTo({top:0,behavior:'smooth'})}};
$('#shopSettingsForm').onsubmit=async e=>{e.preventDefault();const next=Object.fromEntries(new FormData(e.target));$('#saveSettings').disabled=true;$('#settingsMessage').textContent='';try{const r=await api('/api/admin/settings',{method:'PUT',body:JSON.stringify({settings:next,revision:shopRevision})});shopConfig=next;shopRevision=r.revision;$('#settingsMessage').textContent='Saved. Your public website has been updated.';$('#contactStat').textContent=next.phone;toast('Website settings saved')}catch(error){$('#settingsMessage').textContent=error.message}finally{$('#saveSettings').disabled=false}};
managementPanel('gallery');loadGalleryAdmin().catch(error=>showAdminError(error.message));

let customerList=[];
function renderCustomers(){const q=$('#customerSearch').value.trim().toLowerCase();const rows=customerList.filter(c=>c.name.toLowerCase().includes(q)||c.phone.includes(q.replace(/[^0-9]/g,''))&&/[0-9]/.test(q));$('#customerCount').textContent=customerList.length;$('#customerRecords').innerHTML=rows.length?rows.map(c=>'<div class="record"><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.phone)+'</small></div><a class="customer-call" href="tel:'+esc(c.phone)+'">Call</a></div>').join(''):'<div class="empty">'+(q?'No matching customers.':'No customers yet. Save an invoice with a customer name and phone number.')+'</div>'}
$('#customersTab').onclick=async()=>{managementPanel('customers');$('#adminTitle').textContent='Your customers.';$('#adminSubtitle').textContent='Customer contacts saved from your invoices.';$('#customersError').hidden=true;try{await api('/api/customers/sync',{method:'POST',body:'{}'});const data=await api('/api/customers');customerList=data.customers;renderCustomers()}catch(error){$('#customersError').textContent=error.message;$('#customersError').hidden=false}};
$('#customerSearch').oninput=renderCustomers;

api('/api/customers/sync',{method:'POST',body:'{}'}).then(()=>api('/api/customers')).then(data=>{customerList=data.customers;renderCustomers()}).catch(()=>{});

function financeSummary(invoices){
  return invoices.reduce((s,invoice)=>{const t=totals(invoice);s.received+=Math.round(Number(invoice.advance||0)*100);s.invoiced+=Math.round(t.total*100);s.outstanding+=Math.round(t.balance*100);return s},{received:0,invoiced:0,outstanding:0});
}
function renderFinance(){
  const sums=financeSummary(records);
  $('#moneyReceived').textContent=money(sums.received/100);
  $('#moneyInvoiced').textContent=money(sums.invoiced/100);
  $('#moneyOutstanding').textContent=money(sums.outstanding/100);
  $('#financeRows').innerHTML=records.length?records.map(invoice=>{const t=totals(invoice),paid=Number(invoice.advance||0),status=paid>t.total?'Overpaid':t.balance===0?'Paid':paid>0?'Part paid':'Unpaid';return `<tr><td><strong>${esc(invoice.number)}</strong><small>${esc(invoice.customer)}</small></td><td>${money(t.total)}</td><td>${money(paid)}</td><td>${money(t.balance)}</td><td><span>${status}</span><button class="customer-call" data-payment-invoice="${esc(invoice.id)}">Update payment</button></td></tr>`}).join(''):'<tr><td colspan="5" class="empty">No saved invoices yet.</td></tr>';
  $('#financeMessage').textContent=records.length+' saved invoice'+(records.length===1?'':'s')+' · All time';
}
async function loadFinance(){
  $('#financeContent').hidden=true;$('#financeMessage').textContent='Loading saved payments…';$('#refreshFinance').disabled=true;
  try{await loadRecords();renderFinance();$('#financeContent').hidden=false}catch(error){$('#financeMessage').textContent=error.message}finally{$('#refreshFinance').disabled=false}
}
function moneySection(view){managementPanel('finance');const costing=view===true||view==='costing',one=view==='one',ingredients=view==='ingredients';$('#moneyOverview').hidden=costing||one||ingredients;$('#ingredientsPanel').hidden=!ingredients;$('#costingPanel').hidden=!costing;$('#oneByOnePanel').hidden=!one;for(const [id,active]of [['moneyOverviewTab',!costing&&!one&&!ingredients],['costingTab',costing],['oneByOneTab',one],['ingredientsTab',ingredients]]){$('#'+id).classList.toggle('active',active);$('#'+id).setAttribute('aria-pressed',String(active))}}
$('#moneyOverviewTab').onclick=()=>$('#financeTab').onclick();
$('#financeTab').onclick=async()=>{moneySection(false);$('#adminTitle').textContent='Your money summary.';$('#adminSubtitle').textContent='Received payments and outstanding balances.';await loadFinance()};
$('#refreshFinance').onclick=loadFinance;
$('#financeRows').onclick=e=>{const id=e.target.dataset.paymentInvoice;if(!id)return;const invoice=records.find(r=>r.id===id);if(!invoice)return;if(dirty&&!confirm('Open this invoice? Save your current changes first if you want to keep them.'))return;model=JSON.parse(JSON.stringify(invoice));dirty=false;bindForm();tab(false);toast('Update Amount received with the total paid so far, then Save invoice.')};
const studioNav = document.querySelector('#studioNav');
const navToggle = document.querySelector('#navToggle');
if (studioNav && navToggle) {
  studioNav.classList.add('menu-ready');
  function setMenu(open) {
    studioNav.classList.toggle('menu-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
  }
  navToggle.onclick = () => setMenu(!studioNav.classList.contains('menu-open'));
  studioNav.addEventListener('click', event => {
    if (event.target.closest('.nav')) setMenu(false);
  });
}
