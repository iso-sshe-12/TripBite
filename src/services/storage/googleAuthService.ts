import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../../firebase-applet-config.json';
import { CONFIG } from '../../config/appConfig';
import type { UserProfile } from './types';

// เก็บ Access Token ในหน่วยความจำเท่านั้น (ห้ามเก็บใน localStorage / sessionStorage เพื่อความปลอดภัย)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
CONFIG.SCOPES.forEach((scope) => {
  provider.addScope(scope);
});
provider.setCustomParameters({
  prompt: 'select_account',
});

export interface AuthSessionResult {
  user: UserProfile;
  accessToken: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

function mapFirebaseUser(user: User): UserProfile {
  return {
    name: user.displayName || 'ผู้ใช้งาน Google',
    email: user.email || '',
    photoUrl: user.photoURL || undefined,
  };
}

/**
 * ตรวจสอบสถานะการล็อกอินตอนเปิดแอป
 * หากมี session เดิมแต่ไม่มี access token ใน memory จะให้ผู้ใช้ยืนยันตัวตนใหม่เพื่อความปลอดภัย
 */
export function initAuthListener(
  onAuthSuccess: (user: UserProfile, token: string) => void,
  onAuthMissing: () => void
): () => void {
  if (CONFIG.AUTH_MODE === 'gis') {
    onAuthMissing();
    return () => {};
  }

  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      onAuthSuccess(mapFirebaseUser(user), cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onAuthMissing();
    }
  });
}

/**
 * Sign in ผ่าน Google Identity Services โดยตรง (สำหรับ GitHub Pages ที่วาง Client ID เอง)
 */
async function signInWithGIS(): Promise<AuthSessionResult> {
  if (
    !CONFIG.GOOGLE_CLIENT_ID ||
    CONFIG.GOOGLE_CLIENT_ID.startsWith('YOUR_GOOGLE_CLIENT_ID')
  ) {
    throw new Error('กรุณาใส่ GOOGLE_CLIENT_ID ในไฟล์ src/config/appConfig.ts ก่อนใช้งาน');
  }

  if (!window.google?.accounts?.oauth2) {
    throw new Error('กำลังโหลด Google Identity Services กรุณาลองใหม่อีกครั้ง');
  }

  return new Promise<AuthSessionResult>((resolve, reject) => {
    const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      scope: `${CONFIG.SCOPES.join(' ')} openid email profile`,
      callback: async (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error || 'ไม่สามารถรับสิทธิ์เข้าถึง Google Drive ได้'));
          return;
        }
        const token = response.access_token;
        cachedAccessToken = token;

        // ดึงข้อมูลโปรไฟล์พื้นฐานจาก Google UserInfo (ถ้ามี)
        let profile: UserProfile = { name: 'ผู้ใช้งาน Google Drive', email: '' };
        try {
          const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const info = await res.json();
            profile = {
              name: info.name || 'ผู้ใช้งาน Google Drive',
              email: info.email || '',
              photoUrl: info.picture || undefined,
            };
          }
        } catch {
          // ใช้งานต่อได้แม้ไม่ได้โหลดรูปโปรไฟล์
        }

        resolve({ user: profile, accessToken: token });
      },
    });

    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

/**
 * กดปุ่ม Sign in with Google (ต้องเรียกจาก User Click Event เท่านั้น)
 */
export async function signInWithGoogle(): Promise<AuthSessionResult> {
  if (CONFIG.AUTH_MODE === 'gis') {
    return signInWithGIS();
  }

  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ไม่พบ Access Token จากการยืนยันตัวตน กรุณาลองใหม่อีกครั้ง');
    }
    cachedAccessToken = credential.accessToken;
    return {
      user: mapFirebaseUser(result.user),
      accessToken: credential.accessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export function getInMemoryAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearInMemoryAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogle(): Promise<void> {
  const tokenToRevoke = cachedAccessToken;
  cachedAccessToken = null;

  if (CONFIG.AUTH_MODE === 'gis') {
    if (tokenToRevoke && window.google?.accounts?.oauth2?.revoke) {
      window.google.accounts.oauth2.revoke(tokenToRevoke);
    }
    return;
  }

  await signOut(auth);
}
