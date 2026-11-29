# 🤖 Bot Discord — Prix & Tickets

Bot Discord (discord.js v14), **entièrement en anglais** côté Discord, avec :

- 🖼️ **Embeds avec image** pour afficher tes prix (titre, texte en gras, grande image, miniature, couleur), modifiables à tout moment.
- 🎫 **Système de tickets** : panneau avec boutons, formulaire, salon privé, prise en charge par le staff, fermeture avec transcript envoyé dans les logs et en MP.

Aucune base de données nécessaire : parfait pour Railway.

---

## 1. Créer le bot sur Discord

1. Va sur <https://discord.com/developers/applications> → **New Application** → donne un nom.
2. Onglet **Bot** :
   - Clique **Reset Token** → copie le token (garde-le secret, ne le mets **jamais** sur GitHub).
   - Dans **Privileged Gateway Intents**, active **MESSAGE CONTENT INTENT** (pour les transcripts des tickets) → **Save**.
3. Invite le bot sur ton serveur avec ce lien (remplace `TON_CLIENT_ID` par l'**Application ID** de l'onglet *General Information*) :

```
https://discord.com/oauth2/authorize?client_id=TON_CLIENT_ID&permissions=268561488&scope=bot%20applications.commands
```

Permissions incluses : voir les salons, envoyer des messages, intégrer des liens, joindre des fichiers, lire l'historique, gérer les messages, ajouter des réactions, **gérer les salons**, **gérer les rôles**.

> ⚠️ Dans *Paramètres du serveur > Rôles*, place le rôle du bot **au-dessus** du rôle staff.

### Récupérer les ID (serveur, rôle, salon)
Paramètres Discord → *Avancés* → active le **Mode développeur**. Ensuite clic droit sur le serveur / un rôle / un salon → **Copier l'identifiant**.

---

## 2. Mettre le code sur GitHub

**Sans rien installer (site GitHub) :**
1. Va sur <https://github.com/new>, nomme le dépôt (ex : `mon-bot-discord`), mets-le en **Private**, clique **Create repository**.
2. Clique **uploading an existing file**, puis glisse **tout le contenu** du dossier du bot (`src`, `package.json`, `railway.json`, `README.md`, `.gitignore`, `.env.example`).
3. Clique **Commit changes**.

> Ne mets **jamais** de fichier `.env` avec ton token sur GitHub.

**Avec git (si installé) :**
```bash
git init
git add .
git commit -m "Bot Discord prix + tickets"
git branch -M main
git remote add origin https://github.com/TON_PSEUDO/mon-bot-discord.git
git push -u origin main
```

---

## 3. Héberger sur Railway

1. Va sur <https://railway.com> → connecte-toi avec GitHub.
2. **New Project** → **Deploy from GitHub repo** → choisis ton dépôt.
3. Ouvre le service → onglet **Variables** → ajoute :

| Variable | Obligatoire | Valeur |
|---|---|---|
| `DISCORD_TOKEN` | ✅ | le token du bot |
| `GUILD_ID` | conseillé | l'ID de ton serveur (commandes visibles instantanément) |
| `STAFF_ROLE_ID` | non | rôle staff par défaut pour `/ticket-panel` |
| `TICKET_CATEGORY_ID` | non | catégorie par défaut des tickets |
| `TICKET_LOG_CHANNEL_ID` | non | salon de logs par défaut |
| `ARTIST_IDEK_ID` | non | ID Discord d'Idek : mentionné dans ses tickets, les voit et peut les gérer |
| `ARTIST_TSL_ID` | non | ID Discord de Tsl |
| `ARTIST_JESTER_ID` | non | ID Discord de Jester |
| `EMBED_COLOR` | non | couleur par défaut, ex `#00D4FF` |
| `BOT_STATUS` | non | texte du statut du bot |

4. Railway redéploie tout seul. Dans **Deployments → View logs**, tu dois voir :
   `✅ Logged in as TonBot` puis `✅ 5 commands registered`.

À chaque fois que tu modifies le code sur GitHub, Railway redéploie automatiquement.

> Railway n'a pas besoin de domaine ni de port : c'est un bot, pas un site web.

---

## 4. Utilisation

### 🖼️ Créer ton embed de prix

1. Tape `/embed create` et remplis les options :
   - `channel` : où envoyer (ex : #prices)
   - `image` : la grande image en bas
   - `thumbnail` : la petite image en haut à droite
   - `color` : `#00D4FF` ou un nom anglais : `cyan`, `blue`, `red`, `green`, `purple`, `pink`, `orange`, `yellow`, `white`, `black`, `gray`
2. Un formulaire s'ouvre : écris le **titre** et la **description** (retours à la ligne autorisés).

Exemple de description :

```
**RBX**
**6k Tax Included**
+
**USD**
**$35 Payment is only through PayPal**
-

**50% Upfront Payment is required**

Make sure you know what you want before commissioning
Do keep in mind your requested logo **Style** should be aligned with my work.
```

Pour changer un prix plus tard : clic droit sur le message → **Copier le lien du message** → `/embed edit message:<lien>`. Le formulaire s'ouvre déjà rempli. Tu peux aussi changer l'`image`, la `thumbnail` ou la `color`, ou les retirer avec `remove_image` / `remove_thumbnail`.

> Les images sont ré-uploadées par le bot : elles n'expirent jamais.

### 🎫 Mettre en place les tickets

`/ticket-panel staff_role:@Staff log_channel:#ticket-logs channel:#order`

Options :
- `category` : si vide, le bot crée une catégorie **🎫 Tickets**
- `title`, `description` (utilise `\n` pour aller à la ligne), `image`, `color`
- `types` : artistes à afficher, ex : `idek,jester` (par défaut : `idek,tsl,jester`)

Côté membre : clic sur le nom d'un artiste (**🎨 Idek**, **✨ Tsl**, **🃏 Jester**) → formulaire (quoi, détails, paiement/budget, références) → salon privé créé, nommé avec l'artiste engagé : `idek-pseudo`, `tsl-pseudo`, `jester-pseudo`. Il est visible seulement par le client, l'artiste (si son ID est dans les variables), le staff et le bot. Une seule demande ouverte à la fois par membre.

Dans un ticket :
- **🙋 Claim** (artiste ou staff) / **🔒 Close** (artiste, staff ou créateur)
- `/ticket add @member` · `/ticket remove @member` · `/ticket rename` · `/ticket close [reason]`
- `/help` affiche toutes les commandes.

À la fermeture : transcript `.txt` envoyé dans le salon de logs et en MP au membre, puis le salon est supprimé.

### 🎉 Giveaways

`/giveaway start prize:Nitro 1 Month duration:2d winners:2`

Options :
- `prize` (obligatoire) : le lot à gagner
- `duration` (obligatoire) : `30m`, `1h`, `2d`, `1w`, `1h30m`… (60 jours max)
- `winners` : nombre de gagnants (1 par défaut, 20 max)
- `title` (défaut : `🎉 Giveaway!`), `description` (utilise `\n` pour aller à la ligne), `channel`, `color`

Les membres participent en réagissant 🎉. À la fin, le bot tire au sort, met l'embed à jour et annonce les gagnants. Si le bot redémarre (mise à jour Railway), il retrouve tout seul les giveaways en cours.

- `/giveaway end message:<lien>` : terminer tout de suite
- `/giveaway reroll message:<lien>` : retirer de nouveaux gagnants après la fin

### ✏️ Personnaliser les artistes
Tout est dans [`src/config.js`](src/config.js) (`ticketTypes`) : nom des artistes, emojis, couleurs des boutons et questions du formulaire (5 max). Pour ajouter un artiste, copie un bloc (ex : `jester`) et change la clé et le nom. Après modification, renvoie le panneau avec `/ticket-panel`.

---

## 5. Tester en local (optionnel)

Il faut [Node.js 20+](https://nodejs.org).

```bash
npm install
```

Copie `.env.example` en `.env`, mets ton token, puis :

```bash
npm start
```

---

## Structure

```
src/
├── index.js              # démarrage, enregistrement des commandes, routeur
├── config.js             # variables + types de tickets
├── utils.js              # couleurs, images, permissions
├── giveaways.js          # tirage au sort, minuterie, reprise après redémarrage
├── commands/
│   ├── embed.js          # /embed create | edit
│   ├── ticket-panel.js   # /ticket-panel
│   ├── ticket.js         # /ticket add | remove | rename | close
│   ├── giveaway.js       # /giveaway start | end | reroll
│   └── help.js           # /help
└── tickets/
    ├── handlers.js       # boutons + formulaires des tickets
    └── transcript.js     # génération du transcript
```

## Problèmes fréquents

| Problème | Solution |
|---|---|
| `Used disallowed intents` dans les logs | Active **MESSAGE CONTENT INTENT** (étape 1.2) |
| Les commandes n'apparaissent pas | Ajoute `GUILD_ID`, redémarre, puis `Ctrl+R` dans Discord |
| Commandes en double | Garde `GUILD_ID` défini : le bot supprime les anciennes commandes globales |
| « Impossible de créer le ticket » | Donne **Gérer les salons** + **Gérer les rôles** au bot et monte son rôle |
| `/embed` invisible pour le staff | Réservé à « Gérer le serveur ». Modifiable dans *Paramètres du serveur > Intégrations > ton bot* |
