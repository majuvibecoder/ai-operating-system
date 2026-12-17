# Command Center

Broncode van een persoonlijk Command Center: taken, projecten, doelen en notities in één Claude-artifact, met Claude erin.

- De pagina draait als Claude-artifact met een eigen database. De slug (uuid) van het artifact staat in `meta/settings.slug` en vul je hieronder in na het eerste publiceren.
- Artifact-slug: `<SLUG>`
- Collecties in de database: `items`, `projects`, `goals`, `meta`, `notes` (index van notities), `notebody` (tekst per notitie).
- Het schema staat in `setup/schema.json` en na het opzetten ook in `meta/schema`.
- Wat er in elke versie bij is gekomen: `docs/nieuw.md`.

## Mappen

- `app/src/`: de delen waaruit de pagina wordt opgebouwd (`head.html`, `body.html`, `lib.js`, `editor.js`, `app.js`). Bouwen: `python3 app/build.py`. Dat schrijft `app/index.html`.
- `app/index.html`: de gebouwde pagina zoals die gepubliceerd wordt.
- `app/icon.svg` en `app/icon.png`: het app-icoon. `app.js` zet het als PNG (`APPICON`) in de dock of taakbalk van de geïnstalleerde app.
- `setup/capabilities.json`: de capabilities die het artifact declareert (database, assets, Claude, dicteren, desktop, user).
- `setup/schema.json`: de beschrijving van alle velden. Schrijf die bij het opzetten naar `meta/schema`.
- `scripts/`: optioneel, voor de nachtelijke back-up naar deze repo.
- `docs/geplande-taken.md`: de opdrachten voor de geplande taken (dagstart, dagstart vrije dag, inbox sorteren, weekly review, agents, avondreset, back-up).
- `docs/nieuw.md`: nieuwe functies per versie.

## Publiceren

1. `python3 app/build.py`.
2. Eerste keer: publiceer `app/index.html` als nieuw artifact (titel "Command Center", icoon "tasks"), declareer de capabilities uit `setup/capabilities.json` en schrijf `setup/schema.json` naar `meta/schema` en `{id: "settings", slug: "<slug>"}` naar `meta/settings`. Zet de slug hierboven in dit bestand.
3. Daarna: publiceer een nieuwe versie op dezelfde slug. Declareer de capabilities opnieuw als ze veranderd zijn en laat `desktop: {}` staan. Schrijf `setup/schema.json` opnieuw naar `meta/schema` als het schema veranderd is (alleen dat document, de rest van de data blijft staan).
4. Werken er meerdere sessies aan de pagina, haal dan eerst de nieuwste `main` op en push na publiceren meteen, inclusief `app/index.html`.

## Bijwerken naar een nieuwe versie van de starter

Vraagt de gebruiker met een eigen kopie om de nieuwe versie van de starter:

1. Haal de nieuwe `app/`, `setup/`, `scripts/` en `docs/` uit de starter-repo. Laat de slug in dit bestand en eigen aanpassingen in `app/src/` staan; zijn die er, voeg dan samen en vraag bij twijfel.
2. Bouw en publiceer op dezelfde slug (sectie Publiceren, stap 3). De data blijft staan: die zit in de database, niet in de pagina.
3. Schrijf `setup/schema.json` naar `meta/schema`.
4. Kijk in `docs/nieuw.md` of geplande taken veranderd zijn. Zo ja, maak ze opnieuw aan (zie hieronder) en zet de oude uit.

## Geplande taken opzetten

De opdrachten staan in `docs/geplande-taken.md`. Vraagt de gebruiker om ze op te zetten:

1. Vraag in één bericht: welke taken (standaard dagstart, dagstart vrije dag, inbox sorteren, weekly review voorbereiden en agents; avondreset en back-up alleen als de gebruiker ze wil, de back-up alleen in een privé-repo), de tijdzone, de werkdagen en vrije dagen, welke agenda-connector voor dagstart en inbox sorteren. Vraag ook of de gebruiker pushmeldingen op de telefoon wil.
2. Neem per taak het codeblok uit `docs/geplande-taken.md` als opdracht. Vervang `<SLUG>` door de slug hierboven, `<REPO>` door deze repo, `<TIJDZONE>` door de tijdzone en `<AGENDA>` door de agenda-connector. Pas werkdagen en vrije dagen in de tekst aan op het antwoord.
3. Staan de vrije dagen anders dan zaterdag en zondag, schrijf ze dan naar `meta/settings.vrijeDagen` (weekdagnummers, 0 = zondag), met `db_write` op `update`.
4. Maak elke taak aan als geplande taak in een Claude Project met deze repo erbij, met een nieuwe sessie per keer (`create_trigger` met `create_new_session_on_fire: true`), het schema uit de tabel met `CRON_TZ=<tijdzone>` ervoor en de werkdagen van de gebruiker. Geef alleen de connectors mee die die taak nodig heeft. Pushmelding aan voor dagstart, dagstart vrije dag, weekly review, agents en avondreset.
5. Draai daarna één keer de agents-taak met de hand (`fire_trigger`) en controleer dat de database bereikbaar is. Draai de dagstart ook met de hand als het een werkdag is. Kijk dan of de agenda erin staat.
6. Heeft de sessie geen tool om geplande taken te maken, zet dan per taak naam, schema en opdracht klaar en leg uit waar de gebruiker ze in Claude aanmaakt.
7. Meld welke taken draaien, wanneer de eerste keer is en welke connectors er nog gekoppeld moeten worden.

Wijzigt een opdracht later, dan moet de geplande taak mee. Lukt bijwerken niet, maak dan een nieuwe aan met dezelfde naam en hetzelfde schema en zet de oude uit. Kijk eerst met `list_triggers` of er al een dubbele staat.

## Vaste regels voor Claude en agents

- Nieuwe instroom komt altijd binnen als `kind: inbox` met een `voorstel`. Nooit direct als taak.
- Items uit een bron krijgen een vaste id (`trello-<kaart-id>`, `mail-<id>`, `meeting-<datum>-<kort-id>`, `chat-<uuid>`). Bestaat die id al, dan niet opnieuw aanmaken.
- Niets verwijderen. Niets op `klaar` zetten. Alleen de gebruiker rondt af.
- Werk en eigen zijn gescheiden. Eigen = project (of bovenliggend project) van type `eigen` of `prive`. Eigen werk komt nooit in werkblokken, `vandaag`, `prio` of `elevation`, alleen in `avond` (max 3), `avondprio` en een agendablok Na werktijd. Op vrije dagen draait het om: dan staat alleen eigen werk klaar.
- Agents voeren niveau 3 (extern) nooit uit. Ze zetten `agent: fout` met een reden; de gebruiker doet het samen met Claude in het Command Center.
- Wie buiten de pagina een taak op een dag zet, vult altijd `plan` (JJJJ-MM-DD). `day` alleen is niet genoeg.
- Een subtaak krijgt het project van de hoofdtaak mee.
- Wie buiten de pagina notities schrijft (agents, skills), zet altijd `updatedAt` op de huidige tijd in ms, in `notes` en in `notebody`. Anders mist de back-up de wijziging.
- Wil Claude meer weten over de gebruiker: `meta/settings.about` is de tekst die de gebruiker zelf bij Instellingen invult.

## Nachtelijke back-up (optioneel)

Alleen in een privé-repo: de back-up zet al je taken en notities in deze repo.

1. Noteer de starttijd in ms. Lees `db_usage` (aantal documenten in de database).
2. Lees `items`, `projects`, `goals` en `meta` volledig met `db_list` (`limit` 1000; volg `nextCursor` tot die leeg is). Schrijf per collectie de documentregels (alleen `id` en `data`) naar `backup/raw/<collectie>.jsonl`, een regel per document.
3. Lees `since` uit `backup/status.json` (bestaat het niet, gebruik 0). Haal met `db_query` op `notes` en daarna op `notebody` alles op met `updatedAt >= since`. Schrijf die naar `backup/raw/delta-notes.jsonl` en `backup/raw/delta-notebody.jsonl`.
4. Draai `python3 scripts/backup_merge.py <documenten uit stap 1> <starttijd>`. Exitcode 0: alles klopt. Exitcode 2: de taken kloppen, de notities niet; ga door en meld de regel `check` uit `backup/status.json`. Exitcode 1: niet committen, melden.
5. Draai `python3 scripts/normalize.py backup/raw/<collectie>.jsonl backup/<collectie>.json` voor alle zes collecties en daarna `python3 scripts/notes_to_md.py`.
6. Commit alleen als er iets veranderd is, met als bericht `Back-up JJJJ-MM-DD` en push naar `main`.
7. Schrijf nooit naar de database tijdens een back-up.

Herstellen alleen op verzoek: schrijf de documenten uit `backup/<collectie>.json` terug met `db_write` (`set` per document, maximaal 50 per aanroep, twee seconden tussen aanroepen).

## Vandaag, Daily en Komende

- Op vandaag = open taken met `plan` gelijk aan vandaag. Zet op vandaag (en Prio, Avondprio, dagstart overnemen) zet altijd ook `plan` op vandaag: de knop en de datum zijn één ding. Eraf schuift de datum naar morgen. Een open taak met alleen een `day` krijgt bij het laden die dag als `plan`.
- Te late taken (plan of deadline eerder) staan bovenaan Vandaag onder Over tijd, met Herplannen (datumkiezer voor allemaal) en per taak Vandaag, Morgen en Volgende week.
- Vandaag is rustig, zoals Todoist: één lijst op tijd (`time`) met routines ertussen. Onder Na werktijd staat alles met een tijd vanaf 17:00 en de eigen taken zonder tijd. Na 17:00 staat dat blok bovenaan. De prio van vandaag staat bovenaan als grote kaart, de avondprio als paarse kaart. De dagstart is één regel met Alles overnemen.
- Vandaag heeft rechtsboven een switch Lijst of Tijdlijn (localStorage `mos-nuview`). De tijdlijn toont afspraken uit `meta/dagstart-...` (morgen uit `agendaMorgen`) en taken met een tijd, in prio-kleur. Slepen uit de lijst zet `time` (en `dur` 30 als die leeg is), schuiven verandert `time`, de onderkant trekken verandert `dur`. Agendablokken zoals focusblokken staan er niet in; extra woorden in `meta/settings.blokken`.
- Komende heeft een switch Lijst of Agenda (localStorage `mos-kview`). De agenda toont een week of 3 dagen (op telefoon een dag), met afspraken uit `meta/dagstart-<datum>` of `meta/agenda-week` (`{days: {JJJJ-MM-DD: [{time, end, title}]}, at}`, gevuld door inbox sorteren), taken met tijd, routines en een rij Hele dag. Slepen kan tussen dagen en tijden en vanuit de zijbalk Plannen.
- Vrije dagen: standaard zaterdag en zondag, anders `meta/settings.vrijeDagen` (weekdagnummers, 0 = zondag). Op een vrije dag staat eigen werk de hele dag bovenaan, het blok heet Vrije dag en de avondprio heet Dagprio. Vakantie staat in `meta/settings.vakantie` {van, tot} (Instellingen): die dagen werken als vrije dag.
- Daily (`#daily`): links Daily start of Daily review (na 15:00), Habits en Dagstart (voorstellen, Elevation hour, signalen). Rechts Weekfocus, Kwartaaldoel en Jaardoelen met percentage. Daarna Wacht op jouw oordeel, Ligt te lang stil en Inbox.
- De agenda in `meta/dagstart-...` heeft per afspraak `time` en `end` (HH:MM).
- Tijdsduur: `dur` in minuten. In de snelinvoer: `30m`, `45 min`, `1u`, `1,5u`, `1u30` of `2h`.
- Afgeronde taken (`status: klaar`, met `doneAt`) staan per project in een ingeklapt blok Afgerond. Alles samen staat in Afgerond in het hoofdmenu (`#afgerond`), per dag.
- Menuvolgorde: Taak toevoegen, Zoeken, Inbox, Vandaag, Daily, Komende, Afgerond, dan Notities, Beoordelen, Mensen, Doelen, Weekly review.
- Routines zijn items met `kind: routine`, `time` en `repeat`, bij voorkeur zonder project.
- Habits staan in `meta/habits` (lijst) en per dag in `meta/dag-JJJJ-MM-DD` onder `habits: {<habit-id>: true}`.
- Op telefoon (smaller dan 700 px) opent Vandaag als lijst, staat Plannen onder de agenda en is de agenda een dag of 3 dagen.

## Taken, subtaken en labels

- Taak toevoegen (Q of + Taak) en Zoeken (Ctrl/Cmd+K) zijn pop-ups midden in het scherm. Escape of een klik ernaast sluit ze.
- Subtaken zijn gewone items met `parent` (id van de hoofdtaak) en `ord` (volgorde). Een subtaak zonder eigen project hoort bij het project van de hoofdtaak. Verandert het project van een hoofdtaak, dan gaan open subtaken mee.
- Het oude veld `sub: [{t, done}]` werkt nog: de pagina zet het om naar subtaak-items (id `<hoofdtaak-id>-s<n>`).
- Afvinken van een taak met open subtaken opent een pop-up met vier keuzes: Alles is af, Rest naar een nieuwe taak, Half af met Claude en Niet afvinken.
- Half af: het afgeronde deel gaat op klaar (`splitTo`), de rest wordt een nieuwe taak (`splitFrom`).
- Taakregel (zoals Todoist): onder de titel datum, deadline, subtaken en labels; het project rechts, klikbaar. Subtaken tonen overal hun hoofdtaak.
- In het taakvenster is Project een keuzelijst in dezelfde volgorde en met dezelfde kleuren als de zijbalk, met een zoekveld. Links in de beschrijving zijn klikbaar.
- In lijsten: Ctrl/Cmd+klik selecteert meerdere taken (Shift+klik een reeks). Alt+klik bewerkt de titel met snelinvoer (morgen 10:00, #project, p1, @next, 30m).
- Labels: `next: true` is @next, `kind: uitgezet` met `wait: waiting` is @waiting, met `wait: delegated` is @delegated. Mensen toont ze per persoon, ook gedelegeerde subtaken.
- Tussen wal en schip = open taak zonder datum, deadline, @next, herhaling of wachten.
- Terug en vooruit: pijltjes in de bovenbalk, Alt+← en Alt+→ of de zijknoppen van de muis.

## Doelen en reviews

- Resultaten van een doel zijn items met `goal` en `kr: true`, zonder project. Met `krStand: true` op het doel is de stand het aantal afgevinkte resultaten.
- Een doel kan meerdere KPI's hebben in `kpis: [{t, now, target}]`.
- Een doel opent als pop-up: stand en KPI's aanpassen, milestones toevoegen, doelen eronder zien. Doelen heeft bovenaan + Jaardoel en + Kwartaaldoel. Doelen staan overal in dezelfde volgorde: een doel met direct daaronder zijn subdoelen.
- Een kwartaaldoel heeft sjabloonblokken in `tpl`: `visie {woord, prio, altijd, nooit}`, `hypothese {focus, verwacht, bottleneck}`, `context`, `jaarCheck`, `bhagCheck`, `nietDoen`, `ontsporen`, `always`, `never` en na de review `eval`.
- Een jaardoel heeft in `tpl`: `omschrijving`, `richting`, `waarom`, `vaker`, `nietVoor`, `bhag`, `nietIs`, `kw {Q1..Q4}` en na de review `eval {veranderd, aanname, meenemen}`.
- Weekfocus (goals met horizon week) koppel je aan één project of area (`project`), niet aan losse taken.
- Weekly review: opruimvoorstellen in `meta/weekly-...` zijn `{t, acties: [{id, doe, plan?, person?}]}`. De gebruiker kiest per punt Doorvoeren, Aanpassen of Niet doorvoeren (keuze in `meta/review-<datum>.opr`). Stap 3 begint met een grafiek van wat de afgelopen 7 dagen is afgerond. Een afgeronde review wordt een notitie `notes/rv-<datum>` (para `weekly`, tag `weekly reviews`, met energiecijfer, doelen en focus).
- Kwartaalreview (`#kwartaal`): staat klaar vanaf twee weken voor het einde van het kwartaal tot 21 dagen erna. Acht stappen, antwoorden in `meta/kwartaal-JJJJ-Qn`. Afronden zet het oude kwartaaldoel op klaar, maakt het nieuwe met KPI's en milestones en schrijft `notes/kv-<kwartaal>`.
- Jaarreview (`#jaar`): staat klaar van 1 december tot hij af is, uiterlijk 31 januari. Zeven stappen, antwoorden in `meta/jaar-JJJJ`. Afronden maakt de nieuwe jaardoelen, zet de oude op klaar en schrijft `notes/jv-<jaar>`. De vision staat daarna bovenaan Doelen.
- Beide reviews hebben geen eigen menu-item: de ingang is een blok op Doelen en Daily. Een taak met kwartaalreview, jaarreview of weekly review in de titel linkt ernaar.

## Context meegeven aan een Claude-chat

- In een taak of notitie zet de knop Open in Claude of Kopieer ID een tekst op het klembord die begint met `CC-taak: items/<id>` of `CC-notitie: notes/<id>`. Krijg je zo'n regel in een chat, lees dan eerst dat document met `db_get` (slug in `meta/settings.slug`): bij een taak ook de subtaken (items met `parent`) en de notities die ernaar linken, bij een notitie ook `notebody/<id>`.
- Open in Claude opent de gekoppelde chat, anders het Claude Project van het project, anders het standaard Claude Project uit `meta/settings.claudeProject` (Instellingen). Is dat er niet, dan heet de knop Kopieer voor Claude.
- Weekly reviews zijn notities met `para: weekly` en de tag `weekly reviews`. In Notities hebben ze een eigen filter. De review-pagina toont ze onder Eerdere reviews en geeft ze mee aan Claude bij Patronen over weken.

## Claude in de pagina

De pagina gebruikt de capability `sample` (naast `db`, `user` en `dictation`). Daarmee werken: de projectchat en Vraag Claude (gesprek in `meta/chat-<scope>`, met tools om taken te lezen, voorstellen in de inbox te zetten, subtaken toe te voegen en een resultaat bij een item te zetten), de knoppen per taak (Splits op, Volgende stap, Bereid voor, Delegatiebriefing, eigen opdracht) en Op de achtergrond (zet `agent: wacht` voor de geplande taak Agents). Alles wat Claude maakt komt in Beoordelen tot de gebruiker het bekijkt.

Wil Claude bij een taak de taak zelf aanpassen, dan schrijft hij geen wijziging maar een voorstel in `claudeProp` op het item: {titel?, soort? (taak | delegated | waiting | idee), wie?, gepland?, deadline?, prio?, notitie? (komt onder de bestaande notitie), subtaken? [titels], at}. De pagina toont het met Neem over en Laat maar, in de taak en in Beoordelen. Agents mogen dit veld ook vullen.

## Chats en Claude Projects

- Elk project en elke area kan een `url` naar een Claude Project hebben. Een sub-area zonder eigen link gebruikt die van de bovenliggende area.
- Een item kan een `chat` hebben (`https://claude.ai/chat/<uuid>`). De taak toont dan Verder in de chat.
- Vanuit een chat komt een taak binnen met een eigen skill (bijvoorbeeld `naar-command-center`): id `chat-<uuid>`, `kind: inbox` met voorstel, `chat` gevuld. Bestaat de id al, dan wordt alleen de notitie bijgewerkt.
- Chat-, Project- en Claude Code-links worden bij het tonen claude://-links, zodat ze in de desktop-app openen. In de geïnstalleerde app (Install as app) start de pagina ze via het systeem met de `desktop`-capability (`full-access`, je staat het per gepubliceerde versie één keer toe). Zeg je nee, dan gaat de https-link naar de browser.

## Notities

- `notes/<id>`: {id, title, para (inbox | project | area | resource | archief | weekly), project, tags, assets [{id, name, type}], snippet, summary, source, status, createdAt, updatedAt, bodyAt}. `notebody/<id>`: {id, body (markdown), updatedAt}.
- Afbeeldingen en pdf's zijn assets van het Command Center (`/_blob/<id>`), maximaal 32 MB per bestand, 1 GB en 5.000 bestanden in totaal.
- Niets verwijderen: een notitie gaat naar `para: archief`. Verwijdert de gebruiker een notitie met de prullenbak, dan zet de pagina de id in `meta/verwijderd` (`notes: [ids]`).
- Links in een notitie: `[[n:<notitie-id>|titel]]`, `[[t:<item-id>|titel]]`, `[[p:<project-id>|naam]]`. `notes.links` houdt de gelinkte ids bij voor terugverwijzingen.
- Typ `/` voor blokken, `/taak <titel>` om een taak te maken (`fromNote`) en `/notitie <titel>` of `/note <titel>` om een nieuwe notitie te maken.
- Zoeken gaat alleen met Ctrl+K (of de knop Zoeken), zodat `/` in notities werkt.
