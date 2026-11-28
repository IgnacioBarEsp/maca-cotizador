const required = ['EXPO_PUBLIC_FIREBASE_API_KEY', 'EXPO_PUBLIC_API_URL'];
const missing = required.filter((name) => !process.env[name]?.trim());

if (missing.length > 0) {
  console.error(`Faltan variables para publicar la web: ${missing.join(', ')}.`);
  process.exitCode = 1;
}
