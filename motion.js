'use strict';
(function(){
  const q=s=>document.querySelector(s)
  const canvas=q('.float canvas'), poster=q('.float img')
  const ball=q('.volley'), stage=q('.stage'), hero=q('#home')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const stacked=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)')
  const state={a:0,b:0,yaw:0,pitch:0,roll:0,diameter:stage.offsetWidth}
  const gs=window.gsap
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
  let draw, frame, lastDrag, motionSpeed=0
  let lift=0, twist=0, lean=0
  function redraw(){
    if(!draw||frame)return
    frame=requestAnimationFrame(()=>{
      frame=0
      // Quantized backing sizes avoid reallocating buffers at every scroll pixel.
      const ideal=state.diameter*clamp(devicePixelRatio,1.72,2.4)
      let resolution=ideal<270?288:ideal<460?480:ideal<715?736:ideal<950?960:1180
      if(motionSpeed>900)resolution=Math.min(resolution,560)
      draw(state.yaw+state.a+twist,state.pitch+state.b+lean,state.roll+lift*.32,resolution)
    })
  }
  async function loadModel(){
    try{draw=await createVolleyball(canvas)}catch(error){console.warn('V200W',error.message)}
    if(!draw){canvas.hidden=true;canvas.parentElement.style.cursor='auto';return}
    poster.hidden=true
    redraw()
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary)return
      canvas.setPointerCapture(e.pointerId)
      lastDrag={x:e.clientX,y:e.clientY,a:state.a,b:state.b}
    })
    canvas.addEventListener('pointermove',e=>{
      if(!lastDrag||!e.isPrimary)return
      const factor=3.1/Math.max(64,state.diameter)
      state.a=lastDrag.a-(e.clientX-lastDrag.x)*factor
      state.b=lastDrag.b+(e.clientY-lastDrag.y)*factor
      redraw()
    })
    canvas.addEventListener('lostpointercapture',()=>{lastDrag=null})
    canvas.addEventListener('keydown',e=>{
      const delta={ArrowLeft:[.2,0],ArrowRight:[-.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key]
      if(delta){e.preventDefault();state.a+=delta[0];state.b+=delta[1];redraw()}
      if(e.key==='Home'){e.preventDefault();state.a=state.b=0;redraw()}
    })
  }
  loadModel()
  if(!gs||!window.ScrollTrigger||!window.ScrollToPlugin)return
  gs.registerPlugin(ScrollTrigger,ScrollToPlugin)
  const mm=gs.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)',()=>{
    if(scrollY<20){
      gs.from('.pitch > *',{y:10,opacity:0,stagger:.05,duration:.44,ease:'power3.out',clearProps:'transform,opacity'})
    }
    const floating=q('.float')
    let phase=0, weight=1, active=true
    function animate(_,ms){
      if(lastDrag||document.hidden)return
      const fade=clamp(1-scrollY/(innerHeight*.64),0,1)
      if(!fade&&!active)return
      active=fade>0
      weight=fade*fade*(3-2*fade)
      phase+=Math.min(ms,50)*Math.PI/3600
      const wave=Math.sin(phase)
      lift=weight*wave
      twist=weight*(.57*wave+.15*Math.sin(2*phase))
      lean=weight*.24*Math.sin(2*phase)
      gs.set(floating,{xPercent:weight*2.7*Math.sin(phase*2),yPercent:-(stacked.matches?3:6)*lift-1.6*weight*wave*wave,scale:1+.035*lift,rotation:draw?0:lift*23})
      redraw()
    }
    gs.ticker.add(animate)
    gs.timeline({scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:.25}})
      .to('.pitch',{yPercent:-14,opacity:0,duration:.57,ease:'power1.in'},0)
      .to('.shadow,.hero-bottom',{opacity:0,duration:.28},0)
      .to({v:0},{v:1,duration:1},0)
    gs.from('.posters',{y:12,opacity:.65,scrollTrigger:{trigger:'#programs',start:'top 96%',end:'top 40%',scrub:.22}})
    gs.from('.gym-view',{opacity:.55,scrollTrigger:{trigger:'.gym-view',start:'top 98%',end:'top 58%',scrub:.22}})
    gs.from('#dates',{y:10,opacity:.65,scrollTrigger:{trigger:'#schedule',start:'top 88%',end:'top 30%',scrub:.22}})
    const cleanup=route()
    return ()=>{
      gs.ticker.remove(animate)
      lift=twist=lean=0
      floating.style.transform=''
      cleanup()
    }
  })

  function route(){
    document.body.append(ball)
    ball.classList.add('in-flight')
    const floor=document.createElement('div')
    floor.className='bounce-shadow'
    document.body.append(floor)
    let travel
    const box=e=>e.getBoundingClientRect()
    const top=e=>box(e).top+scrollY
    const stops=[hero,q('#programs'),q('#gyms'),q('#schedule')]
    function measure(){
      travel?.scrollTrigger?.kill();travel?.kill()
      const w=document.documentElement.clientWidth,h=innerHeight,m=stacked.matches
      const [,p,g,s]=stops.map(top),limit=document.documentElement.scrollHeight-h
      const home=box(stage),base=home.width
      ball.style.width=ball.style.height=ball.style.fontSize=base+'px'
      const title=box(q('#program-title')),gym=box(q('.gym-view')),end=box(q('#schedule-title'))
      const pad=box(q('.frame')).left
      const a=[home.left+base/2,home.top+scrollY+base/2,base]
      const bd=Math.min(w*(m?.205:.216),h*.24)
      const b=[pad+bd*.5,title.top+scrollY-p+title.height*.35+(m?0:bd*.17),bd]
      const cd=Math.min(gym.width*.48,gym.height*.64)
      const cy=gym.top+scrollY-g+gym.height*.67
      const c=[gym.left+gym.width*.64,cy,cd]
      const dd=Math.min(w*(m?.205:.16),h*.2)
      const d=[w-pad-dd*.48,end.top+scrollY-s+end.height*.35+(m?0:dd*.085),dd]
      const pose={x:a[0],y:a[1],d:base,yaw:0,pitch:0,roll:0}
      const path=gs.timeline({paused:true})
      let prev=0
      function put(t,[x,y,d],yaw,pitch,roll,ease='sine.inOut',vertical=ease){
        if(t<=prev)return
        const duration=t-prev
        path.to(pose,{x,d,yaw,pitch,roll,ease,duration},prev).to(pose,{y,ease:vertical,duration},prev)
        prev=t
      }
      const G=f=>p+(g-p)*f,S=f=>g+(s-g)*f
      const floorY=cy+cd*.51
      put(p*.41,[w*.55,h*.46,Math.min(w*.93,h*.88)],2.3,-.48,1.65,'power1.in','sine.out')
      put(p,b,6.12,.14,6.08,'power2.out','power1.out')
      put(G(.36),[w*.36,h*.34,bd*1.2],5,.5,4.7,'power1.in','sine.out')
      put(G(.73),[c[0]-cd*.49,floorY+g-G(.73)-cd*.43,cd*.86],2.2,1.2,1.7,'none','power2.in')
      put(G(.855),[c[0]-cd*.19,cy+g-G(.855)-cd*.45,cd*.96],.78,.6,.54,'none','power2.out')
      put(g,c,.18,.1,-.2,'sine.out','power1.in')
      put(S(.47),[w*.54,h*.28,Math.min(w*.5,h*.49)],-2.2,.7,-2.5,'power1.in','sine.out')
      put(S(.85),[d[0]-dd*.45,d[1]+s-S(.85),dd],-5.65,.18,-5.7,'power1.out','sine.inOut')
      put(s,d,-6.34,0,-6.38,'sine.out')
      put(limit,[d[0],d[1]-(limit-s),dd],-6.34,.1,-6.65,'none')
      const cursor={y:scrollY}
      function paint(){
        const y=cursor.y
        path.time(y)
        const {x,d,yaw,pitch,roll}=pose
        ball.style.transform='translate3d('+(x-base/2)+'px,'+(pose.y-base/2)+'px,0) scale('+d/base+')'
        ball.style.setProperty('--depth',Math.min(1,y/340))
        ball.classList.toggle('grabbable',y<20)
        const gap=Math.max(0,floorY+g-y-pose.y-d*.5)
        floor.style.cssText='left:'+x+'px;top:'+(floorY+g-y)+'px;width:'+d+'px;height:'+d*.14+'px;opacity:'+clamp(1-Math.abs(y-g)/((g-p)*.42),0,1)*clamp(.85-gap/d,.04,.85)
        Object.assign(state,{diameter:Math.min(d,base*1.35),yaw,pitch,roll})
        if(!draw)poster.style.transform='rotate('+roll+'rad)'
        redraw()
      }
      travel=gs.to(cursor,{y:limit,startAt:{y:0},ease:'none',onUpdate:paint,scrollTrigger:{start:0,end:'max',scrub:.16}})
      cursor.y=scrollY;paint()
    }
    measure()
    window.addEventListener('resize',measure)
    document.fonts.ready.then(measure)
    return ()=>{travel?.scrollTrigger?.kill();travel?.kill();window.removeEventListener('resize',measure);floor.remove();stage.append(ball);ball.classList.remove('in-flight');ball.removeAttribute('style')}
  }
})()

