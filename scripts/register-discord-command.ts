const requiredEnv = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
};

const registerCommand = async (): Promise<void> => {
  const applicationId = requiredEnv("DISCORD_APPLICATION_ID");
  const guildId = requiredEnv("DISCORD_GUILD_ID");
  const botToken = requiredEnv("DISCORD_BOT_TOKEN");
  const response = await fetch(
    `https://discord.com/api/v10/applications/${encodeURIComponent(applicationId)}/guilds/${encodeURIComponent(guildId)}/commands`,
    {
      method: "POST",
      headers: {
        Authorization: `Bot ${botToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "create-contest",
        description: "AtCoderのバーチャルコンテストを作成します",
        type: 1,
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Discord command registration failed: ${response.status} ${await response.text()}`);
  }

  const command = (await response.json()) as { id?: string; name?: string };
  console.log(`Registered /${command.name ?? "create-contest"} (${command.id ?? "unknown"})`);
};

registerCommand().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
