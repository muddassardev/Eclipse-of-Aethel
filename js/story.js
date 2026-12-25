/* ---------- story text ---------- */
const INTRO_SLIDES = [
  { title: 'The Eclipse', text: 'A hundred years ago the Demon King Vael\'Zaroth swallowed the sun above Aethel. In the endless twilight, his curse seeped into every living soul.\n\nYou are Ash — a wanderer who touched the Eclipse Stone and survived. But the curse split your soul in twain.' },
  { title: 'Two Bodies, One Soul', text: 'By day you are SOL — broad of arm, heavy of blade, strong enough to shatter stone and move the immovable.\n\nBy night you are LUNA — swift as dusk, weaving spirit magic, slipping where none can follow, walking upon water and hearing the dead.\n\nPress Q to turn the curse upon itself. Neither form alone can save Aethel.' },
  { title: 'The Ballad of Ash', text: 'The Elder speaks of three Relics — Courage, Wisdom, Mercy — that once bound the Demon King.\n\nGather what you can. Grow strong in your own way. The Castle of the Eclipse awaits beyond the Seal Gate.\n\nHow the ballad ends... that is yours to choose.' }
];

const ENDINGS = {
  blade: {
    title: 'ENDING I — THE PATH OF THE BLADE', color: '#e05555',
    text: 'Your blade finds the Demon King\'s heart, and the eclipse shatters like black glass. Sunlight — true sunlight — falls on Aethel for the first time in a hundred years.\n\nBut the curse does not die with its maker. It lives on in you, twin-souled, forever turning between Sol and Luna. The villages sing of the warrior who slew the dark and paid the price alone.\n\nOn quiet nights, two shadows follow you where one should fall. You have learned to walk with both.'
  },
  seal: {
    title: 'ENDING II — THE PATH OF THE SEAL', color: '#5fb8e8',
    text: 'Courage. Wisdom. Mercy. The three Relics rise from your hands and bind Vael\'Zaroth in chains of dawnlight, just as the old sages did before the world forgot.\n\nAs the seal closes, the eclipse unravels — and the curse unravels with it. For the first time since the Stone, you stand as one soul in one body, whole and unbroken.\n\nAethel rebuilds beneath a honest sun. The sages\' old road was walked again, by a hero patient enough to gather what was scattered.'
  },
  mercy: {
    title: 'ENDING III — THE PATH OF MERCY', color: '#8fe8a0',
    text: 'You do not strike. You open your soul — Sol and Luna together, in harmony — and take half of the Demon King\'s curse into yourself.\n\nVael\'Zaroth weeps. Beneath the horns and the shadow stands the first bearer of the curse, a hero of the old world who touched the Eclipse Stone just as you did, and was not strong enough to share the weight.\n\nThe eclipse fades to a gentle dusk. Two curse-bearers now walk Aethel, and neither walks alone. In Emberfall they tell this ending best: the dark was not destroyed. It was understood.'
  }
};

buildMap();
