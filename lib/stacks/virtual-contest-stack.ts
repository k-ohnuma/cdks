import { CfnOutput, Duration, Stack, StackProps } from "aws-cdk-lib";
import { LambdaIntegration, RestApi } from "aws-cdk-lib/aws-apigateway";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Construct } from "constructs";
import { Config } from "./config";
import { Rule, Schedule } from "aws-cdk-lib/aws-events";
import { LambdaFunction } from "aws-cdk-lib/aws-events-targets";
import path from "node:path";

export class VirtualContestStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps, config: Config) {
    super(scope, id, props);

    const BASE_NAME = "virtual-contest";
    const lambda = new NodejsFunction(this, "vircon", {
      entry: path.join(__dirname, "../virtual-contest/bootstrap/handler.ts"),
      functionName: `${config.resourcePrefix}-${BASE_NAME}`,
      runtime: Runtime.NODEJS_22_X,
      timeout: Duration.minutes(15),
      environment: {
        ACP_BASE_ENDPOINT: config.virtualContest.endpoint,
        CREATE_CONTEST_TITLE: config.virtualContest.contestName,
        TARGET_CONTESTS: config.virtualContest.targetContests.join(","),
      },
      bundling: {
        sourceMap: true,
      },
    });

    // ABCの日はのぞいて20:45に発火
    const rule = new Rule(this, "rule", {
      ruleName: `${config.resourcePrefix}-${BASE_NAME}`,
      schedule: Schedule.cron({
        minute: "45",
        hour: "11",
        weekDay: "SUN-FRI",
      }),
    });

    rule.addTarget(new LambdaFunction(lambda));

    const discordInteraction = new NodejsFunction(this, "discord-interaction", {
      entry: path.join(__dirname, "../virtual-contest/bootstrap/discord-interaction-handler.ts"),
      functionName: `${config.resourcePrefix}-${BASE_NAME}-discord-interaction`,
      runtime: Runtime.NODEJS_22_X,
      timeout: Duration.seconds(5),
      environment: {
        DISCORD_PUBLIC_KEY: "",
        DISCORD_ALLOWED_CHANNEL_IDS: "",
        VIRTUAL_CONTEST_FUNCTION_NAME: lambda.functionName,
      },
    });
    lambda.grantInvoke(discordInteraction);

    const discordApi = new RestApi(this, "discord-api", {
      restApiName: `${config.resourcePrefix}-${BASE_NAME}-discord-${config.env}`,
      deployOptions: { stageName: config.env },
    });
    const interactions = discordApi.root.addResource("discord").addResource("interactions");
    interactions.addMethod("POST", new LambdaIntegration(discordInteraction, { allowTestInvoke: false }));

    new CfnOutput(this, "discord-interactions-endpoint", {
      value: `${discordApi.url}discord/interactions`,
    });
  }
}
