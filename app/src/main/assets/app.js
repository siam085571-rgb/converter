let images=[],filter='original',rotations={},pdfNameNow='';
const $=id=>document.getElementById(id);
function toast(s){let t=$('toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2600)}
function enterApp(){$('app').classList.remove('hidden');showTab('home');renderHistory()}
function showTab(t){let ids=['homePage','convertPage','successPage','historyPage','filesPage','toolsPage','profilePage'];ids.forEach(x=>$(x).classList.add('hidden'));let map={home:'homePage',convert:'convertPage',success:'successPage',history:'historyPage',files:'filesPage',tools:'toolsPage',profile:'profilePage'};$(map[t]||'homePage').classList.remove('hidden');document.querySelectorAll('nav button').forEach(b=>b.classList.remove('selected'));$('nav'+t)?.classList.add('selected')}
function pickImages(){$('fileInput').click()}
$('fileInput').addEventListener('change',e=>{for(let f of e.target.files)if(f.type.startsWith('image/'))images.push({file:f,rotation:0,filter:'original'});renderImages();showTab('convert');e.target.value=''})
function renderImages(){$('count').textContent=images.length;$('thumbs').innerHTML='';if(!images.length){$('thumbs').innerHTML='<div class="empty">Select images to begin</div>';return}images.forEach((item,i)=>{let d=document.createElement('div');d.className='thumb';let im=document.createElement('img');im.src=URL.createObjectURL(item.file);im.style.transform=`rotate(${item.rotation}deg)`;let x=document.createElement('button');x.textContent='×';x.onclick=()=>{images.splice(i,1);renderImages()};let up=document.createElement('button');up.className='move';up.textContent='↑';up.onclick=()=>moveImage(i,-1);let down=document.createElement('button');down.className='move';down.style.top='32px';down.textContent='↓';down.onclick=()=>moveImage(i,1);d.append(im,x,up,down);$('thumbs').append(d)})}
function moveImage(i,dir){let j=i+dir;if(j<0||j>=images.length)return;[images[i],images[j]]=[images[j],images[i]];renderImages()}
function rotateAll(){images.forEach(x=>x.rotation=(x.rotation+90)%360);renderImages();toast('Preview rotated')}
function setFilter(f){filter=f;images.forEach(x=>x.filter=f);toast('Filter selected: '+f+' (preview filter support is basic)')}
function cropInfo(){toast('Crop editor is not included in this build yet.')}
function autoCropInfo(){toast('Auto edge detection needs an image-processing library; planned for next build.')}
function toolInfo(n){toast(n+' requires the PDF tools module, not enabled in this APK build yet.')}
function renameInfo(){toast('Use your Files app to rename the saved PDF in Downloads.')}
function shareInfo(){toast('Open Downloads in Files and use Share for '+pdfNameNow)}
async function convertPdf(){if(!images.length){toast('Please select images first');return}toast('Preparing PDF…');try{let data=[];for(const item of images){data.push(await new Promise((resolve,reject)=>{let img=new Image(),url=URL.createObjectURL(item.file);img.onload=()=>{let c=document.createElement('canvas'),ctx=c.getContext('2d');let swap=Math.abs(item.rotation)%180===90;c.width=swap?img.height:img.width;c.height=swap?img.width:img.height;ctx.translate(c.width/2,c.height/2);ctx.rotate(item.rotation*Math.PI/180);ctx.filter=cssFilter(item.filter);ctx.drawImage(img,-img.width/2,-img.height/2);URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',Number($('quality').value)/100))};img.onerror=reject;img.src=url}))}NativeApp.createPdf(JSON.stringify(data),$('pdfName').value,Number($('quality').value),$('orientation').value==='Landscape')}catch(e){toast('Could not process selected images')}}
function cssFilter(f){return ({gray:'grayscale(1)',bw:'grayscale(1) contrast(2)',document:'grayscale(1) contrast(1.7)',bright:'brightness(1.2)',contrast:'contrast(1.3)',color:'saturate(1.5)'})[f]||'none'}
function pdfDone(name,pages){pdfNameNow=name;$('successName').textContent=name;$('detailName').textContent=name;$('successPages').textContent=pages+' Pages';$('detailPages').textContent=pages+' Pages';let h=JSON.parse(localStorage.getItem('pic2pdf_history')||'[]');h.unshift({name,pages,date:new Date().toLocaleString()});localStorage.setItem('pic2pdf_history',JSON.stringify(h.slice(0,50)));renderHistory();showTab('success')}
function pdfFailed(msg){toast('PDF error: '+msg)}
function renderHistory(){let h=JSON.parse(localStorage.getItem('pic2pdf_history')||'[]');let html=h.length?h.map(x=>`<div class="card">▤　<b>${x.name}</b><br><small>${x.pages} pages • ${x.date}</small></div>`).join(''):'<div class="empty">No conversions yet.</div>';$('recent').innerHTML=h.slice(0,4).map(x=>`<div class="card">▤　<b>${x.name}</b><br><small>${x.pages} pages • ${x.date}</small></div>`).join('')||html;$('historyList').innerHTML=html}
function toggleDark(){document.body.classList.toggle('dark',$('darkToggle').checked);localStorage.setItem('pic2pdf_dark',$('darkToggle').checked?'1':'0')}
if(localStorage.getItem('pic2pdf_dark')==='1'){$('darkToggle').checked=true;document.body.classList.add('dark')}
renderHistory();
$('app').classList.add('hidden');
window.addEventListener('load',()=>setTimeout(()=>{
  $('splash').classList.add('hide');
  setTimeout(()=>{$('splash').remove();enterApp()},380);
},1300));
function pdfDoneFromNative(){}
