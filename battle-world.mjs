import * as T from 'three'
import { chamferedFacade, facadeTint } from './cartoon-style.mjs'
import { laneWidth, roadsideCenter, worldLaneCount, worldLaneCenter } from './battle-view.mjs'
import { weatherProfiles, weatherCapacity, weatherBudget, sampleWeather } from './weather-visuals.mjs'
import { streetLayout, streetShift } from './dopamine-street.mjs'
import {worldArt} from './theme-lab/spec.mjs'

const palettes = [
  // Cyan city / violet neon / coral lava / jade alien: keep road darker and less chromatic than props.
  ['#a1d8e8', '#82c9f4', '#fff1d3', '#4b6574', '#6b969b', '#4c819f', '#ffd292'],
  ['#b1a4df', '#9187e8', '#ffe0fa', '#4b486b', '#6b6291', '#6b59a4', '#df9fff'],
  ['#edb6a1', '#eb9583', '#ffe5b8', '#64505a', '#aa7966', '#c17d63', '#ffb75b'],
  ['#abe0cb', '#80cdd5', '#fff4c7', '#3f6569', '#76aa90', '#4e9d85', '#dcf9a5'],
]
const repeat = 126
// PLAYER FEEDBACK I: visual road extends beyond the unchanged 1.65 spawn envelope.
 // End inside the existing fog/sky/ground volume; no change to battle coordinates or camera.
const roadNear = 50, roadFar = -4.5 * 48
const roadLength = roadNear-roadFar, roadCenter = (roadNear+roadFar)/2
const asphaltDensity = 28/200
const asphaltRepeat = roadLength*asphaltDensity
export function roadSpan(){return {near:roadCenter+roadLength/2,far:roadCenter-roadLength/2,width:laneWidth*(worldLaneCount()+.19)}}
const tile = new T.Object3D()
const noise = n => { const v = Math.sin(n * 127.1 + 13.7) * 43758.5453; return v - Math.floor(v) }
const dusk = ['#7494b3', '#63538d', '#ac7371', '#60978c'].map(color => new T.Color(color))
const horizons = palettes.map(palette => new T.Color(palette[0]))
const skies = palettes.map(palette => new T.Color(palette[1]))

export function roadTextureOffset(distance) {
  return distance * asphaltDensity
}

export function buildRoadMarkings() {
  const laneDashes = []
  for (let z = 42, i=0; z >= roadFar+.6; z-=3,i++) {
    for (const boundary of [-1,0,1]) {
      const wear = .80 + noise(i % (repeat / 3) + boundary) * .16
      laneDashes.push([boundary * laneWidth, .012, z, .055, .012, 1.15, 0, new T.Color().setScalar(wear)])
    }
  }
  return laneDashes
}

export function battleAtmosphere(index, time, output = { fog: new T.Color(), sky: new T.Color() }) {
  const profile = palettes[index] ? index : 0
  const twilight = (1 - Math.cos(time / 64 * Math.PI * 2)) * .5
  output.profile = profile
  output.twilight = twilight
  output.fog.copy(horizons[profile]).lerp(dusk[profile], twilight * .52)
  output.sky.copy(skies[profile]).lerp(dusk[profile], twilight * .55).multiplyScalar(.72 - twilight * .12)
  return output
}

// Original roadside geometry: two shared batches per world, no new assets.
const worldAccentColors=['#ffd28a','#d7a1ff','#ffb04f','#b1f67c']
export function worldAccentLayout(index){
 const solid=[],glow=[];
 // Alternate distant and near groups; first half is a distributed low-quality subset.
 for(const i of [0,2,4,6,8,10,1,3,5,7,9,11])for(const side of [-1,1])for(const block of [0,1]){
  const x=side*(5.6+worldLaneCenter()*laneWidth+(i%3)*.7),z=10-i*10.5-block*126,shade=worldAccentColors[index]??worldAccentColors[0];
  if(index===0){ // abandoned car silhouette + broken roadside barrier
   solid.push([x,.35,z,1.6,.7,2.3,side*.22,'#526c77'],[x,.86,z-.16,1.18,.37,1.15,side*.22,'#79909b']);
   glow.push([x,.46,z+1.12,.92,.12,.08,side*.22,'#e3bf85']);
  }else if(index===1){ // holographic billboards on narrow pylons
   solid.push([x,1.4,z,.18,2.8,.24,0,'#455477'],[x,2.7,z,1.55,.94,.18,side*.18,'#635480']);
   glow.push([x,2.7,z+.11,1.35,.72,.035,side*.18,shade]);
  }else if(index===2){ // broken basalt and emissive ground cracks
   solid.push([x,.56,z,1.1,1.12,1.7,side*.40,'#765550'],[x+side*.65,.27,z-.65,.72,.54,1.02,-side*.4,'#61464c']);
   glow.push([x-side*.6,.045,z, .19,.05,2.8,side*.46,shade]);
  }else{ // faceted crystal cluster and luminous core
   solid.push([x,.84,z,.72,1.68,.7,side*.63,'#498778'],[x+side*.58,.45,z-.35,.49,.9,.5,-side*.4,'#78ac9a']);
   glow.push([x,.84,z,.22,1.55,.23,side*.63,shade]);
  }
 }
 return {solid,glow};
}
export function worldAccentLight(index,time,boss=0){
 const t=Number.isFinite(time)?time:0,pulse=.5+.5*Math.sin(t*[1.25,2.1,1.65,.78][index]);
 return .72+pulse*.22+Math.max(0,Math.min(1,boss))*.12;
}

function asphalt() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const pixels = ctx.createImageData(512, 512)
  for (let i = 0; i < 512 * 512; i++) {
    const x = i % 512
    const y = i >> 9
    const shade = 186 + 9 * noise(i) + 3 * Math.sin(x * Math.PI / 32) * Math.sin(y * Math.PI / 32)
      + 5 * Math.cos(x * Math.PI / 128) + 4 * Math.sin(y * Math.PI / 256) * Math.cos(x * Math.PI / 256)
      - 10 * Math.exp(-Math.pow((x % (512/3) - 512/6) / 21,2))
    pixels.data.set([shade, shade, shade, 255], i * 4)
  }
  ctx.putImageData(pixels, 0, 0)
  // Texture-only road wear: no new meshes, draw calls or downloaded assets.
  for (let i = 0; i < 14; i++) {
    const x=20+noise(i*31+5)*460, y=18+noise(i*37+3)*460
    const w=12+noise(i*13+8)*34, h=6+noise(i*19+6)*20
    ctx.fillStyle=i%3===0?'rgba(67,72,74,.12)':'rgba(210,207,194,.07)'
    ctx.beginPath();ctx.ellipse(x,y,w,h,noise(i+8)*Math.PI,0,Math.PI*2);ctx.fill()
  }
  for(const x of [9,503]) {ctx.fillStyle='rgba(205,194,166,.10)';ctx.fillRect(x-5,0,10,512)}
  ctx.lineWidth = 1
  for (let i = 0; i < 5; i++) {
    const x = 38 + noise(i * 21) * 410
    const y = 40 + noise(i * 88) * 410
    ctx.strokeStyle = 'rgba(85,88,90,.46)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let j = 1; j <= 5; j++) ctx.lineTo(x + j * 5, y + j * 7 + noise(i * 11 + j) * 9)
    ctx.stroke()
    if(i%2===0){ctx.beginPath();ctx.moveTo(x+10,y+14);ctx.lineTo(x+2,y+22);ctx.lineTo(x-5,y+31);ctx.stroke()}
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapT = T.RepeatWrapping
  texture.repeat.set(1, asphaltRepeat)
  texture.anisotropy = 4
  return texture
}

export function createBattleWorld(scene, assets, roadDistance) {
  const geometry = new T.BoxGeometry()
  const facadeGeometry = new T.BufferGeometry()
  facadeGeometry.setAttribute('position',new T.BufferAttribute(chamferedFacade(),3))
  facadeGeometry.computeVertexNormals()
  const map = asphalt()
  const concrete = new T.MeshStandardMaterial({ roughness: 0.93 })
  const structures = new T.MeshStandardMaterial({ roughness: 0.85 })
  const roadMaterial = new T.MeshStandardMaterial({ map, roughness: 0.83 })
  const lines = new T.MeshStandardMaterial({ color: '#a3aaa9', roughness: 0.92 })
  const signal = new T.MeshBasicMaterial({ color: '#edba79' })
  const sun = new T.DirectionalLight('#ffe1b5', 2.05)
  sun.position.set(-15, 28, -18)
  sun.target.position.set(0, 0, -15)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 15, bottom: -14, near: 1, far: 65 })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.06
  const fill = new T.HemisphereLight('#b5cddb', '#38404b', 2.0)
  scene.fog = new T.FogExp2('#809298', 0.016)
  scene.background = new T.Color('#809298')
  scene.add(sun, sun.target, fill)

  const sky = new T.Mesh(new T.SphereGeometry(230, 24, 12), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {
      horizon: { value: new T.Color() }, zenith: { value: new T.Color() }, light: { value: new T.Color() },
      profile: { value: 0 }, twilight: { value: 0 }, time: { value: 0 },
    },
    vertexShader: `varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 horizon,zenith,light;
      uniform float profile,twilight,time;
      float hash(float n){return fract(sin(n*127.1+17.)*43758.5453);}
      void main(){
        vec3 d=normalize(direction);
        float h=smoothstep(-0.08,0.52,d.y);
        float azimuth=atan(d.x,-d.z);
        vec3 lamp=normalize(vec3(profile==3.? .48:-.43, .28-twilight*.13,-1.));
        float directionToLight=max(0.,dot(d,lamp));
        float glow=pow(directionToLight,24.);
        float disc=smoothstep(profile==3.? .987:.998,profile==3.? .990:.999,directionToLight);
        float cloud=sin(d.y*23.+azimuth*3.+sin(azimuth*5.)+time*.018);
        float cloudMask=smoothstep(.48,.93,cloud)*smoothstep(.06,.18,d.y)*(1.-smoothstep(.38,.62,d.y));
        vec3 skyColor=mix(horizon,zenith,h)+light*(glow*.12+disc*.50+cloudMask*.065);
        float skyline=0.;
        if(profile<.5){
          skyline=.016+.10*hash(floor(azimuth*37.))*smoothstep(.06,.30,abs(azimuth));
        }else if(profile<1.5){
          float column=hash(floor(azimuth*31.));
          skyline=.031+.21*column*column*smoothstep(.08,.35,abs(azimuth));
          float edge=step(.87,fract(azimuth*31.))*step(.75,column);
          skyColor+=vec3(.25,.05,.29)*edge*smoothstep(skyline-.045,skyline,d.y)*(1.-smoothstep(skyline,skyline+.12,d.y));
        }else if(profile<2.5){
          skyline=.013+abs(sin(azimuth*8.4))*abs(sin(azimuth*2.2+.4))*.26;
          skyColor+=vec3(.26,.07,.024)*exp(-abs(d.y-skyline-.025)*20.)*.55;
        }else{
          skyline=.025+pow(abs(sin(azimuth*5.8)),4.)*.21;
          float ring=exp(-abs((d.y-lamp.y)+(d.x-lamp.x)*.32)*115.)*(1.-smoothstep(.125,.36,abs(d.x-lamp.x)));
          skyColor+=light*ring*.22;
        }
        float terrain=(1.-smoothstep(skyline-.009,skyline+.009,d.y))*smoothstep(-.13,.008,d.y);
        float distantRidge=skyline*.58+.045+.035*sin(azimuth*4.+profile);
        float distantTerrain=(1.-smoothstep(distantRidge-.009,distantRidge+.009,d.y))*smoothstep(-.13,.008,d.y);
        skyColor=mix(skyColor,horizon*(.84-twilight*.09),distantTerrain*.64);
        gl_FragColor=vec4(mix(skyColor,horizon*(.66-twilight*.10),terrain*.78),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  sky.frustumCulled = false
  scene.add(sky)

  const ground = new T.Mesh(new T.BoxGeometry(440, 0.8, 340), concrete)
  ground.position.set(0, -0.51, -100)
  ground.receiveShadow = true
  const road = new T.Mesh(new T.PlaneGeometry(roadSpan().width, roadLength), roadMaterial)
  road.rotation.x = -Math.PI / 2
  road.position.set(0, 0, roadCenter)
  road.receiveShadow = true
  scene.add(ground, road)
  // Two fixed buffers, one visible draw batch at most. Depth testing preserves foreground objects.
  const weatherPositions=new Float32Array(weatherCapacity*3), weatherSegments=new Float32Array(weatherCapacity*6)
  const pointGeometry=new T.BufferGeometry(), rainGeometry=new T.BufferGeometry()
  const pointAttr=new T.BufferAttribute(weatherPositions,3).setUsage(T.DynamicDrawUsage)
  const rainAttr=new T.BufferAttribute(weatherSegments,3).setUsage(T.DynamicDrawUsage)
  pointGeometry.setAttribute('position',pointAttr);rainGeometry.setAttribute('position',rainAttr)
  const dust=new T.Points(pointGeometry,new T.PointsMaterial({size:.075,transparent:true,opacity:.35,depthWrite:false,fog:true}))
  const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({transparent:true,opacity:.28,depthWrite:false,fog:true}))
  dust.name='ambient-weather-points';rain.name='ambient-weather-rain'
  dust.frustumCulled=rain.frustumCulled=false;dust.visible=rain.visible=false
  scene.add(dust,rain)
  function updateWeather(index,time,distance,quality,active,locked) {
    const p=weatherProfiles[index]??weatherProfiles[0],count=weatherBudget(quality,active,locked)
    const isRain=p.mode==='rain';rain.visible=Boolean(count&&isRain);dust.visible=Boolean(count&&!isRain)
    if(!count)return 0
    const obj=isRain?rain:dust,attr=isRain?rainAttr:pointAttr,n=count*(isRain?2:1)
    sampleWeather(index,time,distance,count,weatherPositions,weatherSegments)
    obj.material.color.set(p.color);obj.material.opacity=p.opacity*(active?1:.65)
    if(!isRain)obj.material.size=p.mode==='embers'?.068:.10
    obj.geometry.setDrawRange(0,n);attr.clearUpdateRanges();attr.addUpdateRange(0,n*3);attr.needsUpdate=true
    return count
  }
  const outskirts = new T.Group(), traffic = new T.Group(), posts = new T.Group()
  scene.add(outskirts, traffic, posts)

  function batch(parent, material, transforms, shadows = false, shape = geometry) {
    const mesh = new T.InstancedMesh(shape, material, transforms.length)
    transforms.forEach(([x, y, z, w, h, d, yaw = 0, tileColor], i) => {
      tile.position.set(x, y, z)
      tile.rotation.set(0, yaw, 0)
      tile.scale.set(w, h, d)
      tile.updateMatrix()
      mesh.setMatrixAt(i, tile.matrix)
      if (tileColor) mesh.setColorAt(i, new T.Color(tileColor))
    })
    mesh.receiveShadow = shadows
    mesh.castShadow = shadows
    parent.add(mesh)
    return mesh
  }

  const skyline = [], windows = [], shoulders = [], fixedPaint = []
  const postBodies = [], reflectors = []
  const postSpacing = 14
  for (const side of [-1, 1]) {
    shoulders.push([side * (4.12+worldLaneCenter()*laneWidth), -0.04, roadCenter, 1.2, 0.12, roadLength], [side * (3.48+worldLaneCenter()*laneWidth), 0.07, roadCenter, 0.14, 0.15, roadLength])
    fixedPaint.push([side * (3.08+worldLaneCenter()*laneWidth), 0.012, roadCenter, 0.055, 0.012, roadLength], [side * (3.56+worldLaneCenter()*laneWidth), .151, roadCenter, .095, .012, roadLength])
    for (let z = 34; z >= roadFar+.2; z-=postSpacing) {
      postBodies.push([side * (3.86+worldLaneCenter()*laneWidth), .30, z, .19, .58, .22])
      reflectors.push([side * (3.86+worldLaneCenter()*laneWidth), .52, z, .20, .10, .23])
    }
    for (let i = 0; i < 26; i++) {
      const n = i * 11 + side * 111
      const z = 9 - i * repeat / 26
      const x = side * (11.5 + noise(n) * 15)
      const width = 2.8 + noise(n + 4) * 5.4
      const height = 2.4 + noise(n + 1) * 8
      const shadeValue = 0.58 + noise(n + 7) * 0.42
      const shade = new T.Color().setRGB(...facadeTint(shadeValue,false))
      const depth = 3.1 + noise(n) * 6
      skyline.push([x, height / 2, z, width, height, depth, 0, shade])
      if (height > 8) skyline.push([x + width * 0.19, height + .37, z, width * .36, .75, 1.6, 0, shade])
      for (let j = 0; j < Math.floor(height / 2.1); j++) {
        const windowShade = .20 + noise(n + j * 9) * .48
        // Two short inset panes instead of a single long luminous stripe, in the same batch.
        for(const offset of [-.23,.23]) windows.push([x - side * width / 2, 1.5 + j * 1.7, z+depth*offset, .05, .32, depth*.31, 0,
          new T.Color().setScalar(windowShade)])
      }
      if (i < 24) {
        const farHeight = 9 + noise(n * 3) * 36
        skyline.push([side * (24 + noise(n + 2) * 48), farHeight / 2, z - 76, 4 + noise(n + 6) * 15, farHeight, 12, 0, new T.Color().setRGB(...facadeTint(shadeValue,true))])
      }
    }
  }
  // 两个连续区块共享相同布局，循环接缝保持一致。
  for (const entries of [skyline, windows]) entries.push(...entries.map(item => {const copy=item.slice();copy[2]-=repeat;return copy}))
  batch(traffic, new T.MeshStandardMaterial({ color: '#aeae9f', roughness: .9 }), buildRoadMarkings())
  const shoulderPosts = batch(posts, new T.MeshStandardMaterial({ color: '#59656b', roughness: .85 }), postBodies)
  batch(posts, new T.MeshBasicMaterial({ color: '#a6a794' }), reflectors)
  const city = batch(outskirts, structures, skyline, true, facadeGeometry)
  const cityLights = batch(outskirts, signal, windows)
  batch(scene, concrete, shoulders, true)
  batch(scene, lines, fixedPaint)

  const accentSets=worldAccentColors.map((color,index)=>{
    const group=new T.Group(),layout=worldAccentLayout(index);scene.add(group);
    const base=batch(group,new T.MeshStandardMaterial({roughness:.85}),layout.solid,false,index===0||index===1?geometry:facadeGeometry);
    const glow=batch(group,new T.MeshBasicMaterial({color:'#ffffff'}),layout.glow,false,index===3?facadeGeometry:geometry);
    base.frustumCulled=glow.frustumCulled=false;group.visible=false;
    return {group,base,glow,baseCount:layout.solid.length,glowCount:layout.glow.length};
  });
  // Two unshadowed instance batches per active world. Geometry/material shared across all four layouts.
  const mascotMaterial=new T.MeshStandardMaterial({roughness:.88,metalness:0});
  const mascotRound=new T.SphereGeometry(.5,10,6);
  const streets=palettes.map((_,index)=>{
    const group=new T.Group(),layout=streetLayout(index);scene.add(group);group.visible=false;
    const boxes=batch(group,mascotMaterial,layout.box),rounds=batch(group,mascotMaterial,layout.round,false,mascotRound);
    boxes.frustumCulled=rounds.frustumCulled=false;
    return {group,boxes,rounds,boxCount:layout.box.length,roundCount:layout.round.length,lowBox:layout.box.filter(v=>v[8]==='low').length,lowRound:layout.round.filter(v=>v[8]==='low').length}
  });
  const props = []
  const propSets = [
    [['StreetLights',3.65],['TrafficBarrier_1',1.13],['Container_Green',2.65],['WaterTower',4.6]],
    [['StreetLights',3.65],['SolarPanel_Structure',1.13],['Building_L',2.65],['Container_Green',3.1]],
    [['Rock_Large_1',3.65],['Tree_Lava_1',1.13],['Rock_Large_2',2.65],['TrafficBarrier_1',.9]],
    [['Tree_Floating_1',2.8],['Rock_Large_2',1.13],['GeodesicDome',1.8],['SolarPanel_Structure',1.45]],
  ]
  let palette = -1, townActive=false,town=null,towns=[], transitionAt=-Infinity, bossMix=0,lastVisualTime=null;
  const previousFog=new T.Color(),previousSky=new T.Color(),townFog=new T.Color('#536D75'),townSky=new T.Color('#253B4C');
  const lightState = battleAtmosphere(0, 0)
  function createTown(index){
    const art=worldArt(index),group=new T.Group(),walls=[],eaves=[],posts=[];scene.add(group);
    for(const side of [-1,1])for(let i=0;i<24;i++){
      const z=8-i*repeat/12,x=side*(8.9+(i%3)*2.4),w=3.4+(i%3)*.65,h=2.0+(i%4)*.40,d=3.9;
      if(index===1){for(let j=0;j<3;j++){const xx=x+(j-1)*.73,hh=h*(1.7+j*.24);walls.push([xx,hh/2,z,.19,hh,.19]);for(let q=1;q<4;q++)posts.push([xx,hh*q/4,z,.24,.065,.24,0,new T.Color(art.near)]);eaves.push([xx+.34,hh*.78,z,.95,.48,.56,side*.40]);eaves.push([xx-.34,hh*.59,z,.85,.39,.48,-side*.40])}continue;}
      if(index===3){for(const side2 of [-1,1])walls.push([x+side2*w*.37,h*.72,z,.60,h*1.44,d*.40]);eaves.push([x,h*1.49,z,w+.50,.36,d*.55]);posts.push([x,h*1.43,z-side*.90,.40,.40,.18,0,new T.Color(art.window)]);if(i%3===0)walls.push([x,h*.30,z-.85,w*.36,h*.60,.66]);continue;}
      walls.push([x,h/2,z,w,h,d]);
      const roofHeight=h*.48;
      eaves.push([x,h+roofHeight*.5-.035,z,w+.70,roofHeight,d+.68]);
      const frontage=x-side*(w*.5+.035),dark=new T.Color(index===0?'#465754':art.near),amber=new T.Color(index===0?'#B9A477':art.window);
      for(const s of [-1,1])posts.push([frontage,h*.46,z+s*d*.34,.12,h*.89,.15,0,dark]);
      posts.push([frontage,h*.73,z,.10,.09,d*.78,0,dark]);
      posts.push([frontage,h*.49,z,.075,h*.27,d*.31,0,amber]);
      posts.push([frontage-side*.055,h*.49,z,.085,h*.27,.065,0,dark]);
      if(index===2)for(const k of [-1,1]){posts.push([frontage-side*.12,h*.78,z+k*d*.30,.32,.48,.32,0,amber]);posts.push([frontage-side*.12,h*.52,z+k*d*.30,.07,.17,.07,0,dark])}
    }
    const wall=batch(group,new T.MeshStandardMaterial({color:art.wall,roughness:.91}),walls);
    // One shared extruded roof silhouette per house; three batches total as before.
    const profile=new T.Shape();
    profile.moveTo(-.5,-.20);profile.lineTo(-.38,-.30);profile.lineTo(-.22,-.02);profile.lineTo(0,.5);profile.lineTo(.22,-.02);profile.lineTo(.38,-.30);profile.lineTo(.5,-.20);profile.lineTo(.44,-.48);profile.lineTo(-.44,-.48);profile.closePath();
    const roofShape=new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false,steps:1,curveSegments:1});roofShape.translate(0,0,-.5);
    const roof=batch(group,new T.MeshStandardMaterial({color:art.roof,roughness:.91}),eaves,false,index===3?geometry:roofShape);if(index===3)roofShape.dispose();
    const timber=batch(group,new T.MeshStandardMaterial({color:'#ffffff',roughness:.90}),posts);
    for(const m of [wall,roof,timber])m.frustumCulled=false;
    return {group,count:walls.length+eaves.length+posts.length};
  }
  function setWorld(index,maoshan=false) {
    const [, ambient, key, paving, groundColor, facade, glow] = palettes[index]
    fill.color.set(ambient)
    sun.color.set(key)
    sky.material.uniforms.light.value.set(key)
    scene.fog.density = [.012,.011,.012,.010][index]
    roadMaterial.color.set(paving)
    concrete.color.set(groundColor)
    structures.color.set(facade)
    signal.color.set(glow)
    city.visible = cityLights.visible = !maoshan&&index < 2;
    if(maoshan){const art=worldArt(index);roadMaterial.color.set(index===0?'#68797A':art.road);concrete.color.set(art.ground);if(!towns[index])towns[index]=createTown(index);town=towns[index]}
    for(const item of towns)if(item)item.group.visible=maoshan&&item===town;
    lines.color.set(['#b4b8b2','#aaa6be','#c3ad97','#b0c6bf'][index])
    for (const item of props) item.model?.removeFromParent()
    props.length = 0
    for (let i = 0; i < 32; i++) {
      const [name,height] = propSets[index][i % 4]
      const side = i % 8 < 4 ? -1 : 1
      props.push({ name, side, offset: -10 + i * 3.94, height, seed: i })
    }
  }

  function update(index, travelTime, quality, weather={}) {
    index=palettes[index]?index:0;
    const visualTime=weather.time??travelTime,delta=lastVisualTime===null?0:Math.max(0,Math.min(.1,visualTime-lastVisualTime));
    const maoshan=Boolean(weather.maoshan);
    if(index!==palette||maoshan!==townActive){if(palette>=0){previousFog.copy(lightState.fog);previousSky.copy(lightState.sky);transitionAt=visualTime;}palette=index;townActive=maoshan;setWorld(index,maoshan)}
    else if(lastVisualTime!==null&&visualTime<lastVisualTime){transitionAt=-Infinity;bossMix=0;}
    lastVisualTime=visualTime;
    bossMix+=(Number(Boolean(weather.boss))-bossMix)*(1-Math.exp(-delta*5));
    const distance = roadDistance(travelTime)
    const lighting = battleAtmosphere(index, travelTime, lightState)
    if(maoshan){const art=worldArt(index);townFog.set(index===0?'#536D75':art.horizon);townSky.set(art.sky);lighting.fog.lerp(townFog,.66);lighting.sky.lerp(townSky,.72);town.group.position.z=distance%repeat;}
    const mix=Math.max(0,Math.min(1,(visualTime-transitionAt)/.75));
    if(mix<1){lighting.fog.lerp(previousFog,1-mix);lighting.sky.lerp(previousSky,1-mix)}
    const uniforms = sky.material.uniforms
    uniforms.horizon.value.copy(lighting.fog)
    uniforms.zenith.value.copy(lighting.sky)
    uniforms.profile.value = maoshan?2:lighting.profile
    uniforms.twilight.value = lighting.twilight
    uniforms.time.value = travelTime
    scene.background.copy(lighting.fog)
    scene.fog.color.copy(lighting.fog)
    sun.intensity = 1.82 - lighting.twilight * .28 - bossMix*.14
    // Maintain enemy contrast at dusk; no full-screen lightning flash or extra light source.
    fill.intensity = 2.18 - lighting.twilight * .10
    lighting.weatherCount=updateWeather(index,weather.time??travelTime,distance,quality,weather.active,weather.locked)
    lighting.weatherName=weatherProfiles[index].name
    sun.castShadow = quality === 'high'
    map.offset.y = roadTextureOffset(distance)
    // Separate short tile periods keep the extended road markings inside the visual road span.
    traffic.position.z = distance % 3
    posts.position.z = distance % postSpacing
    outskirts.position.z = distance % repeat
    let accentCount=0;
    for(let i=0;i<accentSets.length;i++){const a=accentSets[i];a.group.visible=!maoshan&&i===index;if(i!==index||maoshan)continue;a.group.position.z=distance%repeat;
      a.base.count=quality==='low'?a.baseCount/2:a.baseCount;a.glow.count=quality==='low'?a.glowCount/2:a.glowCount;
      a.glow.material.color.set('#ffffff').multiplyScalar(worldAccentLight(index,visualTime,bossMix));accentCount=a.base.count+a.glow.count;}
    lighting.accentCount=accentCount;lighting.bossMix=bossMix;
    for(let i=0;i<streets.length;i++){const a=streets[i];a.group.visible=!maoshan&&i===index;if(i!==index||maoshan)continue;a.group.position.z=streetShift(distance);a.boxes.count=quality==='low'?a.lowBox:a.boxCount;a.rounds.count=quality==='low'?a.lowRound:a.roundCount;lighting.streetInstances=a.boxes.count+a.rounds.count;lighting.streetBatches=2;}
    if(maoshan){lighting.streetInstances=town.count;lighting.streetBatches=3;lighting.visibleProps=0;return lighting;}
    let visibleProps=0;
    for (const item of props) {
      // Decorative roadside assets only: keep a balanced subset on low quality.
      const visible=quality!=='low'||(Math.floor(item.seed/4)+item.seed)%2===0;
      if(!visible){if(item.model)item.model.visible=false;continue}
      if (!item.model) {
        const model = assets.staticModel(item.name)
        if (!model) continue
        model.scale.setScalar(item.height)
        model.rotation.y = item.side * 0.52 + noise(item.seed) * 0.35
        const bounds = new T.Box3().setFromObject(model)
        item.x = roadsideCenter(item.side, 9.4 + noise(item.seed) * (item.height > 3 ? 8 : 1.2), bounds)
        scene.add(model)
        item.model = model
      }
      item.model.visible=true;visibleProps++;
      const depth = ((item.offset + distance + repeat) % repeat) - 106
      item.model.position.set(item.x, 0, depth)
    }
    lighting.visibleProps=visibleProps;
    return lighting
  }

  return { update, shoulderPosts }
}
