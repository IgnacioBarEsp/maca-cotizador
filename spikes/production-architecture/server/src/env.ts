export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  /** Public Firebase project id; the web API key stays in the client and is not a secret. */
  FIREBASE_PROJECT_ID: string;
}

export interface DeviceContext {
  id: string;
  code: string;
  uid: string;
}
