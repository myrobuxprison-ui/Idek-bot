const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('See all bot commands'),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(0x00d4ff)
      .setTitle('📖 Bot commands')
      .addFields(
        {
          name: '🖼️ Embeds (admin)',
          value:
            '`/embed create` — create an embed (title, text, image, thumbnail, color). A form opens so you can write multi-line text.\n' +
            '`/embed edit` — edit an embed already sent (paste the message link).',
        },
        {
          name: '🎫 Tickets (admin)',
          value: '`/ticket-panel` — send the panel with one button per artist (Idek, Tsl, Jester) to open a ticket.',
        },
        {
          name: '🎫 Inside a ticket',
          value:
            '`/ticket add` / `/ticket remove` — manage members (artist or staff)\n' +
            '`/ticket rename` — rename the channel (artist or staff)\n' +
            '`/ticket close` — close the ticket (artist, staff or creator)',
        },
        {
          name: '🎉 Giveaways (admin)',
          value:
            '`/giveaway start` — prize, duration (30m, 1h, 2d…), winners, title, description. Members join by reacting 🎉.\n' +
            '`/giveaway end` — end a giveaway now\n' +
            '`/giveaway reroll` — draw new winner(s)',
        },
        {
          name: '✍️ Formatting',
          value: '`**bold**`  `*italic*`  `__underline__`  `~~strike~~`  `# Big title`  `- list`  `> quote`',
        },
      );
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
