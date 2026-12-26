import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
export const activeFirebaseProjectId = firebaseConfig.projectId || "";

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
  }
  return cachedAuth;
}

export function mapFirebaseErrorMessage(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Invalid email or password. Check your credentials and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 8 characters with uppercase and digits.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a minute before retrying.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before finishing.";
    case "auth/unauthorized-domain":
      return `Domain "${typeof window !== "undefined" ? window.location.hostname : "app"}" is not yet authorized in Firebase Console -> Authentication -> Authorized domains. Email/Password and Demo Operator work right away.`;
    case "auth/network-request-failed":
      return "Network error contacting Firebase. Check your connection.";
    default:
      return err instanceof Error ? err.message : "Authentication failed. Please try again.";
  }
}

export interface FirebaseUserSummary {
  email: string;
  full_name: string;
  uid: string;
  photoURL?: string | null;
  emailVerified?: boolean;
  provider?: string;
  redirected?: boolean;
}

function toSummary(u: User): FirebaseUserSummary {
  return {
    email: u.email || "",
    full_name: u.displayName || u.email?.split("@")[0] || "EcoSync Operator",
    uid: u.uid,
    photoURL: u.photoURL,
    emailVerified: u.emailVerified,
    provider: u.providerData?.[0]?.providerId || "firebase",
  };
}

export function subscribeFirebaseAuth(cb: (user: FirebaseUserSummary | null) => void): () => void {
  const auth = getFirebaseAuth();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, (user) => {
    cb(user ? toSummary(user) : null);
  });
}

export async function signInWithFirebaseGoogle(rememberMe = true): Promise<FirebaseUserSummary | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;

  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const cred = await signInWithPopup(auth, provider);
    return toSummary(cred.user);
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/popup-blocked") {
      await signInWithRedirect(auth, provider);
      return { email: "", full_name: "", uid: "", redirected: true };
    }
    throw new Error(mapFirebaseErrorMessage(err));
  }
}

export async function completeFirebaseGoogleRedirect(): Promise<FirebaseUserSummary | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  const cred = await getRedirectResult(auth);
  if (!cred?.user) return null;
  return toSummary(cred.user);
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string,
  rememberMe = true,
): Promise<FirebaseUserSummary | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return toSummary(cred.user);
}

export async function registerWithFirebaseEmail(
  email: string,
  password: string,
  fullName?: string,
): Promise<FirebaseUserSummary | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName?.trim()) {
    try {
      await updateProfile(cred.user, { displayName: fullName.trim() });
    } catch {
      // non-fatal
    }
  }
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // non-fatal if rate-limited
  }
  return toSummary(cred.user);
}

export async function sendFirebasePasswordReset(email: string): Promise<boolean> {
  const auth = getFirebaseAuth();
  if (!auth) return false;
  await sendPasswordResetEmail(auth, email.trim());
  return true;
}

export async function resendFirebaseVerification(): Promise<boolean> {
  const auth = getFirebaseAuth();
  if (!auth?.currentUser) return false;
  await reload(auth.currentUser);
  if (auth.currentUser.emailVerified) return true;
  await sendEmailVerification(auth.currentUser);
  return true;
}

export async function updateFirebaseDisplayProfile(displayName?: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth?.currentUser) return;
  if (displayName?.trim()) {
    await updateProfile(auth.currentUser, { displayName: displayName.trim() });
  }
}

export async function signOutFirebase(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
}
