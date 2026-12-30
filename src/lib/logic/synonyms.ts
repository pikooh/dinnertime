/** One line per ingredient. All names on a line share one entry on the shopping list. */
const GROUPS = `
Zwiebel, onion, yellow onion, white onion, brown onion, Gemüsezwiebel, Küchenzwiebel
rote Zwiebel, red onion
Frühlingszwiebel, Lauchzwiebel, Bundzwiebel, spring onion, green onion, scallion
Schalotte, shallot
Knoblauch, garlic
Kartoffel, potato
Süsskartoffel, sweet potato
Tomate, tomato
Cherrytomate, Cocktailtomate, Kirschtomate, cherry tomato, grape tomato
Karotte, Möhre, Rüebli, carrot
Gurke, Salatgurke, cucumber
Essiggurke, Gewürzgurke, pickle
Lauch, Porree, Porreestange, Lauchstange, leek
Brokkoli, Broccoli
Blumenkohl, cauliflower
Spinat, spinach, baby spinach, Babyspinat, Blattspinat
Mais, corn, sweetcorn
Paprikaschote, bell pepper, bellpepper
rote Paprikaschote, red bell pepper
Kichererbse, chickpea
Linse, lentil
rote Linse, red lentil
Erbse, pea
Bohne, bean
Kidneybohne, kidney bean
Pilz, mushroom
Champignon, button mushroom
Avocado
Zucchini, Zucchetti, courgette
Aubergine, eggplant
Kürbis, pumpkin
Zitrone, lemon
Zitronensaft, lemon juice, Saft einer Zitrone
Limette, lime
Limettensaft, lime juice
Apfel, apple
Banane, banana
Ingwer, ginger
Petersilie, parsley, flat-leaf parsley, glatte Petersilie
Koriander, cilantro, Koriandergrün, coriander leave
Schnittlauch, chives
Basilikum, basil, basil leave
Thymian, thyme
Rosmarin, rosemary
Minze, mint
Ei, egg
Milch, milk
Butter, unsalted butter
Rahm, Sahne, Vollrahm, Schlagsahne, süsse Sahne, cream, heavy cream, whipping cream, heavy/whipping cream, double cream
Sauerrahm, saure Sahne, sour cream
Creme fraiche
Frischkäse, cream cheese
Hüttenkäse, cottage cheese
Käse, cheese
Reibkäse, geriebener Käse, grated cheese
Joghurt, Jogurt, Naturjoghurt, yogurt, yoghurt, plain yogurt
griechisches Joghurt, griechischer Joghurt, greek yogurt
Mehl, Weizenmehl, Weissmehl, flour, all-purpose flour, all purpose flour, plain flour
Speisestärke, Stärke, Maisstärke, Maizena, cornstarch, corn starch, cornflour
Backpulver, baking powder
Zucker, sugar, white sugar, granulated sugar
brauner Zucker, brown sugar
Honig, honey
Ahornsirup, maple syrup
Salz, salt, kosher salt, sea salt, Meersalz, table salt
Pfeffer, pepper, black pepper, ground black pepper, schwarzer Pfeffer, Pfeffer aus der Mühle
Paprikapulver, paprika, paprika powder
Kreuzkümmel, Kreuzkümmelpulver, cumin, ground cumin
Chilipulver, chili powder, chilli powder
Currypulver, curry powder
Zimt, cinnamon, ground cinnamon
Oregano, dried oregano
Olivenöl, olive oil, extra virgin olive oil, extra-virgin olive oil
Sonnenblumenöl, sunflower oil
Pflanzenöl, vegetable oil
Sesamöl, sesame oil
Sojasauce, Sojasosse, soy sauce
Senf, mustard
Mayonnaise, Mayonaise, mayo
Tomatenmark, Tomatenpüree, tomato paste
Tomatensauce, tomato sauce
Kokosmilch, coconut milk
Gemüsebouillon, Gemüsebrühe, Gemüsebrühepulver, vegetable stock, vegetable broth
Hühnerbouillon, Hühnerbrühe, Geflügelbrühe, chicken stock, chicken broth
Fleischbouillon, Fleischbrühe, Rindsbouillon, beef stock, beef broth
Reis, rice
Nudel, noodle
Haferflocken, oat, rolled oat
Walnuss, Walnüsse, Baumnuss, Baumnüsse, walnut
Schinken, ham
Poulet, Hähnchen, chicken
Pouletbrust, Hähnchenbrust, Hähnchenbrustfilet, chicken breast
Hackfleisch, ground beef, minced beef
Wasser, water, hot water, warm water, cold water, boiling water, lauwarmes Wasser
`

const IRREGULAR: Record<string, string> = { eier: 'ei', äpfel: 'apfel', nüsse: 'nuss', leaves: 'leave' }

/** Lower case, singular, one spelling. */
function normalise(name: string): string {
  const key = name
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[éèê]/g, 'e')
    .replace(/î/g, 'i')
    .replace(/\s+/g, ' ')
    .trim()
  if (key in IRREGULAR) return IRREGULAR[key]
  if (key.length > 4 && /[elr]n$/.test(key)) return key.slice(0, -1)
  if (key.length > 4 && /oes$/.test(key)) return key.slice(0, -2)
  if (key.length > 3 && /[^s]s$/.test(key)) return key.slice(0, -1)
  return key
}

const CANONICAL = new Map<string, string>()
for (const group of GROUPS.trim().split('\n')) {
  const names = group.split(',').map(normalise)
  for (const name of names) CANONICAL.set(name, names[0])
}

/** Same key = same ingredient: "Gurke", "Gurken" and "cucumber" end up on one line. */
export function ingredientKey(name: string): string {
  const key = normalise(name)
  return CANONICAL.get(key) ?? key
}
