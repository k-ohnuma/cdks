import { InvokeCommand } from "@aws-sdk/client-lambda";
import { createVirtualContestInvoker } from "../../lib/virtual-contest/infrastructure/virtual-contest-invoker";

it("invokes virtual-contest asynchronously without a payload", async () => {
  const send = jest.fn(async (_command: InvokeCommand) => ({ StatusCode: 202 }));

  await createVirtualContestInvoker("cdks-virtual-contest", { send })();

  expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0].input).toStrictEqual({
    FunctionName: "cdks-virtual-contest",
    InvocationType: "Event",
  });
});
