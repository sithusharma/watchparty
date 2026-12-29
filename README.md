# Watch Party

A small video call with screen sharing. Create a party, send the code or link, and watch together. Guests don't need an account.

Built with Next.js and [LiveKit](https://livekit.io).

## Run it on your computer

1. Create a free project at <https://cloud.livekit.io> and make an API key.
2. Copy the settings file, then fill in the three values in `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

3. Start the app (needs Node 20.9 or newer; `nvm use` picks the right one):

   ```bash
   nvm use && npm install && npm run dev
   ```

4. Open <http://localhost:3000>. To try both sides, open the invite link in a second browser window and wear headphones.

## Put it online

1. Create an empty GitHub repository and push this project to it.
2. At <https://vercel.com/new>, import the repository.
3. Under **Environment Variables**, add `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`.
4. Deploy. Every push to `main` then updates the site.

Never commit `.env.local`; Git already ignores it.

## Watching together

- **Share screen**, then come back to the party tab: the person sharing gets the same view as everyone else.
- **Full screen** (`F`, or double-click the movie) keeps faces, chat and controls on top of the movie.
- **Hide faces** (`H`) changes only your own view. Your camera and everyone's voices stay on.
- **Chat** (`C`) opens the chat. While it's closed, new messages pop up in the top corner.
- **Reactions** (`1` to `6`) float over the movie for everyone.
- **Ask to pause** plays a chime and shows a banner to the person sharing.
- **Settings** has movie volume, lowering the movie while others talk, and picture quality (up to 1080p, or up to 720p to save data). iPhones ignore volume changes made by websites.
- Chat isn't saved, and people who join late don't see earlier messages.

## Movie controls for the host (optional)

A website can't control another tab, so play, pause and rewind need a small Chrome extension. Only the person sharing needs it.

1. In Chrome, open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this project's `extension` folder.
3. Refresh the party page.
4. On the tab with your movie, click the **Watch Party Remote** icon. It shows **ON**.
5. Share that tab. The controls appear under the movie in the party (`K` play/pause, `J`/`L` back and forward 10 seconds).

- The extension can only reach the tab you clicked it on. If that tab goes to a different site, click the icon again.
- Netflix gets play and pause only, because its player fails if something else moves its position.
- Sites that put their player in a frame from another domain may not work.
- If your site's address changes, update `matches` in `extension/manifest.json`, then reload the extension.

## Good to know

- **Sharing with sound:** use Chrome or Edge on a computer, choose a *tab*, and turn on tab audio.
- **Phones** can watch and video chat, but generally can't share.
- **Protected video** (Netflix, Crunchyroll and similar) may appear black. That's DRM, not a bug.
- **Usage:** each viewer can use up to about 2.7 GB per hour at 1080p, or about 1 GB at 720p. Check your LiveKit plan's limits.
- **Access:** set `PARTY_PASSWORD` (in `.env.local`, and in Vercel) so only people with the password can create parties. Without it, anyone who finds your site can, and that uses your LiveKit data. Guests never need it. Each party holds up to 10 people.
- Only share video you have the right to share.
