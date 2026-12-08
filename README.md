# CURA — Personal HND App (GitHub Pages + Firebase)

## What Is Included
- `index.html`: Complete CURA app with:
  - **Biometric Solo-Owner Lock (WebAuthn):** Real device Fingerprint & Face ID registration on first launch, stored in Firebase Firestore so only your registered biometric key can enter.
  - **No PIN / Password Box:** Completely removed from the lock screen.
  - **Weekly Study Bible Verse:** Automatically rotates through 12 study-focused Bible verses once every 7 days.
  - **Clean AI Mode Core:** Minimalist CURA orb screen kept clean and ready for your future AI Mode upgrade.
- `firestore.rules`: Firebase Firestore security rules that allow claiming `cura_config/solo_owner` **only once**, blocking anyone else from overwriting it.

## Quick Setup (GitHub Pages + Firebase)
1. **Create a Firebase Project:**
   - Go to [Firebase Console](https://console.firebase.google.com/), create a project, and enable **Cloud Firestore**.
   - Paste the contents of `firestore.rules` into **Firestore Database -> Rules** and click **Publish**.
   - Go to **Project Settings -> Your Apps -> Web (`</>`)**, copy your `firebaseConfig`, and paste it into `index.html` where marked `YOUR_FIREBASE_API_KEY`.
2. **Upload to GitHub:**
   - Upload `index.html` to your GitHub repository.
   - Open **Settings -> Pages**, choose your branch (e.g. `main`), and save to get your `https://` GitHub link.
3. **First-Time Biometric Lock:**
   - Open your GitHub link on your phone (must be `https://`) and tap **Fingerprint** or **Face ID** once to permanently lock CURA to you.
