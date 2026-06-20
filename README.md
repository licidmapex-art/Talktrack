# TalkTrack

A fun, kid-friendly mobile web app to track speaking time for up to 8 participants.

Tap a big button when someone starts talking — tap again (or tap someone else) to stop. Smaller "Oops zone" buttons count rule-breaking incidents.

## Features

- Up to 8 participants with custom names and fun emoji avatars
- Exclusive toggle timing (only one speaker at a time)
- Customizable transgression buttons (e.g. "Talked without registering")
- **English, Dutch, and French** — switch language in settings
- **Talk pie** — live donut chart in the center comparing speaking time
- One continuous session — timers persist when you reload the page
- Works on phones and tablets — add to home screen for a full-screen app feel

## Use locally

ES modules require a local server (opening `index.html` directly won't work in most browsers).

**Python:**
```bash
python -m http.server 8080
```
Then open http://localhost:8080

**Node (npx):**
```bash
npx serve .
```

## Deploy on GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Source: **Deploy from branch** → `main` → `/ (root)`
4. Your site will be at `https://<username>.github.io/talktrack/`

## How to use

1. On first launch, choose players (1–8), names, and Oops rules — tap **Let's go!**
2. Tap a player's button to start their timer; tap again to stop, or tap another player to switch
3. Tap Oops buttons when someone breaks a rule
4. The **Talk pie** in the center shows who talked how much
5. Use **Settings** to change names or rules — your timers keep running

## Tech

Vanilla HTML, CSS, and JavaScript — no build step, no dependencies.
