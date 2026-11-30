/* Web app config for the edgarallanmusic-b571d Firebase project.
   These are public client identifiers. Firestore rules live in firestore.rules. */

export const firebaseConfig = {
  apiKey: "AIzaSyDpHH-Riz6tgvPQUF22OMNdnjX4wPCHNaI",
  authDomain: "edgarallanmusic-b571d.firebaseapp.com",
  projectId: "edgarallanmusic-b571d",
  storageBucket: "edgarallanmusic-b571d.firebasestorage.app",
  messagingSenderId: "81067086223",
  appId: "1:81067086223:web:aec9a935069856b4cdfbfa"
};

export function firebaseReady() {
  const keys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  return keys.every(function (key) {
    const value = firebaseConfig[key];
    return typeof value === "string" && value.length > 0 && value.indexOf("TODO") !== 0;
  });
}
