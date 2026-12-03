import * as T from 'three'
import { battlePosition, depthScale, laneWidth } from './battle-view.mjs'
import { enemyAppearance } from './battle-models.mjs'
import { hitPulse } from './cartoon-style.mjs'

export const gateHeight = 2.13
export const gateWidth = laneWidth * .88
export const gateBaseDepth = .384 // same ±.004 world-depth footprint as Canvas

export function createBattleEffects(scene, adapters) {
  const owned = []
  const laneOffset=.5
  const dummy = new T.Object3D(), tint = new T.Color()
  const timeUniform = { value: 0 }
  function mesh(geometry, material, max, dynamic = true) {
    const result = new T.InstancedMesh(geometry, material, max)
    result.setColorAt(0, tint.set('#ffffff'))
    result.count = 0
    result.frustumCulled = false
    if (dynamic) {result.instanceMatrix.setUsage(T.DynamicDrawUsage);result.instanceColor?.setUsage(T.DynamicDrawUsage)}
    scene.add(result)
    owned.push(result)
    return result
  }
  function stamp(batch, lane, depth, y, sx, sy, sz, color, rx = 0, rz = 0, intensity = 1) {
    if (batch.count === batch.instanceMatrix.count) return
    battlePosition(dummy.position, lane, depth, y)
    dummy.scale.set(sx, sy, sz)
    dummy.rotation.set(rx, 0, rz)
    dummy.updateMatrix()
    batch.setMatrixAt(batch.count, dummy.matrix)
    batch.setColorAt(batch.count, tint.set(color).multiplyScalar(intensity))
    batch.count++
  }
  const energy = new T.ShaderMaterial({
    transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.NormalBlending, toneMapped:false,
    uniforms: { time: timeUniform },
    vertexShader: `
      varying vec2 vUv; varying vec3 hue; varying float wave; varying float reveal;
      void main(){
        vUv=uv; hue=instanceColor; reveal=clamp(length(instanceMatrix[1].xyz)/2.13,0.,1.); wave=instanceMatrix[3].x*1.4 + instanceMatrix[3].z*.08;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 hue; varying float wave; varying float reveal; uniform float time;
      void main(){
        vec2 p=vUv;
        // Broad, soft energy bands rather than tightly spaced flashing stripes.
        float border=1.-smoothstep(.008,.045,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
        float flow=.5+.5*sin(p.y*19.-time*3.8+wave+sin(p.x*6.+time*.7)*.65);
        float ribbon=pow(.5+.5*sin(p.x*10.+sin(p.y*7.-time*1.6+wave)*1.1),4.);
        float distanceToScan=(p.y-fract(time*.32+wave*.035))*9.;
        float scan=exp(-distanceToScan*distanceToScan);
        float fade=smoothstep(0.,.12,p.y);
        float alpha=.39+flow*.12+ribbon*.13+scan*.24+border*.22;
        vec3 light=mix(hue*(1.15+flow*.18+scan*.34),vec3(1.),clamp(border*.54+scan*.14+ribbon*.08,0.,.72));
        gl_FragColor=vec4(clamp(light,0.,1.),clamp(alpha*mix(.86,1.,fade)*reveal,0.,.94));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const additive = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .9 })
  const translucent = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .32, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })
  const portals = mesh(new T.PlaneGeometry(), energy, 48)
  const frames = mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ metalness: .6, roughness: .47 }), 192)
  const bolts = mesh(new T.CylinderGeometry(.21, .56, 1, 5), additive, 850)
  // Dedicated hostile batches prevent large player volleys from hiding incoming attacks.
  const hostileTrails = mesh(new T.CylinderGeometry(.30, .70, 1, 5), additive, 160)
  const hostileCores = mesh(new T.OctahedronGeometry(.45), additive, 160)
  hostileTrails.name = "hostile-trails"
  hostileCores.name = "hostile-cores"
  bolts.name = "player-bolts"
  const sparks = mesh(new T.OctahedronGeometry(.45), additive, 720)
  const rings = mesh(new T.RingGeometry(.90, 1, 32), additive, 100)
  // Separate bounded ripple batch: gate feedback must survive projectile saturation.
  const gateRipples = mesh(new T.RingGeometry(.88, 1, 24), additive, 64)
  gateRipples.name = 'gate-ripples'
  portals.name = 'gate-energy'
  const gateRims=mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false,toneMapped:false}),192)
  gateRims.name='gate-rims';gateRims.renderOrder=4
  const deathMaterial=new T.MeshBasicMaterial({vertexColors:false,toneMapped:false,transparent:true,opacity:.90,depthWrite:false})
  const deathPlates=mesh(new T.BoxGeometry(),deathMaterial,144),deathRocks=mesh(new T.OctahedronGeometry(.7),deathMaterial,144),deathDrops=mesh(new T.SphereGeometry(.65,7,5),deathMaterial,144)
  deathPlates.name='death-plates';deathRocks.name='death-rocks';deathDrops.name='death-drops'
  const gateShards=mesh(new T.OctahedronGeometry(.45),additive,288)
  gateShards.name='gate-shards';gateShards.renderOrder=5
  gateRipples.renderOrder = 4
  const shields = mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({transparent:true, opacity:.22, wireframe:true, depthWrite:false, color:'#ffffff'}), 200)
  // Keep critical hit / break effects independent from bullet and portal capacity.
  const shieldCracks = mesh(new T.CylinderGeometry(.5,.5,1,4), additive, 384)
  const impactBits = mesh(new T.OctahedronGeometry(.45), additive, 384)
  const breakRings = mesh(new T.RingGeometry(.90, 1, 24), additive, 96)
  shieldCracks.name = 'shield-cracks'; impactBits.name = 'impact-bits'; breakRings.name = 'shield-break-rings'
  shieldCracks.renderOrder = impactBits.renderOrder = breakRings.renderOrder = 5
  const warning = mesh(new T.PlaneGeometry(), translucent, 36)
  const contact = mesh(new T.PlaneGeometry(), new T.ShaderMaterial({ transparent:true, depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1, uniforms:{shade:{value:new T.Color('#172630')}},
    vertexShader:`varying vec2 vUv; varying float strength; void main(){vUv=uv;strength=instanceColor.r;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv; varying float strength; uniform vec3 shade; void main(){float r=length(vUv*2.-1.);float a=(1.-smoothstep(.12,1.,r))*.56*strength;gl_FragColor=vec4(shade,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }), 250)
  contact.name='soft-contact-shadows'
  contact.renderOrder = 1
  warning.renderOrder = 2
  portals.renderOrder = 3
  bolts.renderOrder = sparks.renderOrder = rings.renderOrder = 4
  hostileTrails.renderOrder = hostileCores.renderOrder = 5

  function gate(gate, time, quality, playerLane) {
    const reveal = Math.max(0, Math.min(1, gate.reveal ?? 1))
    if (gate.used) return
    // Full world-space aperture from the first frame. Reveal only animates the aligned base.
    const rise = 1
    gate.ids.forEach((id, i) => {
      const lane = i - 1, z = gate.z, color = adapters.gateColor(id)
      const widthFactor = .7 + .3 * rise
      const selected = z < .36 && Math.round(playerLane ?? 0) === lane
      const approach = Math.max(0, Math.min(1, (.36-z)/.30))
      stamp(portals, lane, z, gateHeight / 2 * rise, gateWidth * widthFactor, gateHeight * rise, 1, color,0,0,selected?1.2+approach*.45:1)
      const rim=.065+(selected?.035*approach:0);
      for(const side of [-1,1])stamp(gateRims,lane+side*.44*widthFactor,z-.002,gateHeight/2*rise,rim,gateHeight*rise,.045,color,0,0,selected?1.55:1.15)
      stamp(gateRims,lane,z-.002,gateHeight*rise,gateWidth*widthFactor,rim,.045,color,0,0,selected?1.55:1.15)
      for (const side of [-1, 1]) {
        stamp(frames, lane + side * .44 * widthFactor, z, gateHeight / 2 * rise,  .105, gateHeight * rise, .30, '#56626c')
        stamp(frames, lane + side * .44 * widthFactor, z, .055*rise,  .36*rise, .14*rise, .66*rise, '#727d7c')
      }
      // One full-width rectangular emitter anchored to the aperture, no stationary floor ring.
      stamp(gateRims,lane,z,.035,gateWidth*widthFactor,.07,gateBaseDepth,color,0,0,1.0+(selected?approach*.6:0)+(1-reveal)*.45)
      const count = quality === 'low' ? 2 : 4
      for (let j = 0; j < count; j++) {
        const progress = (time * (.25 + j * .009) + j * .193) % 1
        const u = Math.sin(time * 2.1 + j * 66.4 + i) * .34
        stamp(sparks, lane + u*widthFactor, z + Math.sin(j + time) * .005, (.15 + progress * 2)*rise, .045, .085, .045, color, 0, 0, .95)
      }
    })
  }

  function projectile(bullet, hostile, time, quality, decoration = false) {
    if (hostile) {
      const color = bullet.kind === 'mage' ? '#c486ff' : bullet.kind === 'drone' ? '#ffad65' : '#ff4869'
      const radius = bullet.kind === 'boss' ? .36 : bullet.kind === 'mage' ? .30 : .23
      // Enemy projectiles travel toward +Z; their trail lies behind them at larger depth.
      stamp(hostileTrails, bullet.lane, bullet.z + .011, .63, radius*1.3, 1.05, radius*1.3, color, Math.PI/2, 0, 1.5)
      stamp(hostileCores, bullet.lane, bullet.z, .63, radius, radius, radius, '#fff5df', 0, 0, 1.6)
      return
    }
    const color = adapters.bulletColor(bullet)
    const profile=adapters.weaponVisualProfile(bullet.weapon,bullet.unit,bullet.visualQuality,bullet.visualLevel)
    const magic = [2, 6, 7].includes(bullet.weapon)
    const size = profile.width
    const shotSize = bullet.overcharge ? .24 : size
    const shotLength = bullet.overcharge ? 1.55 : profile.length
    const y = .80
    if (!decoration) {
    stamp(bolts, bullet.lane, bullet.z - shotLength / depthScale * .42, y, shotSize * 1.18, shotLength, shotSize * 1.18,
      color, -Math.PI / 2, 0, bullet.overcharge?1.7:Math.min(1.7,profile.intensity*1.08))
    stamp(sparks, bullet.lane, bullet.z, y, size*(1+(profile.quality||0)*.06), size * 1.15, size*(1+(profile.quality||0)*.06), profile.core)
    return
    }
    if (quality !== 'low' && (bullet.element === 'lightning' || bullet.weapon === 7)) {
      for (let i = 0; i < 3; i++) {
        const sway = Math.sin(time * 24 + i * 2.2 + bullet.lane + bullet.z * 18) * .035
        stamp(bolts, bullet.lane + sway, bullet.z - .012 * (i + 1), y, .10, .66, .10, color, -Math.PI / 2 + sway * 9, sway * 4, 1.10)
      }
    } else if (quality !== 'low' && (bullet.element === 'ice' || bullet.element === 'fire' || magic)) {
      for (let i = 1; i <= 2; i++) {
        stamp(sparks, bullet.lane + Math.sin(time * 15 + i + bullet.z * 12) * .030, bullet.z - i * .016, y + i * .045,
          size * i, size, size * i, color, 0, time * 3 + i, .75)
      }
    }
  }

  function telegraph(lane, near, far, color, fill) {
    const middle = (near + far) / 2, length = (far - near) * depthScale
    stamp(warning, lane, middle, .028, laneWidth * .94, length, 1, color, -Math.PI / 2, 0, fill)
    for (const side of [-1, 1]) {
      stamp(bolts, lane + .47 * side, middle, .03, .035, length, .035, color, -Math.PI / 2, 0, .78)
    }
  }

  function update(state, time, quality, muzzleLight, squadContacts=[]) {
    timeUniform.value = time
    for (const batch of owned) batch.count = 0
    if (!state) return
    for (const enemy of state.enemies) {
      if (enemy.dead) continue
      const shape=enemyAppearance(enemy),horizontal=shape.horizontal??shape.height;
      const radius = enemy.fixed ? 1.18 : enemy.boss ? .72 : .33*Math.max(.42,Math.min(1.6,horizontal/1.96))
      stamp(contact, enemy.lane, enemy.z, .012, radius*2.5, radius*2.0, 1, '#ffffff', -Math.PI / 2, 0, [3,4,5].includes(enemy.kind)&&!enemy.boss?.65:1)
      if (enemy.shield > 0) {
        const h = shape.height
        const fraction = Math.max(0, Math.min(1, enemy.shield / Math.max(1, enemy.shieldMax ?? enemy.shield)))
        const flash = Math.max(0, 1 - (time - (enemy.lastShieldHit ?? -100)) / .14)
        stamp(shields, enemy.lane, enemy.z, h*.54, horizontal*.53, h*.67, horizontal*.53, '#66dcff', 0, 0, .65 + flash*.8)
        // Angular fracture marks grow as shield durability falls; no random allocation per frame.
        if (fraction < .65 && (enemy.z < .95 || enemy.boss)) {
          const count = fraction < .25 ? 6 : 3
          for (let i=0; i<count; i++) {
            const side = i % 2 ? -1 : 1, row = Math.floor(i/2)
            stamp(shieldCracks, enemy.lane + side*horizontal*(.12+row*.07)/laneWidth, enemy.z - horizontal*.48/depthScale,
              h*(.34+row*.18), .027, h*.21, .027, '#b6f4ff', 0, side*(.6+row*.35), .8+flash)
          }
        }
      }
      const cast = enemy.cast ?? enemy.impact
      if (cast) for (const lane of cast.lanes) {
        telegraph(lane, .035, enemy.z, cast.color, enemy.cast ? .32 + .85 * (1 - cast.left / cast.total) : 1.6)
      }
    }
    function impact(enemy) {
      const breakAge = time - (enemy.shieldBreakAt ?? -100)
      const hitAge = time - (enemy.lastBodyHit ?? -100)
      if (breakAge >= .48 && hitAge >= .16) return
      const h = enemyAppearance(enemy).height
      if (breakAge >= 0 && breakAge < .48) {
        const progress = breakAge/.48, size = h*(.65+progress*.65)
        stamp(breakRings, enemy.lane, enemy.z-h*.25/depthScale, h*.56, size, size, 1, '#82eaff', 0, 0, 1.7*(1-progress))
        const count = quality === 'low' ? 4 : 8
        for (let i=0; i<count; i++) {
          const a = i*2*Math.PI/count, radius=h*(.35+progress*.75)
          stamp(impactBits, enemy.lane+Math.cos(a)*radius/laneWidth, enemy.z-h*.35/depthScale,
            h*.55+Math.sin(a)*radius*.55, .08*(1-progress)+.015, .19*(1-progress)+.02, .06, '#b4f4ff', 0, a, 1.3*(1-progress))
        }
      } else if (hitAge >= 0 && hitAge < .16 && (enemy.z < .85 || enemy.boss)) {
        const progress = hitAge/.16, pulse=hitPulse(hitAge,enemy.hitStrength ?? .5)
        for (let i=0; i<(quality==='low'||state.enemies.length>100?2:4); i++) {
          const a=i*Math.PI*.5
          stamp(impactBits, enemy.lane+Math.cos(a)*(.15+progress*.3)/laneWidth, enemy.z-h*.3/depthScale,
            h*.56+Math.sin(a)*(.13+progress*.2), .035+.025*pulse, .10*pulse+.025, .035+.025*pulse, '#ffd2a0', 0, a, .45+1.1*pulse)
        }
      }
    }
    for (const enemy of state.enemies) if (!enemy.dead) impact(enemy)
    for (const enemy of state.defeated ?? []) impact(enemy)
    // Separate bounded batches; death fragments never consume bullets, gate or shield capacity.
    for(const f of adapters.deathVisualEvents?.(state,time,quality)??[]){const q=(time-f.at)/f.duration,count=quality==='low'||state.enemies.length>100?4:quality==='high'?10:7;
      const batch=['metal','nest'].includes(f.style)?deathPlates:['jelly','dissolve','spore'].includes(f.style)?deathDrops:deathRocks;
      for(let i=0;i<count;i++){const d=adapters.deathFragment(f,i,count,q),s=d.size*2.5;stamp(batch,f.lane+d.x/laneWidth,f.z+d.z/depthScale,d.y+.15,s*(batch===deathPlates?1.7:1),s*(batch===deathPlates?.45:1),s,d.color,d.angle,d.angle*.65,Math.max(.3,1-q*.7))}
    }
    const contactWidth = state.heroRide ? .87 : .49
    const contactLength = state.heroRide ? 1.15 : .43
    if(squadContacts.length) {
      for(const actor of squadContacts) {
        const p=actor.root.position, size=actor.root.scale.x, vehicle=actor.contactVehicle
        stamp(contact,p.x/laneWidth+laneOffset,-p.z/depthScale,.012,size*(vehicle?1.2:.72),size*(vehicle?1.45:.66),1,'#ffffff',-Math.PI/2)
      }
    } else stamp(contact, state.x, .045, .012, contactWidth*2.5, contactLength*2.5, 1, '#ffffff', -Math.PI / 2)
    if (state.weatherWarn && !state.enemies.some(enemy => enemy.fixed && !enemy.dead)) {
      telegraph(state.weatherLane, .035, .9, state.weatherActive ? '#ff836b' : '#ffd16b', state.weatherActive ? .9 : .46)
    }
    for (const item of state.gates) gate(item, time, quality, state.x)
    for (const hit of adapters.portalFlashes()) {
      const age = (time - hit.t) / (hit.duration??.65)
      if (age < 0 || age >= 1) continue
      const rare=hit.kind==='rare',bad=hit.kind==='bad',color=bad?'#ff657c':hit.color
      const dimensions = .45 + age * (rare?3.15:2.35)
      stamp(gateRipples, hit.lane, hit.z, .035, dimensions, dimensions*.72, 1, hit.color, -Math.PI / 2, 0, 1.5 * (1 - age))
      if (quality !== 'low') {
        const trailing = Math.max(.12, dimensions-.38)
        stamp(gateRipples, hit.lane, hit.z, .04, trailing, trailing*.72, 1, hit.color, -Math.PI / 2, 0, .65 * (1 - age))
      }
      for (let i = 0; i < (quality === 'low' ? 5 : 12); i++) {
        const angle = i * Math.PI * 2 / (quality === 'low' ? 5 : 12) + age * .42
        const spread=hit.kind&&hit.kind!=='legacy'&&!hit.purify,shrink=Math.max(.12,1-age);
        const x=spread?((i%4)-1.5)*.18+Math.sin(angle)*age*.50:Math.sin(angle)*dimensions/laneWidth;
        const y=spread?.28+(Math.floor(i/4)%3)*.65+Math.sin(angle)*age*.38:.28+age*(hit.purify||rare?1.8:.8);
        stamp(gateShards,hit.lane+x,hit.z+Math.cos(angle)*dimensions/depthScale,Math.max(.06,y),
          (rare?.20:.15)*shrink,(rare?.52:.37)*shrink,.12*shrink,color,age*2,angle+age*3,2*(1-age))
      }
    }
    // Gate feedback takes precedence over optional player trail decoration.
    for (const bullet of state.bullets) if (!bullet.dead) projectile(bullet, false, time, quality)
    for (const bullet of state.hostile) if (!bullet.dead) projectile(bullet, true, time, quality)
    if (muzzleLight.intensity > 0) {
      const { x, y, z } = muzzleLight.position
      const shot=adapters.visualShot?.(state,0,state.weapon),p=adapters.weaponVisualProfile(state.weapon,0,shot?.quality,shot?.level),boost=1+.18*(p.quality||0)+.08*(p.rank||0)
      stamp(sparks, x / laneWidth+laneOffset, -z / depthScale, y, .13*boost, .14*boost, .27*boost, p.quality?p.core:state.weapon===6?'#8ee5ff':state.weapon===7?'#bfadff':state.weapon===2?'#d4a2ff':(state.buildPoints?.[0]||0)>=2?'#ffd36a':'#ffd08a', 0, time * 18, Math.min(2,muzzleLight.intensity * .40))
    }
    const ultimate = state.ultimateFlash
    if (ultimate && ultimate.until > time) {
      const strength = (ultimate.until - time) / .65
      const orbital = ultimate.kind === 'orbital', color = orbital ? '#8affee' : '#b47aff'
      if (orbital) stamp(bolts, ultimate.lane, ultimate.z, 12, 1.05, 24, 1.05, color, 0, 0, 2.2 * strength)
      else stamp(sparks, ultimate.lane, ultimate.z, 1.5, 1.32, 1.32, 1.32, '#341555', time, time * 4)
      for (let i = 0; i < 3; i++) {
        const size = .5 + (1 - strength) * (3 + i * 1.3)
        stamp(rings, ultimate.lane, ultimate.z, .07 + i * .12, size, size, 1, color, -Math.PI / 2, 0, 1.8 * strength)
      }
    }
    // Optional decoration may consume only the remaining capacity.
    if (quality !== 'low') {
      const total=state.bullets.length
      for(let i=0;i<total;i++){
        const bullet=state.bullets[i]
        if(!bullet.dead && adapters.projectileDetail(i,total,quality,state.enemies.length)) projectile(bullet,false,time,quality,true)
      }
    }
    for (const batch of owned) if (batch.count) {
      for (const attribute of [batch.instanceMatrix, batch.instanceColor]) {
        if (attribute.clearUpdateRanges && attribute.addUpdateRange) {
          attribute.clearUpdateRanges()
          attribute.addUpdateRange(0, batch.count * attribute.itemSize)
        }
        attribute.needsUpdate = true
      }
    }
  }
  return { update, get playerTrailCount(){return bolts.count},get hostileCoreCount(){return hostileCores.count},get gateCount(){return portals.count},get warningCount(){return warning.count},get gateShardCount(){return gateShards.count},get deathFragmentCount(){return deathPlates.count+deathRocks.count+deathDrops.count}, get count() { return owned.reduce((total, item) => total + item.count, 0) } }
}
