# Tropical Sjukvården – Discord Bot

Discord-bot för **🏥 TROPICAL SJUKVÅRDEN** (Tropical RP). Sköter välkomstmeddelanden, rekrytering, ledningsärenden och information till servern — allt i en ambulansinspirerad stil.

## Funktioner

| Funktion | Beskrivning |
|---|---|
| 👋 Välkomstmeddelande | Skickas automatiskt vid join: embed med banner, fyra informationsfält och ansökningsknapp |
| 👤 Medlemsroll | Ny medlem får rollen **👤 Medlem** direkt vid join |
| 📝 Ansökan | Knapp i ansökningskanalen → privat ticket → 20 frågor en i taget via formulär → sammanställning som pingar ledningen |
| ✅ Granskning | Ledningsroller kan **Godkänn**, **Neka** eller **Bjud in medlem**. Beslut postas i ansökningssvar, ticketen stängs automatiskt |
| 📞 Kontakta ledningen | Knapp → välj person och prioritet → privat ticket där vald ledamot pingas |
| 📢 `/viktigt-m` | Formulär → viktigt meddelande med röd embed |
| 📜 `/regler` · `/info` | Formulär → nya regler respektive ny information i respektive kanal |
| 🧪 `/test` | Skickar ett prov av välkomstmeddelandet i kanalen |

## Kom igång

```bash
npm install
cp .env.example .env    # fyll i DISCORD_TOKEN
npm start
```

### Krav i Discord Developer Portal

- **Server Members Intent** måste vara påslagen (Bot → Privileged Gateway Intents)
- Bjud in boten med `scope=bot applications.commands` och behörigheterna **View Channels, Send Messages, Embed Links, Attach Files, Read Message History, Manage Channels, Manage Roles**
- Botens roll måste ligga **över** de roller den ska dela ut
- Botten måste ha **Hantera meddelanden** i kanaler där `/viktigt-m`, `/regler` och `/info` används

Inbjudningslänk med rätt behörigheter skrivs ut i konsolen vid start.

## Konfiguration

Allt konfigureras i `.env`:

| Variabel | Beskrivning |
|---|---|
| `DISCORD_TOKEN` | Bot-token från Developer Portal |
| `WELCOME_CHANNEL_ID` | Kanalen där välkomstmeddelanden postas |
| `BANNER_FILE` | Sökväg till bannerbilden (default `assets/banner.png`) |

Kanal- och roll-ID:n för server-specifika funktioner ligger som konstanter högst upp i `index.js` (regler, info, ansökningssvar, ledningsroller m.m.).

## Hostning

- **Kör bara en instans med samma token.** Två samtidiga anslutningar kan göra att Discord kastar ut den ena.
- **Miljövariabler:** `npm start` kör `node index.js` — boten läser själv `.env` om filen finns, annars används variablerna från panelen. Inga startflaggor krävs, så det fungerar även på äldre Node-versioner och i paneler som kör `node index.js` direkt.
- **Lagring:** pågående ansökningar hålls i minnet och speglas i `data/applications.json`, men boten är inte beroende av persistent disk — saknas filen läser den tillbaka svaren från ansökningskanalen och fortsätter där den slutade. Alla svar postas dessutom som meddelanden i ticketen, så de finns kvar hos Discord.
- **Auto-deploy:** hosten kan pulla `main` och starta om vid varje push. Nya commits kräver oftast en manuell omstart i panelen för att slå igenom.

## Projektstruktur

```
index.js            Botten – all logik i en fil
assets/banner.png   Bannerbild i välkomstmeddelandet
data/               Cache för pågående ansökningar (skapas vid körning, gitignoras)
.env.example        Mall för miljövariabler
```

## Säkerhet

`.env` innehåller bot-token och är gitignored — den följer **inte** med i repot. Dela aldrig din token; läcker den, återställ den under Developer Portal → Bot → Reset Token.
