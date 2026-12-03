import type { Scenario } from '../../types/scenario';

const customsOfficer = { name: 'Officer Diaz', role: 'Customs officer', avatar: '🛃' };

export const airportImmigration: Scenario = {
  id: 'airport-immigration',
  title: 'Airport Immigration & Customs',
  location: 'International arrivals',
  icon: '🛂',
  tier: 'B1+/B2',
  levelLabel: 'B2',
  register: 'formal',
  premise: {
    en: "You've just landed after a long flight. Explain your trip clearly, stay calm when your return ticket doesn't show up in the system, and get through customs with your gifts.",
    es: 'Acabas de aterrizar tras un vuelo largo. Explica tu viaje con claridad, mantén la calma cuando tu billete de vuelta no aparece en el sistema y pasa la aduana con tus regalos.',
  },
  focus: ['Explaining travel purpose', 'Answering follow-ups', 'Staying calm under pressure'],
  npc: { name: 'Officer Reed', role: 'Immigration officer', avatar: '👮🏾‍♀️' },
  reward: { coins: 70, bonusCoins: 55, xp: 120, bonusXp: 60 },

  objectives: [
    { id: 'clarifying', kind: 'questionType', type: 'clarifying', count: 1, label: 'Ask a clarifying question' },
    { id: 'questions', kind: 'questions', count: 3, label: 'Ask 3 questions' },
    { id: 'lexicon', kind: 'lexicon', count: 4, label: 'Use 4 target phrases' },
    { id: 'formal', kind: 'formal', count: 5, label: 'Stay formal (no slang) in every reply' },
  ],

  steps: [
    {
      id: 'purpose',
      npc: "Good afternoon. Passport, please… Thank you. What's the purpose of your visit?",
      npcAdvanced: "Afternoon. Passport, please… Thanks. And what brings you over — business or pleasure?",
      task: {
        en: 'Explain clearly why you are visiting (a conference, tourism, visiting family…). Use a full sentence — no one-word answers.',
        es: 'Explica claramente por qué vienes (un congreso, turismo, visitar a la familia…). Usa una oración completa, nada de respuestas de una palabra.',
      },
      targets: ['attend-a-conference', 'on-vacation'],
      checks: [
        {
          kind: 'phrases',
          any: ['business', 'conference', 'congress', 'tourism', 'tourist', 'holiday', 'vacation', 'visit', 'visiting', 'family', 'friends', 'friend', 'work', 'meeting', 'meetings', 'study', 'course', 'sightseeing', 'wedding', 'trip', 'training', 'workshop', 'summit', 'event'],
          required: true,
          label: 'Stated your purpose',
          tip: "Say why you're here: 'I'm here to attend a conference.'",
        },
        { kind: 'length', min: 6, weight: 2, label: 'Full sentence', tip: "Use a complete sentence, e.g. 'I'm here on vacation for two weeks.'" },
        {
          kind: 'pattern',
          regex: /\bi am here (to|for|on)\b|\bi am (attending|visiting)\b|\bi have come\b|\bthe purpose of my (visit|trip)\b|\bi am going to (attend|visit)\b|\bi will be (attending|visiting)\b|\bwe are here (to|for|on)\b/,
          label: 'Natural purpose phrase',
          tip: "Use 'I'm here to + verb' or 'I'm here on business / vacation'.",
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Officers like short, clear, complete answers: 'I'm here to + verb' or 'I'm here on + business / vacation'.",
          es: "A los oficiales les gustan respuestas cortas, claras y completas: 'I'm here to + verbo' o 'I'm here on + business / vacation'.",
        },
        {
          en: 'Frame: "I\'m here to attend a ___ conference." / "I\'m here on vacation to visit ___."',
          es: 'Estructura: "I\'m here to attend a ___ conference." (Vengo a asistir a un congreso de ___.)',
        },
      ],
      replies: {
        great: "Thank you, that's very clear.",
        good: 'Okay, thank you.',
        okay: 'Right. I see.',
      },
      retry: "I'm sorry — what exactly is the reason for your trip?",
      ladder: {
        b1: 'I come for conference.',
        b2: "I'm here to attend a public health conference.",
        c2: "I'm here on business — I'm attending a three-day public health conference downtown.",
        why: "Use 'I'm here to / on…' for the purpose of a trip — not 'I come for…'. Precise details (three-day, downtown) sound confident and reduce follow-up questions.",
      },
    },
    {
      id: 'stay',
      npc: 'And how long are you planning to stay? Where will you be staying?',
      npcAdvanced: "How long are you planning on sticking around, and where will you be based while you're here?",
      task: {
        en: "Give the length of your stay AND where you'll stay (hotel, Airbnb, a friend's place). Try the future continuous: 'I'll be staying…'.",
        es: "Indica cuánto tiempo te quedarás Y dónde (hotel, Airbnb, casa de un amigo). Prueba el futuro continuo: 'I'll be staying…'.",
      },
      targets: ['ill-be-staying', 'accommodation'],
      checks: [
        {
          kind: 'pattern',
          regex: /\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|a couple of|a few|several)\s+(days?|nights?|weeks?|months?)\b|\buntil\b|\bfortnight\b|\bweekend\b/,
          required: true,
          label: 'Said how long',
          tip: "Give a time: 'for two weeks', 'ten days'.",
        },
        {
          kind: 'phrases',
          any: ['hotel', 'airbnb', 'apartment', 'flat', 'friend', 'friends', 'relative', 'relatives', 'family', 'cousin', 'sister', 'brother', 'hostel', 'rental', 'staying with', 'booked', 'reservation', 'place', 'house', 'home', 'motel', 'resort', 'inn'],
          required: true,
          label: 'Said where you will stay',
          tip: "Say where: 'at a hotel near…', 'with a friend'.",
        },
        {
          kind: 'pattern',
          regex: /\bi will be staying\b|\bi am staying\b|\bi am going to stay\b|\bwe will be staying\b|\bwe are staying\b|\bi have booked\b|\bi booked\b|\bi will stay\b/,
          label: 'Talked about your plans naturally',
          tip: "Talk about plans with 'I'll be staying…' or 'I'm staying…'.",
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: 'Answer both questions in one or two sentences: time (for + period) + place (at / with…).',
          es: 'Responde las dos preguntas en una o dos frases: tiempo (for + periodo) + lugar (at / with…).',
        },
        {
          en: 'Frame: "I\'ll be staying for ___ at a ___ near ___."',
          es: 'Estructura: "I\'ll be staying for ___ at a ___ near ___." (Me quedaré ___ en ___ cerca de ___.)',
        },
      ],
      branches: [
        { any: ['airbnb', 'apartment', 'flat', 'rental'], reply: "A rental. And you have the address with you? …Good, that's fine." },
        { any: ['friend', 'friends', 'relative', 'relatives', 'family', 'cousin', 'sister', 'brother', 'staying with'], reply: "Staying with family or friends. Okay, that's noted." },
        { any: ['hotel', 'hostel', 'motel', 'resort', 'inn'], reply: "A hotel. Okay, that's noted." },
      ],
      replies: {
        great: "Thank you, that's all noted.",
        good: 'Okay, noted.',
        okay: 'Hm. Okay.',
      },
      retry: 'Sorry — how long will you be here, and where are you staying?',
      ladder: {
        b1: 'Two weeks. In hotel.',
        b2: "I'll be staying for two weeks at a hotel near the convention center.",
        c2: "Just under two weeks — I've booked a hotel near the convention center, and I have the confirmation here if you need it.",
        why: "'I'll be staying…' (future continuous) sounds natural for travel plans. Offering proof before you're asked shows confidence.",
      },
    },
    {
      id: 'return-ticket',
      npc: "Hmm. Your return flight isn't showing up in our system. Do you have a return ticket?",
      npcAdvanced: "Hmm, that's odd — your return leg isn't coming up on my end. Have you got proof of onward travel on you?",
      task: {
        en: 'Stay calm. Confirm you have it, offer to show proof, and ask a clarifying question about what exactly they need.',
        es: 'Mantén la calma. Confirma que lo tienes, ofrece mostrar una prueba y haz una pregunta aclaratoria sobre qué necesitan exactamente.',
      },
      targets: ['booking-confirmation', 'proof-of'],
      checks: [
        {
          kind: 'phrases',
          any: ['ticket', 'booking', 'confirmation', 'email', 'phone', 'printout', 'printed', 'reservation', 'flight', 'itinerary', 'boarding pass', 'app', 'screenshot', 'proof'],
          required: true,
          label: 'Offered proof',
          tip: 'Mention your proof: the booking confirmation on your phone.',
        },
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Add a question, e.g. 'Would you like to see it?'" },
        {
          kind: 'question',
          types: ['clarifying', 'indirect', 'polite-request', 'conditional'],
          label: 'Helpful, clarifying question',
          tip: "Ask what they need: 'Would a screenshot be enough?' or 'Would you like to see it?'",
        },
        {
          kind: 'phrases',
          any: ['of course', 'yes', 'sure', 'certainly', 'no problem', 'absolutely', 'i do', 'i have it', 'i have'],
          weight: 1,
          label: 'Calm, confident tone',
          tip: "Start calmly: 'Yes, of course — I have it right here.'",
        },
        {
          kind: 'avoid',
          any: ['ridiculous', 'impossible', 'this is crazy', 'not my problem', 'not my fault', 'stupid', 'what the', 'are you serious', 'are you kidding'],
          label: 'Stayed calm under pressure',
          tip: 'Stay neutral — frustration can make officers more suspicious.',
          penalty: 20,
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Three moves: a calm 'Yes, of course' → offer proof → ask what they need ('Would… be enough?').",
          es: "Tres pasos: un 'Yes, of course' tranquilo → ofrece la prueba → pregunta qué necesitan ('Would… be enough?').",
        },
        {
          en: 'Frame: "Yes, of course. I have the booking confirmation on my phone — would you like to see it, or do you need a printed copy?"',
          es: 'Estructura: "Yes, of course. I have the booking confirmation on my phone — would you like to see it…?" (¿Le gustaría verla?)',
        },
      ],
      replies: {
        great: 'Ah, there it is — thank you. A screenshot is fine. Must be a glitch on our end.',
        good: "Okay, let me see… yes, that's fine. Thank you.",
        okay: 'Show me… okay. Fine.',
      },
      retry: 'I need to know: do you have proof of your return flight?',
      ladder: {
        b1: 'I have ticket in my phone.',
        b2: 'Yes, of course. I have the booking confirmation on my phone — would you like to see it?',
        c2: "Of course — I've got the booking confirmation right here. Would a screenshot be enough, or do you need the e-ticket itself?",
        why: "Things are ON your phone (not 'in'). Offering choices ('Would X be enough, or do you need Y?') shows you're cooperative and in control.",
      },
    },
    {
      id: 'customs',
      speaker: customsOfficer,
      npc: 'Welcome. This is customs. Do you have anything to declare — any food, plants, or large amounts of cash?',
      npcAdvanced: "Welcome through. Quick one for customs: anything to declare — food items, plants, cash over ten grand?",
      task: {
        en: "Be honest: you're carrying two bags of coffee and some chocolates as gifts. Ask whether you need to declare them.",
        es: 'Sé honesto: llevas dos bolsas de café y unos chocolates como regalo. Pregunta si tienes que declararlos.',
      },
      targets: ['declare', 'sealed', 'for-personal-use'],
      checks: [
        {
          kind: 'phrases',
          any: ['coffee', 'chocolate', 'chocolates', 'gift', 'gifts', 'food', 'snacks', 'sweets', 'candy'],
          required: true,
          label: 'Mentioned the items',
          tip: "Say what you're carrying: coffee and chocolates.",
        },
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Ask: 'Do I need to declare them?'" },
        {
          kind: 'pattern',
          regex: /\b(do|should|must|would) i (need to |have to )?declare\b|\b(need|have) to (be )?declared?\b|\bis (that|this|it) (ok|okay|allowed|fine|a problem)\b|\bare (they|those|these) (ok|okay|allowed|fine)\b/,
          label: 'Asked about the rules',
          tip: "Ask: 'Do I need to declare them?'",
        },
        {
          kind: 'phrases',
          any: ['gift', 'gifts', 'present', 'presents', 'personal use', 'for my', 'for family', 'for friends'],
          weight: 1,
          label: 'Explained what they are for',
          tip: "Add the purpose: 'They're gifts for friends.'",
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Honesty + question: say what you have, why you have it, then ask 'Do I need to…?'",
          es: "Honestidad + pregunta: di qué llevas, para qué, y pregunta 'Do I need to…?'",
        },
        {
          en: 'Frame: "I have some ___ and ___ as gifts. Do I need to declare them?"',
          es: 'Estructura: "I have some ___ and ___ as gifts. Do I need to declare them?" (¿Tengo que declararlos?)',
        },
      ],
      replies: {
        great: 'Thank you for asking. Sealed coffee and chocolates for personal use are fine — no need to declare them.',
        good: "If they're sealed and for personal use, that's fine.",
        okay: "Coffee and chocolate… okay, that's fine.",
      },
      retry: 'Sorry, I need a clear answer: are you carrying any food items?',
      ladder: {
        b1: 'I have coffee. Is problem?',
        b2: 'I have some coffee and chocolates as gifts. Do I need to declare them?',
        c2: "Just a couple of bags of sealed coffee and some chocolates — they're gifts. Should I declare those, or are they fine as they are?",
        why: "Don't drop the subject: 'Is THAT a problem?', not 'Is problem?'. 'Should I declare those?' asks for guidance politely.",
      },
    },
    {
      id: 'downtown',
      speaker: customsOfficer,
      npc: 'Enjoy your stay. Is this your first time in the city?',
      npcAdvanced: "You're all set. First time in town, is it?",
      task: {
        en: 'Answer briefly, then ask a useful follow-up question: the best way to get downtown from the airport.',
        es: 'Responde brevemente y haz una pregunta útil: la mejor forma de llegar al centro desde el aeropuerto.',
      },
      targets: ['get-downtown'],
      checks: [
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Ask: 'What's the best way to get downtown?'" },
        {
          kind: 'phrases',
          any: ['downtown', 'city center', 'city centre', 'center', 'centre', 'hotel', 'subway', 'metro', 'train', 'taxi', 'cab', 'bus', 'uber', 'get to', 'get into', 'transport', 'shuttle'],
          required: true,
          label: 'Asked about getting downtown',
          tip: "Ask about transport: 'What's the best way to get downtown?'",
        },
        {
          kind: 'question',
          types: ['wh', 'indirect', 'follow-up', 'polite-request'],
          label: 'Well-formed question',
          tip: "Try 'What's the best way to…?' or 'How do I get to…?'",
        },
        {
          kind: 'phrases',
          any: ['yes', 'no', 'first time', 'it is', 'i have been', 'been here', 'second time', 'before'],
          weight: 1,
          label: 'Answered first',
          tip: "Answer the officer's question before asking yours.",
        },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Short answer ('Yes, it is!'), then 'What's the best way to…?' Remember: 'get downtown' — no 'to'.",
          es: "Respuesta corta ('Yes, it is!') y luego 'What's the best way to…?' Ojo: 'get downtown', sin 'to'.",
        },
        {
          en: 'Frame: "Yes, it is! What\'s the best way to get downtown from here?"',
          es: 'Estructura: "Yes, it is! What\'s the best way to get downtown from here?" (¿Cuál es la mejor forma de llegar al centro?)',
        },
      ],
      replies: {
        great: 'Good question! The airport train is fastest — about twenty-five minutes downtown. Welcome, and enjoy your stay!',
        good: "Take the airport train; it's quick. Enjoy your stay!",
        okay: "Train's over there. Next, please.",
      },
      retry: 'Sorry? Is there anything else you need to know?',
      ladder: {
        b1: 'Yes. How I go to downtown?',
        b2: "Yes, it is! What's the best way to get downtown from here?",
        c2: 'It is, yes! Out of curiosity, would you recommend the train or a cab to get downtown at this time of day?',
        why: "Questions need 'do': 'How DO I get…?'. No 'to' before downtown: 'get downtown'. 'Out of curiosity' softens a question naturally.",
      },
    },
  ],

  lexicon: [
    { id: 'purpose-of-visit', term: 'the purpose of my visit', meaning: 'the reason for your trip', meaningEs: 'el motivo de mi visita', example: 'The purpose of my visit is business.', forms: ['purpose of my visit', 'purpose of my trip', 'purpose of the visit'] },
    { id: 'attend-a-conference', term: 'attend (a conference)', meaning: 'go to and take part in an event', meaningEs: "asistir a (¡no 'assist'!)", example: "I'm here to attend a medical conference.", forms: ['attend', 'attending'] },
    { id: 'on-vacation', term: 'on vacation / on business', meaning: 'travelling for holidays / for work', meaningEs: 'de vacaciones / por trabajo', example: "I'm here on business.", forms: ['on vacation', 'on holiday', 'on business'] },
    { id: 'ill-be-staying', term: "I'll be staying…", meaning: 'future continuous for travel plans', meaningEs: 'me voy a quedar…', example: "I'll be staying with a friend.", forms: ['i will be staying', 'we will be staying'] },
    { id: 'accommodation', term: 'accommodation', meaning: 'the place where you stay', meaningEs: 'alojamiento', example: 'My accommodation is near the airport.', forms: ['accommodation', 'accommodations', 'lodging'] },
    { id: 'booking-confirmation', term: 'booking confirmation', meaning: 'proof that you reserved something', meaningEs: 'confirmación de reserva', example: 'I have the booking confirmation on my phone.', forms: ['booking confirmation', 'confirmation', 'booking reference', 'confirmation email'] },
    { id: 'proof-of', term: 'proof (of)', meaning: 'documents that show something is true', meaningEs: 'comprobante (de)', example: 'Do you need proof of my return flight?', forms: ['proof of', 'proof'] },
    { id: 'declare', term: 'declare', meaning: 'officially tell customs what you are carrying', meaningEs: 'declarar (en aduana)', example: 'Do I need to declare these chocolates?', forms: ['declare', 'declared', 'declaring'] },
    { id: 'for-personal-use', term: 'for personal use', meaning: 'not to sell; for you or as gifts', meaningEs: 'para uso personal', example: "It's only for personal use.", forms: ['personal use', 'for my own use'] },
    { id: 'sealed', term: 'sealed', meaning: 'closed, never opened', meaningEs: 'sellado, cerrado', example: 'The coffee is still sealed.', forms: ['sealed', 'unopened'] },
    { id: 'get-downtown', term: 'get downtown', meaning: "travel to the city center (no 'to')", meaningEs: 'llegar al centro', example: "What's the quickest way to get downtown?", forms: ['get downtown', 'go downtown', 'get into the city', 'get to the city center', 'get to the city centre'] },
  ],

  patterns: [
    { id: 'would-you-like-to-see', pattern: 'Would you like to see …?', type: 'polite-request', use: 'Offer to show something (documents, proof).', useEs: 'Ofrece mostrar algo (documentos, pruebas).', example: 'Would you like to see my booking confirmation?', forms: ['would you like to see', 'do you want to see', 'shall i show you'] },
    { id: 'would-be-enough', pattern: 'Would … be enough, or do you need …?', type: 'clarifying', use: 'Check exactly what someone needs.', useEs: 'Comprueba exactamente qué necesita alguien.', example: 'Would a screenshot be enough, or do you need a printout?', forms: ['be enough', 'is that enough', 'do you need', 'what exactly do you need'] },
    { id: 'do-i-need-to', pattern: 'Do I need to …?', type: 'yesno', use: 'Ask about rules and requirements.', useEs: 'Pregunta por normas y requisitos.', example: 'Do I need to declare these?', forms: ['do i need to', 'should i', 'do i have to', 'am i supposed to'] },
    { id: 'whats-the-best-way', pattern: "What's the best way to …?", type: 'wh', use: 'Ask for practical advice.', useEs: 'Pide un consejo práctico.', example: "What's the best way to get downtown?", forms: ['what is the best way', 'what is the quickest way', 'what is the easiest way', 'how do i get'] },
    { id: 'would-it-help-if', pattern: 'Would it help if I …?', type: 'conditional', use: 'Offer a solution politely.', useEs: 'Ofrece una solución con educación.', example: 'Would it help if I showed you the email?', forms: ['would it help if', 'would it help'] },
  ],
};
