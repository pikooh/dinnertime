/**
 * One line per ingredient. All names on a line share one entry on the shopping list.
 * Before the colon: the English name shown there and searched for at Migros.
 * The first name after it is the key saved with ticks and pack sizes, so don't reorder.
 */
const GROUPS = `
onion: Zwiebel, onion, yellow onion, white onion, brown onion, Gemüsezwiebel, Küchenzwiebel
red onion: rote Zwiebel, red onion
spring onion: Frühlingszwiebel, Lauchzwiebel, Bundzwiebel, spring onion, green onion, scallion, additional sliced green onion
shallot: Schalotte, shallot
garlic: Knoblauch, garlic
potato: Kartoffel, potato, floury potato, baking potato, Gschwellti
sweet potato: Süsskartoffel, sweet potato
tomato: Tomate, tomato
cherry tomato: Cherrytomate, Cocktailtomate, Kirschtomate, cherry tomato, grape tomato, baby cherry tomato
carrot: Karotte, Möhre, Rüebli, carrot, baby carrot, matchstick carrot, Pfälzer Rüebli
cucumber: Gurke, Salatgurke, cucumber, english cucumber, persian cucumber
pickled gherkins: Essiggurke, Gewürzgurke, pickle
leek: Lauch, Porree, Porreestange, Lauchstange, leek
broccoli: Brokkoli, Broccoli
cauliflower: Blumenkohl, cauliflower, cauliflower floret
spinach: Spinat, spinach, baby spinach, Babyspinat, Blattspinat, baby spinach leave
sweetcorn: Mais, corn, sweetcorn
bell pepper: Paprikaschote, bell pepper, bellpepper, Spitzpaprika
red bell pepper: rote Paprikaschote, red bell pepper, red pepper, rote Spitzpaprikaschote
chickpeas: Kichererbse, chickpea, gegarte Kichererbse
lentils: Linse, lentil
red lentils: rote Linse, red lentil
peas: Erbse, pea
beans: Bohne, bean
kidney beans: Kidneybohne, kidney bean
mushrooms: Pilz, mushroom
button mushrooms: Champignon, button mushroom
avocado: Avocado
courgette: Zucchini, Zucchetti, courgette
aubergine: Aubergine, eggplant
pumpkin: Kürbis, pumpkin, Kürbisse, Kürbisfleisch, Hokkaidokürbisse, Hokkaidokürbis
lemon: Zitrone, lemon, Bio-Zitrone
lemon juice: Zitronensaft, lemon juice, Saft einer Zitrone
lime: Limette, lime
lime juice: Limettensaft, lime juice, juice of 1 lime
apple: Apfel, apple
banana: Banane, banana
ginger: Ingwer, ginger, Ingwerwurzel
parsley: Petersilie, parsley, flat-leaf parsley, glatte Petersilie, parsley leave, glattblättrige Petersilie
coriander: Koriander, cilantro, Koriandergrün, coriander leave
chives: Schnittlauch, chives
basil: Basilikum, basil, basil leave, Blätter Basilikum
thyme: Thymian, thyme, thyme leave, dried thyme
rosemary: Rosmarin, rosemary, Rosmarinnadel, dried rosemary
mint: Minze, mint
eggs: Ei, egg, fried egg
milk: Milch, milk
butter: Butter, unsalted butter, melted butter, Butter zum Braten
cream: Rahm, Sahne, Vollrahm, Schlagsahne, süsse Sahne, cream, heavy cream, whipping cream, heavy/whipping cream, double cream, heavy whipping cream, thickened / heavy cream
sour cream: Sauerrahm, saure Sahne, sour cream
crème fraîche: Creme fraiche
cream cheese: Frischkäse, cream cheese, whipped cream cheese
cottage cheese: Hüttenkäse, cottage cheese
cheese: Käse, cheese
grated cheese: Reibkäse, geriebener Käse, grated cheese
yogurt: Joghurt, Jogurt, Naturjoghurt, yogurt, yoghurt, plain yogurt
greek yogurt: griechisches Joghurt, griechischer Joghurt, greek yogurt, plain greek yogurt, tub greek yogurt
flour: Mehl, Weizenmehl, Weissmehl, flour, all-purpose flour, all purpose flour, plain flour
cornstarch: Speisestärke, Stärke, Maisstärke, Maizena, cornstarch, corn starch, cornflour
baking powder: Backpulver, baking powder
sugar: Zucker, sugar, white sugar, granulated sugar, organic cane sugar
brown sugar: brauner Zucker, brown sugar
honey: Honig, honey, Akazienhonig
maple syrup: Ahornsirup, maple syrup, pure maple syrup, warm maple syrup
salt: Salz, salt, kosher salt, sea salt, Meersalz, table salt, Salzwasser
black pepper: Pfeffer, pepper, black pepper, ground black pepper, schwarzer Pfeffer, Pfeffer aus der Mühle, Pfeffer schwarzer, schwarzer Pfeffer gemahlen
paprika powder: Paprikapulver, paprika, paprika powder
cumin: Kreuzkümmel, Kreuzkümmelpulver, cumin, ground cumin
chili powder: Chilipulver, chili powder, chilli powder
curry powder: Currypulver, curry powder, Curry
cinnamon: Zimt, cinnamon, ground cinnamon
oregano: Oregano, dried oregano
olive oil: Olivenöl, olive oil, extra virgin olive oil, extra-virgin olive oil
sunflower oil: Sonnenblumenöl, sunflower oil
vegetable oil: Pflanzenöl, vegetable oil
sesame oil: Sesamöl, sesame oil, toasted sesame oil
soy sauce: Sojasauce, Sojasosse, soy sauce
mustard: Senf, mustard, scharfer Senf
mayonnaise: Mayonnaise, Mayonaise, mayo
tomato paste: Tomatenmark, Tomatenpüree, tomato paste
tomato sauce: Tomatensauce, tomato sauce
coconut milk: Kokosmilch, coconut milk
vegetable stock: Gemüsebouillon, Gemüsebrühe, Gemüsebrühepulver, vegetable stock, vegetable broth, Bouillon, Brühe, heisse Gemüsebouillon
chicken stock: Hühnerbouillon, Hühnerbrühe, Geflügelbrühe, chicken stock, chicken broth, chicken stock / broth
beef stock: Fleischbouillon, Fleischbrühe, Rindsbouillon, beef stock, beef broth
rice: Reis, rice
noodles: Nudel, noodle
oats: Haferflocken, oat, rolled oat
walnuts: Walnuss, Walnüsse, Baumnuss, Baumnüsse, walnut
ham: Schinken, ham, Kochschinken
chicken: Poulet, Hähnchen, chicken
chicken breast: Pouletbrust, Hähnchenbrust, Hähnchenbrustfilet, chicken breast, boneless skinless chicken breast
minced beef: Hackfleisch, ground beef, minced beef, seasoned ground beef
water: Wasser, water, hot water, warm water, cold water, boiling water, lauwarmes Wasser
artichokes: Artischocke, artichoke
rocket: Rucola, arugula, arugula lettuce, rocket
green asparagus: grüne Spargel, green asparagus
asparagus: Spargel, asparagu, bunches asparagus
lettuce: Blattsalat, Kopfsalate, Kopfsalat, lettuce
celery: Sellerie, celery, celery stalk
chard: Mangold, chard, swiss chard
horseradish: Meerrettich, horseradish
bean sprouts: Sojasprosse, mung bean sprout, bean sprout
green beans: grüne Bohne, green bean, Bohnen grüne
black lentils: schwarze Linse, black lentil
puy lentils: Puy Linse, puy lentil
cress: Kästchen Kresse, Kresse, cress
chili pepper: Chilischote, chili pepper, chilli
vegetables: Gemüse, vegetable, veggie
herbs: Kräuter, herb
herbes de Provence: Kräuter der Provence
bay leaf: Lorbeerblatt, bay leave, bay leaf
saffron: Safranfäden, Safran, saffron
dill: Dill, dry dill
nutmeg: Muskat, Muskatnuss, nutmeg
turmeric: Kurkuma, Kurkumapulver, turmeric, ground turmeric
ground coriander: Korianderpulver, ground coriander
coriander seeds: Koriandersamen, coriander seed
cayenne pepper: Cayennepfeffer, cayenne, cayenne pepper
garlic powder: Knoblauchpulver, garlic powder
spice mix: Gewürzmischung, evtl. Gewürzmischung
thai curry powder: Thai-Currypulver
curry paste: Currypaste, curry paste
mango: Mango
dried cranberries: getrocknete Cranberry, dried cranberry
orange juice: Orangensaft, orange juice
cashew nuts: geröstete gesalzene Cashew-Nüsse, Cashewnuss, cashew, cashew nut
pine nuts: Pinienkerne, pine nut
almond butter: Mandelmus, almond butter
peanut butter: Erdnussbutter, peanut butter
tahini: Tahin, tahini
jam: Marmelade, jam
icing sugar: Puderzucker, icing sugar, powdered sugar
dough: Teig, dough
frying butter: Bratbutter, Bratbutter zum Braten
oil: Öl, oil, cooking oil, spray nonstick oil
rapeseed oil: Rapsöl, rapeseed oil, canola oil
balsamic vinegar: Balsamico, balsamic vinegar
red wine vinegar: Rotweinessig, red wine vinegar, + 2 teaspoons red wine vinegar
white wine vinegar: Weissweinessig, white wine vinegar
rice vinegar: rice vinegar, rice wine vinegar, Reisessig
red wine: Rotwein, red wine
white wine: Weisswein, white wine
fish sauce: Fischsauce, fish sauce
ketchup: Tomatenketchup, Ketchup
salad dressing: Salatsauce, salad dressing
buttermilk: Buttermilch, buttermilk
plant-based cream: Pflanzensahne
half cream for sauces: Saucen-Halbrahm
creamed spinach: Rahmspinat, creamed spinach
herb quark: Kräuterquark
feta: Feta, feta cheese, Feta-Käse, crumbled feta, leichter Fetakäse
mozzarella: Mozzarella, mozzarella cheese, low fat mozzarella
mini mozzarella: Mini-Mozzarella
parmesan: Parmesan, parmesan cheese, frisch geriebener Parmesan, Parmesan frisch geriebener
gruyère: Gruyère
cheddar: cheddar cheese, cheddar
halloumi: halloumi cheese, halloumi
hard cheese: italienischer Hartkäse, Hartkäse
processed cheese: Schmelzkäse
goat's cheese: Ziegenkäse, goat's cheese, goat cheese
goat cream cheese: Ziegenfrischkäse
basmati rice: Basmatireis, basmati rice
brown rice: Naturreis, brown rice
risotto rice: Risottoreis, Carnaroli-Reis, risotto rice, arborio rice
corn on the cob: Maiskolben, corn on the cob, ears corn on the cob
peas or beans: Erbsen/Bohnen
dill or chives: Dill oder 1 Bund Schnittlauch
white wine vinegar or lemon juice: Weissweinessig oder Zitronensaft
olive oil or sunflower oil: Olivenöl oder Sonnenblumenöl
pearl barley: Rollgerste, pearl barley
lasagne sheets: Lasagne-Blätter, Lasagneblätter, lasagne sheet
puff pastry shells: Blätterteig-Pastetli
wholegrain toast: Vollkorntoastbrot
tortilla wraps: Wrap, tortilla
wholegrain tortilla wraps: wholegrain tortilla
pita bread: Pitabrot, pita bread, pitta bread
paprika crisps: Paprika-Chips
bacon: Speck, Bratspeck, Bratspeck in Tranchen, Frühstücksspeck, bacon
dried beef: Bündnerfleisch
meat: Fleisch, meat
prawns: Scampi, prawn, shrimp
`

const IRREGULAR: Record<string, string> = { eier: 'ei', äpfel: 'apfel', nüsse: 'nuss', leaves: 'leave' }

/** Lower case, singular, one spelling. */
function normalise(name: string): string {
  const key = name
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[éèê]/g, 'e')
    .replace(/î/g, 'i')
    .replace(/,/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (key in IRREGULAR) return IRREGULAR[key]
  if (key.length > 4 && /[elr]n$/.test(key)) return key.slice(0, -1)
  if (key.length > 4 && /oes$/.test(key)) return key.slice(0, -2)
  if (key.length > 3 && /[^s]s$/.test(key)) return key.slice(0, -1)
  return key
}

const CANONICAL = new Map<string, string>()
const ENGLISH = new Map<string, string>()
for (const group of GROUPS.trim().split('\n')) {
  const [english, words] = group.split(': ')
  const names = words.split(',').map(normalise)
  for (const name of names) CANONICAL.set(name, names[0])
  ENGLISH.set(names[0], english)
}

/** Same key = same ingredient: "Gurke", "Gurken" and "cucumber" end up on one line. */
export function ingredientKey(name: string): string {
  const key = normalise(name)
  return CANONICAL.get(key) ?? key
}

/** "Gurken" → "cucumber". Names we don't know stay as written. */
export const englishName = (name: string): string => ENGLISH.get(ingredientKey(name)) ?? name
