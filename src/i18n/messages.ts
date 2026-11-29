import type { Lang, OccasionId } from '../types';

/**
 * Starting-point messages per occasion, in each supported language.
 * They are suggestions only — the card creator always writes their own.
 */
export const messageBank: Record<Lang, Record<OccasionId, string[]>> = {
  en: {
    birthday: [
      'Happy birthday, {recipient}! Another year of you is another year the world got lucky.',
      'Here’s to cake, laughter and a year that treats you as kindly as you treat everyone else.',
      'I couldn’t be there in person, so I sent a little magic instead. Happy birthday!',
    ],
    anniversary: [
      'Another year of choosing each other. That’s the whole magic trick, isn’t it?',
      'Happy anniversary to two people who make love look easy and real at the same time.',
      'Same two hearts, a thousand more ordinary Tuesdays. Happy anniversary.',
    ],
    wedding: [
      'Congratulations to the two of you. May the life you build be full of small, excellent days.',
      'Wishing you a marriage as steady as it is joyful. What a beautiful beginning.',
      'Today you promised each other everything. I’m so glad I got to see it.',
    ],
    christmas: [
      'Merry Christmas, {recipient}. Sending warmth, a little sparkle and a very long hug.',
      'The best part of the season is you. Merry Christmas.',
      'Wishing you a quiet, glowing Christmas full of the people who feel like home.',
    ],
    valentines: [
      'Happy Valentine’s Day. You’re my favourite person to do absolutely nothing with.',
      'Every day with you is a small celebration. Today just has better chocolate.',
      'I’d choose you again. And again. Happy Valentine’s Day.',
    ],
    congratulations: [
      'You did it! And honestly, no one has ever deserved it more.',
      'Congratulations, {recipient}. This is the beginning of something wonderful.',
      'I’m so proud of you I might burst. Congratulations!',
    ],
    thankyou: [
      'Thank you — properly, deeply. You made a difference and I won’t forget it.',
      'Some thank-yous are too big for a text message. This is one of them.',
      'Thank you for being the kind of person who shows up. It matters more than you know.',
    ],
    getwell: [
      'Rest, heal, and let people take care of you for once. Sending strength.',
      'Wishing you a gentle recovery and a return to all the good, ordinary things.',
      'Get well soon, {recipient}. The world is a bit duller while you’re resting.',
    ],
    newbaby: [
      'Welcome, little one. The world just got considerably softer.',
      'Congratulations on your new arrival — and on all the tiny socks.',
      'A whole new person to love. Wishing you slow mornings and full hearts.',
    ],
    justbecause: [
      'No occasion. No reason. Just thinking of you and wanted you to know.',
      'You crossed my mind today, and it felt wrong not to say something.',
      'This is a card with no agenda except making you smile. I hope it worked.',
    ],
  },
  es: {
    birthday: [
      '¡Feliz cumpleaños, {recipient}! Otro año de ti es otro año en que el mundo tuvo suerte.',
      'Por el pastel, las risas y un año que te trate tan bien como tú tratas a los demás.',
      'No pude estar ahí en persona, así que envié un poco de magia. ¡Feliz cumpleaños!',
    ],
    anniversary: [
      'Otro año eligiéndose. Ese es todo el truco de magia, ¿verdad?',
      'Feliz aniversario a dos personas que hacen que el amor parezca fácil y real a la vez.',
      'Los mismos dos corazones, mil martes más. Feliz aniversario.',
    ],
    wedding: [
      'Enhorabuena a los dos. Que la vida que construyan esté llena de días pequeños y excelentes.',
      'Les deseo un matrimonio tan firme como alegre. Qué comienzo tan bonito.',
      'Hoy se prometieron todo. Me alegra tanto haberlo visto.',
    ],
    christmas: [
      'Feliz Navidad, {recipient}. Te envío calor, un poco de brillo y un abrazo muy largo.',
      'Lo mejor de estas fechas eres tú. Feliz Navidad.',
      'Te deseo una Navidad tranquila y luminosa, llena de la gente que se siente como casa.',
    ],
    valentines: [
      'Feliz San Valentín. Eres mi persona favorita para no hacer absolutamente nada.',
      'Cada día contigo es una pequeña celebración. Hoy solo tiene mejor chocolate.',
      'Te elegiría otra vez. Y otra. Feliz San Valentín.',
    ],
    congratulations: [
      '¡Lo lograste! Y sinceramente, nadie lo merecía más.',
      'Enhorabuena, {recipient}. Esto es el comienzo de algo maravilloso.',
      'Estoy tan orgulloso de ti que voy a estallar. ¡Enhorabuena!',
    ],
    thankyou: [
      'Gracias, de verdad y en serio. Marcaste una diferencia y no lo voy a olvidar.',
      'Algunos agradecimientos no caben en un mensaje. Este es uno de ellos.',
      'Gracias por ser de las personas que aparecen. Importa más de lo que crees.',
    ],
    getwell: [
      'Descansa, recupérate y deja que te cuiden por una vez. Te envío fuerza.',
      'Te deseo una recuperación tranquila y volver a todas las cosas buenas y normales.',
      'Que te mejores pronto, {recipient}. El mundo es más gris mientras descansas.',
    ],
    newbaby: [
      'Bienvenido, pequeño. El mundo acaba de volverse mucho más tierno.',
      'Enhorabuena por la llegada — y por todos esos calcetines diminutos.',
      'Una persona nueva a la que querer. Te deseo mañanas lentas y corazones llenos.',
    ],
    justbecause: [
      'Sin ocasión. Sin motivo. Solo pensando en ti y quería que lo supieras.',
      'Hoy te cruzaste por mi cabeza y me pareció mal no decírtelo.',
      'Esta es una tarjeta sin otro plan que hacerte sonreír. Espero que haya funcionado.',
    ],
  },
  fr: {
    birthday: [
      'Joyeux anniversaire, {recipient} ! Une année de plus pour toi, c’est une année de chance pour le monde.',
      'Au gâteau, aux rires et à une année qui te traite aussi bien que tu traites les autres.',
      'Je ne pouvais pas être là, alors j’ai envoyé un peu de magie. Joyeux anniversaire !',
    ],
    anniversary: [
      'Une année de plus à se choisir. C’est tout le truc magique, non ?',
      'Bon anniversaire à deux personnes qui rendent l’amour à la fois simple et vrai.',
      'Les mêmes deux cœurs, mille mardis de plus. Bon anniversaire.',
    ],
    wedding: [
      'Toutes mes félicitations à vous deux. Que vos jours soient petits et excellents.',
      'Je vous souhaite un mariage aussi solide que joyeux. Quel beau commencement.',
      'Aujourd’hui, vous vous êtes tout promis. Je suis heureux d’avoir pu le voir.',
    ],
    christmas: [
      'Joyeux Noël, {recipient}. Je t’envoie de la chaleur, des paillettes et un très long câlin.',
      'Le meilleur de cette période, c’est toi. Joyeux Noël.',
      'Je te souhaite un Noël calme et lumineux, avec les gens qui ressemblent à la maison.',
    ],
    valentines: [
      'Bonne Saint-Valentin. Tu es ma personne préférée pour ne rien faire du tout.',
      'Chaque jour avec toi est une petite fête. Aujourd’hui, le chocolat est juste meilleur.',
      'Je te choisirais encore. Et encore. Bonne Saint-Valentin.',
    ],
    congratulations: [
      'Tu l’as fait ! Et honnêtement, personne ne le méritait plus.',
      'Félicitations, {recipient}. C’est le début de quelque chose de beau.',
      'Je suis si fier que je vais exploser. Félicitations !',
    ],
    thankyou: [
      'Merci — vraiment, profondément. Tu as changé quelque chose et je ne l’oublierai pas.',
      'Certains mercis ne tiennent pas dans un message. Celui-ci en fait partie.',
      'Merci d’être de ceux qui répondent présent. Ça compte plus que tu ne le crois.',
    ],
    getwell: [
      'Repose-toi, guéris, et laisse-toi prendre soin de toi pour une fois. Je t’envoie de la force.',
      'Je te souhaite une guérison douce et le retour à toutes les bonnes choses ordinaires.',
      'Bon rétablissement, {recipient}. Le monde est un peu plus terne pendant que tu te reposes.',
    ],
    newbaby: [
      'Bienvenue, petit être. Le monde vient de devenir beaucoup plus doux.',
      'Félicitations pour cette arrivée — et pour toutes ces chaussettes minuscules.',
      'Une nouvelle personne à aimer. Je vous souhaite des matins lents et des cœurs pleins.',
    ],
    justbecause: [
      'Sans occasion. Sans raison. Je pensais à toi et je voulais que tu le saches.',
      'Tu m’as traversé l’esprit aujourd’hui, et il aurait été dommage de ne rien dire.',
      'Une carte sans autre projet que de te faire sourire. J’espère que ça marche.',
    ],
  },
  pt: {
    birthday: [
      'Feliz aniversário, {recipient}! Mais um ano de você é mais um ano de sorte para o mundo.',
      'Um brinde ao bolo, às risadas e a um ano que te trate tão bem quanto você trata os outros.',
      'Não pude estar aí pessoalmente, então enviei um pouco de magia. Feliz aniversário!',
    ],
    anniversary: [
      'Mais um ano escolhendo um ao outro. É esse o truque de magia, não é?',
      'Feliz aniversário de casal para duas pessoas que fazem o amor parecer fácil e real ao mesmo tempo.',
      'Os mesmos dois corações, mil terças-feiras mais. Feliz aniversário.',
    ],
    wedding: [
      'Parabéns aos dois. Que a vida que construírem seja cheia de dias pequenos e excelentes.',
      'Desejo a vocês um casamento tão firme quanto alegre. Que começo lindo.',
      'Hoje vocês prometeram tudo um ao outro. Fico feliz por ter visto.',
    ],
    christmas: [
      'Feliz Natal, {recipient}. Envio calor, um pouco de brilho e um abraço bem longo.',
      'A melhor parte desta época é você. Feliz Natal.',
      'Desejo um Natal tranquilo e luminoso, cheio das pessoas que parecem casa.',
    ],
    valentines: [
      'Feliz Dia dos Namorados. Você é minha pessoa favorita para não fazer absolutamente nada.',
      'Cada dia com você é uma pequena celebração. Hoje só tem chocolate melhor.',
      'Eu escolheria você de novo. E de novo. Feliz Dia dos Namorados.',
    ],
    congratulations: [
      'Você conseguiu! E sinceramente, ninguém merecia mais.',
      'Parabéns, {recipient}. Este é o começo de algo maravilhoso.',
      'Estou tão orgulhoso que vou explodir. Parabéns!',
    ],
    thankyou: [
      'Obrigado — de verdade, do fundo. Você fez diferença e eu não vou esquecer.',
      'Alguns agradecimentos não cabem em uma mensagem. Este é um deles.',
      'Obrigado por ser do tipo que aparece. Importa mais do que você imagina.',
    ],
    getwell: [
      'Descanse, se recupere e deixe cuidarem de você uma vez. Envio força.',
      'Desejo uma recuperação gentil e o retorno a todas as coisas boas e comuns.',
      'Melhoras logo, {recipient}. O mundo fica mais sem graça enquanto você descansa.',
    ],
    newbaby: [
      'Bem-vindo, pequenino. O mundo acabou de ficar muito mais macio.',
      'Parabéns pela chegada — e por todas as meias minúsculas.',
      'Uma pessoa nova para amar. Desejo manhãs devagar e corações cheios.',
    ],
    justbecause: [
      'Sem ocasião. Sem motivo. Só pensando em você e queria que soubesse.',
      'Você passou pela minha cabeça hoje e achei errado não dizer nada.',
      'Um cartão sem outra intenção além de te fazer sorrir. Espero que tenha funcionado.',
    ],
  },
  hi: {
    birthday: [
      'जन्मदिन मुबारक हो, {recipient}! तुम्हारा एक और साल दुनिया के लिए एक और सौभाग्य है।',
      'केक, हँसी और ऐसे साल के नाम जो तुम्हें उतना ही अच्छा रखे जितना तुम सबको रखते हो।',
      'मैं वहाँ नहीं हो सका, इसलिए थोड़ा जादू भेज दिया। जन्मदिन मुबारक!',
    ],
    anniversary: [
      'एक और साल एक-दूसरे को चुनने का। यही तो असली जादू है, है ना?',
      'उन दो लोगों को सालगिरह मुबारक जो प्यार को आसान और सच्चा एक साथ बनाते हैं।',
      'वही दो दिल, हज़ार और साधारण मंगलवार। सालगिरह मुबारक।',
    ],
    wedding: [
      'तुम दोनों को बधाई। तुम्हारी ज़िंदगी छोटे-छोटे शानदार दिनों से भरी रहे।',
      'तुम्हारी शादी उतनी ही मज़बूत हो जितनी खुशियों से भरी। कितनी सुंदर शुरुआत।',
      'आज तुमने एक-दूसरे से सब वादे किए। मुझे यह देखकर बहुत अच्छा लगा।',
    ],
    christmas: [
      'क्रिसमस मुबारक, {recipient}। गर्माहट, थोड़ी चमक और एक लंबा-सा गले लगना भेज रहा हूँ।',
      'इस मौसम की सबसे अच्छी बात तुम हो। क्रिसमस मुबारक।',
      'तुम्हारा क्रिसमस शांत और रोशनी भरा हो, उन लोगों के साथ जो घर जैसे लगते हैं।',
    ],
    valentines: [
      'वैलेंटाइन डे मुबारक। कुछ भी न करने के लिए तुम मेरे पसंदीदा इंसान हो।',
      'तुम्हारे साथ हर दिन एक छोटा जश्न है। आज बस चॉकलेट बेहतर है।',
      'मैं तुम्हें फिर चुनूँगा। और फिर। वैलेंटाइन डे मुबारक।',
    ],
    congratulations: [
      'तुमने कर दिखाया! और सच कहूँ तो इससे ज़्यादा हक़ किसी का नहीं था।',
      'बधाई हो, {recipient}। यह किसी ख़ूबसूरत चीज़ की शुरुआत है।',
      'मुझे तुम पर इतना गर्व है कि मैं फूला नहीं समा रहा। बधाई!',
    ],
    thankyou: [
      'धन्यवाद — सच में, दिल से। तुमने फ़र्क किया और मैं नहीं भूलूँगा।',
      'कुछ धन्यवाद मैसेज में नहीं समाते। यह उन्हीं में से एक है।',
      'धन्यवाद कि तुम ऐसे इंसान हो जो साथ खड़ा होता है। यह तुम्हारी सोच से बड़ा है।',
    ],
    getwell: [
      'आराम करो, ठीक हो जाओ, और एक बार दूसरों को अपना ख़याल रखने दो। शक्ति भेज रहा हूँ।',
      'तुम्हारी सेहत जल्दी लौटे और सारी अच्छी साधारण चीज़ें फिर मिलें।',
      'जल्दी ठीक हो जाओ, {recipient}। तुम्हारे आराम करते हुए दुनिया फीकी लगती है।',
    ],
    newbaby: [
      'स्वागत है, नन्हे। दुनिया अभी और भी मुलायम हो गई है।',
      'नई किलकारी की बधाई — और उन सारे छोटे-छोटे मोज़ों की भी।',
      'प्यार के लिए एक पूरा नया इंसान। धीमी सुबहें और भरे दिल मिलें।',
    ],
    justbecause: [
      'कोई मौक़ा नहीं। कोई वजह नहीं। बस तुम्हारी याद आई और बताना चाहा।',
      'आज तुम ख़याल में आए, और बिना कहे रहना ठीक नहीं लगा।',
      'यह कार्ड तुम्हें हँसाने के सिवा कुछ नहीं चाहता। उम्मीद है काम कर गया।',
    ],
  },
};

export function messageIdeas(lang: Lang, occasion: OccasionId, recipient: string): string[] {
  const bank = messageBank[lang]?.[occasion] ?? messageBank.en[occasion];
  return bank.map((line) => line.split('{recipient}').join(recipient || 'friend'));
}
