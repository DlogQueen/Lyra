# Lyra offline sound journal

Build with Python 3 from a trusted, generated G0 seed 137 viewer. Use a new output path. Keep the original practice notebook separate.

    python build_journal.py run/Lyra.html run/Lyra-Journal.html
    node verify.js run/Lyra-Journal.html
    node test_journal.js run/Lyra-Journal.html

Node 24 runs the simulated DOM tests. The optional browser smoke test needs Playwright Python with Chromium installed. Run python test_journal.py run/Lyra-Journal.html.

Open locally in a browser with Web Crypto and local storage. Choose a unique passphrase, confirm each lesson, and export the encrypted backup before changing browsers, devices or filenames. To restore, open an unused journal location, choose the file under Restore, then enter the original passphrase. A new copy may have separate storage. There is no password recovery. No name lessons are automatically imported from practice. Voice output is optional and depends on device speech services.

The latest approved name per pitch determines recall. Corrections retain old labels. Only the last 50 entries appear on screen. All saved entries are in the encrypted export. Network weights and the training database stay unchanged.

The browser re-encrypts the full lesson list at each save. Use one tab. Unlocks persist until lock or a five-minute idle timer, which may be delayed in background tabs. Lock manually before leaving the device. Anyone with an unlocked page can approve lessons. The local failed-unlock log holds up to 50 timestamps outside the encrypted backup. Browser storage can be erased or rolled back. This is a private rehearsal notebook, not a trusted multi-user audit service. Keep the original research history independently backed up.
