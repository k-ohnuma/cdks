import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";

export const createVirtualContestInvoker = (
  functionName: string,
  client: Pick<LambdaClient, "send"> = new LambdaClient({ maxAttempts: 1 }),
): (() => Promise<void>) => {
  return async () => {
    await client.send(new InvokeCommand({ FunctionName: functionName, InvocationType: "Event" }));
  };
};
