# Command Center

Broncode van een persoonlijk Command Center: taken, projecten, doelen en notities in één Claude-artifact, met Claude erin.

- De pagina draait als Claude-artifact met een eigen database. De slug (uuid) van het artifact staat in `meta/settings.slug` en vul je hieronder in na het eerste publiceren.
- Artifact-slug: `<SLUG>`
- Collecties in de database: `items`, `projects`, `goals`, `meta`, `notes` (index van notities), `notebody` (tekst per notitie).
- Het schema staat in `setup/schema.json` en na het opzetten ook in `meta/schema`.

## Mappen

- `app/src/`: de delen waaruit de pagina wordt opgebouwd (`head.html`, `body.html`, `lib.js`, `editor.js`, `app.js`). Bouwen: `python3 app/build.py`. Dat schrijft `app/index.html`.
- `app/index.html`: de gebouwde pagina zoals die gepubliceerd wordt.
- `app/icon.svg` en `app/icon.png`: het app-icoon. `app.js` zet het als PNG (`APPICON`) in de dock of taakbalk van de geïnstalleerde app.
- `setup/capabilities.json`: de capabilities die het artifact declareert (database, assets, Claude, dicteren, desktop, user).
- `setup/schema.json`: de beschrijving van alle velden. Schrijf die bij het opzetten naar `meta/schema`.
- `scripts/`: optioneel, voor de nachtelijke back-up naar deze repo.
- `docs/geplande-taken.md`: voorbeelden van geplande taken (dagstart, inbox sorteren, weekly review, agents, back-up).

## Publiceren

1. `python3 app/build.py`.
2. Eerste keer: publiceer `app/index.html` als nieuw artifact (titel "Command Center", icoon "tasks"), declareer de capabilities uit `setup/capabilities.json` en schrijf `setup/schema.json` naar `meta/schema` en `{id: "settings", slug: "<slug>"}` naar `meta/settings`. Zet de slug hierboven in dit bestand.
3. Daarna: publiceer een nieuwe versie op dezelfde slug. Declareer de capabilities opnieuw als ze veranderd zijn en laat `desktop: {}` staan.
4. Werken er meerdere sessies aan de pagina, haal dan eerst de nieuwste `main` op en push na publiceren meteen, inclusief `app/index.html`.

## Geplande taken opzetten

De opdrachten staan in `docs/geplande-taken.md`. Vraagt de gebruiker om ze op te zetten:

1. Vraag in één bericht: welke van de vijf (standaard alle vier zonder back-up), de tijdzone, de werkdagen, welke agenda-connector voor de dagstart en welke bron voor inbox sorteren (of overslaan). De back-up alleen als de repo privé is.
2. Neem per taak het codeblok uit `docs/geplande-taken.md` als opdracht. Vervang `<SLUG>` door de slug hierboven en `<REPO>` door deze repo. Pas de bron of agenda in de tekst aan op het antwoord.
3. Maak elke taak aan als geplande taak met een nieuwe sessie per keer (`create_trigger` met `create_new_session_on_fire: true`), het schema uit de tabel met `CRON_TZ=<tijdzone>` ervoor en de werkdagen van de gebruiker. Geef alleen de connectors mee die die taak nodig heeft. Pushmelding aan voor dagstart, weekly review en agents.
4. Heeft de sessie geen tool om geplande taken te maken, zet dan per taak naam, schema en opdracht klaar en leg uit waar de gebruiker ze in Claude aanmaakt.
5. Meld welke taken draaien, wanneer de eerste keer is en welke connectors er nog gekoppeld moeten worden.

## Vaste regels voor Claude en agents

- Nieuwe instroom komt altijd binnen als `kind: inbox` met een `voorstel`. Nooit direct als taak.
- Items uit een bron krijgen een vaste id (`trello-<kaart-id>`, `mail-<id>`, `meeting-<datum>-<kort-id>`, `chat-<uuid>`). Bestaat die id al, dan niet opnieuw aanmaken.
- Niets verwijderen. Niets op `klaar` zetten. Alleen de gebruiker rondt af.
- Werk en eigen zijn gescheiden. Eigen = project (of bovenliggend project) van type `eigen` of `prive`. Eigen werk komt nooit in werkblokken, `vandaag`, `prio` of `elevation`, alleen in `avond` (max 3), `avondprio` en een agendablok Na werktijd.
- Agents voeren niveau 3 (extern) nooit uit. Ze zetten `agent: fout` met een reden; de gebruiker doet het samen met Claude in het Command Center.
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

## Doelen en weekfocus

- Resultaten van een doel (de regels met vinkjes) zijn items met `goal` en `kr: true`, zonder project. Ze tellen niet mee in inbox, wal en schip of Ligt te lang stil. Met `krStand: true` op het doel is de stand het aantal afgevinkte resultaten.
- Een doel kan meerdere KPI's hebben in `kpis: [{t, now, target}]`. De gebruiker vult de stand in bij de doel check-in van de weekly review.
- Weekfocus (goals met horizon week) koppel je aan één project of area (`project`), niet aan losse taken. Leeg = onderhoud. De dagstart en Vandaag zetten taken uit dat project hoger.
- Opruimvoorstellen in `meta/weekly-...` zijn `{t, acties: [{id, doe, plan?, person?}]}`. De gebruiker kiest per punt Doorvoeren, Aanpassen of Niet doorvoeren; de keuze staat in `meta/review-<datum>.opr`.

## Subtaken en labels

- Subtaken zijn gewone items met `parent` (id van de hoofdtaak) en `ord` (volgorde). Ze kunnen een datum, deadline, prio, labels en eigen subtaken hebben. Met een datum staan ze ook in Vandaag en Komende.
- Het oude veld `sub: [{t, done}]` werkt nog: de pagina zet nieuwe regels daarin om naar subtaak-items (id `<hoofdtaak-id>-s<n>`) en houdt in `subN` bij hoeveel er al zijn omgezet. Schrijf bij voorkeur direct items met `parent`.
- Op vandaag = open taken met `day` of `plan` gelijk aan vandaag. Haalt de gebruiker een taak met `plan` vandaag eraf, dan schuift `plan` naar morgen. Te late taken (plan eerder) staan in Kies voor vandaag tot de gebruiker ze kiest.
- De agenda in `meta/dagstart-...` heeft per afspraak `time` en `end` (HH:MM). De sidebar van Vandaag telt daarmee af naar de volgende afspraak en toont de duur.
- Tijdsduur: `dur` in minuten (timeboxing), naast `plan` en `time`.
- Afgeronde taken (`status: klaar`, met `doneAt`) staan per project in een ingeklapt blok Afgerond onderaan, inclusief sub-areas, nieuwste eerst. Alles samen staat in Afgerond in het hoofdmenu (`#afgerond`), per dag.
- Menuvolgorde: Zoeken, Inbox, Vandaag, Komende, Afgerond, dan witruimte en Notities, Beoordelen, Mensen, Doelen, Weekly review. Komende toont 7 dagen en daarna een ingeklapt blok Later met alles wat verder gepland of met deadline staat. Weggegooid (`status: weg`) staat daar niet bij.
- Routines zijn items met `kind: routine`, `time` en `repeat`, bij voorkeur zonder project. Ze staan op Vandaag op hun tijd en tellen niet mee als taak. Instellingen heeft een lijst Routines met alle routines en een veld om er een toe te voegen.
- In lijsten: Ctrl/Cmd+klik selecteert meerdere taken (Shift+klik een reeks) met een balk voor datum, prio, project, @next en afronden. Alt+klik bewerkt de titel direct, met dezelfde snelinvoer als nieuwe taken (morgen 10:00, #project, p1, @next). Afvinken toont linksonder een melding met Ongedaan maken.
- Terug en vooruit: pijltjes links in de bovenbalk, Alt+← en Alt+→, of de zijknoppen van de muis. De pagina houdt zelf een geschiedenis bij van pagina, open taak en open notitie (alleen in de huidige sessie).
- Snelinvoer: `#` opent een lijst met projecten (pijltjes, Enter of Tab). Zoeken met Ctrl/Cmd+K. Dicteren maakt via Claude taakvoorstellen (`source: dictaat`) die de gebruiker aanvinkt; dicteren werkt alleen in het hoofdvenster van de desktop-app of in een Chromium-tab, niet in een los venster. Routines op Vandaag staan op tijd.
- Taakregel (zoals Todoist): onder de titel staan datum, deadline, subtaken en labels; het project staat rechts op die regel, klikbaar naar het project en afgekapt met ... bij een lange naam. Op een projectpagina staat het er niet.
- Labels: `next: true` is @next, `kind: uitgezet` met `wait: waiting` is @waiting, met `wait: delegated` is @delegated. @waiting en @delegated hebben geen eigen filter in het menu: Mensen toont ze per persoon, met een keuze Alles, Wacht op of Gedelegeerd. Tussen wal en schip = open taak zonder datum, deadline, @next, herhaling of wachten.

## Context meegeven aan een Claude-chat

- In een taak of notitie zet de knop Open in Claude of Kopieer ID een tekst op het klembord die begint met `CC-taak: items/<id>` of `CC-notitie: notes/<id>`. Krijg je zo'n regel in een chat, lees dan eerst dat document met `db_get` (slug in `meta/settings.slug`): bij een taak ook de subtaken (items met `parent`) en de notities die ernaar linken, bij een notitie ook `notebody/<id>`.
- Open in Claude opent de gekoppelde chat, anders het Claude Project van het project, Zonder koppeling opent de knop het standaard Claude Project uit `meta/settings.claudeProject` (Instellingen). Is dat er niet, dan heet de knop Kopieer voor Claude en opent de gebruiker zelf een nieuwe chat (Ctrl+N). De desktop-app opent vanuit het Command Center geen link naar een nieuwe chat, wel naar een chat of Project.
- Habits staan in `meta/habits` (lijst) en per dag in `meta/dag-JJJJ-MM-DD` onder `habits: {<habit-id>: true}`. Gisteren bijwerken (knop bij de habits) of een klik op een stipje vinkt een habit van een eerdere dag af in dat dag-document.
- Vanaf 17:00 draait Vandaag om: avondprio, daily review met habits en Na werktijd bovenaan, daaronder het werk (prio, Op vandaag, Kies voor vandaag).
- Eerdere weekly reviews (bijvoorbeeld geïmporteerd uit Notion) zijn notities met de tag `weekly-review`. De review-pagina toont ze onder Eerdere reviews en geeft ze mee aan Claude bij Patronen over weken.

## Claude in de pagina

De pagina gebruikt de capability `sample` (naast `db`, `user` en `dictation`). Daarmee werken: de projectchat en Vraag Claude (gesprek in `meta/chat-<scope>`, met tools om taken te lezen, voorstellen in de inbox te zetten, subtaken toe te voegen en een resultaat bij een item te zetten), de knoppen per taak (Splits op, Volgende stap, Bereid voor, Delegatiebriefing, eigen opdracht) en Op de achtergrond (zet `agent: wacht` voor de geplande agent). Alles wat Claude maakt komt in Beoordelen tot de gebruiker het bekijkt.

Wil Claude bij een taak de taak zelf aanpassen, dan schrijft hij geen wijziging maar een voorstel in `claudeProp` op het item: {titel?, soort? (taak | delegated | waiting | idee), wie?, gepland?, deadline?, prio?, notitie? (komt onder de bestaande notitie), subtaken? [titels], at}. De pagina toont het met Neem over en Laat maar, in de taak en in Beoordelen. Agents mogen dit veld ook vullen.

## Chats en Claude Projects

- Elk project en elke area kan een `url` naar een Claude Project hebben. Een sub-area zonder eigen link gebruikt die van de bovenliggende area. Per taak zet de knop Naar Claude Project een overdracht op het klembord en opent het Project.
- Een item kan een `chat` hebben (`https://claude.ai/chat/<uuid>`). De taak toont dan Verder in de chat. Staat er een chatlink in de notitie, dan wordt die ook herkend.
- Vanuit een chat komt een taak binnen met een eigen skill (bijvoorbeeld `naar-command-center`): id `chat-<uuid>`, `kind: inbox` met voorstel, `chat` gevuld. Bestaat de id al, dan wordt alleen de notitie bijgewerkt.
- Chat-, Project- en Claude Code-links (claude.ai/code/...) worden bij het tonen claude://-links, zodat ze in de desktop-app openen. In de geïnstalleerde app (Install as app) opent dat venster geen claude://-links; daar start de pagina ze via het systeem met de `desktop`-capability (`full-access`, je staat het per gepubliceerde versie één keer toe). Zeg je nee, dan gaat de https-link naar de browser.
- Half af: het afgeronde deel gaat op klaar (`splitTo`), de rest wordt een nieuwe taak (`splitFrom`).

## Notities

- Het Command Center is ook de plek voor notities. `notes/<id>`: {id, title, para (inbox | project | area | resource | archief), project, tags, assets [{id, name, type}], snippet, summary, source, status, createdAt, updatedAt, bodyAt}. `notebody/<id>`: {id, body (markdown), updatedAt}.
- Afbeeldingen en pdf's zijn assets van het Command Center (`/_blob/<id>`), maximaal 32 MB per bestand, 1 GB en 5.000 bestanden in totaal.
- Agents lezen en schrijven notities in de database. Voor zoeken over alles heen gebruiken ze `notities/` in deze repo (kan een dag achterlopen).
- Niets verwijderen: een notitie gaat naar `para: archief`.
- Verwijdert de gebruiker een notitie met de prullenbak, dan zet de pagina de id in `meta/verwijderd` (`notes: [ids]`). De back-up haalt die notities er dan ook uit.

## Links en popups

- Links in een notitie: `[[n:<notitie-id>|titel]]`, `[[t:<item-id>|titel]]`, `[[p:<project-id>|naam]]`. `[[Titel]]` zonder id wordt op titel gezocht of als nieuwe notitie aangeboden. `notes.links` houdt de gelinkte ids bij (`n:..`, `t:..`, `p:..`) voor terugverwijzingen.
- Typ `/` voor blokken, `/taak <titel>` om vanuit een notitie een taak te maken (`fromNote`) en `/notitie <titel>` of `/note <titel>` om een nieuwe notitie te maken. Die komt in hetzelfde project (zonder project in de inbox), met `source: notitie`. Er komt een link naar in de huidige notitie. Taken en notities openen als popup; een notitie kan ook als pagina (`#n-<id>`).
- Zoeken gaat alleen met Ctrl+K (of de knop Zoeken). Een `/` opent nooit zoeken, zodat de blokken en `/taak` en `/notitie` in notities werken. In de resultaten loop je met pijltje omhoog en omlaag door projecten, taken en notities; Enter opent het gekozen resultaat, of het eerste als je niets hebt gekozen.
- De samenvatting van een notitie (`summary`) staat in de zijbalk rechts, boven het Claude-paneel.
