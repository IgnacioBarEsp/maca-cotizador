// Identidad de la app según APP_VARIANT. app.json describe producción (com.residencia.maca) y queda igual.
// APP_VARIANT=qa da la app de pruebas: otro paquete (com.residencia.maca.qa), otro nombre e ícono, para
// que conviva con producción en el mismo teléfono y nunca se instale encima de ella.
// Sin APP_VARIANT, o con APP_VARIANT=produccion, la configuración es la de app.json.
const { createHash } = require('node:crypto');
const PRODUCTION_ID = 'com.residencia.maca';
const QA_ID = `${PRODUCTION_ID}.qa`;
const AISLADO_ID_PREFIX = `${PRODUCTION_ID}.w`;
const WORKSHOP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const VARIANTS = ['produccion', 'qa', 'aislado'];

function isCanonicalApiOrigin(value) {
  if (typeof value !== 'string' || value.length === 0 || /\s/.test(value)) return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.origin !== value) return false;
  if (url.username !== '' || url.password !== '' || url.port !== '' || url.search !== '' || url.hash !== '') return false;
  if (url.pathname !== '/') return false;
  const hostname = url.hostname;
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(hostname)) return false;
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname)) return false;
  return true;
}

function readIsolatedEnv(env) {
  const workshopId = env.WORKSHOP_ID;
  if (typeof workshopId !== 'string' || !WORKSHOP_ID_PATTERN.test(workshopId)) {
    throw new Error('WORKSHOP_ID inválido para APP_VARIANT=aislado.');
  }
  const apiOrigin = env.EXPO_PUBLIC_API_URL;
  if (!isCanonicalApiOrigin(apiOrigin)) {
    throw new Error('EXPO_PUBLIC_API_URL debe ser un origen https canónico sin ruta para APP_VARIANT=aislado.');
  }
  const firebaseApiKey = env.EXPO_PUBLIC_FIREBASE_API_KEY;
  if (typeof firebaseApiKey !== 'string' || firebaseApiKey.trim() === '') {
    throw new Error('EXPO_PUBLIC_FIREBASE_API_KEY no puede estar vacío para APP_VARIANT=aislado.');
  }
  if (/\s/.test(firebaseApiKey)) {
    throw new Error('EXPO_PUBLIC_FIREBASE_API_KEY no puede contener espacios para APP_VARIANT=aislado.');
  }
  const publicWorkshopId = env.EXPO_PUBLIC_WORKSHOP_ID;
  if (publicWorkshopId !== workshopId) {
    throw new Error('EXPO_PUBLIC_WORKSHOP_ID debe coincidir con WORKSHOP_ID para APP_VARIANT=aislado.');
  }
  return { workshopId, apiOrigin, firebaseApiKey };
}

function isolatedApplicationId({ workshopId, apiOrigin, firebaseApiKey }) {
  const digest = createHash('sha256')
    .update(JSON.stringify([workshopId, apiOrigin, firebaseApiKey]), 'utf8')
    .digest('hex');
  return `${AISLADO_ID_PREFIX}${digest.slice(0, 32)}`;
}

function withoutSharedKeychain(entitlements) {
  if (entitlements === undefined || entitlements === null) return entitlements;
  if (typeof entitlements !== 'object' || Array.isArray(entitlements)) return entitlements;
  const { 'keychain-access-groups': _shared, ...rest } = entitlements;
  return rest;
}

function applyVariant(config, variant, env = process.env) {
  const name = variant === undefined || variant === '' ? 'produccion' : variant;
  if (!VARIANTS.includes(name)) {
    throw new Error(`APP_VARIANT debe ser ${VARIANTS.join(' o ')}; recibí «${variant}».`);
  }
  if (config.android?.package !== PRODUCTION_ID || config.ios?.bundleIdentifier !== PRODUCTION_ID) {
    throw new Error(`app.json debe conservar ${PRODUCTION_ID} como paquete de producción.`);
  }
  const environment = env ?? process.env;
  if (
    name !== 'aislado' &&
    (environment.WORKSHOP_ID !== undefined ||
      environment.WORKSHOP_PACKAGE !== undefined ||
      environment.EXPO_PUBLIC_WORKSHOP_ID !== undefined)
  ) {
    throw new Error('WORKSHOP_ID, WORKSHOP_PACKAGE y EXPO_PUBLIC_WORKSHOP_ID solo se permiten con APP_VARIANT=aislado.');
  }
  if (name === 'produccion') return config;
  if (name === 'aislado') {
    if (config.android?.allowBackup !== undefined && config.android.allowBackup !== false) {
      throw new Error('APP_VARIANT=aislado exige android.allowBackup=false.');
    }
    const identity = readIsolatedEnv(environment);
    const applicationId = isolatedApplicationId(identity);
    if (environment.WORKSHOP_PACKAGE !== applicationId) {
      throw new Error('WORKSHOP_PACKAGE debe coincidir con el paquete derivado para APP_VARIANT=aislado.');
    }
    const ios = { ...config.ios, bundleIdentifier: applicationId };
    if (config.ios.entitlements !== undefined) {
      ios.entitlements = withoutSharedKeychain(config.ios.entitlements);
    }
    return {
      ...config,
      ios,
      android: { ...config.android, package: applicationId, allowBackup: false },
      updates: { ...config.updates, enabled: false },
    };
  }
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
