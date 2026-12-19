# Herkomst van de detailatlas

De atlas is een zelfstandige weergave van statische modellen in hun eigen coördinatenstelsel. Het bestaande bewegingsmodel wordt apart geladen. De geometrie van de bronnen is niet op elkaar gelegd.

## Z-Anatomy

[Z-Anatomy, Gauthier Kervyn, Blender-template](https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97). De zip van deze revisie van 16 december 2026 bevat Startup.blend van 2 mei 2023. De [licentietekst](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit) noemt voor deze uitgave [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) en voor de onderliggende BodyParts3D-modellen van The Database Center for Life Science [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). De viewer, de bijbehorende conversiecode, atlas.json, views.json en de view-projecties worden onder CC BY-SA 4.0 gedeeld. Er zijn geen externe definities of scripts uit de Blender-template overgenomen.

De selectie betreft bewegingsapparaat, gewrichtsstructuren en relevante botten. Voor bewaring van de ruimtelijke relaties worden de transformaties van de bovenliggende objecten toegepast. Driehoeken zijn op materiaal gesplitst, assen omgezet en de posities afgerond op 0,1 mm. Dat is een opslagresolutie en geen anatomische precisie. Alle bronnamen staan in de models-sleutels. De lijsten cards en regions leggen de koppeling met Rehaboom vast. De achterkant en de voorkant van vlakken zijn zichtbaar. De oriëntatie van het stilstaande aanzicht wordt gekozen op basis van zichtbare pixels.

De bron gebruikt de letter r soms ook voor een vlak aan de linkerzijde. Acht vlakken buiten de geselecteerde zijde zijn uitgesloten bij de serratus anterior, scaleni en piriformis. Eén tegenstrijdig benoemd vlak van de pectoralis major is weggelaten. De labels voor origo en insertie houden rekening met afwijkende bronconventies, onder meer bij de trapezius, serratus anterior en pectoralis minor. Toets de labels steeds aan de opgegeven referentie in de beoordelingslijst. Vlakken kunnen gedeeld zijn door verschillende spierkoppen.

## BodyParts3D

Vier rug- en nekkaarten gebruiken rechtstreeks het bestaande [BodyParts3D-bronmodel](../../motion-assets.json), The Database Center for Life Science, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/). De subset spine.json, de spine-projecties en spine-views.json behouden die licentie. De omzetting herindexeert de driehoeken per afzonderlijke structuur en rendert ze met dezelfde viewer. De thoracale rotatores zijn bilateraal. Het overzicht bij de lumbale longissimus toont de volledige longissimus thoracis.

## Reproductie

Gebruik een schone tijdelijke werkmap in een geïsoleerde omgeving. Start in de repository met Blender 4.3, Python met NumPy, Node 24 en ImageMagick. Haal de genoemde Z-Anatomy.zip op en controleer de SHA-256 e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736. Lees uitsluitend Startup.blend in als bibliotheek met automatisch uitvoeren uitgeschakeld.

```sh
unzip -p /tmp/z.zip Z-Anatomy/Startup.blend > /tmp/z.blend
blender -b -t 2 --factory-startup --disable-autoexec -P scripts/atlas/extract.py
python scripts/atlas/pack.py
python scripts/atlas/spine.py
node scripts/atlas/plates.mjs
node scripts/atlas/plates.mjs --spine
node tests/atlas.test.mjs
```

De omzetting is los van de appbuild. Controleer bij een gewijzigde bron de volgorde van DETAILS en de namen in de selectie. De atlasindex in index.html moet gelijk zijn aan de combinatie van beide views-bestanden. De test bewaakt dit.
