import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { CODE_ALPHABET, CODE_LENGTH } from "@/lib/code";
import { errorResponse, getLiveKit, NOT_CONFIGURED, UNREACHABLE } from "@/lib/livekit";

const MAX_PEOPLE = 10;

const sha256 = (text: string) => createHash("sha256").update(text).digest();

/** Only creating needs the password (if one is set). Guests join with just the party code. */
function mayCreate(password: unknown): boolean {
  const expected = process.env.PARTY_PASSWORD;
  if (!expected) return true;
  return typeof password === "string" && timingSafeEqual(sha256(password), sha256(expected));
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!mayCreate(body?.password)) {
    if (!body?.password) return errorResponse("Enter the password to create a party.", 401);
    await new Promise((resolve) => setTimeout(resolve, 1000)); // slow down guessing
    return errorResponse("That password isn't right.", 401);
  }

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
