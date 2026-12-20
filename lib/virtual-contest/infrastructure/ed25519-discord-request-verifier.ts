import { createPublicKey, verify } from "node:crypto";
import { DiscordRequestVerifier } from "../interface/discord-request-verifier";

const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export class Ed25519DiscordRequestVerifier implements DiscordRequestVerifier {
  private readonly publicKey: ReturnType<typeof createPublicKey>;

  constructor(
    publicKeyHex: string,
    private readonly maxAgeSeconds: number = 300,
    private readonly nowEpochSeconds: () => number = () => Math.floor(Date.now() / 1000),
  ) {
    const publicKeyBytes = Buffer.from(publicKeyHex, "hex");
    this.publicKey = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, publicKeyBytes]),
      format: "der",
      type: "spki",
    });
  }

  verify(signature: string, timestamp: string, rawBody: Buffer): boolean {
    if (!/^[0-9a-f]{128}$/i.test(signature)) return false;
    const requestEpochSeconds = Number(timestamp);
    if (!Number.isInteger(requestEpochSeconds)) return false;
    if (Math.abs(this.nowEpochSeconds() - requestEpochSeconds) > this.maxAgeSeconds) return false;

    return verify(
      null,
      Buffer.concat([Buffer.from(timestamp, "utf8"), rawBody]),
      this.publicKey,
      Buffer.from(signature, "hex"),
    );
  }
}
