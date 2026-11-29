require('dotenv').config();
const { ButtonStyle, TextInputStyle } = require('discord.js');

const env = (name) => (process.env[name] || '').trim();

// Questions posées quand quelqu'un engage un artiste (5 max).
const commissionQuestions = [
  {
    id: 'type',
    label: 'What do you want to commission?',
    style: TextInputStyle.Short,
    placeholder: 'Logo, logo animation, 3D model...',
    required: true,
  },
  {
    id: 'details',
    label: 'Describe your project',
    style: TextInputStyle.Paragraph,
    placeholder: 'Name, colors, style, size, level of detail...',
    required: true,
  },
  {
    id: 'payment',
    label: 'Payment method & budget',
    style: TextInputStyle.Short,
    placeholder: 'PayPal or Robux + your budget',
    required: true,
  },
  {
    id: 'references',
    label: 'References (image links)',
    style: TextInputStyle.Paragraph,
    placeholder: 'Optional: links to examples',
    required: false,
  },
];

module.exports = {
  token: env('DISCORD_TOKEN'),
  guildId: env('GUILD_ID'),
  staffRoleId: env('STAFF_ROLE_ID'),
  ticketCategoryId: env('TICKET_CATEGORY_ID'),
  ticketLogChannelId: env('TICKET_LOG_CHANNEL_ID'),
  embedColor: env('EMBED_COLOR') || '#00D4FF',
  status: env('BOT_STATUS') || 'commissions 🎨',

  /**
   * Les artistes du portfolio : un bouton par artiste sur le panneau de tickets.
   * - La clé (idek, tsl, jester) est le début du nom du salon : "idek-pseudo".
   * - userId (optionnel, variable Railway ARTIST_..._ID) : l'artiste est mentionné
   *   dans le ticket, le voit et peut le prendre en charge / le fermer.
   */
  ticketTypes: {
    idek: {
      label: 'Idek',
      emoji: '🎨',
      style: ButtonStyle.Primary,
      userId: env('ARTIST_IDEK_ID'),
      questions: commissionQuestions,
    },
    tsl: {
      label: 'Tsl',
      emoji: '✨',
      style: ButtonStyle.Success,
      userId: env('ARTIST_TSL_ID'),
      questions: commissionQuestions,
    },
    jester: {
      label: 'Jester',
      emoji: '🃏',
      style: ButtonStyle.Danger,
      userId: env('ARTIST_JESTER_ID'),
      questions: commissionQuestions,
    },
  },
};
