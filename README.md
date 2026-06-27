# ScheduleTracker

ScheduleTracker is a local-first schedule tracking PWA designed for iPhone and desktop. It can be installed from Safari or a desktop browser, works offline after first load, and uses export/import backups to move data between devices.

## Features

- Daily schedule view with time blocks, categories, completion tracking, and recurring activities
- Weekly stats table with completed time and progress totals
- Responsive iPhone and desktop layouts
- Offline-ready service worker
- Backup sync through JSON export/import
- GitHub Pages-ready static files

## Deploy on GitHub Pages

This app is fully static. GitHub Pages can serve it directly from the repository root, or through the included Pages workflow.

### Option 1: GitHub Pages workflow

1. Create a new GitHub repository.
2. Upload or push all files in this folder to the repository root.
3. In GitHub, open **Settings -> Pages**.
4. Under **Build and deployment**, choose **GitHub Actions**.
5. The included workflow at `.github/workflows/pages.yml` will publish the app.

### Option 2: Deploy from branch

1. Create a new GitHub repository.
2. Upload or push all files in this folder to the repository root.
3. In GitHub, open **Settings -> Pages**.
4. Choose **Deploy from a branch**, then select the `main` branch and `/ (root)`.

## Install on iPhone

After GitHub Pages deploys:

1. Open the GitHub Pages URL in Safari on iPhone.
2. Tap the Share button.
3. Choose **Add to Home Screen**.

## Sync between iPhone and computer

Use **Sync & Backup** inside the app:

1. Export a backup on one device.
2. Save the JSON file to iCloud Drive, OneDrive, email, or another shared location.
3. Import the backup on the other device.

Live cloud sync can be added later with Firebase, Supabase, or another backend.
