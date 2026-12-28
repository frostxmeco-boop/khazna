// سحب حجمية: شعاع يسير داخل طبقة من الضجيج ثلاثي الأبعاد.
// تُرسم في خريطة صغيرة للسماء، شريحة واحدة في كل إطار، فلا تثقل على الهاتف.
import * as THREE from 'three';
import type { Blend } from './night';

const W = 768, H = 256, SLICES = 16;
const FULL = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const MARCH = `precision highp float;varying vec2 u;uniform float time;uniform vec3 sun;
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float density(vec3 p){
  float y=(p.y-1.)/.55;                                   // موضع النقطة في سماكة الطبقة
  vec3 q=p*vec3(1.05,2.1,1.7)+vec3(time*.006,0.,time*.002)+40.;
  float n=noise(q)*.52+noise(q*2.1)*.27+noise(q*4.3)*.14+noise(q*8.7)*.07;
  return clamp((n-.585)*4.6,0.,1.)*smoothstep(0.,.18,y)*smoothstep(1.,.45,y);}
void main(){
  float a=(u.x-.5)*6.28318,e=u.y*1.5708;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));
  float up=d.y+.13,t0=1./up,dt=.55/up/20.,light=0.,clear=1.;
  float j=hash(vec3(gl_FragCoord.xy,1.));
  for(int i=0;i<20;i++){
    vec3 p=vec3(d.x,up,d.z)*(t0+(float(i)+j)*dt);
    float k=density(p);
    if(k>.01){float s=density(p+sun*.16);float o=1.-exp(-k*dt*9.);light+=clear*o*exp(-s*2.4);clear*=1.-o;if(clear<.03)break;}
  }
  float alpha=1.-clear;gl_FragColor=vec4(alpha>.001?light/alpha:0.,alpha,0.,1.);}`;

export function makeClouds(renderer: THREE.WebGLRenderer, parent: THREE.Object3D, sunDir: THREE.Vector3, now: Blend) {
  const target = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, wrapS: THREE.RepeatWrapping });
  const uniforms = { time: { value: 0 }, sun: { value: sunDir.clone().setY(0.25).normalize() } };
  const pass = new THREE.Scene(), cam = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader: MARCH, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false; pass.add(quad);

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(540, 32, 12, 0, 7, 0, 1.56), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { map: { value: target.texture }, sun: { value: sunDir }, lit: { value: now.cloudLit }, rose: { value: now.cloudMid }, dark: { value: now.cloudDark } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform vec3 sun,lit,rose,dark;varying vec3 d;void main(){vec3 n=normalize(d);
      vec4 c=texture2D(map,vec2(atan(n.z,n.x)/6.28318+.5,asin(clamp(n.y,0.,1.))/1.5708));
      float near=max(dot(n,sun),0.);vec3 k=mix(dark,mix(rose,lit,pow(near,1.5)),smoothstep(.1,.85,c.r));
      gl_FragColor=vec4(k,c.g*.9*smoothstep(.03,.2,n.y));
      #include <colorspace_fragment>
    }` }));
  mesh.renderOrder = -1; mesh.frustumCulled = false; parent.add(mesh);

  let slice = -1;
  return (time: number) => {
    uniforms.time.value = time;
    target.scissorTest = slice >= 0;                      // المرة الأولى كاملة
    if (slice >= 0) target.scissor.set(slice * W / SLICES, 0, W / SLICES, H);
    slice = (slice + 1) % SLICES;
    const shadows = renderer.shadowMap.autoUpdate, clear = renderer.autoClear;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
    renderer.setRenderTarget(target); renderer.render(pass, cam); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = shadows; renderer.autoClear = clear;
  };
}
