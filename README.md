# Nelfa

A responsive music discovery and artist-studio prototype. Artists can add an audio file for browser-session playback, track demo streams and earnings, and create a mobile-money payout request.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static web server. No build step or dependencies are required.

## Prototype limitations

This is a front-end demonstration, not a production streaming or payments service. Uploaded audio is held in a temporary browser object URL and is not uploaded to a server. Demo payout requests are saved locally in the browser; no money is transferred. Seeded tracks are visual samples and do not contain playable audio. Earnings shown for artist uploads are browser-local demo values, and a stream is counted after 30 seconds of playback.

A production launch needs a backend for account authentication, secure audio upload/storage and transcoding, rights/metadata review, server-side stream validation and royalty accounting, payout eligibility and ledgering, and integration with a supported mobile-money provider. Never collect or store payment credentials in this static app; route payout requests through a secure server and authorized provider APIs.
