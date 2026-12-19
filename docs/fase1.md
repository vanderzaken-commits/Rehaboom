# Rehaboom 5.0 RC16 · beoordeling bij issue 27

Gebruik de preview van codex/anatomie-fase-1 in de professionele weergave. Noteer versie, apparaat, browser, datum en initialen in een eigen kopie van [de controlelijst](controle-fase1.csv). Open als UTF-8 met puntkomma als scheidingsteken. Gebruik geen patiëntgegevens.

## Volgorde voor één beoordelingssessie

1. Open Gewricht. Ga per regio langs de negen regels met type Gewricht. Controleer gewrichtstype, botnamen, onderlinge ligging, ligamenten en lokale aanhechtingsregio’s. Schakel de lagen uit en aan. Vergelijk met de atlas en de bronvermelding.
2. Volg de bewegingsregels onder elke regio. Controleer uitgangshouding, vlak, as, bewegingsrichting, eindstand, gekoppelde bewegingen en spierrollen. Gebruik bij detailbewegingen ook de functie op de spierkaart. Controleer dat een procentuele voortgang niet als klinische normhoek wordt gelezen.
3. Open 3D Gewrichten. Start en pauzeer, ga vijf eenheden vooruit en terug, draai, zoom en herstel de kijkhoek. Kies een spier via het model en via de lijst. Vergelijk kleur, naam en bundel met de rol. Open Aanhechtingen en innervatie en de volledige kaart. Let op loskomende spieren, doorsnijding van bot en wisselingen van zijde.
4. Controleer alle S-regels in Spieren. Vergelijk origo, insertie, motorische zenuw, functie en eventuele varianten met een anatomische referentie. Controleer bij groepen ook de afzonderlijke delen. Bekijk het bronbeeld of de schematische regio, de lichaamskaart en de beweging. Let vooral op dubbele innervatie, diepe spieren en de drie delen van de deltoideus.
5. Herhaal op een telefoon in staande en liggende stand. Test verticaal scrollen, horizontaal draaien, tikken na slepen, bediening met één hand, wisselen van tab en terugkeer uit de kaart. Controleer op desktop ook met toetsenbord.
6. Noteer per ID akkoord, afwijking of niet toetsbaar. Vermeld verwachte en waargenomen uitkomst, bron met editie en pagina, kijkhoek, bewegingsfase en zo nodig schermafbeelding. Leg blokkerende afwijkingen vast bij #27. Houd productie geblokkeerd tot inhoudelijk akkoord en afzonderlijke toestemming.

## Gebruik van de detailatlas

Open een spier en tik op de projectie. Kies een spierdeel of een afzonderlijk vlak via Structuur. Kies Alleen aanhechtingsvlakken of Alleen peesdelen als deze beschikbaar zijn. Zet de botten weer aan om de positie te vergelijken. Via Herstel kom je terug bij het totaalbeeld. Wissel bij het beoordelen van een beweging tussen de animatie en Spier in detail. De knop Banden en gewricht opent de gewrichtsstructuren.

Controleer bij de knie de beide kruisbanden en menisci afzonderlijk, ook in relatie tot femur en tibia. Controleer bij de schouder de drie deltoïdeusdelen, de rotatorcuff, het labrum en de glenohumerale banden. Vergelijk bij de enkel beide kuitspieren en hun gedeelde achillespees. Kies bij de nek de nekband en wissel tussen zijaanzicht en vooraanzicht. Een dun vlak kan in een bepaald aanzicht vrijwel onzichtbaar zijn.

## Inventarisatie en verantwoording

Bij aanvang verschilde de branch alleen in zeven regels tests van main. RC15 voegde innervatie, het ribbenfilter voor deelbeelden, botselectie en een schematische terugvalweergave toe. De bestaande animatie bevat 205 bot- en 219 spieronderdelen en zes pees- en bandonderdelen. Dat zijn modelonderdelen, geen telling van unieke anatomische structuren.

In RC16 zijn de 103 spierkaarten en negen gewrichtsregio’s gekoppeld aan lokale 2D-projecties en een draaibare detailatlas. De regio’s bevatten samen 69 selecteerbare structuren. Voor 99 kaarten is het bronmodel Z-Anatomy gebruikt en voor vier kaarten BodyParts3D. De statische detailatlas blijft in de coördinaten van de bron. In de animatie loopt het meebewegen van de schoudergordel geleidelijk op en geldt dit ook voor circumductie. Niet-cyclische bewegingen in 3D Gewrichten vertragen bij het omkeerpunt.

### Grenzen voor interpretatie

- 85 spierkaarten hebben ten minste één afzonderlijk aanhechtingsvlak en 72 hebben een peeslaag. De CSV vermeldt deze dekking per kaart. Een vlak kan een deel of een gedeelde insertie voorstellen. Nul betekent dat er geen bruikbaar afzonderlijk bronvlak is. Het betekent niet dat een spier geen aanhechting heeft.
- De detailatlas toont een vaste anatomische houding. De animatie gebruikt een ander skelet met vereenvoudigde gewrichtscentra en benaderde vervorming. De aanhechtingsvlakken uit de atlas bewegen daarin niet mee. Er is geen gevalideerde simulatie van peeskrachten, glijden, afzonderlijke wervels, botsingen of spiervezels.
- Het overzicht voor de lumbale longissimus toont de volledige longissimus thoracis. De thoracale rotatores zijn bilateraal. De overige detailbeelden richten zich op de rechterzijde. Sommige originele objectnamen zijn Engels. Ribben worden alleen in relevante context getoond.
- De innervatie en de interpretatie van de bronvlakken vragen vakinhoudelijke toetsing. Acht contralaterale vlakken en een tegenstrijdig aangeduid borstspiervlak zijn weggelaten. Zie [bronnen, licenties en reproduceerbare conversie](../scripts/atlas/README.md).
- Voor de eerste opening van de detailatlas is netwerktoegang nodig. Het grootste model is circa 12 MB vóór netwerkcompressie. De service worker bewaart opgehaalde modellen op het apparaat zolang de browser de cache beschikbaar houdt.

## Technische en visuele controle

Chromium is getest op 390 × 844 met aanraakemulatie en 1366 × 900. Op beide formaten openden de vijf hoofdtabs en alle 103 spierkaarten zonder horizontale overloop. De innervatie en de verwijzing naar het juiste model zijn per kaart gecontroleerd. De service worker activeerde. Vanuit de schouderanimatie opende de detailatlas van de voorste deltoïdeusbundel. Starten en pauzeren veranderde de hoek. Ook de aparte wervelkolombron opende.

De eerste test ontdekte dat de nekband bij isolatie in vooraanzicht onzichtbaar kon zijn. De nieuwe selectie centreert en vergroot het gekozen onderdeel en kiest een passend aanzicht. De hertest controleerde alle 69 selecties op telefoonformaat op zichtbaarheid en overloop. Alle 363 WebP-bestanden van de build decodeerden en hadden beeldvariatie. De bewegingscontrole vergelijkt gerenderde standen van alle 64 bewegingen, inclusief het sluiten van cyclische banen. Klinische juistheid volgt niet uit deze tests. Fysieke apparaten, Safari en de inhoudelijke toetsing door de fysiotherapeut blijven open.

### Visuele steekproef

[Voorste kruisband](fase1-kruisband.png) · [Mediale meniscus](fase1-meniscus.png) · [Nekband](fase1-nekband.png) · [Deltoïdeusvlakken](fase1-vlakken.png)

Projecties van Z-Anatomy en BodyParts3D (DBCLS), aangepast voor deze viewer, onder [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). De eerdere [mobiele](fase1-mobiel.png) en [desktopcontrole](fase1-desktop.png) van het bewegingsmodel horen bij RC15 en gebruiken BodyParts3D onder [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/).

Automatische controle voor RC16 · npm run build geslaagd. npm test gaf 51 geslaagde tests, zonder fouten of overgeslagen tests. Na de laatste wijziging van de selectietekst zijn de vijf atlascontroles en de 69 mobiele structuurselecties opnieuw gecontroleerd.
