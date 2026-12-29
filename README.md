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
- Chat isn't saved, and people who join late don't see earlier messages.

## Good to know

- **Sharing with sound:** use Chrome or Edge on a computer, choose a *tab*, and turn on tab audio.
- **Phones** can watch and video chat, but generally can't share.
- **Protected video** (Netflix, Crunchyroll and similar) may appear black. That's DRM, not a bug.
- **Usage:** a 1080p share can use up to about 2.7 GB per hour for each viewer. Check your LiveKit plan's limits.
- **Access:** anyone who finds your site can create parties, which count toward your LiveKit usage. Each party holds up to 10 people.
- Only share video you have the right to share.
