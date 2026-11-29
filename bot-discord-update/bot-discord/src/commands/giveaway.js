const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  InteractionContextType,
  MessageFlags,
} = require('discord.js');
const config = require('../config');
const { parseColor, unescapeNewlines, replyEphemeral, parseMessageRef } = require('../utils');
const giveaways = require('../giveaways');

const MAX_DURATION = 60 * 24 * 60 * 60 * 1000; // 60 jours

const data = new SlashCommandBuilder()
  .setName('giveaway')
  .setDescription('Start and manage giveaways')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub
      .setName('start')
      .setDescription('Start a new giveaway')
      .addStringOption((o) => o.setName('prize').setDescription('What the winners get').setRequired(true).setMaxLength(256))
      .addStringOption((o) =>
        o.setName('duration').setDescription('How long it lasts: 30m, 1h, 2d, 1w, 1h30m...').setRequired(true),
      )
      .addIntegerOption((o) =>
        o.setName('winners').setDescription('Number of winners (default: 1)').setMinValue(1).setMaxValue(20),
      )
      .addStringOption((o) => o.setName('title').setDescription('Giveaway title (default: 🎉 Giveaway!)').setMaxLength(256))
      .addStringOption((o) =>
        o.setName('description').setDescription('Extra text (use \\n for a new line)').setMaxLength(3000),
      )
      .addChannelOption((o) =>
        o
          .setName('channel')
          .setDescription('Channel to post the giveaway in (default: here)')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      )
      .addStringOption((o) => o.setName('color').setDescription('Hex (#00D4FF) or name')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('end')
      .setDescription('End a giveaway now and draw the winners')
      .addStringOption((o) => o.setName('message').setDescription('Giveaway message link or ID').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reroll')
      .setDescription('Draw new winner(s) for an ended giveaway')
      .addStringOption((o) => o.setName('message').setDescription('Giveaway message link or ID').setRequired(true))
      .addIntegerOption((o) =>
        o.setName('winners').setDescription('How many new winners (default: 1)').setMinValue(1).setMaxValue(20),
      ),
  );

async function start(interaction) {
  const options = interaction.options;
  const duration = giveaways.parseDuration(options.getString('duration'));
  if (!duration) {
    return replyEphemeral(interaction, '❌ Invalid duration. Examples: `30m`, `1h`, `2d`, `1w`, `1h30m`.');
  }
  if (duration > MAX_DURATION) return replyEphemeral(interaction, '❌ A giveaway can last 60 days maximum.');

  const color = parseColor(options.getString('color') || config.embedColor);
  if (color === null) return replyEphemeral(interaction, '❌ Invalid color. Example: `#00D4FF` or `cyan`.');

  const channel = options.getChannel('channel') ?? interaction.channel;
  const perms = channel.permissionsFor(interaction.guild.members.me);
  const needed = [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.EmbedLinks,
    PermissionFlagsBits.AddReactions,
    PermissionFlagsBits.ReadMessageHistory,
  ];
  if (!perms?.has(needed)) {
    return replyEphemeral(
      interaction,
      `❌ I’m missing permissions in ${channel} (View Channel, Send Messages, Embed Links, Add Reactions, Read Message History).`,
    );
  }

  const winners = options.getInteger('winners') ?? 1;
  const endAt = Date.now() + duration;
  const embed = giveaways.buildGiveawayEmbed({
    title: options.getString('title') || '🎉 Giveaway!',
    description: unescapeNewlines(options.getString('description')),
    prize: options.getString('prize'),
    winners,
    endAt,
    host: interaction.user,
    color,
  });

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const message = await channel.send({ embeds: [embed] });
  await message.react(giveaways.EMOJI);
  giveaways.schedule(message);

  return interaction.editReply(
    `✅ Giveaway started: ${message.url}\nIt ends <t:${Math.floor(endAt / 1000)}:R> with **${winners}** winner${winners > 1 ? 's' : ''}.`,
  );
}

async function fetchGiveawayMessage(interaction) {
  const ref = parseMessageRef(interaction.options.getString('message'), interaction.channelId);
  if (!ref) return { error: '❌ Invalid message link or ID. Right click the giveaway > **Copy Message Link**.' };
  const channel = await interaction.guild.channels.fetch(ref.channelId).catch(() => null);
  const message = channel?.isTextBased() ? await channel.messages.fetch(ref.messageId).catch(() => null) : null;
  if (!message || !giveaways.isGiveaway(message, interaction.client.user.id)) {
    return { error: '❌ This message is not a giveaway from this bot.' };
  }
  return { message };
}

async function end(interaction) {
  const { message, error } = await fetchGiveawayMessage(interaction);
  if (error) return replyEphemeral(interaction, error);
  if (!giveaways.isRunningGiveaway(message, interaction.client.user.id)) {
    return replyEphemeral(interaction, '❌ This giveaway has already ended. Use `/giveaway reroll` to draw again.');
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const winners = await giveaways.endGiveaway(message);
  if (!winners) return interaction.editReply('⏳ This giveaway is already being ended.');
  return interaction.editReply(`✅ Giveaway ended: ${message.url}`);
}

async function reroll(interaction) {
  const { message, error } = await fetchGiveawayMessage(interaction);
  if (error) return replyEphemeral(interaction, error);
  if (giveaways.isRunningGiveaway(message, interaction.client.user.id)) {
    return replyEphemeral(interaction, '❌ This giveaway is still running. Use `/giveaway end` first.');
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  await giveaways.rerollGiveaway(message, interaction.options.getInteger('winners') ?? 1);
  return interaction.editReply(`✅ Rerolled: ${message.url}`);
}

module.exports = {
  data,
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'start') return start(interaction);
    if (sub === 'end') return end(interaction);
    if (sub === 'reroll') return reroll(interaction);
  },
};
