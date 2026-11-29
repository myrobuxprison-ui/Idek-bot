const { ChannelType, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

/*
 * Pas de base de données : toutes les infos d'un giveaway sont dans son embed.
 * - footer "🎉 Giveaway • Good luck!"  = en cours   /  "🎉 Giveaway ended" = terminé
 * - timestamp de l'embed               = date de fin
 * - champ "🏆 Winners"                 = nombre de gagnants (puis la liste à la fin)
 * - champ "🎁 Prize"                   = le lot
 * Au redémarrage du bot, on relit les derniers messages pour retrouver les giveaways en cours.
 */

const EMOJI = '🎉';
const RUNNING_FOOTER = '🎉 Giveaway • Good luck!';
const ENDED_FOOTER = '🎉 Giveaway ended';
const ENTER_MARKER = '**To enter:**';
const CHECK_EVERY = 10 * 1000;

const scheduled = new Map(); // messageId -> { channelId, endAt }
const ending = new Set();

const UNITS = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000, w: 7 * 24 * 60 * 60 * 1000 };

/** "10m", "1h", "2d", "1h30m", "1w" -> millisecondes (null si invalide) */
function parseDuration(input) {
  const value = (input || '').replace(/\s+/g, '').toLowerCase();
  if (!/^(\d+[smhdw])+$/.test(value)) return null;
  let total = 0;
  for (const [, amount, unit] of value.matchAll(/(\d+)([smhdw])/g)) total += Number(amount) * UNITS[unit];
  return total > 0 ? total : null;
}

function field(embed, name) {
  return embed.fields.find((f) => f.name === name)?.value;
}

function isRunningGiveaway(message, clientId) {
  const embed = message.embeds[0];
  return Boolean(message.author.id === clientId && embed?.footer?.text === RUNNING_FOOTER && embed.timestamp);
}

function isGiveaway(message, clientId) {
  const footer = message.embeds[0]?.footer?.text;
  return message.author.id === clientId && (footer === RUNNING_FOOTER || footer === ENDED_FOOTER);
}

function buildGiveawayEmbed({ title, description, prize, winners, endAt, host, color }) {
  const text = [description, `${ENTER_MARKER}\n> ${EMOJI} React to this message`].filter(Boolean).join('\n\n');
  const unix = Math.floor(endAt / 1000);
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(text)
    .addFields(
      { name: '🎁 Prize', value: prize, inline: true },
      { name: '🏆 Winners', value: String(winners), inline: true },
      { name: '⏰ Ends', value: `<t:${unix}:R> (<t:${unix}:f>)`, inline: false },
      { name: '👤 Hosted by', value: `${host}`, inline: true },
    )
    .setFooter({ text: RUNNING_FOOTER })
    .setTimestamp(endAt);
}

/** Tous les membres (hors bots) qui ont réagi avec 🎉. */
async function getEntrants(message) {
  const reaction = message.reactions.cache.get(EMOJI);
  if (!reaction) return [];
  const users = new Map();
  let after;
  for (;;) {
    const batch = await reaction.users.fetch({ limit: 100, after });
    for (const user of batch.values()) if (!user.bot) users.set(user.id, user);
    if (batch.size < 100) break;
    after = batch.last().id;
  }
  return [...users.values()];
}

function pickWinners(entrants, count) {
  const pool = [...entrants];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function schedule(message) {
  const endAt = message.embeds[0].timestamp ? Date.parse(message.embeds[0].timestamp) : Date.now();
  scheduled.set(message.id, { channelId: message.channelId, endAt });
}

/** Termine un giveaway : tire les gagnants, met à jour l'embed et annonce le résultat. */
async function endGiveaway(message) {
  if (ending.has(message.id)) return null;
  ending.add(message.id);
  try {
    message = await message.fetch(true); // réactions à jour
    const old = message.embeds[0];
    const prize = field(old, '🎁 Prize') ?? 'the prize';
    const count = Math.max(1, parseInt(field(old, '🏆 Winners'), 10) || 1);

    const entrants = await getEntrants(message);
    const winners = pickWinners(entrants, count);
    const unix = Math.floor(Date.now() / 1000);

    const description = (old.description || '').split(ENTER_MARKER)[0].trim();
    const host = field(old, '👤 Hosted by') ?? '—';
    const embed = new EmbedBuilder()
      .setColor(0x2b2d31)
      .setTitle(old.title)
      .setDescription([description, '**This giveaway has ended!**'].filter(Boolean).join('\n\n'))
      .addFields(
        { name: '🎁 Prize', value: prize, inline: true },
        { name: '🏆 Winners', value: winners.length ? winners.join(', ') : 'No valid entries 😢', inline: true },
        { name: '⏰ Ended', value: `<t:${unix}:R>`, inline: false },
        { name: '👤 Hosted by', value: host, inline: true },
        { name: '🎟️ Entries', value: String(entrants.length), inline: true },
      )
      .setFooter({ text: ENDED_FOOTER })
      .setTimestamp();

    await message.edit({ embeds: [embed] });
    await message.reply({
      content: winners.length
        ? `${EMOJI} Congratulations ${winners.join(', ')}! You won **${prize}**!`
        : `😢 Nobody entered the giveaway for **${prize}**, so there is no winner.`,
      allowedMentions: { users: winners.map((w) => w.id) },
    });
    return winners;
  } finally {
    scheduled.delete(message.id);
    ending.delete(message.id);
  }
}

/** Nouveau tirage parmi les participants d'un giveaway terminé. */
async function rerollGiveaway(message, count) {
  message = await message.fetch(true);
  const old = message.embeds[0];
  const prize = field(old, '🎁 Prize') ?? 'the prize';
  const winners = pickWinners(await getEntrants(message), count);
  await message.reply({
    content: winners.length
      ? `${EMOJI} New winner${winners.length > 1 ? 's' : ''}: ${winners.join(', ')}! You won **${prize}**!`
      : '😢 No valid entries to reroll.',
    allowedMentions: { users: winners.map((w) => w.id) },
  });
  return winners;
}

async function checkDue(client) {
  const now = Date.now();
  for (const [messageId, { channelId, endAt }] of scheduled) {
    if (endAt > now) continue;
    try {
      const channel = await client.channels.fetch(channelId);
      const message = await channel.messages.fetch(messageId);
      await endGiveaway(message);
    } catch (err) {
      console.error(`[giveaway] Could not end ${messageId}:`, err.message);
      scheduled.delete(messageId); // message supprimé ou salon inaccessible
    }
  }
}

/** Au démarrage : retrouve les giveaways en cours dans les 50 derniers messages de chaque salon. */
async function recover(client) {
  let found = 0;
  for (const guild of client.guilds.cache.values()) {
    const me = guild.members.me;
    for (const channel of guild.channels.cache.values()) {
      if (![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) continue;
      const perms = channel.permissionsFor(me);
      if (!perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])) continue;
      try {
        const messages = await channel.messages.fetch({ limit: 50 });
        for (const message of messages.values()) {
          if (isRunningGiveaway(message, client.user.id)) {
            schedule(message);
            found++;
          }
        }
      } catch {
        // salon illisible : on ignore
      }
    }
  }
  if (found) console.log(`🎉 ${found} running giveaway(s) recovered`);
}

function start(client) {
  recover(client).catch((err) => console.error('[giveaway] Recovery failed:', err));
  setInterval(() => checkDue(client).catch((err) => console.error('[giveaway]', err)), CHECK_EVERY);
}

module.exports = {
  EMOJI,
  parseDuration,
  buildGiveawayEmbed,
  isGiveaway,
  isRunningGiveaway,
  schedule,
  endGiveaway,
  rerollGiveaway,
  start,
};
