let images=[],filter='original',rotations={},pdfNameNow='',viewedImageIndex=-1;
const $=id=>document.getElementById(id);
function toast(s){let t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2600)}
function enterApp(){$('app').classList.remove('hidden');showTab('home');renderHistory()}
function showTab(t){let ids=['homePage','convertPage','editorPage','imageViewPage','successPage','historyPage','filesPage','toolsPage','profilePage'];ids.forEach(x=>$(x)?.classList.add('hidden'));let map={home:'homePage',convert:'convertPage',editor:'editorPage',imageView:'imageViewPage',success:'successPage',history:'historyPage',files:'filesPage',tools:'toolsPage',profile:'profilePage'};$(map[t]||'homePage').classList.remove('hidden');document.querySelectorAll('nav button').forEach(b=>b.classList.remove('selected'));$('nav'+t)?.classList.add('selected')}
function pickImages(){$('fileInput').click()}
$('fileInput').addEventListener('change',e=>{for(let f of e.target.files)if(f.type.startsWith('image/'))images.push({file:f,rotation:0,filter:'original'});renderImages();showTab('convert');e.target.value=''})
function renderImages(){$('count').textContent=images.length;$('thumbs').innerHTML='';if(!images.length){$('thumbs').innerHTML='<div class="empty">Select images to begin</div>';return}images.forEach((item,i)=>{let d=document.createElement('div');d.className='thumb';let im=document.createElement('img');im.src=URL.createObjectURL(item.file);im.style.transform=`rotate(${item.rotation}deg)`;im.onclick=()=>openImageView(i);let x=document.createElement('button');x.textContent='×';x.onclick=()=>{images.splice(i,1);renderImages()};let up=document.createElement('button');up.className='move';up.textContent='↑';up.onclick=()=>moveImage(i,-1);let down=document.createElement('button');down.className='move';down.style.top='32px';down.textContent='↓';down.onclick=()=>moveImage(i,1);d.append(im,x,up,down);$('thumbs').append(d)})}
function moveImage(i,dir){let j=i+dir;if(j<0||j>=images.length)return;[images[i],images[j]]=[images[j],images[i]];renderImages()}
function rotateAll(){images.forEach(x=>x.rotation=(x.rotation+90)%360);renderImages();toast('Preview rotated')}
function setFilter(f){filter=f;images.forEach(x=>x.filter=f);toast('Filter selected: '+f+' (preview filter support is basic)')}
function cropInfo(){toast('Crop editor is not included in this build yet.')}
function autoCropInfo(){toast('Auto edge detection needs an image-processing library; planned for next build.')}
function toolInfo(n){toast(n+' is not available in this version yet.')}
function renameInfo(){toast('Rename the PDF from your phone Files app in Downloads.')}
function shareInfo(){if(!pdfNameNow){toast('No PDF selected');return}NativeApp.sharePdf(pdfNameNow)}
async function convertPdf(){
 const panel=$('blankPagePanel');
 const hasWriting=panel && !panel.classList.contains('hidden') && $('blankPageEditor').innerText.trim().length>0;
 if(!images.length&&!hasWriting){toast('Add images or tap Add Blank Page and write something first');return}
 toast('Preparing PDF…');
 try{
  const blocks=[];
  for(const item of images){
   const data=await new Promise((resolve,reject)=>{
    const img=new Image(),url=URL.createObjectURL(item.file);
    img.onload=()=>{
     const c=document.createElement('canvas'),ctx=c.getContext('2d');
     const swap=Math.abs(item.rotation)%180===90;
     c.width=swap?img.height:img.width;c.height=swap?img.width:img.height;
     ctx.translate(c.width/2,c.height/2);ctx.rotate(item.rotation*Math.PI/180);
     ctx.filter=cssFilter(item.filter);ctx.drawImage(img,-img.width/2,-img.height/2);
     URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',Number($('quality').value)/100));
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Image could not be read'))};
    img.src=url;
   });
   blocks.push({type:'pageStart'});
   blocks.push({type:'image',data});
  }
  if(hasWriting) {
   blocks.push({type:'pageStart'});
   blocks.push(...collectInlineDocumentBlocks());
   const name=($('pdfName').value||'Document').trim();
   NativeApp.createMixedPdf(JSON.stringify(blocks),name);
   toast('Creating combined PDF…');
  } else {
   const imageData=blocks.filter(b=>b.type==='image').map(b=>b.data);
   NativeApp.createPdf(JSON.stringify(imageData),$('pdfName').value,Number($('quality').value),$('orientation').value==='Landscape');
  }
 }catch(e){toast('Could not prepare PDF: '+(e.message||'Unknown error'))}
}
// Optional blank document page embedded directly in the Image-to-PDF screen.
function toggleBlankPage(){
 const panel=$('blankPagePanel');
 panel.classList.toggle('hidden');
 if(!panel.classList.contains('hidden')) setTimeout(()=>$('blankPageEditor').focus(),100);
}
function formatInline(command,value=null){
 const ed=$('blankPageEditor'); ed.focus();
 document.execCommand(command,false,value);
}
function clearBlankPage(){
 if(!confirm('Clear the writing on this blank page?')) return;
 $('blankPageEditor').innerHTML='<p><br></p>';
}
function collectInlineDocumentBlocks(){const root=$('blankPageEditor');const blocks=[];function walk(node,tag='p',fontPx=null){if(node.nodeType===Node.TEXT_NODE){const text=node.textContent.replace(/\s+/g,' ').trim();if(text)blocks.push({type:'text',text,tag,size:fontPx});return}if(node.nodeType!==Node.ELEMENT_NODE)return;const name=node.tagName.toLowerCase();if(name==='br'){blocks.push({type:'breakline'});return}if(name==='img'){blocks.push({type:'image',data:node.src});return}const next=['h1','h2','h3','li'].includes(name)?name:tag;const parsed=node.style?.fontSize?parseFloat(node.style.fontSize):fontPx;for(const child of node.childNodes)walk(child,next,parsed);if(['p','h1','h2','h3','li','div'].includes(name))blocks.push({type:'breakline'});}for(const child of root.childNodes)walk(child);return blocks;}
function cssFilter(f){return ({gray:'grayscale(1)',bw:'grayscale(1) contrast(2)',document:'grayscale(1) contrast(1.7)',bright:'brightness(1.2)',contrast:'contrast(1.3)',color:'saturate(1.5)'})[f]||'none'}
function pdfDone(name,pages){pdfNameNow=name;$('successName').textContent=name;$('detailName').textContent=name;$('successPages').textContent=pages+' Pages';$('detailPages').textContent=pages+' Pages';let h=JSON.parse(localStorage.getItem('pic2pdf_history')||'[]');h.unshift({name,pages,date:new Date().toLocaleString()});localStorage.setItem('pic2pdf_history',JSON.stringify(h.slice(0,50)));renderHistory();showTab('success')}
function pdfFailed(msg){toast('PDF error: '+msg)}
function openHistoryPdf(name){NativeApp.openPdf(name)}
function shareHistoryPdf(name){NativeApp.sharePdf(name)}
function clearHistory(){if(!confirm('Clear conversion history on this device?'))return;localStorage.removeItem('pic2pdf_history');renderHistory();toast('History cleared')}
function searchRecent(){renderHistory()}
function renderHistory(){
 let h=JSON.parse(localStorage.getItem('pic2pdf_history')||'[]');
 const active=document.activeElement?.id; const q=((active==='homeSearch'?$('homeSearch').value:($('historySearch')?.value||$('homeSearch')?.value||'')).trim()).toLowerCase();
 const filtered=h.filter(x=>(x.name||'').toLowerCase().includes(q));
 const makeCard=x=>{
   const card=document.createElement('div');card.className='card';
   const title=document.createElement('b');title.textContent='▤　'+x.name;
   const meta=document.createElement('small');meta.textContent=(x.pages||0)+' pages • '+(x.date||'');
   const actions=document.createElement('div');actions.className='three';
   const open=document.createElement('button');open.textContent='View';open.onclick=()=>openHistoryPdf(x.name);
   const share=document.createElement('button');share.textContent='Share';share.onclick=()=>shareHistoryPdf(x.name);
   const remove=document.createElement('button');remove.textContent='Remove';remove.onclick=()=>{let all=JSON.parse(localStorage.getItem('pic2pdf_history')||'[]');all=all.filter(y=>y.name!==x.name||y.date!==x.date);localStorage.setItem('pic2pdf_history',JSON.stringify(all));renderHistory()};
   actions.append(open,share,remove);card.append(title,document.createElement('br'),meta,actions);return card;
 };
 const recent=$('recent');recent.innerHTML='';
 filtered.slice(0,4).forEach(x=>recent.append(makeCard(x)));
 if(!filtered.length)recent.textContent=h.length?'No matching PDFs.':'No conversions yet.';
 const list=$('historyList');list.innerHTML='';
 filtered.forEach(x=>list.append(makeCard(x)));
 if(!filtered.length)list.textContent=h.length?'No matching PDFs.':'No conversions yet.';
}

function toggleDark(){document.body.classList.toggle('dark',$('darkToggle').checked);localStorage.setItem('pic2pdf_dark',$('darkToggle').checked?'1':'0')}
if(localStorage.getItem('pic2pdf_dark')==='1'){$('darkToggle').checked=true;document.body.classList.add('dark')}
renderHistory();
$('app').classList.add('hidden');
window.addEventListener('load',()=>setTimeout(()=>{
  $('splash').classList.add('hide');
  setTimeout(()=>{$('splash').remove();enterApp()},380);
},1300));
function pdfDoneFromNative(){}


// Multi-page A4 document editor (Word-like)
let savedEditorRange=null;
let activeDocumentPage=null;
function getDocumentPages(){return Array.from(document.querySelectorAll('#documentPages .doc-page'))}
function setActiveDocumentPage(page){activeDocumentPage=page;}
function openEditor(){showTab('editor');const pages=getDocumentPages();if(!pages.length)addDocumentPage(false);setActiveDocumentPage(pages[pages.length-1]);setTimeout(()=>{if(activeDocumentPage)activeDocumentPage.focus()},100)}
function pageFromNode(node){if(!node)return null;const el=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;return el?.closest?.('.doc-page')||null}
function saveEditorSelection(){const sel=window.getSelection();if(sel&&sel.rangeCount){const pg=pageFromNode(sel.anchorNode);if(pg){activeDocumentPage=pg;savedEditorRange=sel.getRangeAt(0).cloneRange()}}}
function restoreEditorSelection(){const sel=window.getSelection();if(savedEditorRange&&activeDocumentPage){activeDocumentPage.focus();sel.removeAllRanges();sel.addRange(savedEditorRange)}else if(activeDocumentPage)activeDocumentPage.focus()}
function formatDoc(command,value=null){restoreEditorSelection();document.execCommand(command,false,value);saveEditorSelection()}
function applyFontSize(level){const px=8+Number(level);restoreEditorSelection();const sel=window.getSelection();if(!sel||!sel.rangeCount)return;const range=sel.getRangeAt(0);const span=document.createElement('span');span.style.fontSize=px+'px';if(range.collapsed){span.appendChild(document.createTextNode('\u200B'));range.insertNode(span);const next=document.createRange();next.setStart(span.firstChild,1);next.collapse(true);sel.removeAllRanges();sel.addRange(next)}else{try{range.surroundContents(span)}catch(e){span.appendChild(range.extractContents());range.insertNode(span)}sel.removeAllRanges();const next=document.createRange();next.selectNodeContents(span);next.collapse(false);sel.addRange(next)}saveEditorSelection()}
function addDocumentPage(focus=true){const pages=$('documentPages');const n=getDocumentPages().length+1;const wrap=document.createElement('section');wrap.className='document-page-wrap';const label=document.createElement('div');label.className='page-label';label.textContent=`Page ${n} · A4`;const page=document.createElement('div');page.className='document-paper doc-page';page.contentEditable='true';page.spellcheck=true;page.dataset.page=String(n);page.innerHTML='<p><br></p>';page.addEventListener('keyup',saveEditorSelection);page.addEventListener('mouseup',saveEditorSelection);page.addEventListener('touchend',()=>setTimeout(saveEditorSelection,0));page.addEventListener('input',saveEditorSelection);page.addEventListener('focus',()=>setActiveDocumentPage(page));wrap.append(label,page);pages.append(wrap);setActiveDocumentPage(page);if(focus){page.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>page.focus(),250)}return page}
function insertPageBreak(){addDocumentPage(true)}
function addEditorImage(){$('editorImageInput').click()}
$('editorImageInput').addEventListener('change',async e=>{for(const file of e.target.files){if(!file.type.startsWith('image/'))continue;const data=await fileToDataUrl(file);const img=document.createElement('img');img.src=data;img.className='doc-inserted-image';img.alt='Inserted image';restoreEditorSelection();const sel=window.getSelection();if(sel&&sel.rangeCount)sel.getRangeAt(0).insertNode(img);else (activeDocumentPage||getDocumentPages()[0]).append(img);const br=document.createElement('p');br.innerHTML='<br>';img.after(br)}e.target.value='';saveEditorSelection()});
getDocumentPages().forEach(page=>{page.addEventListener('keyup',saveEditorSelection);page.addEventListener('mouseup',saveEditorSelection);page.addEventListener('touchend',()=>setTimeout(saveEditorSelection,0));page.addEventListener('input',saveEditorSelection);page.addEventListener('focus',()=>setActiveDocumentPage(page))});
function openImageView(i){viewedImageIndex=i;const item=images[i];if(!item)return;const img=$('imageViewPreview');img.src=URL.createObjectURL(item.file);img.style.filter=item.filter==='gray'?'grayscale(1)':item.filter==='bw'?'grayscale(1) contrast(2)':'none';img.style.transform=`rotate(${item.rotation}deg)`;showTab('imageView')}
function editViewedImage(action){const item=images[viewedImageIndex];if(!item)return;if(action==='rotate')item.rotation=(item.rotation+90)%360;else item.filter=action;openImageView(viewedImageIndex);renderImages()}
async function insertViewedImageToDoc(){const item=images[viewedImageIndex];if(!item)return;const data=await fileToDataUrl(item.file);openEditor();const img=document.createElement('img');img.src=data;img.className='doc-inserted-image';activeDocumentPage.append(img,document.createElement('p'));toast('Image added to document')}
function collectDocumentBlocks(){const blocks=[];const pages=getDocumentPages();pages.forEach((root,index)=>{if(index>0)blocks.push({type:'break'});function walk(node,styleTag='p',fontPx=null){if(node.nodeType===Node.TEXT_NODE){const t=node.textContent.replace(/\s+/g,' ').trim();if(t)blocks.push({type:'text',text:t,tag:styleTag,size:fontPx});return}if(node.nodeType!==Node.ELEMENT_NODE)return;const tag=node.tagName.toLowerCase();if(tag==='img'){blocks.push({type:'image',data:node.src});return}if(tag==='br'){blocks.push({type:'breakline',tag:styleTag});return}const nextTag=['p','h1','h2','h3','li','div'].includes(tag)?tag:styleTag;const parsed=node.style?.fontSize?parseFloat(node.style.fontSize):fontPx;for(const child of node.childNodes)walk(child,nextTag,parsed);if(['p','h1','h2','h3','li','div'].includes(tag))blocks.push({type:'breakline',tag})}for(const child of root.childNodes)walk(child)});return blocks}
function exportDocumentPdf(){const blocks=collectDocumentBlocks();if(!blocks.some(b=>b.type==='text'||b.type==='image')){toast('Please write something first');return}blocks.unshift({type:'pageStart'});const name=($('editorName').value||'My Document').trim();try{NativeApp.createMixedPdf(JSON.stringify(blocks),name);toast('Creating A4 document PDF…')}catch(e){toast('PDF export is unavailable in this build')}}
function fileToDataUrl(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
