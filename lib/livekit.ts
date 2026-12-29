import "server-only";
import { RoomServiceClient } from "livekit-server-sdk";

export function getLiveKit() {
  const url = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!url || !apiKey || !apiSecret) return null;

  return {
    url,
    apiKey,
    apiSecret,
    // The admin API uses http(s); browsers connect to the same host over ws(s).
    rooms: new RoomServiceClient(url.replace(/^ws/, "http"), apiKey, apiSecret),
  };
}

export function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status });
}

export const NOT_CONFIGURED =
  "LiveKit isn't set up yet. Add the LIVEKIT_ keys (see README).";
export const UNREACHABLE =
  "Couldn't reach the video service. Check the LIVEKIT_ settings and try again.";
