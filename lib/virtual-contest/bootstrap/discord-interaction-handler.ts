import { Ed25519DiscordRequestVerifier } from "../infrastructure/ed25519-discord-request-verifier";
import { createVirtualContestInvoker } from "../infrastructure/virtual-contest-invoker";
import { createDiscordInteractionHandler } from "../interface/discord-interaction-handler";
import { parseDiscordInteractionConfig } from "./config";

const config = parseDiscordInteractionConfig(process.env);
const verifier = new Ed25519DiscordRequestVerifier(config.discordPublicKey);
export const handler = createDiscordInteractionHandler(
  verifier,
  config.allowedChannelIds,
  createVirtualContestInvoker(config.functionName),
);
