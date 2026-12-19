'use strict';
// GLB built in Blender. Base64 keeps the same scene available from a local file.
async function createVolleyball(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'})
  if(!gl || !window.THREE || !window.LAV_GLB)return null
  const renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.setClearColor(0,0)
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(18,1,.05,2)
  camera.position.z=.692
  const pivot=new THREE.Group()
  scene.add(pivot)
  const bytes=Uint8Array.from(atob(window.LAV_GLB),c=>c.charCodeAt(0))
  const {scene:model}=await new THREE.GLTFLoader().parseAsync(bytes.buffer,'')
  window.LAV_GLB=null
  model.traverse(o=>{
    if(!o.isMesh)return
    o.material.side=THREE.FrontSide
    if(o.material.normalMap){
      o.material.normalMap.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
      o.material.normalScale.set(1.16,1.16)
      o.material.roughness=.49
    }
    if(o.material.map)o.material.map.anisotropy=4
  })
  pivot.add(model)
  scene.add(new THREE.HemisphereLight(0xe4efff,0x554364,.73))
  function light(color,power,x,y,z){
    const l=new THREE.DirectionalLight(color,power)
    l.position.set(x,y,z)
    scene.add(l)
  }
  light(0xfffcf4,3.05,-.36,.79,.86)
  light(0xc3e1ff,5.2,.82,.69,-.55)
  light(0xc5deff,3.3,-.81,.32,-.68)
  light(0xfff9f1,.48,.53,-.12,1)
  light(0x82adff,1.62,.75,-.53,-.68)
  light(0xffbe6a,.13,-.5,-1,-.15)
  model.rotation.set(.025,-.104,-.055,'ZXY')
  let previous='',size=0
  function draw(yaw=0,pitch=0,roll=0,side=canvas.width){
    const state=[yaw,pitch,roll,side].join(',')
    if(state===previous)return
    previous=state
    if(size!==side){size=side;renderer.setSize(side,side,false)}
    pivot.rotation.set(pitch,-yaw,roll,'ZXY')
    renderer.render(scene,camera)
  }
  draw()
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    canvas.hidden=true;canvas.previousElementSibling.hidden=false
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    previous=''
    renderer.render(scene,camera)
    canvas.hidden=false;canvas.previousElementSibling.hidden=true
  })
  return draw
}
