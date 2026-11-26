import * as T from 'three';
import { terrainHeight, valleyCenter } from './terrainHeight.js';

export function buildWater(scene, sun) {
  const material = new T.ShaderMaterial({ uniforms: { time: { value: 0 }, sun: { value: sun } },
    vertexShader: `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `varying vec3 world;uniform float time;uniform vec3 sun;
    void main(){vec2 p=world.xz;float w=sin(p.x*.045+time*.6)*cos(p.y*.061-time*.4);
    vec3 n=normalize(vec3(sin(p.x*.075+time)*.045,1.,cos(p.y*.093-time*.7)*.055));
    vec3 v=normalize(cameraPosition-world);float f=pow(1.-max(v.y,0.),3.);
    vec3 c=mix(vec3(.045,.31,.35),vec3(.38,.64,.65),f);c+=w*.012;
    float glint=pow(max(dot(reflect(-sun,n),v),0.),160.);c+=vec3(1.,.78,.39)*glint*.78;
    float foam=pow(max(0.,sin(p.x*.022+p.y*.014+w*.4)),18.);c+=foam*.014;
    float haze=1.-exp(-length(cameraPosition-world)*.000055);c=mix(c,vec3(.79,.77,.63),haze);
    gl_FragColor=vec4(c,1.);}`
  });
  const ocean = new T.Mesh(new T.PlaneGeometry(42000, 42000), material); ocean.rotation.x = -Math.PI / 2; ocean.position.y = .8; scene.add(ocean);
  const points = [], indices = [];
  for (let i = 0; i < 130; i++) {
    const z = 100 - i * 28, x = valleyCenter(z), y = terrainHeight(x, z) + 2;
    points.push(x - 11, y, z, x + 11, y, z);
    if (i) { const k = i * 2; indices.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const river = new T.BufferGeometry(); river.setAttribute('position', new T.Float32BufferAttribute(points, 3)); river.setIndex(indices); river.computeVertexNormals();
  scene.add(new T.Mesh(river, new T.MeshStandardMaterial({ color: '#5ba6a7', metalness: .3, roughness: .24, side: T.DoubleSide })));
  return { update(time) { material.uniforms.time.value = time; } };
}
