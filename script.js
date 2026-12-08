// ============================================================
// 1. FIREBASE CONFIG FOR CURA-HND
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyCBuaHdPOxDMkevy1FfiAXO7Yc8lr_-kzE",
  authDomain: "cura-hnd.firebaseapp.com",
  projectId: "cura-hnd",
  storageBucket: "cura-hnd.firebasestorage.app",
  messagingSenderId: "615651303945",
  appId: "1:615651303945:web:e74187a947266c2f9c8ed8",
  measurementId: "G-CKFYBFM923"
};

let db = null;
let analytics = null;
try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  if (typeof firebase.analytics === "function") {
    analytics = firebase.analytics();
  }
} catch (e) {
  console.warn("Firebase initialization fallback:", e);
}

// ============================================================
// 2. WEEKLY STUDY SCRIPTURE PROMPTS (ROTATES EVERY 7 DAYS)
// ============================================================
const STUDY_VERSES = [
  { summary: "God can do far more than we ask or imagine, giving strength and vision beyond our limits.", ref: "Ephesians 3:20" },
  { summary: "Ask God generously for wisdom when you lack it, and it will be given to guide your learning.", ref: "James 1:5" },
  { summary: "Dedicate yourself to careful, diligent study so you handle truth and knowledge faithfully.", ref: "2 Timothy 2:15" },
  { summary: "Christ gives strength for every challenge and demand along the way.", ref: "Philippians 4:13" },
  { summary: "Trust God wholeheartedly rather than relying solely on your own limited understanding, and let Him guide your path.", ref: "Proverbs 3:5-6" },
  { summary: "True wisdom comes from God, bringing clear knowledge and sound understanding.", ref: "Proverbs 2:6" },
  { summary: "Commit your work to God and your plans and thoughts will be firmly established.", ref: "Proverbs 16:3" },
  { summary: "Be strong and courageous without fear, knowing God goes with you wherever you go.", ref: "Joshua 1:9" },
  { summary: "A discerning mind gathers knowledge, and attentive ears seek out understanding.", ref: "Proverbs 18:15" },
  { summary: "Put your full effort and focus into whatever task is in front of you.", ref: "Ecclesiastes 9:10" },
  { summary: "Do not grow weary in doing good work, for harvest and reward come in due time.", ref: "Galatians 6:9" },
  { summary: "God gives a spirit of power, love, and a disciplined, sound mind rather than fear.", ref: "2 Timothy 1:7" }
];

function renderWeeklyVerse() {
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  const currentWeekNumber = Math.floor(Date.now() / oneWeekMs);
  const verse = STUDY_VERSES[currentWeekNumber % STUDY_VERSES.length];
  document.getElementById("weeklyVerse").innerHTML =
    `<i>"${verse.summary}"</i><b>${verse.ref}</b><small>Weekly Study Verse • Changes Every Week</small>`;
}

// ============================================================
// 3. LIVE FRONT-CAMERA PREVIEW (getUserMedia)
// ============================================================
let cameraStream = null;

async function toggleCameraPreview() {
  const box = document.getElementById("cameraBox");
  if (!box.classList.contains("hidden")) {
    stopCameraPreview();
    return;
  }

  const caption = document.getElementById("cameraCaption");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    box.classList.remove("hidden");
    caption.textContent = "Front camera API unavailable in this browser or context.";
    return;
  }

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });
    const video = document.getElementById("cameraVideo");
    video.srcObject = cameraStream;
    box.classList.remove("hidden");
    caption.textContent = "Front camera active (visual preview only).";
  } catch (err) {
    box.classList.remove("hidden");
    caption.textContent = "Camera permission denied or no front camera available.";
  }
}

function stopCameraPreview() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
  const video = document.getElementById("cameraVideo");
  if (video) video.srcObject = null;
  document.getElementById("cameraBox").classList.add("hidden");
}

// ============================================================
// 4. WEBAUTHN SOLO OWNER LOCK:
//    - First time: both Fingerprint & Face ID are required
//    - Later unlocks: either Fingerprint OR Face ID works
// ============================================================
let ownerRecord = {
  is_registered: false,
  fingerprint_id: "",
  face_id: ""
};

let pendingSetup = {
  fingerprint_id: "",
  face_id: ""
};

function toast(t) {
  const el = document.getElementById("toast");
  el.innerText = t;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2400);
}

function bufToBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let str = "";
  for (let i = 0; i < bytes.byteLength; i++) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBuf(base64url) {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 ? "=".repeat(4 - (base64.length % 4)) : "";
  const bin = atob(base64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function updateSetupUI() {
  const checklist = document.getElementById("setupChecklist");
  const chipFinger = document.getElementById("chipFinger");
  const chipFace = document.getElementById("chipFace");
  const fingerBtn = document.getElementById("fingerBtn");
  const faceBtn = document.getElementById("faceBtn");
  const skipFaceBtn = document.getElementById("skipFaceBtn");
  const descEl = document.getElementById("lockDesc");
  const statusEl = document.getElementById("bioStatus");

  if (!ownerRecord.is_registered) {
    checklist.classList.remove("hidden");
    descEl.innerHTML = "<b>First-Time Solo Setup:</b> Register <b>both Fingerprint and Face ID</b> once. After setup, either one can unlock CURA.";

    if (pendingSetup.fingerprint_id) {
      chipFinger.textContent = "1. Fingerprint: Saved ✅";
      chipFinger.classList.add("done");
      fingerBtn.classList.add("done");
    } else {
      chipFinger.textContent = "1. Fingerprint: Required";
      chipFinger.classList.remove("done");
      fingerBtn.classList.remove("done");
    }

    if (pendingSetup.face_id) {
      chipFace.textContent = "2. Face ID: Saved ✅";
      chipFace.classList.add("done");
      faceBtn.classList.add("done");
    } else {
      chipFace.textContent = "2. Face ID: Required";
      chipFace.classList.remove("done");
      faceBtn.classList.remove("done");
    }

    if (pendingSetup.fingerprint_id && !pendingSetup.face_id) {
      skipFaceBtn.classList.remove("hidden");
      statusEl.innerText = "Fingerprint saved! Now tap FACE ID to complete both.";
    } else if (!pendingSetup.fingerprint_id) {
      skipFaceBtn.classList.add("hidden");
      statusEl.innerText = "Step 1 of 2: Tap FINGERPRINT to register";
    }
  } else {
    checklist.classList.add("hidden");
    skipFaceBtn.classList.add("hidden");
    fingerBtn.classList.remove("done");
    faceBtn.classList.remove("done");
    descEl.innerHTML = "Solo Owner Locked. Use <b>either your fingerprint or your face</b> to open CURA.";
    statusEl.innerText = "Tap fingerprint or face to unlock";
  }
}

async function createPasskey(accountLabel) {
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "CURA HND App" },
      user: {
        id: userId,
        name: accountLabel,
        displayName: "CURA Solo Owner"
      },
      pubKeyCredParams: [{ alg: -7, type: "public-key" }, { alg: -257, type: "public-key" }],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
        residentKey: "preferred"
      },
      timeout: 60000
    }
  });
  return bufToBase64Url(cred.rawId);
}

async function verifyPasskey(allowedIds, label) {
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const allowCredentials = allowedIds
    .filter(Boolean)
    .map(id => ({
      id: base64UrlToBuf(id),
      type: "public-key",
      transports: ["internal"]
    }));

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials,
      userVerification: "required",
      timeout: 60000
    }
  });

  const returnedId = bufToBase64Url(assertion.rawId);
  if (!allowedIds.includes(returnedId)) {
    throw new Error(`${label} credential did not match solo owner`);
  }
  return returnedId;
}

async function finalizeOwnerRegistration() {
  const finalRecord = {
    is_registered: true,
    fingerprint_id: pendingSetup.fingerprint_id,
    face_id: pendingSetup.face_id,
    registered_at: new Date().toISOString()
  };

  if (db) {
    await db.collection("cura_config").doc("solo_owner").set(finalRecord);
  }
  localStorage.setItem("cura_solo_owner", JSON.stringify(finalRecord));
  ownerRecord = finalRecord;
  updateSetupUI();
  document.getElementById("bioStatus").innerText = "✅ Both biometrics registered! Either one can unlock CURA.";
  toast("CURA locked to you permanently ✅");
  setTimeout(openMainApp, 650);
}

async function completeSetupWithoutFace() {
  if (!pendingSetup.fingerprint_id) {
    toast("Register Fingerprint first 👆");
    return;
  }
  pendingSetup.face_id = pendingSetup.fingerprint_id;
  try {
    await finalizeOwnerRegistration();
  } catch (err) {
    document.getElementById("bioStatus").innerText = "❌ Could not save registration. Check connection.";
  }
}

async function loadOwnerState() {
  const statusEl = document.getElementById("bioStatus");
  try {
    if (db) {
      const snap = await db.collection("cura_config").doc("solo_owner").get();
      if (snap.exists && snap.data().is_registered) {
        const d = snap.data();
        ownerRecord = {
          is_registered: true,
          fingerprint_id: d.fingerprint_id || d.credential_id || "",
          face_id: d.face_id || d.credential_id || ""
        };
      }
    }

    if (!ownerRecord.is_registered) {
      const savedLocal = localStorage.getItem("cura_solo_owner");
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal);
        if (parsed && parsed.is_registered) ownerRecord = parsed;
      }
    }

    updateSetupUI();
  } catch (err) {
    updateSetupUI();
    statusEl.innerText = "Tap fingerprint or face to unlock";
  }
}

async function handleBiometric(method) {
  const btn = method === "fingerprint" ? document.getElementById("fingerBtn") : document.getElementById("faceBtn");
  const statusEl = document.getElementById("bioStatus");
  const label = method === "fingerprint" ? "Fingerprint" : "Face ID";

  if (!window.PublicKeyCredential) {
    statusEl.innerText = "❌ Biometrics require HTTPS (GitHub Pages) & a supported browser.";
    return;
  }

  btn.classList.add("active");
  if (navigator.vibrate) navigator.vibrate(70);

  try {
    if (!ownerRecord.is_registered) {
      if (method === "fingerprint") {
        statusEl.innerText = "Step 1/2: Registering Fingerprint...";
        pendingSetup.fingerprint_id = await createPasskey("cura-fingerprint@solo.hnd");
        updateSetupUI();
        if (!pendingSetup.face_id) {
          statusEl.innerText = "✅ Fingerprint saved! Now tap FACE ID (Step 2/2).";
          toast("Fingerprint saved • Now scan Face ID");
          return;
        }
      } else {
        statusEl.innerText = "Step 2/2: Registering Face ID...";
        pendingSetup.face_id = await createPasskey("cura-faceid@solo.hnd");
        updateSetupUI();
        if (!pendingSetup.fingerprint_id) {
          statusEl.innerText = "✅ Face ID saved! Now tap FINGERPRINT (Step 1/2).";
          toast("Face ID saved • Now scan Fingerprint");
          return;
        }
      }

      await finalizeOwnerRegistration();
      return;
    }

    statusEl.innerText = `Verifying ${label}...`;
    const allowedIds = method === "fingerprint"
      ? [ownerRecord.fingerprint_id, ownerRecord.face_id]
      : [ownerRecord.face_id, ownerRecord.fingerprint_id];

    await verifyPasskey(allowedIds, label);
    statusEl.innerText = "✅ Verified! Welcome back!";
    toast(`Unlocked with ${label} ✅`);
    setTimeout(openMainApp, 450);
  } catch (err) {
    btn.classList.remove("active");
    document.getElementById("lockScreen").classList.add("vibrate");
    setTimeout(() => document.getElementById("lockScreen").classList.remove("vibrate"), 300);
    if (!ownerRecord.is_registered && method === "face") {
      statusEl.innerText = "❌ Face scan failed or unavailable on this phone. Tap 'Device has no Face ID' below if needed.";
    } else {
      statusEl.innerText = "❌ Not recognized or cancelled. Only the registered owner can enter.";
    }
  }
}

function openMainApp() {
  stopCameraPreview();
  document.getElementById("lockScreen").classList.add("hidden");
  document.getElementById("mainApp").classList.remove("hidden");
}

function lockApp() {
  stopCameraPreview();
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("lockScreen").classList.remove("hidden");
  document.getElementById("fingerBtn").classList.remove("active");
  document.getElementById("faceBtn").classList.remove("active");
  updateSetupUI();
  document.getElementById("bioStatus").innerText = "Tap fingerprint or face to unlock";
  toast("CURA locked 🔒");
}

renderWeeklyVerse();
loadOwnerState();
