/* TODO: Create a Firebase project, enable Cloud Firestore, and paste the
   web app config below. Steps are in the README, under "The Raven's Gambit".
   Leave every value as TODO until then. The page shows the starting
   position and does not open the shared board. */

export const firebaseConfig = {
  apiKey: "TODO",
  authDomain: "TODO",
  projectId: "TODO",
  storageBucket: "TODO",
  messagingSenderId: "TODO",
  appId: "TODO"
};

export function firebaseReady() {
  const keys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  return keys.every(function (key) {
    const value = firebaseConfig[key];
    return typeof value === "string" && value.length > 0 && value.indexOf("TODO") !== 0;
  });
}
