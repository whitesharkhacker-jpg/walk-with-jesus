# Daily Walk

A private app for your streak, daily Bible reading and reflection.
Everything you type is saved **only on your phone**. Nothing is uploaded.

## What's in this folder

| File | What it does |
|---|---|
| `index.html` | The page itself |
| `styles.css` | Colours, fonts, layout (dark and light mode) |
| `app.js` | Everything the app does (streak, reading, journal, settings) |
| `plans.js` | The three reading plans |
| `verses.js` | Verse of the day, and the verses shown when you restart a streak (KJV) |
| `sw.js` | Lets the app open without internet |
| `manifest.webmanifest` + `icons/` | App name and icon for the Home Screen |

## Putting it on your iPhone (free, about 20 minutes)

The app has to live on the internet once so your iPhone can install it. GitHub Pages hosts it for free.

1. **Make a GitHub account** at github.com (you need to be 13 or older).
2. Click **+** at the top right, then **New repository**.
   Name it `walk-with-jesus`, leave it **Public**, and click **Create repository**.
3. On the new page, click **uploading an existing file**.
   Drag in **everything inside this folder**, including the `icons` folder, then click **Commit changes**.
4. Open the repository's **Settings**, then **Pages** in the left menu.
   Under *Branch*, choose `main` and `/ (root)`, then click **Save**.
5. Wait 1–2 minutes. Your app will be at
   `https://YOUR-USERNAME.github.io/walk-with-jesus/`
6. On your iPhone, open that link in **Safari** (it has to be Safari).
   Tap the **Share** button, then **Add to Home Screen**, then **Add**.

That's it. Open Daily Walk from your Home Screen from now on, not from Safari.
The streak and journal you use in Safari and the one on the Home Screen are kept separately.

> The *code* is public on GitHub, but **your data is not**. Your streak and journal never leave your phone.

## Making changes later

1. Edit the files, then upload the changed ones to the repository the same way (step 3).
2. In `sw.js`, change `daily-walk-v1` to `daily-walk-v2` (then v3, and so on) each time,
   so your phone knows to grab the new version.
3. Close and reopen the app on your phone once or twice to see the update.

## Keeping your data safe

- iPhone can delete website data if you clear Safari history, or if you delete the app from your Home Screen.
- Go to **Settings → Back up → Export** every so often and save the file somewhere like Files or iCloud Drive.
- **Restore** brings it back on a new phone.

## Reminders (until Version 2)

iPhone web apps can't schedule their own notifications yet. For now, set reminders in the iPhone **Clock** or **Reminders** app,
or go to **Shortcuts → Automation → Time of Day → Open App → Daily Walk**.
