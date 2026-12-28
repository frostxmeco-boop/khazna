// جسيمات تُحسب كلها على كرت الشاشة: رمل تسوقه الريح، وغبار تحت القدمين.
import * as THREE from 'three';
import { WORLD } from '../../config/world';
import { HEIGHT_GLSL, heightMap } from './terrain.js';

const FRAG = `uniform vec3 color;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(color,a*smoothstep(1.,.1,r));
  #include <colorspace_fragment>
}`;
const material = (vertexShader: string, color: THREE.Color, extra = {}) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, vertexShader, fragmentShader: FRAG,
  uniforms: { color: { value: color }, time: { value: 0 }, px: { value: 500 }, ...extra } });

export function makeParticles(scene: THREE.Scene, renderer: THREE.WebGLRenderer, color: THREE.Color) {
  const N = WORLD.dust, seed = new Float32Array(N * 3).map(Math.random), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const wind = material(`${HEIGHT_GLSL}
    uniform float time,px;uniform vec3 center;varying float a;
    void main(){
      const float R=36.;float wisp=step(.965,fract(position.y*97.)),v=.7+.6*fract(position.x*53.);
      vec2 p=position.xz*R*2.+vec2(3.6,1.2)*time*v;
      p+=vec2(sin(time*.7+position.y*40.),cos(time*.9+position.x*40.))*.5;
      p=center.xz+mod(p-center.xz,2.*R)-R;
      float up=.06+pow(position.y,3.)*1.3+.1*sin(time*2.+position.x*60.);
      vec4 m=viewMatrix*vec4(p.x,ground(p)+up+wisp*.25,p.y,1.);gl_Position=projectionMatrix*m;
      float gust=.45+.55*sin(p.x*.13+p.y*.21-time*.8),d=-m.z;
      a=mix(.75,.085,wisp)*max(gust,0.)*smoothstep(R,R*.55,distance(p,center.xz))*smoothstep(.8,3.5,d);
      gl_PointSize=min(mix(.035,3.4,wisp)*px/max(d,.1),mix(9.,420.,wisp));
    }`, color, { hmap: { value: heightMap }, center: { value: new THREE.Vector3() } });
  const sand = new THREE.Points(g, wind); sand.frustumCulled = false; scene.add(sand);

  const M = 240, from = new Float32Array(M * 3), kick = new Float32Array(M * 4).fill(-99), pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(from, 3)); pg.setAttribute('kick', new THREE.BufferAttribute(kick, 4));
  const puff = material(`uniform float time,px;attribute vec4 kick;varying float a;
    void main(){float t=(time-kick.w)/.95,on=step(0.,t)*step(t,1.);
      vec3 p=position+kick.xyz*(1.-exp(-t*2.6))+vec3(.5,.12,.2)*t*t;
      vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
      a=on*.34*(1.-t)*(1.-t);gl_PointSize=on*(.12+.5*t)*px/max(-m.z,.1);}`, color);
  const feet = new THREE.Points(pg, puff); feet.frustumCulled = false; scene.add(feet);
  let next = 0, now = 0; const size = new THREE.Vector2();

  return {
    step(x: number, y: number, z: number, strength: number) {
      for (let i = 0; i < 2 + strength * 6; i++) {
        const k = next++ % M, a = Math.random() * 6.283, r = 0.15 + Math.random() * (0.2 + strength * 0.4);
        from.set([x, y + 0.05, z], k * 3); kick.set([Math.cos(a) * r, 0.08 + Math.random() * 0.3 * (0.3 + strength), Math.sin(a) * r, now], k * 4);
      }
      pg.attributes.position.needsUpdate = pg.attributes.kick.needsUpdate = true;
    },
    update(time: number, p: THREE.Vector3, camera: THREE.PerspectiveCamera) {
      now = time; renderer.getDrawingBufferSize(size);
      const px = size.y * 0.5 * camera.projectionMatrix.elements[5];
      for (const m of [wind, puff]) { m.uniforms.time.value = time; m.uniforms.px.value = px; }
      wind.uniforms.center.value.copy(p);
    },
  };
}
