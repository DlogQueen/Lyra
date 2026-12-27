# Lyra for Android
Minimum Android 8. Use a current Android System WebView. Build the trained viewer from the repository root per README or use an existing trusted seed 137 export. Node 24 can check the Companion using companion/test.js. Use Linux with JDK 21, Python 3, zip, Android build tools 35 and platform 35. Set BT and PLATFORM to the absolute directories containing aapt and android.jar. Set KEYSTORE to a private keystore with a single signing key and LYRA_PASS to its password. Keep both private and retain for updates.

    cd android
    bash build.sh ../run/Lyra.html /tmp/Lyra.apk

The APK wraps a local web app. Choose a new passphrase or restore an encrypted journal via the initial screen. Under Updates & reminders set a time and allow Android notifications. Reminders may be delayed and do not train the model. Keep encrypted backups outside the app before uninstalling. No Internet permission. The app requests notification and boot access to restore the daily alarm. Development builds need device validation for the file chooser, lock, reminder and restart behavior.
