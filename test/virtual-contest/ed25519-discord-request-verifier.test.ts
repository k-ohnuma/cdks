import { generateKeyPairSync, sign } from "node:crypto";
import { Ed25519DiscordRequestVerifier } from "../../lib/virtual-contest/infrastructure/ed25519-discord-request-verifier";

describe("Ed25519DiscordRequestVerifier", () => {
  it("verifies a Discord request signature", () => {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const publicKeyDer = publicKey.export({ format: "der", type: "spki" });
    const publicKeyHex = publicKeyDer.subarray(-32).toString("hex");
    const nowEpochSeconds = 1_700_000_000;
    const timestamp = String(nowEpochSeconds);
    const rawBody = Buffer.from('{"type":1}', "utf8");
    const signature = sign(null, Buffer.concat([Buffer.from(timestamp), rawBody]), privateKey).toString("hex");
    const verifier = new Ed25519DiscordRequestVerifier(publicKeyHex, 300, () => nowEpochSeconds);

    expect(verifier.verify(signature, timestamp, rawBody)).toBe(true);
    expect(verifier.verify(signature, timestamp, Buffer.from('{"type":2}'))).toBe(false);
    expect(verifier.verify(signature, String(nowEpochSeconds - 301), rawBody)).toBe(false);
  });
});
