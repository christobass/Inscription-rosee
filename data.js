import {createClient} from '@supabase/supabase-js'
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_KEY
export const demo=import.meta.env.VITE_DEMO==='true' && !url && !key
const db=url && key ? createClient(url,key) : null
const local=()=>JSON.parse(localStorage.getItem('effata-demo')||'[]')
const save=rows=>localStorage.setItem('effata-demo',JSON.stringify(rows))
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
const duplicate='Cette personne est déjà inscrite. Présentez-vous à l’accueil si vous avez perdu votre billet.'
async function rpc(name,args){
 if(!db)throw Error('Connexion à Supabase non configurée.')
 const {data,error}=await db.rpc(name,args)
 if(error)throw Error(error.code==='23505'?duplicate:error.code==='42501'?'Accès réservé aux organisateurs.':'Opération impossible. Vérifiez votre connexion et réessayez.')
 return data
}
export async function register(n,p,t){
 if(!demo)return rpc('inscrire',{n,p,t})
 return navigator.locks.request('effata',()=>{
 const rows=local()
 if(rows.some(r=>norm(n)===norm(r.nom)&&norm(p)===norm(r.prenom)&&t===r.tel))throw Error(duplicate)
 const id=crypto.randomUUID()
 save([{id,nom:n,prenom:p,tel:t,inscrit:new Date().toISOString(),entree:null},...rows])
 return id
 })
}
export const list=()=>demo?local():rpc('participants')
export async function check(code){
 if(!demo)return rpc('pointer',{code})
 return navigator.locks.request('effata',()=>{
 const rows=local(), row=rows.find(r=>r.id===code)
 if(!row)return null
 const deja=!!row.entree
 row.entree ||= new Date().toISOString()
 save(rows)
 return {...row,deja}
 })
}
export const session=async()=>demo||!!(await db?.auth.getSession())?.data.session
export async function login(email,password){
 if(!db)throw Error('Supabase non configuré.')
 const {error}=await db.auth.signInWithPassword({email,password})
 if(error)throw Error('Connexion impossible. Vérifiez vos identifiants.')
}
export const logout=()=>db?.auth.signOut({scope:'local'})

export {db, rpc}
