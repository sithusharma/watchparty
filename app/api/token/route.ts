import { randomUUID } from "node:crypto";
import { AccessToken } from "livekit-server-sdk";
import { parseCode } from "@/lib/code";
import { errorResponse, getLiveKit, NOT_CONFIGURED, UNREACHABLE } from "@/lib/livekit";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const code = parseCode(body?.code);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 40) : "";
  if (!code) return errorResponse("That party code isn't valid.", 400);
  if (!name) return errorResponse("Enter your name.", 400);

  const livekit = getLiveKit();
  if (!livekit) return errorResponse(NOT_CONFIGURED, 503);

  try {
    // Without this check, a mistyped code would open a new, empty party.
    const [room] = await livekit.rooms.listRooms([code]);
    if (!room) return errorResponse("No party with that code. It may have ended.", 404);
  } catch (e) {
    console.error("listRooms failed", e);
    return errorResponse(UNREACHABLE, 502);
  }

  const token = new AccessToken(livekit.apiKey, livekit.apiSecret, {
    identity: randomUUID(),
    name,
    ttl: "4h",
  });
  token.addGrant({ roomJoin: true, room: code, canPublish: true, canSubscribe: true });

  return Response.json({ token: await token.toJwt(), url: livekit.url });
}
