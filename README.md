# Command Center

Een persoonlijk Command Center voor taken, projecten, doelen en notities, dat draait als Claude-artifact met een eigen database. Claude zit erin: per project een chat, knoppen om taken op te splitsen of voor te bereiden, dicteren naar taken en een achtergrond-agent.

Deze repo is een lege starter. Er staat geen data in. Je zet je eigen versie op in je eigen Claude-account en alles wat je erin zet, blijft van jou.

**Nieuw in versie 2:** rustige Vandaag met tijdlijn, agenda in Komende, Daily, vrije dagen en vakantie, kwartaal- en jaarreview stap voor stap, mobiele weergave en nieuwe geplande taken. Alles staat in [docs/nieuw.md](docs/nieuw.md).

## Wat zit erin

- Vandaag met lijst of tijdlijn, Komende met lijst of agenda, Inbox, Afgerond, Zoeken (Ctrl/Cmd+K)
- Daily: daily start en review, habits, je dagstart en je doelen op één pagina
- Projecten en areas volgens PARA, met uitkomst, deadline en een eigen Claude-chat
- Doelen per jaar, kwartaal en week, met KPI's, weekly review, kwartaalreview en jaarreview
- Notities met een editor, links tussen notities en taken, afbeeldingen en pdf's
- Mensen: wat je hebt gedelegeerd of waarop je wacht, per persoon
- Werk en eigen gescheiden: na 17:00, op vrije dagen en op vakantie staat je eigen werk bovenaan
- Beoordelen: alles wat Claude voor je maakt, staat daar tot jij het bekijkt
- Geplande taken die je dag klaarzetten, je inbox sorteren en opdrachten op de achtergrond uitvoeren

## Stappenplan

Je hebt een Claude-abonnement nodig met artifacts en Claude Code (op claude.ai/code of in de desktop-app). Reken op een half uur, waarvan tien minuten voor de pagina zelf.

### 1. Je eigen kopie

Klik op GitHub op *Use this template* (of fork) en maak een **privé**-repo aan. Privé, omdat de optionele back-up later je taken en notities in die repo zet.

### 2. De pagina opzetten

Maak in Claude Code een **Project** aan (bijvoorbeeld "Command Center") met jouw repo erbij en start daarin een sessie. Geef Claude deze opdracht:

```
Zet mijn Command Center op uit deze repo. Volg CLAUDE.md, sectie Publiceren:
bouw app/index.html, publiceer het als nieuw artifact "Command Center",
declareer de capabilities uit setup/capabilities.json, schrijf setup/schema.json
naar meta/schema en de slug naar meta/settings. Zet de slug in CLAUDE.md,
commit en push. Geef me daarna de link naar het artifact.
```

### 3. Jezelf voorstellen

Open de link. De pagina is leeg. Ga naar **Instellingen** en vul bij *Over jou* in wie je bent, wat je rol is, welke dagen je werkt, welke projecten eigen of privé zijn en hoe Claude moet schrijven. Claude leest dat bij elke vraag in het Command Center mee, ook in de geplande taken.

### 4. Vullen

Maak je projecten en areas via het menu (type *klant* of *rol* voor werk, *eigen* of *prive* voor de rest) en zet taken in de inbox. Snelinvoer werkt zoals in Todoist: `morgen 10:00 #project p1 @next 30m`.

### 5. Geplande taken en agents

Zeg in dezelfde sessie: *"Zet ook de geplande taken op"*. Claude vraagt welke je wilt, je tijdzone, je werkdagen en vrije dagen, welke agenda je gebruikt en of je pushmeldingen wilt. Daarna maakt Claude ze aan. Zo draaien ze goed:

- **Koppel eerst je agenda** (Google Calendar, Outlook of Notion Calendar) aan het Project. De dagstart en inbox sorteren halen daar je afspraken uit voor de tijdlijn en de agenda.
- **Elke taak draait in een nieuwe sessie** in je Project. Je ziet elke run als eigen thread terug.
- **Agents testen:** open een taak, schrijf bij *Opdracht voor Claude* wat je wilt (bijvoorbeeld "Schrijf een conceptmail met de stand van zaken") en klik **Op de achtergrond**. Vraag Claude daarna de agents-taak één keer met de hand te draaien. Het resultaat staat in **Beoordelen**. Lukt dat, dan draait de agent vanzelf om de twee uur op werkdagen.
- **Pushmeldingen:** zet de Claude-app op je telefoon en sta meldingen toe. De opdrachten sturen zelf een melding als er iets klaarstaat.
- **Niveau 3 (extern)** voert een agent nooit uit: mail versturen of iets in een ander systeem wijzigen doe je samen met Claude in het Command Center.
- De back-up alleen in een privé-repo, liefst op een zuinig model.

Meer over elke taak en de opdrachten zelf: [docs/geplande-taken.md](docs/geplande-taken.md).

### 6. Afmaken

- Installeer de pagina als app (menu van het artifact, *Install as app*). Je krijgt een eigen icoon en links naar chats openen in de desktop-app.
- Plak de link van je Claude Project bij *Instellingen, Standaard Claude Project*. Dan opent *Open in Claude* in een taak dat Project.
- Zet in dat Project de instructie hieronder, zodat Claude taken en notities zelf ophaalt.

## Bijwerken van versie 1

Heb je de eerste versie al draaien? Haal de nieuwe versie van deze starter in je eigen repo (of laat Claude dat doen) en zeg in een sessie: *"Werk mijn Command Center bij naar de nieuwe versie van de starter"*. Claude publiceert de nieuwe pagina op dezelfde link, werkt het schema bij en zet de geplande taken opnieuw op. Je data blijft staan.

## Werken met Claude buiten de pagina

Elke taak en notitie heeft een knop **Open in Claude** of **Kopieer ID**. Die zet een tekst op je klembord die begint met `CC-taak: items/<id>` of `CC-notitie: notes/<id>`, met de slug van je artifact erbij. Plak dat in een chat en Claude haalt de taak of notitie zelf op met de databasetools.

Zet in je Claude Project een instructie als deze, dan gaat dat vanzelf:

```
Begint een bericht met "CC-taak: items/<id>" of "CC-notitie: notes/<id>", haal dan eerst
de context op met de databasetools van claude-artifacts (db_get, slug <SLUG>): bij een taak
het item, de subtaken (items met parent <id>) en de notities die ernaar linken, bij een
notitie notes/<id> en notebody/<id>. Werk daarna met mij verder aan die taak of notitie.
```

## De pagina aanpassen

Vraag Claude in een sessie met je repo wat je anders wilt. De broncode staat in `app/src/`, `python3 app/build.py` bouwt `app/index.html` en daarna publiceert Claude een nieuwe versie op dezelfde slug. Je data blijft staan: die zit in de database van het artifact, niet in de pagina.

## Privacy

- De database van het artifact is alleen van jou (alle regels staan op `owner`). Collega's met een eigen kopie zien niets van jouw data.
- Deel je eigen repo niet als je de back-up aanzet: dan staan je taken en notities erin.
