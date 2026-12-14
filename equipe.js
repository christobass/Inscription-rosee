import {db,rpc} from './data'
const escape = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roleName = chef => chef ? 'Super administrateur' : 'Administrateur'

export async function activate(panel, submit, route){
  const token = location.hash.startsWith('#invitation=') ? location.hash.slice(12) : ''
  const automatic = new URLSearchParams(location.search).has('invitation')
  if(!token && !automatic) return false
  const failed = () => panel('<h2>Invitation indisponible</h2><p>Ce lien est invalide ou a expiré. Demandez une nouvelle invitation au responsable.</p><a class="primary" href="#equipe">Se connecter</a>')
  const incoming = location.hash.includes('access_token=')
  if(!db || (!token && !incoming)){
    history.replaceState(null,'',location.pathname)
    failed()
    return true
  }
  const result = token ? await db.auth.verifyOtp({token_hash:decodeURIComponent(token),type:'invite'}) : await db.auth.getSession()
  history.replaceState(null,'',location.pathname)
  const user = result.data.session?.user
  if(result.error || !user){ failed(); return true }
  panel(`<h2>Bienvenue dans l’équipe</h2><p>Choisissez un mot de passe pour ${escape(user.email)}.</p>
    <form><label>Mot de passe (12 caractères minimum)<input type="password" autocomplete="new-password" name="pass" minlength="12" required></label>
    <label>Confirmer le mot de passe<input type="password" autocomplete="new-password" name="again" required></label>
    <div role="alert"></div><button>Activer mon accès</button></form>`)
  submit(async ({pass,again})=>{
    if(pass!==again) throw Error('Les mots de passe ne correspondent pas.')
    const {error}=await db.auth.updateUser({password:pass})
    if(error) throw Error('Mot de passe refusé. Choisissez un autre mot de passe ou demandez un nouveau lien.')
    location.hash='equipe'
  })
  return true
}

export function manage(){
  const dialog=document.createElement('dialog')
  dialog.className='staff'
  dialog.innerHTML=`<div class="bar"><h2>Administrateurs</h2><button class="outline" id="fermer">Fermer</button></div>
    <form><label>Adresse e-mail<input type="email" name="email" required maxlength="254" placeholder="prenom@exemple.com"></label>
    <label>Rôle<select name="role"><option value="admin">Administrateur</option><option value="super">Super administrateur</option></select></label>
    <small>Les administrateurs peuvent consulter et exporter la liste et pointer les entrées. Les super administrateurs gèrent aussi les accès.</small>
    <button>Inviter un administrateur</button></form>
    <p role="status"></p><div id="partage"></div><div id="membres"></div>`
  document.body.append(dialog)
  const get=s=>dialog.querySelector(s)
  const status=get('[role=status]'), members=get('#membres'), share=get('#partage')
  let team=[], busy=false
  get('#fermer').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
  async function load(){
    team=await rpc('gestion_equipe')
    members.innerHTML=team.map((r,i)=>`<div class="member"><strong>${escape(r.email)}${r.moi?' (vous)':''}</strong>
      <div>${roleName(r.responsable)} · ${!r.actif?'Désactivé':r.attente?'Invitation en attente':'Actif'}</div>
      ${r.moi?'':`<div class="bar" data-index="${i}"><button class="outline" data-op="active">${r.actif?'Désactiver':'Réactiver'}</button>
      ${r.actif?`<button class="outline" data-op="role">Passer au rôle ${roleName(!r.responsable).toLowerCase()}</button>`:''}
      ${r.actif&&r.attente?'<button class="outline" data-op="invite">Renvoyer l’invitation</button>':''}</div>`}</div>`).join('')
  }
  async function run(action){
    if(busy)return
    busy=true
    status.textContent='Chargement…'
    share.replaceChildren()
    get('form button').disabled=true
    try{
      status.textContent=await action()||''
      await load()
    }catch(e){status.textContent=e.message}
    finally{busy=false;get('form button').disabled=false}
  }
  async function invite(email,chef){
    const {data,error}=await db.functions.invoke('inviter',{body:{email,chef}})
    if(error||!data||data.etat==='echec')throw Error('Invitation non envoyée. Vérifiez l’adresse et le service d’envoi, puis réessayez.')
    if(data.etat==='envoye')return 'Invitation envoyée à '+email+'.'
    if(!data.link)throw Error('Impossible de créer le lien.')
    const copy=document.createElement('button'), mail=document.createElement('a')
    copy.className=mail.className='outline'
    copy.textContent='Copier le lien privé'
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(data.link);copy.textContent='Lien copié'}
      catch{prompt('Copiez ce lien privé',data.link)}
    }
    mail.textContent='Ouvrir ma messagerie'
    mail.href='mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent('Invitation à l’équipe d’accueil')+'&body='+encodeURIComponent('Bonjour,\nVoici votre lien personnel pour choisir votre mot de passe et rejoindre l’équipe de Comme la rosée de l’Hermon. Ne partagez pas ce lien.\n'+data.link)
    share.append(copy,mail)
    return 'Envoi automatique indisponible. Transmettez ce lien à usage unique uniquement à '+email+' avant de fermer cette fenêtre.'
  }
  get('form').onsubmit=e=>{
    e.preventDefault()
    const email=get('[name=email]').value.trim().toLowerCase(),chef=get('select').value==='super'
    if(team.some(r=>r.email.toLowerCase()===email)){status.textContent='Ce compte figure déjà dans la liste ci-dessous.';return}
    if(!confirm('Donner à '+email+' le rôle '+roleName(chef)+' avec accès aux inscriptions et aux exports'+(chef?' ainsi qu’à la gestion des comptes':'')+' ?'))return
    run(async()=>{
      const state=await rpc('modifier_acces',{adresse:email,chef,activer:true,ajout:true})
      if(state==='ok'){get('form').reset();return 'Compte existant autorisé. Il peut utiliser son mot de passe habituel.'}
      if(state!=='absent')throw Error('Ce compte est déjà dans l’équipe.')
      const message=await invite(email,chef)
      get('form').reset()
      return message
    })
  }
  members.onclick=e=>{
    const op=e.target.dataset.op
    if(!op||busy)return
    const r=team[e.target.parentElement.dataset.index]
    if(!r||!confirm(e.target.textContent+' pour '+r.email+' ?'))return
    run(async()=>{
      if(op==='invite')return invite(r.email,r.responsable)
      const state=await rpc('modifier_acces',{adresse:r.email,chef:op==='role'?!r.responsable:r.responsable,activer:op==='active'?!r.actif:r.actif,ajout:false})
      if(state!=='ok')throw Error('Modification refusée. Actualisez la liste.')
      return 'Accès mis à jour.'
    })
  }
  run(async()=>{})
}
