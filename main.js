import {activate,manage} from './equipe'
import {rpc} from './data'
import {billet} from './billet'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/eb-garamond/latin-600.css'
import './style.css'
import {createElement,LockKeyhole,CalendarDays,MapPin,QrCode,Download,ScanLine,Users,ShieldCheck,LogOut,ArrowLeft,RefreshCw,Phone,UserRound} from 'lucide'
import poster from './hermon.jpg'
import QR from 'qrcode'
import event from './event'
import {demo,register,list,check,session,login,logout} from './data'
const $=s=>document.querySelector(s), main=$('main')
const icon=i=>createElement(i).outerHTML
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const stamp=s=>s?new Date(s).toLocaleString('fr-FR',{timeZone:'Africa/Ouagadougou',dateStyle:'short',timeStyle:'short'}):'—'
document.title=event.title+' · Inscription'
const art=`<aside><img src="${poster}" alt="Affiche de l’événement"><div class="details">
<div class="group">${esc(event.organizer)}</div>
<h1>${esc(event.title)}</h1>
<div>${icon(CalendarDays)} ${esc(event.when)}</div>
${event.where?'<div>'+icon(MapPin)+esc(event.where)+'</div>':''}
</div></aside>`
const error='<div role="alert"></div>'
const report=e=>{if($('[role=alert]'))$('[role=alert]').textContent=e.message}
let timer
let stop=()=>{},version=0
$('footer').textContent=demo?'Mode démo · Données sur ce navigateur uniquement · Utilisez des informations fictives.':event.title
function panel(html){main.className='';main.innerHTML=art+'<section>'+html+'</section>'}
function submit(fn){
 const form=$('form')
 form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button'), v=version
 button.disabled=true
 $('[role=alert]').textContent=''
 try{await fn(Object.fromEntries(new FormData(form)),v)}catch(e){if(v===version)report(e)}
 finally{button.disabled=false}
 }
}
function signup(){
 panel(`<h2>Votre inscription</h2><p>Remplissez ce formulaire pour obtenir votre QR code d’entrée.</p>
 <form><label>Nom<div class="field">${icon(UserRound)}<input autocomplete="family-name" name="nom" placeholder="Votre nom" required maxlength="80"></div></label>
 <label>Prénom(s)<div class="field">${icon(UserRound)}<input autocomplete="given-name" name="prenom" placeholder="Votre prénom" required maxlength="80"></div></label>
 <label>Numéro WhatsApp<div class="field">${icon(Phone)}<input type="tel" name="tel" autocomplete="tel" value="${event.prefix} " required maxlength="25"></div></label>
 ${error}<button>${icon(QrCode)} Obtenir mon QR code</button></form>
 <small>${icon(ShieldCheck)} Vos informations sont réservées à l’organisation de cet événement.</small>`)
 submit(async({nom,prenom,tel},v)=>{
 const n=nom.trim(),p=prenom.trim()
 let t=tel.replace(/[\s().-]/g,'').replace(/^00/,'+')
 if(/^\d{8}$/.test(t))t=event.prefix+t
 if(!n||!p)throw Error('Indiquez votre nom et votre prénom.')
 if(!/^\+[1-9]\d{7,14}$/.test(t)|| (t.startsWith('+226')&&t.length!==12))throw Error('Vérifiez le numéro et son indicatif, par exemple +226 70 00 00 00.')
 const id=await register(n,p,t)
 const qr=await QR.toDataURL(id,{width:600,margin:4,errorCorrectionLevel:'M'})
 if(v!==version)return
 const ticket=await billet(qr,n,p).catch(()=>null)
 if(v!==version)return
 panel(`<article><h2>Inscription confirmée</h2><p>${esc(p+' '+n)}, présentez ce QR code à l’entrée.</p><img src="${qr}" alt="Votre QR code d’entrée"><a class="primary" href="${ticket||qr}" download="Hermon-2027-${id.slice(0,8)}.png">${icon(Download)} ${ticket?'Télécharger mon billet':'Télécharger le QR seul'}</a><small>${ticket?'Le billet PNG comprend votre nom, votre prénom, le flyer et le QR code.':'Flyer indisponible. Le QR seul reste valable à l’entrée.'}</small><button class="plain">Inscrire une autre personne</button></article>`)
 $('article button').onclick=signup
 })
}
function connect(){
 panel(`<h2>Espace organisateur</h2><p>Connectez-vous pour gérer les entrées.</p><form><label>Adresse e-mail<input name="email" type="email" autocomplete="username" required></label><label>Mot de passe<input type="password" name="password" autocomplete="current-password" required></label>${error}<button>Se connecter</button></form>`)
 submit(async({email,password},v)=>{await login(email,password);if(v===version)route()})
}
async function route(){
 clearInterval(timer)
 document.querySelector('dialog.staff')?.close()
 stop()
 const v=++version, admin=location.hash==='#equipe'
 $('#link').href=admin?'#':'#equipe'
 $('#link').innerHTML=admin?icon(ArrowLeft)+' Inscription':icon(LockKeyhole)+' Espace organisateur'
 if(!admin)return signup()
 main.innerHTML=''
 if(!await session())return v===version&&connect()
 if(v!==version)return
 main.className='admin'
 main.innerHTML=`<section><div class="bar"><h2>Accueil des participants</h2>${demo?'':'<button class="outline" id="exit">'+icon(LogOut)+' Déconnexion</button>'}</div>
 <div class="bar" id="tools"><button id="scan">${icon(ScanLine)} Scanner un QR code</button><a class="outline" href="#">Nouvelle inscription</a></div>
 ${error}<div id="result" role="status"></div><div id="camera" hidden><video muted playsinline></video><button class="plain">Fermer la caméra</button></div>
 <hr><div class="bar"><h3>${icon(Users)} Participants</h3><button class="outline" id="reload">${icon(RefreshCw)} Actualiser</button></div>
 <div class="bar"><input type="search" placeholder="Nom, prénom ou numéro" aria-label="Recherche"><select aria-label="Statut"><option>Tous</option><option>Présents</option><option>Non pointés</option></select><button class="outline" id="csv">${icon(Download)} Exporter en CSV</button></div>
 <small>Actualisation automatique toutes les 15 secondes</small><p id="count">Chargement…</p><details id="history"><summary>Historique des pointages</summary><div class="scroll"><table><thead><tr><th>Entrée (GMT)</th><th>Participant</th><th>Pointé par</th></tr></thead><tbody id="events"></tbody></table></div></details><div class="scroll"><table><thead><tr><th>Nom et prénom</th><th>WhatsApp</th><th>Inscription</th><th>Entrée</th></tr></thead><tbody id="people"></tbody></table></div></section>`
 if($('#exit'))$('#exit').onclick=async()=>{stop();await logout();route()}
 let rows=[],filtered=[],request=0
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').toLowerCase()
 function render(){
 const events=rows.filter(r=>r.entree).sort((a,b)=>Date.parse(b.entree)-Date.parse(a.entree))
 $('#events').innerHTML=events.map(r=>`<tr><td>${stamp(r.entree)}</td><td>${esc(r.nom+' '+r.prenom)}</td><td>${esc(r.par||'Non renseigné')}</td></tr>`).join('')||'<tr><td colspan="3">Aucun pointage</td></tr>'
 const q=clean($('input').value),status=$('select').selectedIndex
 filtered=rows.filter(r=>(!status||status===(r.entree?1:2))&&[r.nom+r.prenom,r.prenom+r.nom,r.tel].some(x=>clean(x).includes(q)))
 $('#count').textContent=filtered.length+' résultat(s) · '+rows.filter(r=>r.entree).length+' entrée(s) sur '+rows.length+' inscrit(s)'
 $('#people').innerHTML=filtered.map((r,i)=>`<tr><td>${esc(r.nom+' '+r.prenom)}</td><td>${esc(r.tel)}</td><td>${stamp(r.inscrit)}</td><td>${r.entree?stamp(r.entree):'<button class="outline" data-index="'+i+'">Pointer</button>'}</td></tr>`).join('')
 }
 let issue=false
 async function refresh(){
 const j=++request
 try{
 const access=demo?'admin':await rpc('mon_acces')
 if(v!==version||j!==request)return
 if(access==='refuse')throw Error('Ce compte n’est pas autorisé. Contactez le super administrateur ou déconnectez-vous pour changer de compte.')
 if(access==='super'&&!$('#team')){
   $('#tools').insertAdjacentHTML('beforeend','<button id="team" class="outline">Administrateurs</button>')
   $('#team').onclick=()=>{stop();manage()}
 }else if(access!=='super'){
   $('#team')?.remove()
   $('dialog.staff')?.close()
 }
 const data=await list()
 if(v!==version||j!==request)return
 if(issue)$('[role=alert]').textContent=''
 issue=false
 rows=data
 render()
 for(const el of [$('#csv'),$('input'),$('select')])el.disabled=false
 if(cam.hidden)$('#scan').disabled=false
 }catch(e){
 if(v!==version||j!==request)return
 issue=true
 stop()
 $('#team')?.remove()
 $('dialog.staff')?.close()
 rows=[]
 render()
 $('#result').textContent=''
 $('#count').textContent='Liste indisponible'
 for(const el of [$('#csv'),$('input'),$('select'),$('#scan')])el.disabled=true
 report(e)
 }
 }
 $('input').oninput=$('select').onchange=render
 $('#reload').onclick=()=>{$('[role=alert]').textContent='';refresh()}
 $('#csv').onclick=()=>{
 const excel=x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"'
 const csv=[['Nom','Prénom','WhatsApp','Inscription (GMT)','Entrée (GMT)','Statut','Pointé par'],...filtered.map(r=>[r.nom,r.prenom,r.tel,stamp(r.inscrit),stamp(r.entree),r.entree?'Présent':'Non pointé',r.par||''])].map(row=>row.map(excel).join(';')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));a.download='hermon-2027.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 async function point(id){
 stop()
 const box=$('#result')
 box.className='';box.textContent='Vérification…'
 try{
 const r=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)?await check(id):null
 if(v!==version)return
 box.className=r&&!r.deja?'ok':'warn'
 box.textContent=r?(r.deja?'Déjà pointé · ':'Entrée validée · ')+r.prenom+' '+r.nom+' · '+stamp(r.entree):'QR code inconnu. Vérifiez la liste ou inscrivez la personne avant son entrée.'
 await refresh()
 }catch(e){box.textContent='';if(v===version)report(e)}
 }
 $('#people').onclick=e=>{
 const r=filtered[e.target.closest('button')?.dataset.index]
 if(r&&confirm('Valider l’entrée de '+r.prenom+' '+r.nom+' ?'))point(r.id)
 }
 const video=$('video'),cam=$('#camera'),scan=$('#scan')
 let active=0
 stop=()=>{active++;video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null;cam.hidden=true;scan.disabled=false}
 cam.querySelector('button').onclick=stop
 scan.onclick=async()=>{
 const a=++active
 scan.disabled=true;cam.hidden=false;$('#result').textContent='';$('[role=alert]').textContent=''
 try{
 const {default:decode}=await import('jsqr')
 if(a!==active)return
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}})
 if(a!==active)return stream.getTracks().forEach(t=>t.stop())
 video.srcObject=stream;await video.play()
 const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
 let frame=0
 while(a===active){
 c.width=Math.min(800,video.videoWidth)*[1,0.75,0.9][frame++%3];c.height=c.width*video.videoHeight/video.videoWidth
 ctx.drawImage(video,0,0,c.width,c.height)
 const code=decode(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)
 if(code)return point(code.data)
 await new Promise(r=>setTimeout(r,130))
 }
 }catch{if(a===active){stop();report(Error('Caméra indisponible. Autorisez son accès en HTTPS ou recherchez la personne dans la liste.'))}}
 }
 await refresh()
 if(v===version)timer=setInterval(()=>{if(!document.hidden)refresh()},15000)
}
async function start(){
 try{if(!await activate(panel,submit))await route()}
 catch{panel('<h2>Lien indisponible</h2><a href="#equipe">Se connecter</a>')}
 window.onhashchange=route
}
start()
