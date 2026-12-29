import { randomInt } from "node:crypto";
import { CODE_ALPHABET, CODE_LENGTH } from "@/lib/code";
import { errorResponse, getLiveKit, NOT_CONFIGURED, UNREACHABLE } from "@/lib/livekit";

const MAX_PEOPLE = 10;

export async function POST() {
  const livekit = getLiveKit();
  if (!livekit) return errorResponse(NOT_CONFIGURED, 503);

  const code = Array.from(
    { length: CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join("");

  try {
    await livekit.rooms.createRoom({
      name: code,
      maxParticipants: MAX_PEOPLE,
      emptyTimeout: 60 * 60, // wait an hour for the first person
      departureTimeout: 10 * 60, // survive refreshes and snack breaks
    });
  } catch (e) {
    console.error("createRoom failed", e);
    return errorResponse(UNREACHABLE, 502);
  }
  return Response.json({ code });
}
