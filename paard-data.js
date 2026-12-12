// Woorden en spreekwoorden voor Paardensprong, zelf samengesteld.
// Woorden van 8 letters: alleen woorden waarbij geen andere beginplek of leesrichting ook een bestaand woord geeft
// (gecontroleerd met de woordenlijsten van Lingo, Letterbijenkorf en Codekraker).
const PD_A="kinderen vrienden telefoon antwoord toekomst afspraak computer vakantie bruiloft vrijheid zaterdag badkamer \
kerstmis wandelen gezellig spannend schouder geschenk maaltijd fantasie uitzicht koelkast avontuur glimlach \
paspoort woensdag augustus november december februari tekening handdoek voordeur kwartier vuurwerk bioscoop \
batterij eilanden broodjes tandarts medaille wiskunde leerling aankomst voortuin tuinhuis kookboek boterham \
konijnen vlinders waterval zonlicht zeilboot postbode koningin kastelen sprookje verhalen dankbaar heerlijk \
prachtig geweldig tevreden knuffels vanavond gisteren feestdag bakkerij stadhuis snoepjes limonade spinazie \
stamppot schoenen regenjas sandalen bakfiets kampioen doelpunt zomerdag planeten rivieren kalender potloden \
schilder kapitein tovenaar kabouter giraffen krokodil eekhoorn hamsters aquarium slingers kaarsjes feestjes \
muzikant getallen driehoek vierkant raketten grasveld moestuin strandje schelpen picknick kampvuur slaapzak \
fietstas ijscoman papegaai ijsberen".split(' ');
const PD_B="apotheek meloenen perziken abrikoos rozijnen walnoten knoflook macaroni broccoli andijvie regenbui sjaaltje \
truitjes fauteuil trommels klarinet saxofoon xylofoon marathon winnaars matrozen molenaar kastanje vulkanen \
garnalen mosselen kreeften pizzeria snackbar gemeente boosheid wijsheid geduldig harmonie symfonie rijmpjes \
puzzelen raadsels geheimen piramide zwaarden schilden kanonnen torentje kerkklok telegram kolibrie pelikaan \
flamingo steenbok zeepaard forellen gummetje viooltje tramlijn veerboot parkeren juffrouw seconden verleden \
hagelbui sneeuwen zangeres dirigent orkesten spelling rekensom droogrek strijken emmertje kippenei hooiberg \
slootjes molentje golfslag zandbank roeiboot zeewater".split(' ');
const PD_LONG="tegenwoordig voorbereiden verjaardagen zonnebloemen dierentuinen ziekenhuizen brandweerman politieagent \
vakantiehuis zandkastelen schoolreisje verrassingen picknickmand boswandeling fietstochtje sneeuwpoppen \
speculaasjes appelflappen pannenkoeken zonnebrillen handschoenen winterjassen schilderijen tulpenvelden \
sprookjesbos kabouterhuis speurtochten fietsenmaker nieuwsgierig sterrenhemel verkeerslicht nieuwjaarsdag \
slagroomtaart speelgoedauto kleurpotloden melkchocolade zeilwedstrijd kerstvakantie zomervakantie sprookjesboek \
kinderliedjes verstoppertje avonturenboek bloemenwinkel vlindertuinen botsautootjes aardbeientaart harmonieorkest \
herfstvakantie zwemvereniging zandkasteeltje chocoladeletter kinderboerderij touwtjespringen strandwandeling oliebollenkraam \
poffertjeskraam kermisattractie".split(' ');
const PD_SAY=[
 "Wie niet waagt, wie niet wint",
 "Oost west, thuis best",
 "Beter laat dan nooit",
 "Al doende leert men",
 "Haastige spoed is zelden goed",
 "Oefening baart kunst",
 "Wie het laatst lacht, lacht het best",
 "Geen rook zonder vuur",
 "Hoge bomen vangen veel wind",
 "Stille wateren hebben diepe gronden",
 "Wie zoet is, krijgt lekkers",
 "Na regen komt zonneschijn",
 "Eind goed, al goed",
 "Spreken is zilver, zwijgen is goud",
 "Op elk potje past een dekseltje",
 "Een gewaarschuwd mens telt voor twee",
 "Alle begin is moeilijk",
 "Ieder huisje heeft zijn kruisje",
 "Liever lui dan moe",
 "De morgenstond heeft goud in de mond",
 "Vele handen maken licht werk",
 "Kleine potjes hebben grote oren",
 "Gedeelde smart is halve smart",
 "Hoogmoed komt voor de val",
 "Boontje komt om zijn loontje",
 "Rome is niet in één dag gebouwd",
 "Wie wat bewaart, die heeft wat",
 "Het is niet alles goud wat er blinkt",
 "Goed voorbeeld doet goed volgen",
 "Wie goed doet, goed ontmoet",
 "Onbekend maakt onbemind",
 "Gezelligheid kent geen tijd",
 "De aanhouder wint",
 "Eerlijk duurt het langst",
 "Gras groeit niet harder als je eraan trekt",
 "Wie wind zaait, zal storm oogsten",
 "Een goed begin is het halve werk",
 "Geduld is een schone zaak",
 "Je bent nooit te oud om te leren",
 "Kennis is macht",
 "Nieuwe bezems vegen schoon",
 "Van uitstel komt afstel",
 "Wat niet weet, wat niet deert",
 "Hoe meer zielen, hoe meer vreugd",
 "Een appeltje voor de dorst",
 "Eigen haard is goud waard",
 "Beter een goede buur dan een verre vriend",
 "Vertrouwen komt te voet en gaat te paard",
 "Tijd heelt alle wonden",
 "De beste stuurlui staan aan wal",
 "Een ongeluk komt zelden alleen",
 "Oude liefde roest niet",
 "Uit het oog, uit het hart",
 "Spijt komt altijd te laat",
 "Alle wegen leiden naar Rome",
 "Tijd is geld",
 "Zo vader, zo zoon",
 "Waar rook is, is vuur",
 "Nood breekt wet",
 "Lachen is gezond",
 "Wie a zegt, moet ook b zeggen",
 "Twee vliegen in één klap",
 "Met de deur in huis vallen",
 "De kat uit de boom kijken",
 "Je moet het ijzer smeden als het heet is",
 "Door de bomen het bos niet meer zien",
 "Water bij de wijn doen",
 "De kogel is door de kerk",
 "Een kat in de zak kopen",
 "De koe bij de horens vatten",
 "Met vallen en opstaan",
 "Over koetjes en kalfjes praten",
 "Achteraf is makkelijk praten",
 "Na gedane arbeid is het goed rusten",
 "Zonder slag of stoot",
 "Daar komt de aap uit de mouw",
 "Elk nadeel heeft zijn voordeel",
 "Wie het eerst komt, die het eerst maalt",
 "Je moet roeien met de riemen die je hebt",
 "Als de kat van huis is, dansen de muizen",
 "Wat de boer niet kent, dat eet hij niet",
 "Ook een blinde kip vindt weleens een korrel",
 "Als het kalf verdronken is, dempt men de put",
 "Wie niet sterk is, moet slim zijn",
 "Komt tijd, komt raad",
 "Wie zaait, zal oogsten",
 "Lekker is maar een vinger lang",
 "Hoe later op de avond, hoe schoner volk",
 "Wat in het vat zit, verzuurt niet",
 "De appel valt niet ver van de boom",
 "Voor wat hoort wat",
 "De kop is eraf",
 "Het hart op de tong hebben",
 "Iets onder de knie hebben",
 "Ergens geen kaas van gegeten hebben",
 "Twee honden vechten om een been",
 "Beter een half ei dan een lege dop",
 "Een hoge boom vangt veel wind",
 "Je kunt niet alles hebben"
];
