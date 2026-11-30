import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  ActionRowBuilder,
  ActivityType,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  MessageFlags,
  ModalBuilder,
  PermissionsBitField,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

/* ------------------------------------------------------------------ */
/*  .env-laddare (inga externa beroenden)                              */
/* ------------------------------------------------------------------ */

function loadEnvFile(file = '.env') {
  if (!existsSync(file)) return;

  try {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
      if (!match) continue;

      const key = match[1];
      let value = match[2];
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      // Variabler satta i hostingpanelen vinner över .env
      if (process.env[key] === undefined) process.env[key] = value;
    }
  } catch (error) {
    console.warn('⚠️  Kunde inte läsa .env:', error.message);
  }
}

loadEnvFile();

/* ------------------------------------------------------------------ */
/*  Inställningar                                                      */
/* ------------------------------------------------------------------ */

const TOKEN = process.env.DISCORD_TOKEN?.trim();
const WELCOME_CHANNEL_ID = process.env.WELCOME_CHANNEL_ID?.trim() || null;
const BANNER_PATH = path.resolve(process.env.BANNER_FILE?.trim() || 'assets/banner.png');
const BANNER_NAME = path.basename(BANNER_PATH);

// Kanaler på servern
const RULES_CHANNEL_ID = '1573845002105397414'; // Regler
const ABOUT_CHANNEL_ID = '1573845026503528539'; // Om sjukvården
const START_CHANNEL_ID = '1573845239939207280'; // Kom igång
const IMPORTANT_CHANNEL_ID = '1573845100297982184'; // Viktiga meddelanden
const MEMBER_ROLE_ID = '1573844572897804348'; // Medlem – ges automatiskt vid join

// Ambulanspalett
const RED = 0xe63946;
const BLUE = 0x1d6fb8;

// Ticket
const APPLY_BUTTON_ID = 'ansokan:start';
const CLOSE_BUTTON_ID = 'ansokan:close';
const TICKET_TOPIC_PREFIX = 'ansokan:';

// Viktiga meddelanden
const IMPORTANT_MODAL_ID = 'viktigt:modal';
const IMPORTANT_TEXT_ID = 'viktigt:text';

// Egna inlägg i regler- och infokanalen
const POST_MODAL_PREFIX = 'post:';
const POST_TEXT_ID = 'post:text';
const POST_TARGETS = {
  regler: {
    channelId: RULES_CHANNEL_ID,
    modalTitle: '📜 Nya regler',
    label: 'Skriv reglerna som ska postas',
    placeholder: 'Exempel: 11. Hjälm ska bäras under all utryckning.',
    title: '📜 Nya regler',
    color: 0xe63946,
    footer: 'Tropical RP • Regler',
    author: 'Regler',
  },
  info: {
    channelId: ABOUT_CHANNEL_ID,
    modalTitle: 'ℹ️ Om sjukvården',
    label: 'Skriv informationen som ska postas',
    placeholder: 'Exempel: Ambulansverksamheten har nu utökad beredskap nattetid.',
    title: 'ℹ️ Om Tropical Sjukvården',
    color: 0x1d6fb8,
    footer: 'Tropical RP • Tropical Sjukvården',
    author: 'Sjukvården',
  },
};

// Kontakta ledningen
const LEAD_TICKET_CATEGORY_ID = '1576770484878712976'; // kategori: Ticket
const LEAD_TICKET_TOPIC = 'ledning:';
const LEAD_OPEN_BUTTON_ID = 'ledning:open';
const LEAD_CONTINUE_ID = 'ledning:continue';
const LEAD_WHO_SELECT_ID = 'ledning:who';
const LEAD_PRIO_SELECT_ID = 'ledning:prio';
const LEAD_MODAL_ID = 'ledning:modal';
const LEAD_TEXT_ID = 'ledning:text';
const LEAD_CLOSE_BUTTON_ID = 'ledning:close';

const LEADERS = [
  { key: 's221', name: 'S221', role: 'Biträdande Regionsdirektör', userId: '1569816673559515287' },
  { key: 'eskil', name: 'Eskil', role: 'Regionsdirektör', userId: '1540102677671846030' },
  { key: 'filip', name: 'Filip', role: 'Personalchef', userId: '1347637290465493137' },
];

const PRIORITIES = [
  {
    key: 'hog',
    label: 'Hög',
    emoji: '🔴',
    description: 'Akut — kräver svar omgående',
    color: 0xe63946,
  },
  {
    key: 'medel',
    label: 'Medel',
    emoji: '🟠',
    description: 'Vanligt ärende — svar inom ett dygn',
    color: 0xe6a23c,
  },
  {
    key: 'lag',
    label: 'Låg',
    emoji: '🟢',
    description: 'Fråga eller förslag — ingen brådska',
    color: 0x2ecc71,
  },
];

// Ansökningar
const APP_RESULT_CHANNEL_ID = '1576772858544390234'; // ansöknings-svar
const APP_START_BUTTON_ID = 'sok:start';
const APP_ANSWER_ID = 'sok:answer';
const APP_MODAL_ID = 'sok:modal';
const APP_TEXT_ID = 'sok:text';
const APP_REVIEW_APPROVE = 'sok:approve';
const APP_REVIEW_DENY = 'sok:deny';
const APP_REVIEW_INVITE = 'sok:invite';
const APP_APPROVE_MODAL = 'sok:godkann';
const APP_DENY_MODAL = 'sok:neka';
const APP_INVITE_MODAL = 'sok:bjudin';

const STAFF_ROLE_IDS = [
  '1573843766748381337', // biträdande regionsdirektör
  '1573843876869836840', // personalchef
  '1573843938601607318', // regionschef
];

const APPLICATION_QUESTIONS = [
  {
    key: 'namn',
    section: 'Grundinfo',
    label: 'Discord- & karaktärsnamn',
    question: 'Vad heter du på Discord, och vad heter din karaktär?',
  },
  {
    key: 'aktivitet',
    section: 'Grundinfo',
    label: 'Ålder & aktivitet',
    question: 'Hur gammal är du IRL, och hur många timmar per vecka kan du vara aktiv?',
  },
  {
    key: 'motivation',
    section: 'Personligt & motivation',
    label: 'Varför just du?',
    question: 'Varför söker du till ambulanssjukvården, och vad gör dig mer lämpad än andra?',
  },
  {
    key: 'styrkor',
    section: 'Personligt & motivation',
    label: 'Styrkor & svagheter',
    question: 'Vilka är dina tre största styrkor och tre största svagheter?',
  },
  {
    key: 'mognad',
    section: 'Personligt & motivation',
    label: 'Mognad & professionalism',
    question: 'Hur skulle du beskriva din mognad, och vad innebär professionalism för dig?',
  },
  {
    key: 'rpbegrepp',
    section: 'Regler & RP',
    label: 'FearRP, FailRP, Powergaming',
    question: 'Förklara skillnaden mellan FearRP, FailRP och Powergaming.',
  },
  {
    key: 'ooc',
    section: 'Regler & RP',
    label: 'OOC-info IC',
    question: 'Vad innebär det att aldrig använda OOC-information IC?',
  },
  {
    key: 'medvetslos',
    section: 'Regler & RP',
    label: 'Patient som pratar OOC',
    question:
      'En patient spelar medvetslös men pratar OOC, eller vägrar samarbeta — hur hanterar du det?',
  },
  {
    key: 'kollega',
    section: 'Regler & RP',
    label: 'Kollegas regelbrott',
    question:
      'En kollega bryter mot regler eller gör ett allvarligt RP-misstag under ett larm — hur agerar du?',
  },
  {
    key: 'order',
    section: 'Regler & RP',
    label: 'Order vs. serverregler',
    question:
      'Vad gör du om du måste välja mellan att följa en order från en kollega och att följa serverns regler?',
  },
  {
    key: 'realism',
    section: 'Scenarier & yrkesutövning',
    label: 'Realistisk vård-RP',
    question: 'Hur skapar du en realistisk vård-RP utan att överdriva?',
  },
  {
    key: 'prioritering',
    section: 'Scenarier & yrkesutövning',
    label: 'Flera larm samtidigt',
    question:
      'Du är ensam i tjänst och får tre larm samtidigt, eller kommer till en olycka med flera skadade — hur prioriterar du?',
  },
  {
    key: 'hotfull',
    section: 'Scenarier & yrkesutövning',
    label: 'Aggressiv patient & polis',
    question: 'Hur hanterar du en aggressiv eller hotfull patient tillsammans med polis?',
  },
  {
    key: 'gang',
    section: 'Scenarier & yrkesutövning',
    label: 'Gängscenario',
    question: 'Hur hanterar du ett larm som är kopplat till ett pågående gängscenario?',
  },
  {
    key: 'sekretess',
    section: 'Scenarier & yrkesutövning',
    label: 'Sekretess & polis',
    question:
      'Vad innebär sekretess i ambulans-RP, och hur agerar du om polisen ber om patientinformation?',
  },
  {
    key: 'larmflode',
    section: 'Scenarier & yrkesutövning',
    label: 'Komplext larm, A till Ö',
    question: 'Beskriv kortfattat hur du hanterar ett komplicerat larm från början till slut.',
  },
  {
    key: 'rang',
    section: 'Team & utveckling',
    label: 'Rang eller kompetens?',
    question: 'Vad är viktigast: rang eller kompetens? Motivera.',
  },
  {
    key: 'upplarning',
    section: 'Team & utveckling',
    label: 'Upplärning & konflikter',
    question:
      'Hur lär du upp en nyanställd, och hur hanterar du en konflikt mellan kollegor?',
  },
  {
    key: 'bidra',
    section: 'Team & utveckling',
    label: 'Bidra till sjukvården',
    question: 'Hur vill du bidra till att förbättra ambulanssjukvården på Tropical?',
  },
  {
    key: 'mal',
    section: 'Team & utveckling',
    label: 'Mål 30 dagar & avslag',
    question:
      'Vilka konkreta mål har du under dina första 30 dagar, och hur reagerar du om din ansökan blir nekad?',
  },
];

const WELCOME_CHANNEL_NAMES = new Set([
  'welcome',
  'välkommen',
  'valkommen',
  '👋-välkommen',
  '👋welcome',
  'välkomstkanal',
]);

if (!TOKEN) {
  console.error('❌ DISCORD_TOKEN saknas. Lägg in din bot-token i .env och starta igen.');
  process.exit(1);
}

if (!existsSync(BANNER_PATH)) {
  console.warn(`⚠️  Hittade ingen banner på ${BANNER_PATH} – välkomstmeddelandet skickas utan bild.`);
}

/* ------------------------------------------------------------------ */
/*  Klient                                                             */
/* ------------------------------------------------------------------ */

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

/* ------------------------------------------------------------------ */
/*  Slash-kommandon                                                    */
/* ------------------------------------------------------------------ */

const testCommand = new SlashCommandBuilder()
  .setName('test')
  .setDescription('Skickar ett test av välkomstmeddelandet i den här kanalen')
  .setDMPermission(false);

const importantCommand = new SlashCommandBuilder()
  .setName('viktigt-m')
  .setDescription('Skickar ett viktigt meddelande till kanalen för viktiga meddelanden')
  .setDMPermission(false);

const rulesCommand = new SlashCommandBuilder()
  .setName('regler')
  .setDescription('Postar nya regler i reglerkanalen')
  .setDMPermission(false);

const infoCommand = new SlashCommandBuilder()
  .setName('info')
  .setDescription('Postar information i kanalen om sjukvården')
  .setDMPermission(false);

async function registerCommands(guild) {
  try {
    await guild.commands.set([
      testCommand.toJSON(),
      importantCommand.toJSON(),
      rulesCommand.toJSON(),
      infoCommand.toJSON(),
    ]);
    console.log(`✅ /test, /viktigt-m, /regler och /info registrerade i "${guild.name}"`);
  } catch (error) {
    console.warn(`⚠️  Kunde inte registrera kommandon i "${guild.name}":`, error.message);
  }
}

/* ------------------------------------------------------------------ */
/*  Byggstenar                                                         */
/* ------------------------------------------------------------------ */

function applyButtonRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(APPLY_BUTTON_ID)
      .setLabel('Ansök som sjukvårdare')
      .setEmoji('📝')
      .setStyle(ButtonStyle.Success),
  );
}

function closeButtonRow(customId = CLOSE_BUTTON_ID) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(customId)
      .setLabel('Stäng ticket')
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Danger),
  );
}

function canSend(channel, me) {
  if (!channel) return false;

  const sendable =
    typeof channel.isSendable === 'function' ? channel.isSendable() : channel.isTextBased?.();
  if (!sendable) return false;

  if (me && channel.permissionsFor) {
    const perms = channel.permissionsFor(me);
    if (perms && !perms.has(PermissionsBitField.Flags.SendMessages)) return false;
  }

  return true;
}

async function resolveWelcomeChannel(guild) {
  const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));

  if (WELCOME_CHANNEL_ID) {
    const channel =
      guild.channels.cache.get(WELCOME_CHANNEL_ID) ??
      (await guild.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null));

    if (canSend(channel, me)) return channel;

    console.warn(
      `⚠️  Kanalen WELCOME_CHANNEL_ID=${WELCOME_CHANNEL_ID} kunde inte användas i "${guild.name}". Letar vidare…`,
    );
  }

  const named = guild.channels.cache.find((channel) => {
    const name = channel.name.toLowerCase();
    return (
      (WELCOME_CHANNEL_NAMES.has(name) || name.includes('välkommen') || name.includes('welcome')) &&
      canSend(channel, me)
    );
  });
  if (named) return named;

  if (canSend(guild.systemChannel, me)) return guild.systemChannel;

  return guild.channels.cache.find((channel) => canSend(channel, me)) ?? null;
}

function buildWelcomeEmbed(member, { test = false } = {}) {
  const guild = member.guild;
  const displayName = member.displayName ?? member.user.username;

  const embed = new EmbedBuilder()
    .setColor(RED)
    .setAuthor({
      name: `${guild.name} • Akutintag`,
      iconURL: guild.iconURL({ size: 128 }) ?? undefined,
    })
    .setTitle(`🚑 Välkommen ${displayName} till Tropical Sjukvård`)
    .setDescription(
      [
        `👋 Hej ${member} — kul att du är här!`,
        '',
        '**Tropical Sjukvård** samlar akutläkare, sjuksköterskor, ambulanspersonal och alla som vill hänga med oss. Ta på dig stetoskopet och känn dig hemma.',
        '',
        '> 🩺 *Närvarande, trygga och redo — dygnet runt.*',
      ].join('\n'),
    )
    .addFields(
      {
        name: '🚑 Kom igång',
        value: [
          `\`1\` Läs <#${START_CHANNEL_ID}> — regler, handbok och ansökan`,
          `\`2\` Kolla <#${ABOUT_CHANNEL_ID}> — vad sjukvården gör`,
          `\`3\` Ansök om tjänst med knappen nedan 📝`,
        ].join('\n'),
        inline: false,
      },
      {
        name: '📜 Regler',
        value: `Läs igenom <#${RULES_CHANNEL_ID}> innan du skriver i kanalerna — det tar en minut och gör det trevligt för alla.`,
        inline: false,
      },
      {
        name: '📝 Bli en del av sjukvården',
        value:
          'Vill du jobba hos oss? Klicka på **Ansök som sjukvårdare** nedan. Då öppnas en privat ticket där du svarar på några frågor, och personalen granskar din ansökan.',
        inline: false,
      },
      {
        name: '🆘 Behöver du hjälp?',
        value:
          'Öppna en ticket eller pinga en **moderator** — vi finns här när larmet går.',
        inline: false,
      },
    )
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setFooter({
      text: `${guild.name} • Medlem #${guild.memberCount ?? '–'}${test ? ' • 🧪 Testläge' : ''}`,
      iconURL: member.user.displayAvatarURL({ size: 64 }),
    })
    .setTimestamp(new Date());

  if (existsSync(BANNER_PATH)) {
    embed.setImage(`attachment://${BANNER_NAME}`);
  }

  return embed;
}

function buildWelcomePayload(member, { test = false } = {}) {
  const payload = {
    embeds: [buildWelcomeEmbed(member, { test })],
    components: [applyButtonRow()],
  };

  if (existsSync(BANNER_PATH)) {
    payload.files = [new AttachmentBuilder(BANNER_PATH, { name: BANNER_NAME })];
  }

  return payload;
}

/* ------------------------------------------------------------------ */
/*  Ansökan / ticket                                                   */
/* ------------------------------------------------------------------ */

function safeChannelName(username) {
  const clean = username
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 18);
  return clean || 'medlem';
}

/* --- lagring av pågående ansökningar --- */

const APPLICATIONS_PATH = path.resolve('data/applications.json');
const applications = new Map();

function loadApplications() {
  try {
    const raw = JSON.parse(readFileSync(APPLICATIONS_PATH, 'utf8'));
    for (const [channelId, value] of Object.entries(raw)) applications.set(channelId, value);
  } catch {
    /* ingen fil ännu */
  }
}

function saveApplications() {
  try {
    mkdirSync(path.dirname(APPLICATIONS_PATH), { recursive: true });
    writeFileSync(APPLICATIONS_PATH, JSON.stringify(Object.fromEntries(applications), null, 2));
  } catch (error) {
    console.warn('⚠️  Kunde inte spara ansökningar:', error.message);
  }
}

loadApplications();

function isReviewer(member) {
  return Boolean(member?.roles?.cache?.some((role) => STAFF_ROLE_IDS.includes(role.id)));
}

function staffRoleOverwrites(guild) {
  return STAFF_ROLE_IDS.filter((id) => guild.roles.cache.has(id)).map((id) => ({
    id,
    allow: [
      PermissionsBitField.Flags.ViewChannel,
      PermissionsBitField.Flags.SendMessages,
      PermissionsBitField.Flags.ReadMessageHistory,
      PermissionsBitField.Flags.AttachFiles,
    ],
  }));
}

function applicationIntroEmbed() {
  return new EmbedBuilder()
    .setColor(BLUE)
    .setTitle('📝 Ansökan – sjukvårdare')
    .setDescription(
      [
        'Välkommen! Boten ställer några frågor och du svarar med knappen **Svara** — en fråga i taget.',
        '',
        `Läs gärna <#${RULES_CHANNEL_ID}> och <#${ABOUT_CHANNEL_ID}> innan du börjar.`,
        '',
        'När alla frågor är besvarade pingas ledningen och granskar din ansökan.',
      ].join('\n'),
    )
    .addFields({
      name: '📋 Frågorna du får',
      value: [
        ...Object.entries(
          APPLICATION_QUESTIONS.reduce((sections, question) => {
            sections[question.section] = (sections[question.section] ?? 0) + 1;
            return sections;
          }, {}),
        ).map(([section, count]) => `**${section}** — ${count} frågor`),
        '',
        `Totalt ${APPLICATION_QUESTIONS.length} frågor, en i taget.`,
      ].join('\n'),
      inline: false,
    })
    .setFooter({ text: 'Tropical Sjukvård • Rekrytering' })
    .setTimestamp(new Date());
}

function questionEmbed(step) {
  const question = APPLICATION_QUESTIONS[step];
  return new EmbedBuilder()
    .setColor(BLUE)
    .setTitle(`📝 Fråga ${step + 1} av ${APPLICATION_QUESTIONS.length}`)
    .setDescription(`**${question.question}**`)
    .setFooter({ text: 'Tryck på knappen nedan för att svara' });
}

function answerRow(channelId, step) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${APP_ANSWER_ID}:${channelId}:${step}`)
      .setLabel(`Svara på fråga ${step + 1}`)
      .setEmoji('✍️')
      .setStyle(ButtonStyle.Primary),
  );
}

async function startApplication(interaction) {
  try {
    if (!interaction.inGuild() || !interaction.member) {
      await interaction.reply({
        content: '❌ Ansökan fungerar bara inne på en server.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const applicant =
      (await guild.members.fetch(interaction.user.id).catch(() => null)) ?? interaction.member;
    const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));

    const existing = guild.channels.cache.find(
      (channel) => channel.topic === `${TICKET_TOPIC_PREFIX}${applicant.id}`,
    );
    if (existing) {
      await interaction.editReply({
        content: `📝 Du har redan en öppen ansökan: ${existing}`,
      });
      return;
    }

    const allow = [
      PermissionsBitField.Flags.ViewChannel,
      PermissionsBitField.Flags.SendMessages,
      PermissionsBitField.Flags.ReadMessageHistory,
      PermissionsBitField.Flags.AttachFiles,
      PermissionsBitField.Flags.EmbedLinks,
    ];

    const channel = await guild.channels.create({
      name: `📝・ansokan-${safeChannelName(applicant.user.username)}`,
      type: ChannelType.GuildText,
      parent: LEAD_TICKET_CATEGORY_ID,
      topic: `${TICKET_TOPIC_PREFIX}${applicant.id}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
        { id: applicant.id, allow },
        ...(me ? [{ id: me.id, allow }] : []),
        ...staffRoleOverwrites(guild),
      ],
    });

    applications.set(channel.id, {
      userId: applicant.id,
      answers: {},
      step: 0,
      status: null,
      startedAt: new Date().toISOString(),
    });
    saveApplications();

    await channel.send({
      content: `${applicant}`,
      embeds: [applicationIntroEmbed()],
      components: [answerRow(channel.id, 0)],
    });

    await interaction.editReply({
      content: `✅ Din ansökan är öppnad: ${channel}\nSvara på frågorna där inne — ledningen pingas när du är klar.`,
    });

    console.log(`📝 Ansökan startad av ${interaction.user.tag} (${channel.name})`);
  } catch (error) {
    console.error('❌ Fel vid start av ansökan:', error);
    await replyWithError(interaction, error, 'ansökan');
  }
}

/**
 * Läser tillbaka en pågående ansökan från kanalen.
 * Svaren postas som "**N. Etikett**\nsvar" i ticketen, så tillståndet
 * överlever omstarter även om filsystemet inte är persistent.
 */
async function recoverApplication(channel, channelId, userId) {
  const fresh = {
    userId,
    answers: {},
    step: 0,
    status: null,
    startedAt: new Date().toISOString(),
  };

  try {
    const messages = await channel?.messages?.fetch?.({ limit: 100 });
    const found = [];

    for (const message of messages?.values?.() ?? []) {
      if (message.author?.id !== client.user?.id) continue;

      const match = /^\*\*(\d+)\. (.+?)\*\*\n([\s\S]+)$/.exec(message.content?.trim() ?? '');
      if (!match) continue;

      const index = Number(match[1]) - 1;
      const question = APPLICATION_QUESTIONS[index];
      if (!question) continue;

      found.push({ index, key: question.key, answer: match[3] });
    }

    found.sort((a, b) => a.index - b.index);
    for (const item of found) fresh.answers[item.key] = item.answer;
    if (found.length) fresh.step = found[found.length - 1].index + 1;
    if (fresh.step >= APPLICATION_QUESTIONS.length) fresh.status = 'pending';
  } catch (error) {
    console.warn('⚠️  Kunde inte läsa tillbaka ansökan:', error.message);
  }

  applications.set(channelId, fresh);
  saveApplications();
  return fresh;
}

async function openAnswerModal(interaction) {
  try {
    const [, , channelId, stepRaw] = interaction.customId.split(':');
    const step = Number(stepRaw);
    let app = applications.get(channelId);

    if (!app) {
      app = await recoverApplication(interaction.channel, channelId, interaction.user.id);
    }

    if (app.userId !== interaction.user.id) {
      await interaction.reply({
        content: '❌ Bara den sökande kan svara på frågorna.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (step !== app.step) {
      await interaction.message?.edit({ components: [] }).catch(() => {});
      await interaction.reply({
        content:
          app.step >= APPLICATION_QUESTIONS.length
            ? '✅ Du har redan svarat på alla frågor.'
            : `⚠️ Fråga ${step + 1} är redan besvarad. Använd knappen för fråga ${app.step + 1}.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const question = APPLICATION_QUESTIONS[step];
    if (!question) {
      await interaction.reply({
        content: '❌ Den frågan finns inte längre.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const modal = new ModalBuilder()
      .setCustomId(`${APP_MODAL_ID}:${channelId}:${step}`)
      .setTitle(`Fråga ${step + 1} av ${APPLICATION_QUESTIONS.length}`)
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId(APP_TEXT_ID)
            .setLabel(question.label.slice(0, 45))
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder(question.question.slice(0, 100))
            .setMinLength(1)
            .setMaxLength(1000)
            .setRequired(true),
        ),
      );

    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Fel vid svarsmodal:', error);
    await replyWithError(interaction, error, 'svarsformuläret');
  }
}

async function submitAnswer(interaction) {
  try {
    const [, , channelId, stepRaw] = interaction.customId.split(':');
    const step = Number(stepRaw);
    let app = applications.get(channelId);

    if (!app) {
      app = await recoverApplication(interaction.channel, channelId, interaction.user.id);
    }

    if (!app || app.userId !== interaction.user.id) {
      await interaction.reply({
        content: '❌ Ansökan hittades inte eller tillhör någon annan.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const question = APPLICATION_QUESTIONS[step];
    if (!question) {
      await interaction.reply({
        content: '❌ Den frågan finns inte längre.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Svara direkt så Discord inte hinner time-outa interaktionen.
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // Ta bort knappen från frågan som besvarades, så bara senaste frågan kan besvaras.
    await interaction.message?.edit({ components: [] }).catch(() => {});

    const answer = interaction.fields.getTextInputValue(APP_TEXT_ID).trim();
    app.answers[question.key] = answer;
    app.step = Math.max(app.step ?? 0, step + 1);
    saveApplications();

    const channel =
      interaction.channel ?? (await client.channels.fetch(channelId).catch(() => null));

    if (!channel) {
      await interaction.editReply({ content: '❌ Hittade inte ansökningskanalen.' });
      return;
    }

    // 1. Svaret läggs i kanalen
    await channel
      .send({
        content: `**${step + 1}. ${question.label}**\n${answer.slice(0, 1500)}`,
        allowedMentions: { parse: [] },
      })
      .catch(() => {});

    const next = app.step;

    // 2. Nästa fråga skickas direkt efter
    if (next < APPLICATION_QUESTIONS.length) {
      await channel.send({
        embeds: [questionEmbed(next)],
        components: [answerRow(channelId, next)],
      });

      await interaction.editReply({
        content: `✅ Sparat! Nu kommer fråga ${next + 1} av ${APPLICATION_QUESTIONS.length}.`,
      });
      return;
    }

    // 3. Alla frågor besvarade – skicka till granskning
    if (app.status !== 'pending' && app.status !== 'approved' && app.status !== 'denied') {
      app.status = 'pending';
      app.finishedAt = new Date().toISOString();
      saveApplications();

      await finishApplication(channel, app);
      console.log(`📋 Ansökan klar för granskning i ${channel.name}`);
    }

    await interaction.editReply({
      content: '✅ Tack! Alla frågor är besvarade — ledningen har blivit pingad.',
    });
  } catch (error) {
    console.error('❌ Fel vid sparning av svar:', error);
    await replyWithError(interaction, error, 'svaret');
  }
}

async function finishApplication(channel, app) {
  const fields = APPLICATION_QUESTIONS.map((question, index) => ({
    name: `${index + 1}. ${question.label}`.slice(0, 256),
    value: (app.answers[question.key] ?? '–').slice(0, 180),
    inline: false,
  }));

  const embed = new EmbedBuilder()
    .setColor(BLUE)
    .setAuthor({ name: 'Tropical Sjukvård • Rekrytering' })
    .setTitle('📋 Ansökan klar för granskning')
    .setDescription(
      `<@${app.userId}> har svarat på alla frågor. Ledningen har blivit pingad och granskar ansökan.`,
    )
    .addFields(fields)
    .setFooter({ text: 'Endast ledningen kan godkänna eller neka' })
    .setTimestamp(new Date());

  const reviewRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${APP_REVIEW_APPROVE}:${channel.id}`)
      .setLabel('Godkänn')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`${APP_REVIEW_DENY}:${channel.id}`)
      .setLabel('Neka')
      .setEmoji('❌')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`${APP_REVIEW_INVITE}:${channel.id}`)
      .setLabel('Bjud in medlem')
      .setEmoji('👥')
      .setStyle(ButtonStyle.Secondary),
  );

  await channel.send({
    content: `${STAFF_ROLE_IDS.map((id) => `<@&${id}>`).join(' ')} <@${app.userId}>`,
    embeds: [embed],
    components: [reviewRow],
    allowedMentions: { roles: STAFF_ROLE_IDS, users: [app.userId] },
  });
}

/* ------------------------------------------------------------------ */
/*  Events                                                             */
/* ------------------------------------------------------------------ */

client.once(Events.ClientReady, async (readyClient) => {
  readyClient.user.setPresence({
    status: 'online',
    activities: [
      {
        name: '🚨 akutlarm på Tropical Sjukvård',
        type: ActivityType.Watching,
      },
    ],
  });

  const permissions = PermissionsBitField.resolve([
    PermissionsBitField.Flags.ViewChannel,
    PermissionsBitField.Flags.SendMessages,
    PermissionsBitField.Flags.EmbedLinks,
    PermissionsBitField.Flags.AttachFiles,
    PermissionsBitField.Flags.ReadMessageHistory,
    PermissionsBitField.Flags.ManageChannels,
    PermissionsBitField.Flags.ManageRoles,
  ]);

  const invite = `https://discord.com/oauth2/authorize?client_id=${readyClient.user.id}&scope=bot%20applications.commands&permissions=${permissions}`;

  console.log(`✅ Inloggad som ${readyClient.user.tag}`);
  console.log(`   Servrar: ${readyClient.guilds.cache.size}`);
  console.log(`   Bjud in botten: ${invite}`);
  console.log('   Kom ihåg: Server Members Intent måste vara påslagen i Developer Portal -> Bot.');

  for (const guild of readyClient.guilds.cache.values()) {
    await registerCommands(guild);
  }
});

client.on(Events.GuildCreate, async (guild) => {
  console.log(`📥 Bjuden till "${guild.name}"`);
  await registerCommands(guild);
});

client.on(Events.GuildMemberAdd, async (member) => {
  try {
    if (member.user.bot) return;

    // Ge medlemsrollen direkt vid join
    try {
      await member.roles.add(MEMBER_ROLE_ID, 'Automatisk medlemsroll vid join');
      console.log(`🎭 Medlemsroll given till ${member.user.tag}`);
    } catch (error) {
      console.warn(`⚠️  Kunde inte ge medlemsroll till ${member.user.tag}:`, error.message);
    }

    const channel = await resolveWelcomeChannel(member.guild);
    if (!channel) {
      console.warn(`⚠️  Ingen kanal att skicka välkomstmeddelande till i "${member.guild.name}".`);
      return;
    }

    await channel.send(buildWelcomePayload(member));
    console.log(`👋 Välkomnade ${member.user.tag} i #${channel.name}`);
  } catch (error) {
    console.error(`❌ Kunde inte välkomna ${member.user.tag}:`, error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  /* ---------------- /test ---------------- */
  if (interaction.isChatInputCommand() && interaction.commandName === 'test') {
    try {
      if (!interaction.inGuild() || !interaction.member) {
        await interaction.reply({
          content: '❌ /test fungerar bara inne på en server.',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      await interaction.deferReply();

      const member =
        (await interaction.guild.members.fetch(interaction.user.id).catch(() => null)) ??
        interaction.member;

      await interaction.editReply({
        content: '🧪 **Testläge** – så här ser välkomstmeddelandet ut:',
        ...buildWelcomePayload(member, { test: true }),
      });

      console.log(`🧪 /test körd av ${interaction.user.tag}`);
    } catch (error) {
      console.error('❌ Fel vid /test:', error);
      await replyWithError(interaction, error, 'testet');
    }
    return;
  }

  /* ---------------- /viktigt-m ---------------- */
  if (interaction.isChatInputCommand() && interaction.commandName === 'viktigt-m') {
    await openImportantModal(interaction);
    return;
  }

  /* ---------------- /regler och /info ---------------- */
  if (interaction.isChatInputCommand() && interaction.commandName === 'regler') {
    await openPostModal(interaction, 'regler');
    return;
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'info') {
    await openPostModal(interaction, 'info');
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith(POST_MODAL_PREFIX)) {
    await submitPost(interaction);
    return;
  }

  /* ---------------- modal: viktigt meddelande ---------------- */
  if (interaction.isModalSubmit() && interaction.customId === IMPORTANT_MODAL_ID) {
    await handleImportantSubmit(interaction);
    return;
  }

  /* ---------------- kontakta ledningen ---------------- */
  if (interaction.isModalSubmit() && interaction.customId.startsWith(`${LEAD_MODAL_ID}:`)) {
    await handleLeadTicket(interaction);
    return;
  }

  /* ---------------- ansökan: svar & granskning ---------------- */
  if (interaction.isModalSubmit() && interaction.customId.startsWith(`${APP_MODAL_ID}:`)) {
    await submitAnswer(interaction);
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith(`${APP_APPROVE_MODAL}:`)) {
    await submitApproval(interaction);
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith(`${APP_DENY_MODAL}:`)) {
    await submitDenial(interaction);
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith(`${APP_INVITE_MODAL}:`)) {
    await submitInvite(interaction);
    return;
  }

  if (
    interaction.isStringSelectMenu() &&
    (interaction.customId === LEAD_WHO_SELECT_ID || interaction.customId === LEAD_PRIO_SELECT_ID)
  ) {
    await updateLeadPicker(interaction);
    return;
  }

  /* ---------------- knappar ---------------- */
  if (interaction.isButton()) {
    console.log(`🔘 ${interaction.customId} – ${interaction.user.tag}`);

    if (interaction.customId === APPLY_BUTTON_ID || interaction.customId === APP_START_BUTTON_ID) {
      await startApplication(interaction);
      return;
    }

    if (interaction.customId.startsWith(`${APP_ANSWER_ID}:`)) {
      await openAnswerModal(interaction);
      return;
    }

    if (interaction.customId.startsWith(`${APP_REVIEW_APPROVE}:`)) {
      await handleReviewAction(interaction, 'approve');
      return;
    }

    if (interaction.customId.startsWith(`${APP_REVIEW_DENY}:`)) {
      await handleReviewAction(interaction, 'deny');
      return;
    }

    if (interaction.customId.startsWith(`${APP_REVIEW_INVITE}:`)) {
      await handleReviewAction(interaction, 'invite');
      return;
    }

    if (interaction.customId === LEAD_OPEN_BUTTON_ID) {
      await openLeadPicker(interaction);
      return;
    }

    if (interaction.customId.startsWith(`${LEAD_CONTINUE_ID}:`)) {
      await openLeadModal(interaction);
      return;
    }

    if (interaction.customId === CLOSE_BUTTON_ID || interaction.customId === LEAD_CLOSE_BUTTON_ID) {
      await handleTicketClose(interaction);
    }
  }
});

async function handleReviewAction(interaction, action) {
  try {
    if (!isReviewer(interaction.member)) {
      await interaction.reply({
        content: '❌ Endast ledningen kan godkänna, neka eller bjuda in medlemmar.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channelId = interaction.customId.split(':')[2];
    const app = applications.get(channelId);

    if (!app) {
      await interaction.reply({
        content: '❌ Ansökan hittades inte i botens minne.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (app.status === 'approved' || app.status === 'denied') {
      await interaction.reply({
        content: `❌ Ansökan är redan ${app.status === 'approved' ? 'godkänd' : 'nekad'}.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (action === 'invite') {
      const modal = new ModalBuilder()
        .setCustomId(`${APP_INVITE_MODAL}:${channelId}`)
        .setTitle('👥 Bjud in medlem till ticketen')
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId('sok:medlem')
              .setLabel('Medlems-ID eller @mention')
              .setStyle(TextInputStyle.Short)
              .setPlaceholder('t.ex. 123456789012345678')
              .setMinLength(2)
              .setMaxLength(100)
              .setRequired(true),
          ),
        );

      await interaction.showModal(modal);
      return;
    }

    const isApprove = action === 'approve';
    const modal = new ModalBuilder()
      .setCustomId(`${isApprove ? APP_APPROVE_MODAL : APP_DENY_MODAL}:${channelId}`)
      .setTitle(isApprove ? '✅ Godkänn ansökan' : '❌ Neka ansökan')
      .addComponents(
        ...(isApprove
          ? [
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId('sok:roll')
                  .setLabel('Roll / befattning')
                  .setStyle(TextInputStyle.Short)
                  .setPlaceholder('t.ex. Ambulanssjukvårdare')
                  .setMaxLength(80)
                  .setRequired(true),
              ),
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId('sok:gratulation')
                  .setLabel('Motivering / gratulationstal')
                  .setStyle(TextInputStyle.Paragraph)
                  .setPlaceholder('Skriv något till den nya medarbetaren…')
                  .setMaxLength(1200)
                  .setRequired(true),
              ),
            ]
          : [
              new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                  .setCustomId('sok:anledning')
                  .setLabel('Anledning till avslag')
                  .setStyle(TextInputStyle.Paragraph)
                  .setPlaceholder('Förklara kort varför ansökan nekas.')
                  .setMaxLength(1200)
                  .setRequired(true),
              ),
            ]),
      );

    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Fel vid granskningsval:', error);
    await replyWithError(interaction, error, 'granskningen');
  }
}

async function submitApproval(interaction) {
  try {
    if (!isReviewer(interaction.member)) {
      await interaction.reply({
        content: '❌ Endast ledningen kan godkänna ansökningar.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channelId = interaction.customId.split(':')[2];
    const app = applications.get(channelId);
    if (!app) {
      await interaction.reply({
        content: '❌ Ansökan hittades inte i botens minne.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const role = interaction.fields.getTextInputValue('sok:roll').trim();
    const speech = interaction.fields.getTextInputValue('sok:gratulation').trim();

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const resultChannel =
      guild.channels.cache.get(APP_RESULT_CHANNEL_ID) ??
      (await guild.channels.fetch(APP_RESULT_CHANNEL_ID).catch(() => null));

    if (!resultChannel) {
      await interaction.editReply({
        content: `❌ Hittade inte kanalen för ansökningssvar (${APP_RESULT_CHANNEL_ID}).`,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0x2ecc71)
      .setAuthor({
        name: `${guild.name} • Rekrytering`,
        iconURL: guild.iconURL({ size: 128 }) ?? undefined,
      })
      .setTitle('✅ Ansökan godkänd')
      .setDescription(speech)
      .addFields(
        { name: '👤 Sökande', value: `<@${app.userId}>`, inline: true },
        { name: '🩺 Roll', value: role || '–', inline: true },
        { name: '🗂️ Handläggare', value: `${interaction.user}`, inline: true },
      )
      .setFooter({ text: 'Tropical Sjukvård • Rekrytering' })
      .setTimestamp(new Date());

    await resultChannel.send({
      content: `<@${app.userId}>`,
      embeds: [embed],
      allowedMentions: { users: [app.userId] },
    });

    app.status = 'approved';
    app.handledBy = interaction.user.id;
    app.handledAt = new Date().toISOString();
    saveApplications();

    await interaction.message.edit({ components: [] }).catch(() => {});

    const ticketChannel =
      guild.channels.cache.get(channelId) ??
      (await guild.channels.fetch(channelId).catch(() => null));

    // Stäng ansökningsticket
    if (ticketChannel) {
      await ticketChannel
        .delete(`Ansökan godkänd av ${interaction.user.tag}`)
        .catch((error) =>
          console.warn('⚠️  Kunde inte stänga ansökningsticket:', error.message),
        );
    }

    applications.delete(channelId);
    saveApplications();

    await interaction.editReply({
      content: `✅ Ansökan godkänd. Svaret är postat i ${resultChannel} och ticketen är stängd.`,
    });

    console.log(`✅ Ansökan i ${channelId} godkänd av ${interaction.user.tag}`);
  } catch (error) {
    console.error('❌ Fel vid godkännande:', error);
    await replyWithError(interaction, error, 'godkännandet');
  }
}

async function submitDenial(interaction) {
  try {
    if (!isReviewer(interaction.member)) {
      await interaction.reply({
        content: '❌ Endast ledningen kan neka ansökningar.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channelId = interaction.customId.split(':')[2];
    const app = applications.get(channelId);
    if (!app) {
      await interaction.reply({
        content: '❌ Ansökan hittades inte i botens minne.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const reason = interaction.fields.getTextInputValue('sok:anledning').trim();

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const resultChannel =
      guild.channels.cache.get(APP_RESULT_CHANNEL_ID) ??
      (await guild.channels.fetch(APP_RESULT_CHANNEL_ID).catch(() => null));

    if (!resultChannel) {
      await interaction.editReply({
        content: `❌ Hittade inte kanalen för ansökningssvar (${APP_RESULT_CHANNEL_ID}).`,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0xe63946)
      .setAuthor({
        name: `${guild.name} • Rekrytering`,
        iconURL: guild.iconURL({ size: 128 }) ?? undefined,
      })
      .setTitle('❌ Ansökan nekad')
      .setDescription(reason)
      .addFields(
        { name: '👤 Sökande', value: `<@${app.userId}>`, inline: true },
        { name: '🗂️ Handläggare', value: `${interaction.user}`, inline: true },
      )
      .setFooter({ text: 'Tropical Sjukvård • Rekrytering' })
      .setTimestamp(new Date());

    await resultChannel.send({
      content: `<@${app.userId}>`,
      embeds: [embed],
      allowedMentions: { users: [app.userId] },
    });

    app.status = 'denied';
    app.handledBy = interaction.user.id;
    app.handledAt = new Date().toISOString();
    saveApplications();

    await interaction.message.edit({ components: [] }).catch(() => {});

    const ticketChannel =
      guild.channels.cache.get(channelId) ??
      (await guild.channels.fetch(channelId).catch(() => null));

    // Stäng ansökningsticket
    if (ticketChannel) {
      await ticketChannel
        .delete(`Ansökan nekad av ${interaction.user.tag}`)
        .catch((error) =>
          console.warn('⚠️  Kunde inte stänga ansökningsticket:', error.message),
        );
    }

    applications.delete(channelId);
    saveApplications();

    await interaction.editReply({
      content: `❌ Ansökan nekad. Svaret är postat i ${resultChannel} och ticketen är stängd.`,
    });

    console.log(`❌ Ansökan i ${channelId} nekad av ${interaction.user.tag}`);
  } catch (error) {
    console.error('❌ Fel vid nekande:', error);
    await replyWithError(interaction, error, 'nekandet');
  }
}

async function submitInvite(interaction) {
  try {
    if (!isReviewer(interaction.member)) {
      await interaction.reply({
        content: '❌ Endast ledningen kan bjuda in medlemmar.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channelId = interaction.customId.split(':')[2];
    const raw = interaction.fields.getTextInputValue('sok:medlem').trim();
    const userId = raw.replace(/[^0-9]/g, '');

    if (!userId) {
      await interaction.reply({
        content: '❌ Ange ett giltigt medlems-ID eller en @mention.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const target = await guild.members.fetch(userId).catch(() => null);

    if (!target) {
      await interaction.editReply({
        content: '❌ Hittade ingen medlem med det ID:t på servern.',
      });
      return;
    }

    const channel =
      guild.channels.cache.get(channelId) ??
      (await guild.channels.fetch(channelId).catch(() => null));

    if (!channel) {
      await interaction.editReply({ content: '❌ Hittade inte ticketkanalen.' });
      return;
    }

    await channel.permissionOverwrites.edit(target.id, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true,
    });

    await channel.send({
      content: `👥 ${target} har blivit inbjuden till ticketen av ${interaction.user}.`,
    });

    await interaction.editReply({ content: `✅ ${target} är nu inbjuden till ticketen.` });

    console.log(`👥 ${interaction.user.tag} bjöd in ${target.user.tag} till ${channel.name}`);
  } catch (error) {
    console.error('❌ Fel vid inbjudan:', error);
    await replyWithError(interaction, error, 'inbjudan');
  }
}

async function handleTicketClose(interaction) {
  try {
    const channel = interaction.channel;
    const topic = channel?.topic ?? '';
    const prefix = [LEAD_TICKET_TOPIC, TICKET_TOPIC_PREFIX].find((p) => topic.startsWith(p));
    const isTicket = Boolean(prefix);
    const ownerId = prefix ? topic.slice(prefix.length) : null;
    const isStaff = interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageChannels);

    if (!isTicket || (!isStaff && ownerId !== interaction.user.id)) {
      await interaction.reply({
        content: '❌ Du kan bara stänga din egen ticket.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.reply({ content: '🔒 Stänger ticket…', flags: MessageFlags.Ephemeral });
    await channel.delete(`Ticket stängd av ${interaction.user.tag}`).catch(() => {});
    console.log(`🔒 Ticket ${channel.name} stängd av ${interaction.user.tag}`);
  } catch (error) {
    console.error('❌ Fel vid stängning av ticket:', error);
    await replyWithError(interaction, error, 'stängningen');
  }
}

async function openImportantModal(interaction) {
  try {
    if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages)) {
      await interaction.reply({
        content: '❌ Du behöver behörigheten **Hantera meddelanden** för att skicka viktiga meddelanden.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const modal = new ModalBuilder()
      .setCustomId(IMPORTANT_MODAL_ID)
      .setTitle('📢 Viktigt meddelande')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId(IMPORTANT_TEXT_ID)
            .setLabel('Skriv meddelandet som ska skickas ut')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Exempel: Akut övning klockan 20:00 — all personal inställer sig i tjänst.')
            .setMinLength(3)
            .setMaxLength(3800)
            .setRequired(true),
        ),
      );

    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Fel vid öppning av viktigt-modal:', error);
    await replyWithError(interaction, error, 'meddelandefönstret');
  }
}

async function handleImportantSubmit(interaction) {
  try {
    if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages)) {
      await interaction.reply({
        content: '❌ Du behöver behörigheten **Hantera meddelanden** för att skicka viktiga meddelanden.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const text = interaction.fields.getTextInputValue(IMPORTANT_TEXT_ID).trim();
    if (!text) {
      await interaction.reply({
        content: '❌ Meddelandet får inte vara tomt.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const channel =
      guild.channels.cache.get(IMPORTANT_CHANNEL_ID) ??
      (await guild.channels.fetch(IMPORTANT_CHANNEL_ID).catch(() => null));

    if (!channel) {
      await interaction.editReply({
        content: `❌ Hittade inte kanalen för viktiga meddelanden (${IMPORTANT_CHANNEL_ID}).`,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(RED)
      .setAuthor({
        name: `${guild.name} • Viktigt meddelande`,
        iconURL: guild.iconURL({ size: 128 }) ?? undefined,
      })
      .setTitle('📢 Viktigt meddelande')
      .setDescription(text)
      .setFooter({
        text: `Skickat av ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL({ size: 64 }),
      })
      .setTimestamp(new Date());

    const message = await channel.send({ embeds: [embed] });

    await interaction.editReply({
      content: `✅ Meddelandet är skickat till ${channel}.\n${message.url}`,
      allowedMentions: { parse: [] },
    });

    console.log(`📢 Viktigt meddelande skickat av ${interaction.user.tag} i #${channel.name}`);
  } catch (error) {
    console.error('❌ Fel vid viktigt meddelande:', error);
    await replyWithError(interaction, error, 'viktiga meddelandet');
  }
}

/* ------------------------------------------------------------------ */
/*  Kontakta ledningen                                                 */
/* ------------------------------------------------------------------ */

function leaderByKey(key) {
  return LEADERS.find((leader) => leader.key === key) ?? null;
}

function priorityByKey(key) {
  return PRIORITIES.find((priority) => priority.key === key) ?? PRIORITIES[1];
}

function buildLeadPicker({ who = 'none', prio = 'medel' } = {}) {
  const whoSelect = new StringSelectMenuBuilder()
    .setCustomId(LEAD_WHO_SELECT_ID)
    .setPlaceholder('Vem söker du?')
    .addOptions(
      LEADERS.map((leader) => ({
        label: leader.name,
        description: leader.role,
        value: leader.key,
        emoji: '👤',
        default: leader.key === who,
      })),
    );

  const prioSelect = new StringSelectMenuBuilder()
    .setCustomId(LEAD_PRIO_SELECT_ID)
    .setPlaceholder('Prioritet')
    .addOptions(
      PRIORITIES.map((priority) => ({
        label: priority.label,
        description: priority.description,
        value: priority.key,
        emoji: priority.emoji,
        default: priority.key === prio,
      })),
    );

  const continueButton = new ButtonBuilder()
    .setCustomId(`${LEAD_CONTINUE_ID}:${who}:${prio}`)
    .setLabel('Fortsätt — beskriv ärendet')
    .setEmoji('📝')
    .setStyle(ButtonStyle.Primary)
    .setDisabled(who === 'none');

  const embed = new EmbedBuilder()
    .setColor(BLUE)
    .setTitle('📩 Ny ticket till ledningen')
    .setDescription(
      [
        '**1.** Välj vem du vill kontakta',
        '**2.** Välj hur brådskande ärendet är',
        '**3.** Tryck på knappen och beskriv vad det gäller',
        '',
        'Du får en privat kanal där du och ledningen kan prata ostört.',
      ].join('\n'),
    );

  return {
    embeds: [embed],
    components: [
      new ActionRowBuilder().addComponents(whoSelect),
      new ActionRowBuilder().addComponents(prioSelect),
      new ActionRowBuilder().addComponents(continueButton),
    ],
  };
}

function parseLeadState(message) {
  for (const componentRow of message.components ?? []) {
    for (const component of componentRow.components ?? []) {
      const customId = component.customId ?? '';
      if (customId.startsWith(`${LEAD_CONTINUE_ID}:`)) {
        const [, , who, prio] = customId.split(':');
        return { who: who || 'none', prio: prio || 'medel' };
      }
    }
  }
  return { who: 'none', prio: 'medel' };
}

async function openLeadPicker(interaction) {
  try {
    await interaction.reply({
      ...buildLeadPicker(),
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Fel vid öppning av ledningsformulär:', error);
    await replyWithError(interaction, error, 'formuläret');
  }
}

async function updateLeadPicker(interaction) {
  try {
    const state = parseLeadState(interaction.message);
    const who = interaction.customId === LEAD_WHO_SELECT_ID ? interaction.values[0] : state.who;
    const prio = interaction.customId === LEAD_PRIO_SELECT_ID ? interaction.values[0] : state.prio;

    await interaction.update(buildLeadPicker({ who, prio }));
  } catch (error) {
    console.error('❌ Fel vid uppdatering av ledningsformulär:', error);
  }
}

async function openLeadModal(interaction) {
  try {
    const [, , who, prio] = interaction.customId.split(':');
    const leader = leaderByKey(who);

    if (!leader) {
      await interaction.reply({
        content: '❌ Välj vem du vill kontakta först.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const priority = priorityByKey(prio);

    const modal = new ModalBuilder()
      .setCustomId(`${LEAD_MODAL_ID}:${leader.key}:${priority.key}`)
      .setTitle(`📩 Ticket till ${leader.name}`)
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId(LEAD_TEXT_ID)
            .setLabel('Vad gäller ärendet?')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Beskriv kort vad du behöver hjälp med.')
            .setMinLength(5)
            .setMaxLength(1500)
            .setRequired(true),
        ),
      );

    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Fel vid öppning av ledningsmodal:', error);
    await replyWithError(interaction, error, 'ärendeformuläret');
  }
}

async function handleLeadTicket(interaction) {
  try {
    const [, , whoKey, prioKey] = interaction.customId.split(':');
    const leader = leaderByKey(whoKey);
    const priority = priorityByKey(prioKey);
    const text = interaction.fields.getTextInputValue(LEAD_TEXT_ID).trim();

    if (!leader) {
      await interaction.reply({
        content: '❌ Ogiltig mottagare — försök igen.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (!text) {
      await interaction.reply({
        content: '❌ Du måste beskriva ärendet.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const member = interaction.member;
    const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));

    const existing = guild.channels.cache.find(
      (channel) => channel.topic === `${LEAD_TICKET_TOPIC}${member.id}`,
    );
    if (existing) {
      await interaction.editReply({
        content: `📩 Du har redan en öppen ticket hos ledningen: ${existing}`,
      });
      return;
    }

    const leaderMember = await guild.members.fetch(leader.userId).catch(() => null);
    const allow = [
      PermissionsBitField.Flags.ViewChannel,
      PermissionsBitField.Flags.SendMessages,
      PermissionsBitField.Flags.ReadMessageHistory,
      PermissionsBitField.Flags.AttachFiles,
      PermissionsBitField.Flags.EmbedLinks,
    ];

    const channel = await guild.channels.create({
      name: `🎫・${safeChannelName(member.user.username)}`,
      type: ChannelType.GuildText,
      parent: LEAD_TICKET_CATEGORY_ID,
      topic: `${LEAD_TICKET_TOPIC}${member.id}`,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
        { id: member.id, allow },
        ...(me ? [{ id: me.id, allow }] : []),
        ...(leaderMember ? [{ id: leaderMember.id, allow }] : []),
      ],
    });

    const embed = new EmbedBuilder()
      .setColor(priority.color)
      .setAuthor({
        name: `${guild.name} • Ledningen`,
        iconURL: guild.iconURL({ size: 128 }) ?? undefined,
      })
      .setTitle(`📩 Ticket — ${leader.name}`)
      .setDescription(text)
      .addFields(
        {
          name: '👤 Söker',
          value: `<@${leader.userId}> — ${leader.role}`,
          inline: true,
        },
        { name: '🚨 Prioritet', value: `${priority.emoji} ${priority.label}`, inline: true },
        { name: '📬 Öppnad av', value: `${member}`, inline: true },
      )
      .setFooter({ text: 'Tropical Sjukvård • Ledningen' })
      .setTimestamp(new Date());

    await channel.send({
      content: `${member} <@${leader.userId}>`,
      embeds: [embed],
      components: [closeButtonRow(LEAD_CLOSE_BUTTON_ID)],
    });

    await interaction.editReply({
      content: `✅ Din ticket är öppnad: ${channel}\n<@${leader.userId}> har blivit pingad.`,
    });

    console.log(
      `📩 Ledningsticket för ${interaction.user.tag} → ${leader.name} (${priority.label}) i ${channel.name}`,
    );
  } catch (error) {
    console.error('❌ Fel vid ledningsticket:', error);
    await replyWithError(interaction, error, 'ticketen');
  }
}

async function openPostModal(interaction, key) {
  try {
    const target = POST_TARGETS[key];
    if (!target) return;

    if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages)) {
      await interaction.reply({
        content: '❌ Du behöver behörigheten **Hantera meddelanden** för att posta här.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const modal = new ModalBuilder()
      .setCustomId(`${POST_MODAL_PREFIX}${key}`)
      .setTitle(target.modalTitle.slice(0, 45))
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId(POST_TEXT_ID)
            .setLabel(target.label.slice(0, 45))
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder(target.placeholder.slice(0, 100))
            .setMinLength(3)
            .setMaxLength(3800)
            .setRequired(true),
        ),
      );

    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Fel vid öppning av inläggsmodal:', error);
    await replyWithError(interaction, error, 'formuläret');
  }
}

async function submitPost(interaction) {
  try {
    const key = interaction.customId.slice(POST_MODAL_PREFIX.length);
    const target = POST_TARGETS[key];

    if (!target) {
      await interaction.reply({
        content: '❌ Okänd målkanal.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages)) {
      await interaction.reply({
        content: '❌ Du behöver behörigheten **Hantera meddelanden** för att posta här.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const text = interaction.fields.getTextInputValue(POST_TEXT_ID).trim();
    if (!text) {
      await interaction.reply({
        content: '❌ Inlägget får inte vara tomt.',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guild = interaction.guild;
    const channel =
      guild.channels.cache.get(target.channelId) ??
      (await guild.channels.fetch(target.channelId).catch(() => null));

    if (!channel) {
      await interaction.editReply({
        content: `❌ Hittade inte kanalen (${target.channelId}).`,
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(target.color)
      .setAuthor({
        name: `${guild.name} • ${target.author}`,
        iconURL: guild.iconURL({ size: 128 }) ?? undefined,
      })
      .setTitle(target.title)
      .setDescription(text)
      .setFooter({ text: target.footer })
      .setTimestamp(new Date());

    const message = await channel.send({ embeds: [embed] });

    await interaction.editReply({
      content: `✅ Postat i ${channel}.\n${message.url}`,
      allowedMentions: { parse: [] },
    });

    console.log(`📝 Nytt inlägg (${key}) av ${interaction.user.tag} i #${channel.name}`);
  } catch (error) {
    console.error('❌ Fel vid postning:', error);
    await replyWithError(interaction, error, 'inlägget');
  }
}

async function replyWithError(interaction, error, what) {
  const payload = {
    content: `❌ Kunde inte slutföra ${what}: \`${error.message}\`\nKontrollera att botten har **Embed Links**, **Attach Files** och **Manage Channels** i kanalen.`,
    allowedMentions: { parse: [] },
    flags: MessageFlags.Ephemeral,
  };

  if (interaction.deferred || interaction.replied) {
    await interaction.followUp(payload).catch(() => {});
  } else {
    await interaction.reply(payload).catch(() => {});
  }
}

client.on(Events.Error, (error) => {
  console.error('❌ Discord-klientfel:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('❌ Ohanterat fel:', error);
});

client.login(TOKEN).catch((error) => {
  if (String(error?.message).includes('disallowed intents')) {
    console.error(
      '❌ Botten saknar behörighet till Server Members Intent.\n' +
        '   Gå till https://discord.com/developers/applications -> din app -> Bot ->\n' +
        '   slå på "Server Members Intent" under Privileged Gateway Intents och starta om.',
    );
  } else {
    console.error('❌ Kunde inte logga in:', error);
  }
  process.exit(1);
});
