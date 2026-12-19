'use strict';
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const {gyms,programs,schedule}=LAVEvents
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const header=$('#header'), nav=$('#nav'), burger=$('#burger')
const modal=$('#modal'), content=$('#dialog-content')
const money=n=>n.toLocaleString('ru-RU')+'\u00a0₽'
const date=(d,opts)=>new Date(d+'T12:00:00+03:00').toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow',...opts})
const month=d=>date(d,{day:'numeric',month:'long'})
const weekDay=d=>date(d,{weekday:'short'})
let day, gymChoice='north', data, revision=0, working=false
const gymFilter=$('#gym-filter'), programFilter=$('#program-filter')
const levels=['Начальный','Начальный+','Средний','Средний+','Ветеран']
const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const calendarNote=$('.test-note')
const demoNote=calendarNote.textContent
let signingIn=false, errorTimer
function notify(message){
  $('#notice').textContent=message
  clearTimeout(errorTimer)
  errorTimer=setTimeout(()=>$('#notice').textContent='',4200)
}
const storageKey='lav-demo-v1'
let saved=[]
try{const ids=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(ids))saved=ids}catch{}
function tickets(){return [...data.upcomingToday,...data.events].filter(e=>e.mine)}
function refresh(){
  data=schedule()
  const slots=[...data.upcomingToday,...data.events]
  for(const slot of slots){
    slot.mine=saved.includes(slot.id)&&slot.filled<slot.capacity
    if(slot.mine)slot.filled++
  }
  saved=tickets().map(e=>e.id)
  if(!data.days.includes(day))day=data.days[0]
  $('#count').hidden=!saved.length
  $('#count').textContent=saved.length
  renderSchedule()
}
function persist(){
  refresh()
  try{localStorage.setItem(storageKey,JSON.stringify(saved))}
  catch{calendarNote.textContent='Демо · Записи действуют до закрытия страницы.'}
}
const note='<p>Демонстрация без оплаты. Реальное место в зале не бронируется.</p>'
function mine(){
  refresh()
  showPanel('Мои записи',note+(tickets().map(e=>record(e,'<button class="outline" data-cancel="'+e.id+'">Отменить запись</button>')).join('')||'<p>Пока нет записей.</p>')+'<button class="cta" data-close>Закрыть</button>')
}
function enter(id){
  refresh()
  const slot=data.events.find(e=>e.id===id)
  if(!slot||slot.mine||slot.filled>=slot.capacity)return mine()
  showPanel('Пробная запись',note+record(slot)+'<button class="cta" id="try-booking">Подтвердить запись</button>')
  $('#try-booking').onclick=()=>{
    refresh()
    const current=data.events.find(e=>e.id===id)
    if(!current||current.mine||current.filled>=current.capacity)return mine()
    saved.push(id)
    persist()
    showPanel('Демо-запись создана',record(slot)+note+'<button class="cta" data-close>Готово</button>',true)
  }
}
content.addEventListener('click',e=>{
  const button=e.target.closest('[data-cancel]')
  if(!button)return
  saved=saved.filter(id=>id!==button.dataset.cancel)
  persist()
  mine()
})
$('#mine').onclick=mine
addEventListener('storage',e=>{
  if(e.key!==storageKey)return
  try{const ids=JSON.parse(e.newValue);saved=Array.isArray(ids)?ids:[];refresh()}catch{}
})
document.addEventListener('DOMContentLoaded',refresh)

function renderSchedule(){
  if(!data)return
  const focus=document.activeElement?.dataset
  const list=data.events.filter(e=>e.day===day&&(!gymFilter.value||e.gym===gymFilter.value)&&(!programFilter.value||e.program===programFilter.value))
  $('#dates').innerHTML=data.days.map(d=>`<button class="day" data-day="${d}" aria-label="${weekDay(d)}, ${month(d)}" aria-pressed="${day===d}"><small>${weekDay(d)}</small><b>${+d.slice(8)}<span class="month"> ${date(d,{month:'short'}).replace('.','')}</span></b></button>`).join('')
  $('#events').innerHTML=`<div class="date-title">${month(day)}</div>`+list.map(e=>{
    const full=e.filled>=e.capacity
    const cap=`<span>Записано</span><b>${e.filled} из ${e.capacity}</b>`
    const places=Array.from({length:e.capacity},(_,i)=>i<e.filled?'<i class="taken"></i>':'<i></i>').join('')
    return `<article class="event ${full?'full':''}">
      <div class="event-time"><strong>${e.time}</strong><small>${e.minutes} мин</small></div>
      <div class="event-name"><strong>${e.title}</strong><small>Зал «${gyms[e.gym].title}» · м. ${gyms[e.gym].metro}</small></div>
      <div class="occupancy">${cap}<div class="track" aria-hidden="true">${places}</div></div>
      <strong class="price">${money(e.price)}</strong>
      <button class="action ${e.mine?'held':''}" data-event="${e.id}" aria-label="${e.mine?'Мои записи':full?'Мест нет':'Записаться'} · ${e.title}, ${e.time}, зал ${gyms[e.gym].title}" ${full&&!e.mine?'disabled':''}>${e.mine?icon('check')+'Вы записаны':full?'Мест нет':'Записаться'}</button>
    </article>`
  }).join('')
  if(focus?.day)$('#dates [data-day="'+focus.day+'"]')?.focus({preventScroll:true})
  if(focus?.event)$('#events [data-event="'+focus.event+'"]')?.focus({preventScroll:true})
  if(window.ScrollTrigger)ScrollTrigger.refresh()
}
function chooseGym(gym,animate=true){
  gymChoice=gym
  $$('.gym-choice').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.gym===gym)))
  const opacity=gym==='east'?1:0
  if(animate&&window.gsap&&!reduced.matches)gsap.to('.east',{opacity,duration:.5,overwrite:true})
  else $('.east').style.opacity=opacity
}
$('#gym-list').innerHTML=Object.entries(gyms).map(([id,g])=>`
  <button class="gym-choice" data-gym="${id}">
    <span><strong>Зал «${g.title}»</strong><small>${icon('pin')}м. ${g.metro} · ${g.address}</small></span>
    <span class="go">${icon('check')}</span>
  </button>`).join('')
for(const [id,g] of Object.entries(gyms))gymFilter.add(new Option('Зал «'+g.title+'»',id))
for(const [id,p] of Object.entries(programs))programFilter.add(new Option(p.title,id))
chooseGym('north',false)
$('#gym-list').onclick=e=>{
  const button=e.target.closest('button')
  if(button)chooseGym(button.dataset.gym)
}
gymFilter.onchange=()=>{
  if(gymFilter.value)chooseGym(gymFilter.value)
  renderSchedule()
}
programFilter.onchange=renderSchedule
$('#dates').onclick=e=>{
  const button=e.target.closest('button')
  if(button){day=button.dataset.day;renderSchedule()}
}
$('#events').onclick=e=>{
  const button=e.target.closest('[data-event]')
  if(button)enter(button.dataset.event)
}
function showPanel(title,body,success=false){
  content.innerHTML=(success?'<div class="go">'+icon('check')+'</div>':'')+`<h2 id="dialog-title" tabindex="-1">${escapeText(title)}</h2>`+body
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  $('#dialog-title').focus({preventScroll:true})
  if(window.gsap&&!reduced.matches)gsap.fromTo(content,{opacity:0,y:8},{opacity:1,y:0,duration:.22,overwrite:true})
}
modal.addEventListener('cancel',e=>{if(working)e.preventDefault()})
modal.onclick=event=>{
  if(working)return
  const b=event.target.closest('button')
  if(!b){
    const rect=modal.getBoundingClientRect()
    if(event.target===modal&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom))modal.close()
    return
  }
  if(b.hasAttribute('data-close'))modal.close()
}
function record(e,control=''){
  const gym=gyms[e.gym]
  return `<div class="record">
    <div class="record-head"><strong>${escapeText(e.title)}</strong><b>${money(e.price)}</b></div>
    <p>${month(e.day)}, ${weekDay(e.day)} · ${e.time} · ${e.minutes} мин</p>
    <small>Зал «${gym.title}» · м. ${gym.metro}<br>${gym.address}</small>
    ${control}</div>`
}

function menu(open){
  header.classList.toggle('open',open)
  burger.setAttribute('aria-expanded',String(open))
  burger.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')
}
burger.onclick=()=>menu(!header.classList.contains('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){menu(false);burger.focus()}})
function navigate(hash){
  const target=document.getElementById(hash.substring(1))
  if(!target)return
  if(location.hash!==hash)history.pushState(null,'',hash)
  if(!window.gsap||reduced.matches)target.scrollIntoView()
  else gsap.to(window,{duration:Math.min(1.45,.65+Math.abs(target.getBoundingClientRect().top)/innerHeight*.25),scrollTo:{y:target,autoKill:true},overwrite:'auto',ease:'power3.inOut'})
}
document.addEventListener('click',e=>{
  if(!e.target.closest('#burger'))menu(false)
  const a=e.target.closest('a[href^="#"]')
  if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return
  e.preventDefault()
  if(a.dataset.program){
    programFilter.value=a.dataset.program
    gymFilter.value=''
  }else if(a.id==='gym-schedule'){
    programFilter.value=''
    gymFilter.value=gymChoice
  }else if(a.classList.contains('cta')){
    gymFilter.value=''
    programFilter.value=''
  }
  if(a.hash==='#schedule')renderSchedule()
  navigate(a.hash)
})
const chapters=$$('main section')
let activeId=''
function markSection(){
  header.classList.toggle('solid',scrollY>45)
  const current=chapters.filter(s=>s.getBoundingClientRect().top<=innerHeight*.39).pop()||chapters[0]
  if(current.id===activeId)return
  activeId=current.id
  $$('#nav a').forEach(a=>a.hash==='#'+activeId?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
}
markSection()
addEventListener('scroll',markSection,{passive:true})
addEventListener('resize',markSection)

