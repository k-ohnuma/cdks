import "source-map-support/register";

import { Handler } from "aws-lambda";
import { AtcoderProblemsClient } from "../../clients/atcoder-problems-client";
import { DiscordClient } from "../../clients/discord-clients";
import { MessageNotificationAdapter } from "../../shared/notification/message-notification-adapter";
import { logger } from "../../shared/logging/logger";
import { AtCoderVirtualContestAdapter } from "../infrastructure/atcoder-virtual-contest-adapter";
import { RunVirtualContest } from "../usecase/run-virtual-contest";
import { parseVirtualContestConfig } from "./config";
import { createRunVirtualContestInput } from "./run-virtual-contest-input";

const config = parseVirtualContestConfig(process.env);
const contestGateway = new AtCoderVirtualContestAdapter(
  new AtcoderProblemsClient(config.acpBaseEndpoint, config.githubToken),
);
const notifications = [new MessageNotificationAdapter(new DiscordClient(config.discordWebhookUrl))];
const usecase = new RunVirtualContest(contestGateway, notifications);

export const handler: Handler = async () => {
  try {
    return await usecase.execute(createRunVirtualContestInput(config));
  } catch (error) {
    logger.error({ err: error });
    throw error;
  }
};
