import type { Lang, RoyalTitle } from '../types';

/**
 * The royal welcome has its own small dictionary: it is a self-contained
 * first-run experience, and English stays the source of truth for its keys.
 */
export interface RoyalStrings {
  gate: string;
  titleQuestion: string;
  titleHint: string;
  princess: string;
  prince: string;
  nameQuestion: string;
  nameHint: string;
  namePlaceholder: string;
  continue: string;
  enter: string;
  welcome: string;
  greeting: string;
  youAre: string;
  change: string;
  editTitle: string;
  editHint: string;
  save: string;
  cancel: string;
  storybook: string;
  chapterHello: string;
  readyHello: string;
  anonymous: string;
}

const en = {
  gate: 'The royal welcome',
  titleQuestion: 'Every magical story begins with a special character. Are you a Prince or a Princess?',
  titleHint: 'Choose the crown that feels like you — you can change it any time.',
  princess: 'Princess',
  prince: 'Prince',
  nameQuestion: 'Wonderful! And what name shall I call you in our magical adventure?',
  nameHint: 'MAGI remembers it for your whole visit. It never appears in a shared card link.',
  namePlaceholder: 'Your name',
  continue: 'Continue',
  enter: 'Enter the kingdom',
  welcome:
    "Welcome, {name}! I'm MAGI, your little guide to a world of magic! Together, we're going to create something special!",
  greeting: 'Welcome, {name}!',
  youAre: 'Your royal name',
  change: 'Change',
  editTitle: 'Your royal identity',
  editHint: 'MAGI will greet you by this name for the rest of your visit.',
  save: 'Save my name',
  cancel: 'Keep it as it was',
  storybook: "{name}'s storybook",
  chapterHello: '{name}, every card starts with a reason. What are we celebrating?',
  readyHello: '{name}, everything is ready. Shall I send it out into the world?',
  anonymous: "Welcome, traveller. I'm MAGI.",
};

const es: typeof en = {
  gate: 'La bienvenida real',
  titleQuestion: 'Toda historia mágica empieza con un personaje especial. ¿Eres un Príncipe o una Princesa?',
  titleHint: 'Elige la corona que se sienta como tú; puedes cambiarla cuando quieras.',
  princess: 'Princesa',
  prince: 'Príncipe',
  nameQuestion: '¡Maravilloso! ¿Y cómo te llamo en nuestra aventura mágica?',
  nameHint: 'MAGI lo recordará durante tu visita. Nunca aparece en un enlace de tarjeta compartido.',
  namePlaceholder: 'Tu nombre',
  continue: 'Continuar',
  enter: 'Entrar al reino',
  welcome:
    '¡Hola, {name}! Soy MAGI, tu pequeña guía hacia un mundo de magia. ¡Juntos vamos a crear algo especial!',
  greeting: '¡Hola, {name}!',
  youAre: 'Tu nombre real',
  change: 'Cambiar',
  editTitle: 'Tu identidad real',
  editHint: 'MAGI te llamará así durante el resto de tu visita.',
  save: 'Guardar mi nombre',
  cancel: 'Dejarlo como estaba',
  storybook: 'El libro de {name}',
  chapterHello: '{name}, cada tarjeta empieza con un motivo. ¿Qué celebramos?',
  readyHello: '{name}, todo está listo. ¿Lo envío al mundo?',
  anonymous: 'Bienvenido, viajero. Soy MAGI.',
};

const fr: typeof en = {
  gate: 'La bienvenue royale',
  titleQuestion: 'Toute histoire magique commence par un personnage spécial. Êtes-vous un Prince ou une Princesse ?',
  titleHint: 'Choisissez la couronne qui vous ressemble — vous pourrez la changer.',
  princess: 'Princesse',
  prince: 'Prince',
  nameQuestion: 'Merveilleux ! Et comment dois-je vous appeler dans notre aventure magique ?',
  nameHint:
    'MAGI s’en souviendra pendant votre visite. Ce prénom n’apparaît jamais dans un lien de carte partagé.',
  namePlaceholder: 'Votre prénom',
  continue: 'Continuer',
  enter: 'Entrer dans le royaume',
  welcome:
    'Bienvenue, {name} ! Je suis MAGI, votre petit guide vers un monde de magie ! Ensemble, nous allons créer quelque chose de spécial !',
  greeting: 'Bienvenue, {name} !',
  youAre: 'Votre nom royal',
  change: 'Modifier',
  editTitle: 'Votre identité royale',
  editHint: 'MAGI vous appellera ainsi pendant le reste de votre visite.',
  save: 'Enregistrer mon prénom',
  cancel: 'Garder tel quel',
  storybook: 'Le livre de {name}',
  chapterHello: '{name}, chaque carte commence par une raison. Que célébrons-nous ?',
  readyHello: '{name}, tout est prêt. Dois-je l’envoyer ?',
  anonymous: 'Bienvenue, voyageur. Je suis MAGI.',
};

const pt: typeof en = {
  gate: 'A boas-vindas real',
  titleQuestion: 'Toda história mágica começa com um personagem especial. Você é um Príncipe ou uma Princesa?',
  titleHint: 'Escolha a coroa que combina com você — pode mudar depois.',
  princess: 'Princesa',
  prince: 'Príncipe',
  nameQuestion: 'Maravilhoso! E como devo chamar você na nossa aventura mágica?',
  nameHint: 'O MAGI vai lembrar durante a visita. O nome nunca aparece em um link de cartão compartilhado.',
  namePlaceholder: 'Seu nome',
  continue: 'Continuar',
  enter: 'Entrar no reino',
  welcome: 'Boas-vindas, {name}! Eu sou o MAGI, seu pequeno guia para um mundo de magia! Juntos, vamos criar algo especial!',
  greeting: 'Boas-vindas, {name}!',
  youAre: 'Seu nome real',
  change: 'Alterar',
  editTitle: 'Sua identidade real',
  editHint: 'O MAGI vai chamar você assim pelo resto da visita.',
  save: 'Salvar meu nome',
  cancel: 'Manter como estava',
  storybook: 'O livro de {name}',
  chapterHello: '{name}, todo cartão começa com um motivo. O que vamos celebrar?',
  readyHello: '{name}, está tudo pronto. Devo enviar?',
  anonymous: 'Bem-vindo, viajante. Eu sou o MAGI.',
};

const hi: typeof en = {
  gate: 'शाही स्वागत',
  titleQuestion: 'हर जादुई कहानी एक ख़ास पात्र से शुरू होती है। आप राजकुमार हैं या राजकुमारी?',
  titleHint: 'जो ताज आपको सही लगे उसे चुनें — आप इसे बाद में बदल सकते हैं।',
  princess: 'राजकुमारी',
  prince: 'राजकुमार',
  nameQuestion: 'बहुत बढ़िया! और हमारे जादुई सफ़र में मैं आपको क्या कहूँ?',
  nameHint: 'MAGI इसे आपकी पूरी यात्रा में याद रखेगा। यह नाम साझा कार्ड लिंक में कभी नहीं दिखता।',
  namePlaceholder: 'आपका नाम',
  continue: 'आगे बढ़ें',
  enter: 'राज्य में प्रवेश करें',
  welcome: 'स्वागत है, {name}! मैं MAGI हूँ, जादू की दुनिया में आपका छोटा मार्गदर्शक! मिलकर हम कुछ ख़ास बनाएँगे!',
  greeting: 'स्वागत है, {name}!',
  youAre: 'आपका शाही नाम',
  change: 'बदलें',
  editTitle: 'आपकी शाही पहचान',
  editHint: 'MAGI आपको बाकी यात्रा में इसी नाम से बुलाएगा।',
  save: 'मेरा नाम सहेजें',
  cancel: 'जैसा था वैसा रखें',
  storybook: '{name} की कहानी की किताब',
  chapterHello: '{name}, हर कार्ड एक कारण से शुरू होता है। हम क्या मना रहे हैं?',
  readyHello: '{name}, सब तैयार है। क्या मैं इसे भेज दूँ?',
  anonymous: 'स्वागत है, यात्री। मैं MAGI हूँ।',
};

export const ROYAL: Record<Lang, RoyalStrings> = { en, es, fr, pt, hi };

/** "Princess Sofia" / "राजकुमारी सोफ़िया" — title and name always travel together. */
export function royalName(title: RoyalTitle | '' , name: string, lang: Lang): string {
  const clean = name.trim();
  if (!title) return clean;
  return [ROYAL[lang][title], clean].filter(Boolean).join(' ');
}

export function fillName(template: string, name: string): string {
  return template.split('{name}').join(name);
}
