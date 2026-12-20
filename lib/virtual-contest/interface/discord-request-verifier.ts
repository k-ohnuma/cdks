export interface DiscordRequestVerifier {
  verify(signature: string, timestamp: string, rawBody: Buffer): boolean;
}
