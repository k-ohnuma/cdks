import { APIGatewayEvent, APIGatewayProxyResult } from "aws-lambda";
import { z } from "zod";
import { getErrorResponse } from "../../shared/api/error-response";
import { parseRequestBody } from "../../shared/api/request";
import { errors } from "../../shared/errors/app-error";
import { DiscordRequestVerifier } from "./discord-request-verifier";

const PING = 1;
const APPLICATION_COMMAND = 2;
const PONG = 1;
const CHANNEL_MESSAGE_WITH_SOURCE = 4;
const EPHEMERAL = 1 << 6;
const COMMAND_NAMES = new Set(["create-contest", "createcontest"]);

const interactionSchema = z.object({
  type: z.number().int(),
  channel_id: z.string().min(1).optional(),
  data: z.object({ name: z.string().min(1) }).optional(),
});

export type DiscordInteractionHandler = (event: APIGatewayEvent) => Promise<APIGatewayProxyResult>;

export const createDiscordInteractionHandler = (
  verifier: DiscordRequestVerifier,
  allowedChannelIds: readonly string[],
  invokeVirtualContest: () => Promise<void>,
): DiscordInteractionHandler => {
  return async (event) => {
    try {
      const rawBody = getRawBody(event);
      const signature = getHeader(event.headers, "x-signature-ed25519");
      const timestamp = getHeader(event.headers, "x-signature-timestamp");

      if (!signature || !timestamp || !verifier.verify(signature, timestamp, rawBody)) {
        throw errors.unauthorized({ msg: "invalid request signature", type: "request" });
      }

      const interaction = parseRequestBody(interactionSchema, rawBody.toString("utf8"));
      if (interaction.type === PING) return response({ type: PONG });

      if (interaction.type !== APPLICATION_COMMAND || !interaction.data || !COMMAND_NAMES.has(interaction.data.name)) {
        return interactionMessage("未対応のコマンドです。");
      }

      if (!interaction.channel_id) {
        return interactionMessage("チャンネルを特定できませんでした。");
      }

      if (!allowedChannelIds.includes(interaction.channel_id)) {
        return interactionMessage("このチャンネルでは実行できません。");
      }

      await invokeVirtualContest();
      return interactionMessage("受け付けました。");
    } catch (error) {
      return getErrorResponse(error);
    }
  };
};

const getRawBody = (event: APIGatewayEvent): Buffer => {
  return Buffer.from(event.body ?? "", event.isBase64Encoded ? "base64" : "utf8");
};

const getHeader = (headers: APIGatewayEvent["headers"], name: string): string | undefined => {
  const entry = Object.entries(headers).find(([key]) => key.toLowerCase() === name);
  return entry?.[1] ?? undefined;
};

const interactionMessage = (content: string): APIGatewayProxyResult => {
  return response({
    type: CHANNEL_MESSAGE_WITH_SOURCE,
    data: { content, flags: EPHEMERAL },
  });
};

const response = (body: unknown): APIGatewayProxyResult => ({
  statusCode: 200,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
