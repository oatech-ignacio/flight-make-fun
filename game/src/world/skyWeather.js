import * as T from 'three';
import { seededRandom } from '../core/math.js';

export function buildSky(scene) {
  const sun = new T.Vector3(-.62, .32, -.71).normalize();
  const material = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false,
    uniforms: { sun: { value: sun }, storm: { value: 0 } },
    vertexShader: `varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 direction; uniform vec3 sun;uniform float storm;
    void main(){ vec3 d=normalize(direction);float y=max(d.y,0.);
    vec3 c=mix(vec3(.96,.72,.47),vec3(.19,.47,.63),pow(y,.48));
    c=mix(c,vec3(.73,.84,.83),pow(1.-abs(d.y),14.)*.3);
    float s=max(dot(d,sun),0.);c+=vec3(1.,.62,.25)*pow(s,16.)*.34;
    c+=vec3(1.,.86,.56)*pow(s,480.)*1.5;c+=vec3(1.,.95,.8)*smoothstep(.9991,.9996,s)*3.;
    c=mix(c,vec3(.25,.34,.42),storm*.7);gl_FragColor=vec4(c,1.);}`
  });
  const dome = new T.Mesh(new T.SphereGeometry(18000, 24, 16), material); scene.add(dome);
  const sunlight = new T.DirectionalLight('#ffe2ad', 2.7); sunlight.position.copy(sun).multiplyScalar(2000); scene.add(sunlight);
  scene.add(new T.HemisphereLight('#b9dbe9', '#514f31', 2.1));
  const random = seededRandom(791), clouds = new T.Group();
  const cloudMaterial = new T.MeshStandardMaterial({ color: '#ffe8d0', roughness: 1, transparent: true, opacity: .65, flatShading: true });
  const cloudGeo = new T.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 35; i++) {
    const x = (random() - .5) * 15000, z = (random() - .5) * 15000;
    for (let j = 0; j < 4; j++) {
      const puff = new T.Mesh(cloudGeo, cloudMaterial); puff.position.set(x + j * 140, 1750 + random() * 500, z + random() * 170);
      puff.scale.set(180 + random() * 170, 45 + random() * 55, 110 + random() * 80); clouds.add(puff);
    }
  }
  scene.add(clouds);
  return { sun, material, update(position, storm = false) { dome.position.copy(position); material.uniforms.storm.value = storm ? 1 : 0; sunlight.intensity = storm ? 1.4 : 2.7; } };
}
