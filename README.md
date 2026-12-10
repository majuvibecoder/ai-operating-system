# Command Center

Een persoonlijk Command Center voor taken, projecten, doelen en notities, dat draait als Claude-artifact met een eigen database. Claude zit erin: per project een chat, knoppen om taken op te splitsen of voor te bereiden, dicteren naar taken en een achtergrond-agent.

Deze repo is een lege starter. Er staat geen data in. Je zet je eigen versie op in je eigen Claude-account en alles wat je erin zet, blijft van jou.

## Wat zit erin

- Vandaag, Komende, Inbox, Afgerond, Zoeken (Ctrl/Cmd+K)
- Projecten en areas volgens PARA, met uitkomst, deadline en een eigen Claude-chat
- Doelen per jaar, kwartaal en week, met KPI's en een weekly review
- Notities met een editor, links tussen notities en taken, afbeeldingen en pdf's
- Mensen: wat je hebt gedelegeerd of waarop je wacht, per persoon
- Habits, routines en een daily start en review
- Beoordelen: alles wat Claude voor je maakt, staat daar tot jij het bekijkt

## Opzetten met Claude (10 minuten)

Je hebt een Claude-abonnement nodig met artifacts en Claude Code op het web of in de desktop-app.

1. **Maak je eigen kopie.** Klik op GitHub op *Use this template* (of fork) en maak een **privé**-repo aan. Privé, omdat de optionele back-up later je taken en notities in die repo zet.
2. **Open een sessie in Claude Code** met jouw repo erbij (claude.ai/code of de desktop-app).
3. **Geef Claude deze opdracht:**

   ```
   Zet mijn Command Center op uit deze repo. Volg CLAUDE.md, sectie Publiceren:
   bouw app/index.html, publiceer het als nieuw artifact "Command Center",
   declareer de capabilities uit setup/capabilities.json, schrijf setup/schema.json
   naar meta/schema en de slug naar meta/settings. Zet de slug in CLAUDE.md,
   commit en push. Geef me daarna de link naar het artifact.
   ```

4. **Open de link.** De pagina is leeg. Ga naar **Instellingen** en vul bij *Over jou* in wie je bent, wat je rol is, welke dagen je werkt en hoe Claude moet schrijven. Claude leest dat bij elke vraag in het Command Center mee.
5. **Maak je eerste projecten en areas** via het menu en zet taken in de inbox. Snelinvoer werkt zoals in Todoist: `morgen 10:00 #project p1 @next`.
6. **Geplande taken (optioneel):** zeg in dezelfde sessie *"Zet ook de geplande taken op"*. Claude vraagt welke je wilt, je tijdzone en werkdagen en welke agenda en bron je gebruikt. Daarna maakt Claude ze voor je aan. Meer daarover hieronder.
7. **Optioneel:** installeer de pagina als app (menu van het artifact, *Install as app*), maak in Claude een Project voor je Command Center en plak de link bij *Instellingen, Standaard Claude Project*.

## Werken met Claude buiten de pagina

Elke taak en notitie heeft een knop **Open in Claude** of **Kopieer ID**. Die zet een tekst op je klembord die begint met `CC-taak: items/<id>` of `CC-notitie: notes/<id>`, met de slug van je artifact erbij. Plak dat in een chat en Claude haalt de taak of notitie zelf op met de databasetools.

Zet in je Claude Project een instructie als deze, dan gaat dat vanzelf:

```
Begint een bericht met "CC-taak: items/<id>" of "CC-notitie: notes/<id>", haal dan eerst
de context op met de databasetools van claude-artifacts (db_get, slug <SLUG>): bij een taak
het item, de subtaken (items met parent <id>) en de notities die ernaar linken, bij een
notitie notes/<id> en notebody/<id>. Werk daarna met mij verder aan die taak of notitie.
```

## Geplande taken (optioneel)

In `docs/geplande-taken.md` staan vijf voorbeelden: een dagstart die je agenda en dag klaarzet, een inbox-sorteerder, een voorbereiding voor de weekly review, een achtergrond-agent en een nachtelijke back-up. Maak ze aan als geplande taak in een Claude Project met jouw repo erbij en pas tijden en bronnen aan.

## De pagina aanpassen

Vraag Claude in een sessie met je repo wat je anders wilt. De broncode staat in `app/src/`, `python3 app/build.py` bouwt `app/index.html` en daarna publiceert Claude een nieuwe versie op dezelfde slug. Je data blijft staan: die zit in de database van het artifact, niet in de pagina.

## Privacy

- De database van het artifact is alleen van jou (alle regels staan op `owner`). Collega's met een eigen kopie zien niets van jouw data.
- Deel je eigen repo niet als je de back-up aanzet: dan staan je taken en notities erin.
