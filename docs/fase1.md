# Rehaboom 5.0 RC15 · beoordeling bij issue 27

Gebruik de preview van codex/anatomie-fase-1 in de professionele weergave. Noteer versie, apparaat, browser, datum en initialen in een eigen kopie van [de controlelijst](controle-fase1.csv). Open als UTF-8 met puntkomma als scheidingsteken. Gebruik geen patiëntgegevens.

## Volgorde voor één beoordelingssessie

1. Open Gewricht. Ga per regio langs de negen regels met type Gewricht. Controleer gewrichtstype, botnamen, onderlinge ligging, ligamenten en lokale aanhechtingsregio’s. Schakel de lagen uit en aan. Vergelijk met de atlas en de bronvermelding.
2. Volg de bewegingsregels onder elke regio. Controleer uitgangshouding, vlak, as, bewegingsrichting, eindstand, gekoppelde bewegingen en spierrollen. Gebruik bij detailbewegingen ook de functie op de spierkaart. Controleer dat een procentuele voortgang niet als klinische normhoek wordt gelezen.
3. Open 3D Gewrichten. Start en pauzeer, ga vijf eenheden vooruit en terug, draai, zoom en herstel de kijkhoek. Kies een spier via het model en via de lijst. Vergelijk kleur, naam en bundel met de rol. Open Aanhechtingen en innervatie en de volledige kaart. Let op loskomende spieren, doorsnijding van bot en wisselingen van zijde.
4. Controleer alle S-regels in Spieren. Vergelijk origo, insertie, motorische zenuw, functie en eventuele varianten met een anatomische referentie. Controleer bij groepen ook de afzonderlijke delen. Bekijk het bronbeeld of de schematische regio, de lichaamskaart en de beweging. Let vooral op dubbele innervatie, diepe spieren en de drie delen van de deltoideus.
5. Herhaal op een telefoon in staande en liggende stand. Test verticaal scrollen, horizontaal draaien, tikken na slepen, bediening met één hand, wisselen van tab en terugkeer uit de kaart. Controleer op desktop ook met toetsenbord.
6. Noteer per ID akkoord, afwijking of niet toetsbaar. Vermeld verwachte en waargenomen uitkomst, bron met editie en pagina, kijkhoek, bewegingsfase en zo nodig schermafbeelding. Leg blokkerende afwijkingen vast bij #27. Houd productie geblokkeerd tot inhoudelijk akkoord en afzonderlijke toestemming.

## Inventarisatie en wijzigingen

De ontwikkelbranch verschilde bij aanvang alleen in zeven regels syntaxis- en teksttests van main. De app bevat één document met gewrichtsatlas, spierkaarten, bewegingsviewer en apart 3D-venster. De bestaande modelbestanden bevatten 205 bot- en 219 spieronderdelen en zes pees- en bandonderdelen. Dat zijn modelonderdelen, geen telling van unieke anatomische structuren.

- De 100 basiskaarten en drie deltoïdeusdelen hadden geen motorische zenuw op de kaart. De atlas, professionele kaart en 3D-selectie gebruiken nu dezelfde gegevens. Zenuwvarianten en groepsverschillen zijn waar relevant vermeld. De nieuwe teksten zijn redactionele concepten zonder onafhankelijke broncontrole per regel.
- Het ribbenfilter sloeg beelden over en werd in een deelweergave omzeild. De app gebruikt nu ook daar het filter en biedt bij weggelaten beelden de bestaande schematische regio. Zo’n regio toont geen diepte of exacte spiergrenzen. Ribben blijven relevant voor ademhaling, intercostalen en de botlaag.
- Botselecties hadden geen eigen terugmelding. De viewer vermeldt de naam uit het bronmodel en de identificatiecode. De naam kan Engels zijn. Horizontaal slepen en selecteren zijn gescheiden. De as kan na isoleren opnieuw worden aangezet.
- De geometrie en bewegingsberekening zijn overgenomen. De animaties zijn onderwijsmodellen. Ze bewijzen geen fysiologische spierspanning, correcte glijbeweging of exacte aanhechtingsvlakken. Afzonderlijke pees- en bandmodellen betreffen alleen achillespezen, liesbanden en lange voetzoolbanden. Niet alle vezels, anatomische varianten of spierdelen zijn afzonderlijk beschikbaar. Er is geen nieuw extern beeldmateriaal toegevoegd.

## Technische controle

De lokale Chromium-controle omvatte 390 × 844 met aanraakemulatie en 1366 × 900. De vijf hoofdtabs hadden geen horizontale paginaoverloop. Alle 103 kaarten openden met de verwachte innervatietekst. Bij schouderabductie verschenen de gegevens van de voorste deltoïdeusbundel, de afspeelpositie veranderde en de service worker werd actief op beide formaten. Visueel gecontroleerd op basis van schermafbeeldingen. Alle 251 WebP-bestanden in de build decodeerden en hadden beeldvariatie. Dit controleert geen anatomische juistheid. Echte telefoons, Safari, fysieke aanraking en een visuele beoordeling van alle bewegingsfasen blijven open.

### Visuele steekproef

[Telefoonformaat](fase1-mobiel.png) en [desktop](fase1-desktop.png) tonen de geïsoleerde pars clavicularis bij aanvang van schouderabductie. De keuze dient om de selectiefunctie te toetsen. De gekleurde vorm geeft geen gemeten activiteit aan. Draaien met de aanwijzer en starten en pauzeren werkten op beide formaten. Na isolatie bedekt het draaipunt de gekozen spier niet meer.

Model en afbeeldingen van het aangepaste model vallen onder [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/). Bron is [BodyParts3D, DBCLS](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html). De app gebruikt vereenvoudigde vlakken, een aangepast coördinatenstelsel, gewrichtspunten, kleur en benaderde vervorming. Zie [brongegevens](../motion-assets.json).

### Testresultaten

- npm run build is geslaagd. npm test gaf 46 geslaagde tests zonder overgeslagen tests, inclusief de softwarematige beeldcontrole van de 64 bewegingen. De eerste pogingen strandden op een geblokkeerd Node-subproces. De volledige herhaling met subprocesrechten slaagde.
- De mobiele hertest vond aanvankelijk niet-selecteerbare namen bij de knielus. Na de correctie opent een tik de bijbehorende deelbeweging. Alle negen regio’s gaven bij de eerste spierrol in de geteste beweging aanhechtingen en innervatie. Getest met g-elev, s-abd, e-flex, w-pf, h-flex, k-loop, a-pf, n-flex en t-flex. Op beide schermformaten bleven alle negen 3D-vensters binnen hun breedte.
- Zes gerichte tests na de laatste wijziging slaagden, waaronder de gegevenscontrole, buildvergelijking en controle van de offlinebestanden.
