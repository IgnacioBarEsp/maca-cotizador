// Identidad de la app según APP_VARIANT. app.json describe producción (com.residencia.maca) y queda igual.
// APP_VARIANT=qa da la app de pruebas: otro paquete (com.residencia.maca.qa), otro nombre e ícono, para
// que conviva con producción en el mismo teléfono y nunca se instale encima de ella.
// Sin APP_VARIANT, o con APP_VARIANT=produccion, la configuración es la de app.json.
const PRODUCTION_ID = 'com.residencia.maca';
const QA_ID = `${PRODUCTION_ID}.qa`;
const VARIANTS = ['produccion', 'qa'];

function applyVariant(config, variant) {
  const name = variant === undefined || variant === '' ? 'produccion' : variant;
  if (!VARIANTS.includes(name)) {
    throw new Error(`APP_VARIANT debe ser ${VARIANTS.join(' o ')}; recibí «${variant}».`);
  }
  if (config.android?.package !== PRODUCTION_ID || config.ios?.bundleIdentifier !== PRODUCTION_ID) {
    throw new Error(`app.json debe conservar ${PRODUCTION_ID} como paquete de producción.`);
  }
  if (name === 'produccion') return config;
  const { monochromeImage: _themed, ...adaptiveIcon } = config.android.adaptiveIcon ?? {};
  return {
    ...config,
    name: 'MACA pruebas',
    icon: './assets/qa/icon.png',
    ios: { ...config.ios, bundleIdentifier: QA_ID },
    android: {
      ...config.android,
      package: QA_ID,
      // Sin ícono monocromo: con los íconos temáticos de Android las dos apps se verían iguales.
      adaptiveIcon: { ...adaptiveIcon, backgroundColor: '#3B3632', backgroundImage: './assets/qa/android-icon-background.png' },
    },
  };
}

module.exports = ({ config }) => applyVariant(config, process.env.APP_VARIANT);
module.exports.applyVariant = applyVariant;
module.exports.PRODUCTION_ID = PRODUCTION_ID;
module.exports.QA_ID = QA_ID;
