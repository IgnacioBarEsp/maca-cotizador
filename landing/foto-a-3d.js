/* De la foto al 3D (#675, galería L-15; una sola pintura desde L-16).
   Cada ramo trae una malla y una pintura: donde la foto alcanza a ver va la foto tal cual, y los lados y el revés están
   pintados a partir de ella. Nada se mezcla según el ángulo, así que el ramo no cambia al girar. Aquí la foto toma volumen:
   el ramo empieza aplastado sobre el plano de la foto, donde se ve idéntico a ella, y una luz se abre desde el centro y
   levanta cada flor al pasar. Si el visor o el modelo no lo permiten, `preparar` devuelve null y app.js usa el barrido anterior. */
(() => {
  "use strict";

  const RAD = Math.PI / 180;
  const LEJOS = 50; // la luz ya pasó por todo el ramo

  const VERTICE = `
uniform vec3 uCamara, uEje, uArriba;
uniform float uDist, uLuz;
varying float vPaso, vAro;
varying vec3 vSitio;
`;
  // Se aplasta a lo largo del rayo que va de la cámara de la foto a cada punto: desde esa cámara nada se mueve, así que el
  // ramo plano y el ramo con volumen dibujan la misma foto. El alza es un resorte: sube, se pasa un poco y se asienta.
  // Lo más cercano y lo más hondo se separan primero del plano; así ninguna hoja de papel atraviesa a otra al levantarse.
  const LEVANTAR = `#include <begin_vertex>
{
  vec3 rayo = position - uCamara;
  float fondo = dot(rayo, uEje);
  vec3 enFoto = rayo * uDist / fondo;
  vec2 plano = vec2(dot(enFoto, cross(uEje, uArriba)), dot(enFoto, uArriba));
  vec2 lejos = (plano - vec2(0., .14)) * vec2(1., .92);
  float paso = uLuz + .20 * abs(uDist - fondo);
  vPaso = paso - length(lejos);
  vAro = (1. - smoothstep(.46, .58, length(lejos))) * smoothstep(-.36, -.20, lejos.y); // en la base se vería como una raya
  // El tallo se levanta en una pieza, y la franja del alza es ancha: con una angosta las flores salían estiradas, en embudo.
  lejos.y = max(lejos.y, -.30);
  float s = clamp((paso - length(lejos)) / .62, 0., 9.);
  float alza = 1. - exp(-3. * s) * (cos(5. * s) + .6 * sin(5. * s));
  transformed = uCamara + rayo * mix(uDist + (fondo - uDist) * .14, fondo, alza) / fondo;
  vSitio = position;
}`;
  const FRAGMENTO = `
uniform float uHora, uBrillo, uChispa;
varying float vPaso, vAro;
varying vec3 vSitio;
`;
  const ILUMINAR = `
if (uBrillo > 0.) {
  float linea = vAro * uChispa * exp(-vPaso * vPaso / .00007);
  float halo = (.2 + .8 * vAro) * uChispa * exp(-abs(vPaso) / .040);
  float estela = vPaso > 0. ? mix(smoothstep(0., .16, vPaso), 1., vAro) * uChispa * exp(-vPaso / .20) : 0.;
  vec3 celda = vSitio * 105.;
  float azar = fract(sin(dot(floor(celda), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float polvo = step(.94, azar) * smoothstep(.40, .10, length(fract(celda) - .5)) * estela * (.5 + .5 * sin(uHora * 14. + azar * 900.));
  // El oro tiñe en vez de sumarse: sumado, en el papel blanco se quemaba y la luz se perdía.
  vec3 oro = vec3(1., .60, .13);
  vec3 claro = vec3(1., .90, .62);
  vec3 luz = outgoingLight * (1. + estela * vec3(.28, .15, -.05));
  luz = mix(luz, oro, halo * .62);
  luz = mix(luz, claro, min(1., linea + polvo));
  outgoingLight = mix(outgoingLight, luz, uBrillo);
}
#include <opaque_fragment>`;

  function preparar(viewer, pose) {
    const llave = Object.getOwnPropertySymbols(viewer).find((s) => s.description === "scene");
    const escena = llave ? viewer[llave] : null;
    if (!escena || typeof escena.traverse !== "function" || typeof escena.queueRender !== "function") return null;
    const mallas = [];
    escena.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.name === "ramo") mallas.push(o); });
    if (mallas.length !== 1) return null; // con más de una, solo una tomaría volumen
    const ramo = mallas[0];

    const theta = pose.thetaDeg * RAD;
    const phi = pose.phiDeg * RAD;
    const hacia = [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)];
    const V = ramo.position.constructor;
    const uniformes = {
      uCamara: { value: new V(...pose.target.map((t, i) => t + hacia[i] * pose.radius)) },
      uEje: { value: new V(-hacia[0], -hacia[1], -hacia[2]) },
      uArriba: { value: new V(-Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)) },
      uDist: { value: pose.radius },
      uLuz: { value: LEJOS },
      uChispa: { value: 0 },
      uHora: { value: 0 },
      uBrillo: { value: 0 }
    };
    ramo.material.onBeforeCompile = (sombreador) => {
      Object.assign(sombreador.uniforms, uniformes);
      sombreador.vertexShader = VERTICE + sombreador.vertexShader.replace("#include <begin_vertex>", LEVANTAR);
      sombreador.fragmentShader = FRAGMENTO + sombreador.fragmentShader.replace("#include <opaque_fragment>", ILUMINAR);
    };
    ramo.material.customProgramCacheKey = () => "maca-foto-3d";
    ramo.material.needsUpdate = true;
    escena.queueRender();

    return {
      // `luz` es el círculo que levanta las flores: en 0 el ramo está plano, en 1 ya lo cubrió y sigue de largo mientras el
      // resorte se asienta. Con `luz` en null queda el ramo completo, sin brillo.
      revelar({ luz = 0, brillo = 0, hora = 0 } = {}) {
        uniformes.uLuz.value = luz === null ? LEJOS : -0.10 + 1.0 * luz;
        uniformes.uChispa.value = luz === null ? 0 : Math.min(1, luz * 18);
        uniformes.uBrillo.value = brillo;
        uniformes.uHora.value = hora;
        escena.queueRender();
      }
    };
  }

  window.MacaFotoA3D = { preparar };
})();
