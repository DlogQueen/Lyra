# Relay

Run a conversation between two free OpenRouter models. Pick a topic or leave it blank, select a style, and press **Start conversation**. OpenRouter access requires internet and your own key. The six-turn sample works offline once the app has loaded.

## Run on Android

1. Place the relay-web folder in Downloads and name it Relay. Open Termux with Python installed. To install Python, run `pkg install python`.
2. If Termux lacks access to Downloads, run `termux-setup-storage` and grant file access.
3. Run `python ~/storage/downloads/Relay/serve.py`. If the folder was renamed or nested during extraction, use the actual path to serve.py.
4. Open http://127.0.0.1:8642/ in Chrome on the same device. Use **Install** or the browser menu to add Relay to the home screen. The local launcher must be running to load a fresh copy.
5. Choose **Load .txt** to select your key file locally or paste a key from https://openrouter.ai/keys. Never put a key into Git. Tap **Find free models** to change the pair or let Relay pick.
6. Keep Relay in the foreground. **Save** exports the transcript to a text file. Save before reloading or starting over. Stop the launcher in Termux with Ctrl+C.

## Desktop

Run `python3 serve.py` in this folder. The launcher serves only the app assets on the loopback address. It never handles OpenRouter requests. Use Chrome or another modern browser.

## Git

Clone the branch and open the app folder.

    git clone --single-branch -b relay-web https://github.com/DlogQueen/Lyra.git
    cd Lyra/relay-web
    python3 serve.py

## Hosting

The app is static. Publish index.html, relay.js, sw.js, manifest.webmanifest, icon-192.png, and icon-512.png together at the root of a dedicated HTTPS origin. No build command is required. vercel.json supplies security headers for Vercel. Do not upload local credentials or chats. Increment the cache name in sw.js when updating shell assets.

## Behavior and privacy

Each turn sends the topic and up to 11 recent messages directly from the browser to OpenRouter. Its providers process these requests. Only free variants with zero listed input and output prices are eligible. The requests also cap prompt, completion, and per-request prices at zero. There is no paid fallback. A rate limit can interrupt a chat. Use Retry turn after the indicated delay.

The service worker caches only static assets. The app keeps the key and conversation in memory. Device speech synthesis may use network services. Browser suspension can interrupt a session. Optional speech and install prompts depend on the browser.
