import { APIGatewayEvent } from "aws-lambda";
import { DiscordRequestVerifier } from "../../lib/virtual-contest/interface/discord-request-verifier";
import { createDiscordInteractionHandler } from "../../lib/virtual-contest/interface/discord-interaction-handler";

const createEvent = (body: unknown): APIGatewayEvent =>
  ({
    body: JSON.stringify(body),
    headers: {
      "x-signature-ed25519": "signature",
      "x-signature-timestamp": "timestamp",
    },
    isBase64Encoded: false,
  }) as unknown as APIGatewayEvent;

const command = {
  type: 2,
  channel_id: "channel-1",
  data: { name: "create-contest" },
};

describe("Discord interaction handler", () => {
  it("responds to a Discord ping", async () => {
    const verifier: DiscordRequestVerifier = { verify: jest.fn(() => true) };
    const invoke = jest.fn();
    const handler = createDiscordInteractionHandler(verifier, ["channel-1"], invoke);

    const response = await handler(createEvent({ type: 1 }));

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toStrictEqual({ type: 1 });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("invokes the existing Lambda once and acknowledges the request", async () => {
    const verifier: DiscordRequestVerifier = { verify: jest.fn(() => true) };
    const invoke = jest.fn(async () => {});
    const handler = createDiscordInteractionHandler(verifier, ["channel-1"], invoke);

    const response = await handler(createEvent(command));

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body)).toStrictEqual({
      type: 4,
      data: { content: "受け付けました。", flags: 64 },
    });
    expect(invoke.mock.calls).toStrictEqual([[]]);
  });

  it("returns an ephemeral message for a disallowed channel", async () => {
    const verifier: DiscordRequestVerifier = { verify: jest.fn(() => true) };
    const invoke = jest.fn();
    const handler = createDiscordInteractionHandler(verifier, ["other-channel"], invoke);

    const response = await handler(createEvent(command));

    expect(JSON.parse(response.body)).toStrictEqual({
      type: 4,
      data: { content: "このチャンネルでは実行できません。", flags: 64 },
    });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("rejects an invalid signature", async () => {
    const verifier: DiscordRequestVerifier = { verify: jest.fn(() => false) };
    const invoke = jest.fn();
    const handler = createDiscordInteractionHandler(verifier, ["channel-1"], invoke);

    const response = await handler(createEvent(command));

    expect(response.statusCode).toBe(401);
    expect(JSON.parse(response.body)).toMatchObject({ code: "UNAUTHORIZED", status: 401 });
    expect(invoke).not.toHaveBeenCalled();
  });

  it.each(["{", '{"type":"invalid"}'])("returns a shared validation error for %s", async (body) => {
    const verifier: DiscordRequestVerifier = { verify: jest.fn(() => true) };
    const invoke = jest.fn();
    const handler = createDiscordInteractionHandler(verifier, ["channel-1"], invoke);

    const response = await handler({ ...createEvent(command), body });

    expect(response.statusCode).toBe(400);
    expect(JSON.parse(response.body)).toMatchObject({ code: "VALIDATION_ERROR", status: 400 });
    expect(invoke).not.toHaveBeenCalled();
  });

  it("verifies the decoded raw bytes before parsing a base64 request", async () => {
    const verify = jest.fn(() => true);
    const invoke = jest.fn();
    const handler = createDiscordInteractionHandler({ verify }, ["channel-1"], invoke);
    const rawBody = Buffer.from('{ "type": 1 }');

    const response = await handler({
      ...createEvent({ type: 1 }),
      body: rawBody.toString("base64"),
      isBase64Encoded: true,
    });

    expect(verify).toHaveBeenCalledWith("signature", "timestamp", rawBody);
    expect(JSON.parse(response.body)).toStrictEqual({ type: 1 });
    expect(invoke).not.toHaveBeenCalled();
  });
});
