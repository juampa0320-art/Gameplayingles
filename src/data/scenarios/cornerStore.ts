import type { Scenario } from '../../types/scenario';

export const cornerStore: Scenario = {
  id: 'corner-store',
  title: 'The Corner Store',
  location: 'Green Corner Market',
  icon: '🛒',
  tier: 'B1',
  levelLabel: 'B1',
  register: 'casual',
  premise: {
    en: 'Your fridge is empty. Find what you need, deal with a sold-out item, order at the deli counter and sort out a pricing mistake at the register.',
    es: 'Tu nevera está vacía. Encuentra lo que necesitas, resuelve un producto agotado, pide en el mostrador y aclara un error de precio en la caja.',
  },
  focus: ['Indirect questions', 'Quantities', 'Polite problem-solving'],
  npc: { name: 'Sam', role: 'Store assistant', avatar: '🧑🏽' },
  reward: { coins: 50, bonusCoins: 40, xp: 80, bonusXp: 40 },

  objectives: [
    { id: 'indirect', kind: 'questionType', type: 'indirect', count: 1, label: 'Ask an indirect question' },
    { id: 'questions', kind: 'questions', count: 4, label: 'Ask 4 questions' },
    { id: 'lexicon', kind: 'lexicon', count: 4, label: 'Use 4 target phrases' },
    { id: 'polite', kind: 'polite', count: 4, label: 'Sound polite in 4 replies' },
  ],

  steps: [
    {
      id: 'find-oat-milk',
      npc: 'Hi there! Welcome to Green Corner Market. Can I help you find anything today?',
      npcAdvanced: "Hiya! Welcome in — anything I can help you track down today, or are you just browsing?",
      task: {
        en: 'Ask where you can find oat milk. Make it an indirect question — it sounds more polite.',
        es: 'Pregunta dónde puedes encontrar leche de avena. Hazlo como pregunta indirecta: suena más educado.',
      },
      targets: ['aisle'],
      checks: [
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: 'Make it a question — end with a question mark.' },
        { kind: 'phrases', any: ['oat milk', 'milk', 'oat'], required: true, weight: 1, label: 'Asked about the oat milk', tip: "Say what you're looking for: oat milk." },
        { kind: 'question', types: ['indirect'], weight: 3, label: 'Indirect question', tip: "Try an indirect question: 'Could you tell me where … is?'" },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Start softly with 'Excuse me, could you tell me…' — then put the verb at the END: '…where the oat milk is?'",
          es: "Empieza con 'Excuse me, could you tell me…' y pon el verbo al FINAL: '…where the oat milk is?'",
        },
        {
          en: 'Frame: "Excuse me, could you tell me where I can find the ___?"',
          es: 'Estructura: "Excuse me, could you tell me where I can find the ___?" (Disculpe, ¿podría decirme dónde puedo encontrar…?)',
        },
      ],
      replies: {
        great: "Of course! It's in aisle four, right next to the cereal. Follow me!",
        good: "Sure, it's in aisle four. This way.",
        okay: 'Oat milk? Aisle four.',
      },
      retry: "Sorry, I didn't quite catch that. What are you looking for?",
      ladder: {
        b1: 'Where is the oat milk?',
        b2: 'Excuse me, could you tell me where I can find the oat milk?',
        c2: 'Sorry to bother you — any idea which aisle the oat milk is in?',
        why: "In indirect questions the word order goes back to normal: 'where the oat milk IS', not 'where IS the oat milk'. 'Any idea…?' is a relaxed, native-sounding opener.",
      },
    },
    {
      id: 'out-of-stock',
      npc: 'Here we are… oh no. Looks like the oat milk is out of stock. Sorry about that!',
      npcAdvanced: "Right, this is where it normally lives… ah, typical — looks like we've been cleaned out of oat milk. Sorry about that!",
      task: {
        en: 'Ask when they will have more — or whether there is something similar you could buy instead.',
        es: 'Pregunta cuándo tendrán más, o si hay algo parecido que puedas comprar en su lugar.',
      },
      targets: ['back-in-stock', 'delivery'],
      checks: [
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: 'Make it a question — end with a question mark.' },
        {
          kind: 'phrases',
          any: ['when', 'more', 'in stock', 'back', 'tomorrow', 'delivery', 'restock', 'instead', 'alternative', 'similar', 'other', 'another', 'else', 'arrive', 'next', 'again'],
          required: true,
          weight: 1,
          label: 'Dealt with the problem',
          tip: "Ask about time ('When…?') or an alternative ('instead').",
        },
        {
          kind: 'pattern',
          regex: /\bwhen (will|do|are|is|does|can|could|might|would|should)\b|\b(do|does) you have\b|\bis there\b|\bare there\b|\bany idea when\b|\bcould i\b|\bcan i\b/,
          label: 'Correct question word order',
          tip: "Remember the auxiliary: 'When WILL you have more?' — not 'When you have more?'",
        },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Ask about time with 'When…?' + an auxiliary (will/do). Or ask about another option with 'instead'.",
          es: "Pregunta por el tiempo con 'When…?' + un auxiliar (will/do). O pregunta por otra opción con 'instead'.",
        },
        {
          en: 'Frame: "When do you think you\'ll have it back in stock?" or "Do you have anything similar instead?"',
          es: 'Estructura: "When do you think you\'ll have it back in stock?" (¿Cuándo crees que volverá a haber?)',
        },
      ],
      branches: [
        {
          any: ['instead', 'alternative', 'similar', 'other', 'another', 'else'],
          reply: "We've got almond milk — and it's on special offer today: two cartons for five dollars.",
        },
        {
          any: ['when', 'back', 'restock', 'delivery', 'tomorrow', 'arrive', 'in stock', 'again'],
          reply: 'We get a delivery every Thursday morning, so it should be back tomorrow. The almond milk is on special offer today, though — two for five dollars!',
        },
      ],
      replies: {
        great: 'Good question! It should be back tomorrow — and the almond milk is on special offer today: two for five dollars.',
        good: 'Tomorrow, probably. The almond milk is on offer today: two for five dollars.',
        okay: 'Tomorrow. Almond milk is on offer: two for five.',
      },
      retry: 'Sorry, what would you like to know?',
      ladder: {
        b1: 'When you have more?',
        b2: 'When will you have more oat milk in stock?',
        c2: 'No worries — any idea when you\'re expecting the next delivery? Or is there something similar I could grab instead?',
        why: "Questions need an auxiliary: 'When WILL you have…?'. 'Grab' is a casual, natural verb for picking something up in a shop.",
      },
    },
    {
      id: 'deli-counter',
      npc: "I'll get you some almond milk. Anything from the deli counter while you're here?",
      npcAdvanced: "I'll grab you an almond milk while I'm at it. Anything from the deli counter before you head to the till?",
      task: {
        en: "Order two things with exact quantities: about 200 grams of sliced turkey and a loaf of bread. Use 'Could I get…' or 'I'd like…'.",
        es: "Pide dos cosas con cantidades exactas: unos 200 gramos de pavo en lonchas y una barra de pan. Usa 'Could I get…' o 'I'd like…'.",
      },
      targets: ['sliced', 'loaf'],
      checks: [
        {
          kind: 'pattern',
          regex:
            /\b(\d+|one|two|three|four|five|half|a couple of|a few|a dozen|half a dozen)\s*(g|grams?|kilos?|kg|pounds?|lbs?|ounces?|oz|slices?|pieces?|loaf|loaves|dozen|packs?|cartons?|bottles?|bags?)\b|\ba (loaf|kilo|pound|pack|slice|piece|bag|bottle|carton) of\b/,
          required: true,
          label: 'Used exact quantities',
          tip: "Give amounts: '200 grams of…', 'a loaf of…'.",
        },
        { kind: 'phrases', any: ['turkey', 'bread', 'cheese', 'ham', 'chicken', 'loaf'], required: true, weight: 1, label: 'Ordered from the deli', tip: 'Say what you want: turkey, bread…' },
        {
          kind: 'pattern',
          regex: /\b(could|can|may) i (please )?(get|have|grab|take)\b|\bi would like\b|\bi would love\b/,
          label: 'Polite ordering phrase',
          tip: "Order with 'Could I get…?' or 'I'd like…' instead of 'I want…'.",
        },
        {
          kind: 'pattern',
          regex: /(turkey|ham|cheese|chicken).*(bread|loaf)|(bread|loaf).*(turkey|ham|cheese|chicken)/,
          weight: 1,
          label: 'Ordered both items',
          tip: 'Remember both items: the turkey AND the bread.',
        },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Quantity words go before 'of': '200 grams OF turkey', 'a loaf OF bread'.",
          es: "Las cantidades van antes de 'of': '200 grams OF turkey', 'a loaf OF bread'.",
        },
        {
          en: 'Frame: "Could I get ___ grams of sliced turkey and a ___ of bread, please?"',
          es: 'Estructura: "Could I get ___ grams of sliced turkey and a ___ of bread, please?" (¿Me podría dar…?)',
        },
      ],
      replies: {
        great: 'Coming right up! Thinly sliced turkey and a fresh sourdough loaf.',
        good: 'No problem — turkey and bread, coming up.',
        okay: 'Okay. Turkey and bread.',
      },
      retry: 'Sorry — how much would you like, exactly?',
      ladder: {
        b1: 'I want 200 grams turkey and bread.',
        b2: 'Could I get 200 grams of sliced turkey and a loaf of bread, please?',
        c2: 'Can I grab about 200 grams of the sliced turkey — nice and thin, if possible — and a loaf of sourdough?',
        why: "Use 'of' after quantities (200 grams OF turkey). 'Could I get…?' is the everyday polite way to order; 'nice and thin' is a natural native touch.",
      },
    },
    {
      id: 'price-mistake',
      npc: "Okay, that's everything! Your total comes to $21.40.",
      npcAdvanced: "Right, that's you all rung up — comes to twenty-one forty, please.",
      task: {
        en: 'Wait — the almond milk was on offer (2 for $5), but you were charged full price. Politely point out the mistake and ask them to check.',
        es: 'Un momento: la leche de almendra estaba en oferta (2 por 5 $), pero te cobraron el precio completo. Señala el error con educación y pide que lo revisen.',
      },
      targets: ['charged', 'on-special-offer', 'double-check'],
      checks: [
        {
          kind: 'phrases',
          any: ['offer', 'special', 'deal', 'discount', 'sale', 'price', 'charged', 'charge', 'two for five', '2 for 5', 'label', 'sign', 'promotion', 'mistake', 'wrong', 'total'],
          required: true,
          label: 'Explained the problem',
          tip: "Mention the offer: 'I think the almond milk is on offer…'",
        },
        {
          kind: 'pattern',
          regex: /\b(could|can|would) you (please )?(check|double check|look|have a look|take a look|verify)\b|\bwould you mind (checking|double checking|having a look|looking)\b|\bcan you check\b/,
          label: 'Asked them to check',
          tip: "Ask politely: 'Could you double-check that for me?'",
        },
        {
          kind: 'pattern',
          regex: /\b(i think|i believe|i might be wrong|i may be wrong|sorry|excuse me|it seems|it looks like|i am not sure|i noticed|i could be wrong)\b/,
          label: 'Softened the complaint',
          tip: "Soften it: 'Sorry, I think…' sounds friendlier than 'This is wrong'.",
        },
        { kind: 'polite' },
        {
          kind: 'avoid',
          any: ['you are wrong', 'cheat', 'cheating', 'stupid', 'scam', 'liar', 'rip off'],
          label: 'Stayed calm and friendly',
          tip: "Avoid accusing words — assume it's an honest mistake.",
          penalty: 20,
        },
      ],
      hints: [
        {
          en: "Soften first ('Sorry, I think…'), then explain the offer, then ask them to check.",
          es: "Primero suaviza ('Sorry, I think…'), luego explica la oferta y después pide que lo revisen.",
        },
        {
          en: 'Frame: "Sorry, I think the almond milk is on offer — two for five. Could you double-check that for me?"',
          es: 'Estructura: "Sorry, I think the almond milk is on offer… Could you double-check that for me?" (¿Podría revisarlo?)',
        },
      ],
      replies: {
        great: "Oh, you're absolutely right — my mistake! Let me fix that.",
        good: "Let me check… yes, you're right. Sorry about that!",
        okay: 'Hmm, let me look… okay, yes. Fixed.',
      },
      retry: 'Sorry, is something wrong with the total?',
      ladder: {
        b1: 'The price is wrong.',
        b2: 'Sorry, I think I was charged full price for the almond milk. Could you check, please?',
        c2: "Sorry, I might be wrong, but isn't the almond milk two for five? Would you mind double-checking that for me?",
        why: "'I might be wrong, but…' makes a complaint sound friendly instead of accusing. 'Would you mind + -ing' is a very polite request.",
      },
    },
    {
      id: 'checkout',
      npc: 'Fixed it — your new total is $18.90. Would you like a bag?',
      npcAdvanced: "Sorted — new total's eighteen ninety. Do you need a bag, or are you all set?",
      task: {
        en: 'Answer the question, then ask one last thing: whether they take card (or contactless). End politely.',
        es: 'Responde y luego haz una última pregunta: si aceptan tarjeta (o pago sin contacto). Despídete con educación.',
      },
      targets: ['contactless'],
      checks: [
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Ask about paying: 'Do you take card?'" },
        {
          kind: 'phrases',
          any: ['card', 'contactless', 'cash', 'pay', 'apple pay', 'phone', 'credit', 'debit', 'tap'],
          required: true,
          label: 'Asked about payment',
          tip: "Ask about paying: 'Do you take card?'",
        },
        {
          kind: 'phrases',
          any: ['yes', 'no', 'please', 'thanks', 'thank you', 'bag', 'i am fine', 'not necessary', 'i have one', 'i brought', 'i have got'],
          weight: 1,
          label: 'Answered the question',
          tip: "Answer first: 'Yes, please' / 'No thanks, I've got one.'",
        },
        {
          kind: 'question',
          types: ['yesno', 'indirect', 'polite-request'],
          label: 'Yes/No question form',
          tip: "'Do you take card?' — start with 'Do you…'.",
        },
        {
          kind: 'phrases',
          any: ['thank', 'thanks', 'have a good', 'have a nice', 'have a great', 'see you', 'bye', 'cheers'],
          weight: 1,
          label: 'Friendly goodbye',
          tip: "Close politely: 'Thanks so much, have a good day!'",
        },
      ],
      hints: [
        {
          en: "Two parts: answer (yes/no + please/thanks), then a yes/no question starting with 'Do you…?'",
          es: "Dos partes: responde (sí/no + please/thanks) y luego una pregunta de sí/no que empiece con 'Do you…?'",
        },
        {
          en: 'Frame: "No thanks, I\'ve got a bag. Do you take ___? Thanks, have a good day!"',
          es: 'Estructura: "No thanks, I\'ve got a bag. Do you take ___? Thanks, have a good day!" (¿Aceptan…?)',
        },
      ],
      replies: {
        great: "We do — just tap whenever you're ready. Thanks for spotting that, and have a great day!",
        good: 'Yes, card is fine. Have a nice day!',
        okay: "Yes, card's fine. Bye!",
      },
      retry: 'Sorry? Do you need anything else?',
      ladder: {
        b1: 'Yes, a bag. Card is OK?',
        b2: 'Yes, please. Do you take card?',
        c2: "No thanks, I've brought my own. Do you take contactless? Thanks so much — have a good one!",
        why: "'Do you take card?' is how natives ask about payment. 'Have a good one!' is a friendly, casual goodbye.",
      },
    },
  ],

  lexicon: [
    { id: 'aisle', term: 'aisle', meaning: 'a passage between shelves in a store', meaningEs: 'pasillo (del supermercado)', example: 'The rice is in aisle six.', forms: ['aisle', 'aisles'] },
    { id: 'out-of-stock', term: 'out of stock', meaning: 'not available because it has all been sold', meaningEs: 'agotado', example: 'Sorry, the oat milk is out of stock.', forms: ['out of stock', 'sold out'] },
    { id: 'back-in-stock', term: 'back in stock', meaning: 'available again', meaningEs: 'disponible de nuevo', example: "It'll be back in stock on Thursday.", forms: ['back in stock', 'in stock', 'restock', 'restocked'] },
    { id: 'delivery', term: 'delivery', meaning: 'when new products arrive at the store', meaningEs: 'entrega, reparto', example: 'We get a delivery every Thursday.', forms: ['delivery', 'deliveries', 'shipment'] },
    { id: 'on-special-offer', term: 'on (special) offer', meaning: 'sold at a lower price for a short time', meaningEs: 'en oferta', example: 'Almond milk is on offer: two for five.', forms: ['on offer', 'on special offer', 'special offer', 'on sale', 'two for five', '2 for 5'] },
    { id: 'loaf', term: 'a loaf of (bread)', meaning: 'one whole bread', meaningEs: 'una barra / hogaza de pan', example: 'Could I get a loaf of sourdough?', forms: ['a loaf of', 'loaf', 'loaves'] },
    { id: 'sliced', term: 'sliced', meaning: 'cut into thin pieces', meaningEs: 'en lonchas / rebanado', example: '200 grams of sliced turkey, please.', forms: ['sliced', 'slices', 'thinly sliced'] },
    { id: 'charged', term: 'to be charged', meaning: 'to be asked to pay an amount', meaningEs: 'que te cobren', example: 'I think I was charged twice.', forms: ['charged', 'charge me', 'charged me'] },
    { id: 'double-check', term: 'double-check', meaning: 'check again to be sure', meaningEs: 'volver a comprobar', example: 'Would you mind double-checking the price?', forms: ['double check', 'double checking', 'double checked', 'check again'] },
    { id: 'contactless', term: 'contactless', meaning: 'paying by tapping your card or phone', meaningEs: 'pago sin contacto', example: 'Do you take contactless?', forms: ['contactless', 'tap my card', 'tap to pay', 'apple pay', 'google pay'] },
  ],

  patterns: [
    { id: 'could-you-tell-me-where', pattern: 'Could you tell me where … is?', type: 'indirect', use: 'Ask for a location politely (the verb goes at the end).', useEs: 'Pregunta por un lugar con educación (el verbo va al final).', example: 'Could you tell me where the oat milk is?', forms: ['could you tell me where', 'can you tell me where', 'do you know where', 'any idea where', 'any idea which'] },
    { id: 'when-will-you', pattern: 'When will you have … again?', type: 'wh', use: 'Ask about future availability.', useEs: 'Pregunta cuándo volverá a haber algo.', example: 'When will you have oat milk again?', forms: ['when will you', 'when do you think', 'when are you expecting', 'when is the next'] },
    { id: 'could-i-get', pattern: 'Could I get …, please?', type: 'polite-request', use: 'Order food or items politely.', useEs: 'Pide comida o productos con educación.', example: 'Could I get two coffees, please?', forms: ['could i get', 'can i get', 'could i have', 'can i have', 'can i grab', 'could i grab', 'may i have'] },
    { id: 'would-you-mind-ing', pattern: 'Would you mind + -ing …?', type: 'polite-request', use: 'Make a very polite request (e.g. to check something).', useEs: 'Haz una petición muy educada (p. ej., que revisen algo).', example: 'Would you mind double-checking the price?', forms: ['would you mind'] },
    { id: 'do-you-take', pattern: 'Do you take …?', type: 'yesno', use: 'Ask if a shop accepts a payment method.', useEs: 'Pregunta si aceptan un método de pago.', example: 'Do you take card?', forms: ['do you take', 'do you accept', 'can i pay by', 'can i pay with'] },
  ],
};
