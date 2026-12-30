
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyBThUQZhM3CPoqDkQrox4962-LtevAPXHc",
    authDomain: "campus-reuse-hub-e724c.firebaseapp.com",
    projectId: "campus-reuse-hub-e724c",
    storageBucket: "campus-reuse-hub-e724c.firebasestorage.app",
    messagingSenderId: "19517892652",
    appId: "1:19517892652:web:a19fe2c5b99468b70c0989",
};

// Initialize Firebase
const app = getApps().length
    ? getApp()
    : initializeApp(firebaseConfig);

// Initialize Authentication
export const auth = getAuth(app);

export default app;
