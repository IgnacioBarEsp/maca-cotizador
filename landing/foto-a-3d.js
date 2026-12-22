/* De la foto al 3D (#675, galería L-15).
   Cada ramo trae dos pinturas sobre la misma malla: «frente», la foto tal cual, y «giro», la pintura completa. También trae
   dos formas: la de siempre y la que calca la foto (_DESPL). Aquí se mezclan según el ángulo de la cámara, y aquí la foto
   toma volumen: el ramo empieza aplastado sobre el plano de la foto, donde se ve idéntico a ella; una línea dorada lo recorre
   y después la luz se abre desde el centro y levanta cada flor al pasar. Si el visor o el modelo no lo permiten, `preparar`
   devuelve null y app.js usa el barrido anterior. */
(() => {
  "use strict";

  const RAD = Math.PI / 180;
  const LEJOS = 50; // la luz ya pasó por todo el ramo

  // `invariant`: las dos pinturas se dibujan con programas distintos y deben caer en la misma profundidad, o saldrían moteadas.
  const VERTICE = `
invariant gl_Position;
attribute vec3 _despl;
uniform vec3 uCamara, uEje, uArriba;
uniform float uDist, uForma, uLuz;
varying float vPaso, vAlza, vAltura;
varying vec3 vSitio;
`;
  // Se aplasta a lo largo del rayo que va de la cámara de la foto a cada punto: desde esa cámara nada se mueve, así que el
  // ramo plano y el ramo con volumen dibujan la misma foto. El alza es un resorte: sube, se pasa un poco y se asienta.
  // Lo más cercano y lo más hondo se separan primero del plano; así ninguna hoja de papel atraviesa a otra al levantarse.
  const LEVANTAR = `#include <begin_vertex>
{
  vec3 rayo = position + _despl - uCamara;
  float fondo = dot(rayo, uEje);
  vec3 enFoto = rayo * uDist / fondo;
  vec3 lado = cross(uEje, uArriba);
  vec2 plano = vec2(dot(enFoto, lado), dot(enFoto, uArriba));
  float relieve = uDist - fondo;
  vec2 lejos = (plano - vec2(0., .14)) * vec2(1., .92);
  float paso = uLuz + .20 * abs(relieve);
  vAltura = plano.y + .30 * relieve;
  vPaso = paso - length(lejos);
  // El tallo se levanta en una pieza, y la franja del alza es ancha: con una angosta las flores salían estiradas, en embudo.
  lejos.y = max(lejos.y, -.30);
  float s = clamp((paso - length(lejos)) / .62, 0., 9.);
  vAlza = 1. - exp(-3. * s) * (cos(5. * s) + .6 * sin(5. * s));
  vec3 punto = position + _despl * mix(1., uForma, clamp(vAlza, 0., 1.)) - uCamara;
  float hondo = dot(punto, uEje);
  transformed = uCamara + punto * mix(uDist + (hondo - uDist) * .14, hondo, vAlza) / hondo;
  vSitio = position;
}`;
  const FRAGMENTO = `
uniform float uFoto, uHora, uBrillo, uLinea, uEscaneo, uChispa, uPenumbra;
varying float vPaso, vAlza, vAltura;
varying vec3 vSitio;
`;
  const ILUMINAR = `
if (uBrillo > 0.) {
  float linea = uChispa * exp(-vPaso * vPaso / .00007);
  float halo = uChispa * exp(-abs(vPaso) / .040);
  float estela = vPaso > 0. ? uChispa * exp(-vPaso / .20) : 0.;
  vec3 celda = vSitio * 105.;
  float azar = fract(sin(dot(floor(celda), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float polvo = step(.94, azar) * smoothstep(.40, .10, length(fract(celda) - .5)) * estela * (.5 + .5 * sin(uHora * 14. + azar * 900.));
  // El oro tiñe en vez de sumarse: sumado, en el papel blanco se quemaba y la línea se perdía.
  vec3 oro = vec3(1., .60, .13);
  vec3 claro = vec3(1., .90, .62);
  float tras = vAltura - uLinea; // la línea baja; arriba de ella la foto ya quedó en penumbra
  float cola = tras > 0. ? exp(-tras / .11) : 0.;
  float hilos = smoothstep(.70, 1., sin(vAltura * 230.)) * cola;
  vec3 luz = outgoingLight * (vPaso > 0. ? 1. : mix(1., uPenumbra, smoothstep(0., .25, tras)));
  luz *= 1. + estela * vec3(.28, .15, -.05);
  luz = mix(luz, oro, uEscaneo * max(exp(-abs(tras) / .028) * .62, hilos * .5));
  luz = mix(luz, claro, uEscaneo * exp(-tras * tras / .00005));
  luz = mix(luz, oro, halo * .62);
  luz = mix(luz, claro, min(1., linea + polvo));
  outgoingLight = mix(outgoingLight, luz, uBrillo);
}
`;

  function preparar(viewer, pose) {
    const llave = Object.getOwnPropertySymbols(viewer).find((s) => s.description === "scene");
    const escena = llave ? viewer[llave] : null;
    if (!escena || typeof escena.traverse !== "function" || typeof escena.queueRender !== "function") return null;
    const mallas = [];
    escena.traverse((o) => { if (o.isMesh && o.geometry.attributes._despl && o.material && o.material.isMeshBasicMaterial) mallas.push(o); });
    const frente = mallas.find((o) => o.material.name === "frente");
    if (!frente || mallas.length < 2) return null;

    const theta = pose.thetaDeg * RAD;
    const phi = pose.phiDeg * RAD;
    const hacia = [Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta)];
    const V = frente.position.constructor;
    const uniformes = {
      uCamara: { value: new V(...pose.target.map((t, i) => t + hacia[i] * pose.radius)) },
      uEje: { value: new V(-hacia[0], -hacia[1], -hacia[2]) },
      uArriba: { value: new V(-Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)) },
      uDist: { value: pose.radius },
      uForma: { value: 1 },
      uFoto: { value: 1 },
      uLuz: { value: LEJOS },
      uLinea: { value: 0 },
      uEscaneo: { value: 0 },
      uChispa: { value: 0 },
      uPenumbra: { value: document.body.dataset.atmosphere === "dia" ? .86 : .78 }, // sobre crema, más sombra se ve gris
      uHora: { value: 0 },
      uBrillo: { value: 0 }
    };
    for (const malla of mallas) {
      const esFrente = malla === frente;
      malla.material.onBeforeCompile = (sombreador) => {
        Object.assign(sombreador.uniforms, uniformes);
        sombreador.vertexShader = VERTICE + sombreador.vertexShader.replace("#include <begin_vertex>", LEVANTAR);
        sombreador.fragmentShader = FRAGMENTO + sombreador.fragmentShader.replace("#include <opaque_fragment>",
          `${ILUMINAR}${esFrente ? "diffuseColor.a = mix(1., uFoto, clamp(vAlza, 0., 1.));\n" : ""}#include <opaque_fragment>`);
      };
      malla.material.customProgramCacheKey = () => `maca-foto-3d-${esFrente ? "frente" : "giro"}`;
      malla.material.needsUpdate = true;
    }

    const baja = (x, a, b) => {
      const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return 1 - k * k * (3 - 2 * k);
    };
    // En el ángulo de la foto se ve la foto; al apartarse entra la pintura completa, y la malla vuelve a su forma. Mientras el
    // ramo florece (`amplio` en 1) la foto aguanta más ángulo: si no, las flores saldrían con la otra pintura y no con la suya.
    let amplio = 0;
    function mirar() {
      const o = viewer.getCameraOrbit();
      const coseno = Math.sin(o.phi) * Math.sin(phi) * Math.cos(o.theta - theta) + Math.cos(o.phi) * Math.cos(phi);
      const grados = Math.acos(Math.min(1, Math.max(-1, coseno))) / RAD;
      uniformes.uFoto.value = baja(grados, 3 + 13 * amplio, 14 + 12 * amplio);
      uniformes.uForma.value = baja(grados, 3 + 13 * amplio, 22 + 8 * amplio);
      frente.visible = uniformes.uLuz.value < LEJOS || uniformes.uFoto.value > 0;
    }
    frente.material.forceSinglePass = true; // basta un dibujo: la profundidad ya la puso «giro», que es la misma malla
    viewer.addEventListener("camera-change", mirar);
    mirar();
    escena.queueRender(); // si nada se mueve (menos movimiento), el visor no pediría el cuadro con la foto

    return {
      // `escaneo` va de 0 a 1 y es la línea que baja por la foto. `luz` es el círculo que levanta las flores: en 1 ya cubrió el
      // ramo y sigue de largo mientras el resorte se asienta. Con `luz` en null queda el ramo completo, sin brillo.
      revelar({ escaneo = 0, luz = 0, brillo = 0, hora = 0, retener = 0 } = {}) {
        amplio = retener;
        uniformes.uLuz.value = luz === null ? LEJOS : -0.10 + 1.0 * luz;
        uniformes.uChispa.value = luz === null ? 0 : Math.min(1, luz * 18);
        uniformes.uLinea.value = 0.80 - 1.62 * escaneo;
        uniformes.uEscaneo.value = Math.min(1, escaneo * 12, (1 - escaneo) * 12);
        uniformes.uBrillo.value = brillo;
        uniformes.uHora.value = hora;
        mirar();
        escena.queueRender();
      }
    };
  }

  window.MacaFotoA3D = { preparar };
})();
