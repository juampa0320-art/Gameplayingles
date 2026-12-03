import type { Scenario } from '../../types/scenario';

const HEDGES = [
  'arguably', 'to some extent', 'early days', 'so far', 'it seems', 'seems to', 'tend to', 'tends to',
  'potentially', 'somewhat', 'relatively', 'promising', 'it looks like', 'i would say', 'appears to',
  'cautiously', 'preliminary', 'initial', 'fairly', 'in a way',
];

const IDIOMS = [
  'early days', 'move the needle', 'moving the needle', 'iron out', 'ironing out', 'tip of the iceberg',
  'learning curve', 'game changer', 'long shot', 'outside the box', 'get the ball rolling',
  'hit the ground running', 'bottom line', 'in the pipeline', 'low hanging fruit', 'big picture',
  'from the ground up', 'up and running', 'step in the right direction', 'scratch the surface',
  'on track', 'pay off', 'paying off', 'make or break', 'drop you a line', 'pick this up',
];

const CONCESSIONS = [
  'fair point', 'that is true', 'that is a good point', 'good point', 'while', 'although', 'admittedly',
  'granted', 'you are right', 'i take your point', 'that said', 'having said that', 'to be fair',
  'point taken', 'i see where you', 'i agree', 'it is true', 'fair enough', 'valid point',
  'fair question', 'that is fair',
];

export const networkingCurveball: Scenario = {
  id: 'networking-curveball',
  title: 'The Summit Reception',
  location: 'Global Health Summit · evening reception',
  icon: '🥂',
  tier: 'C1',
  levelLabel: 'C1/C2',
  register: 'formal',
  premise: {
    en: 'At a summit reception you finally meet the person who could fund your next project. Make a sharp first impression, handle a tough question with grace, and leave with a real next step.',
    es: 'En la recepción de un congreso por fin conoces a la persona que podría financiar tu próximo proyecto. Causa una gran primera impresión, maneja una pregunta difícil con elegancia y vete con un siguiente paso concreto.',
  },
  focus: ['Nuance & hedging', 'Idioms', 'Register control', 'Sharp follow-ups'],
  npc: { name: 'Dr. Eleanor Hayes', role: 'Head of Partnerships, Lumen Foundation', avatar: '👩🏼‍💼' },
  reward: { coins: 130, bonusCoins: 100, xp: 240, bonusXp: 110 },

  objectives: [
    { id: 'follow-ups', kind: 'questionType', type: 'follow-up', count: 2, label: 'Ask 2 open follow-up questions' },
    { id: 'hedge', kind: 'marker', any: HEDGES, count: 1, label: 'Hedge a claim' },
    { id: 'concede', kind: 'marker', any: CONCESSIONS, count: 1, label: 'Concede, then push back' },
    { id: 'lexicon', kind: 'lexicon', count: 3, label: 'Use 3 idioms or target phrases' },
    { id: 'formal', kind: 'formal', count: 5, label: 'Keep a professional register' },
  ],

  steps: [
    {
      id: 'introduce',
      npc: "I don't think we've met — Eleanor Hayes. I head up partnerships at the Lumen Foundation.",
      npcAdvanced: "I don't believe we've been introduced — Eleanor Hayes. I head up partnerships over at the Lumen Foundation.",
      task: {
        en: "Introduce yourself concisely (name + what you do), then ask an engaging, open question about her work — not a yes/no question, and not 'What is your job?'",
        es: "Preséntate de forma concisa (nombre + a qué te dedicas) y haz una pregunta abierta e interesante sobre su trabajo: ni de sí/no, ni 'What is your job?'",
      },
      targets: ['ive-been-following'],
      checks: [
        {
          kind: 'phrases',
          any: ['i am', 'my name', 'i work', 'i run', 'i lead', 'i specialize', 'i specialise', 'i focus', 'i head', 'i manage'],
          required: true,
          weight: 1,
          label: 'Introduced yourself',
          tip: "Say who you are: 'I'm ___ — I work in…'",
        },
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Ask her something: 'What drew you to…?'" },
        {
          kind: 'question',
          types: ['follow-up', 'wh', 'indirect', 'hypothetical'],
          weight: 3,
          label: 'Open question',
          tip: "Ask an open question: 'What drew you to…?' or 'What kind of projects…?'",
        },
        {
          kind: 'avoid',
          any: ['what is your job', 'what do you do', 'what is your work', 'where do you work'],
          label: "Built on what she'd already said",
          tip: "She already told you her job — ask something deeper, like 'What drew you to partnerships?'",
          penalty: 15,
        },
        { kind: 'length', min: 12, label: 'Substantial introduction', tip: 'Add one detail about your work.' },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Name + role in one line, then an open question starting with 'What…' or 'How…' that builds on what she said.",
          es: "Nombre + rol en una frase, luego una pregunta abierta con 'What…' o 'How…' que se apoye en lo que ella dijo.",
        },
        {
          en: 'Frame: "Lovely to meet you — I\'m {name}, I work in ___. What drew you to ___?"',
          es: 'Estructura: "Lovely to meet you — I\'m {name}, I work in ___. What drew you to ___?" (¿Qué te llevó a…?)',
        },
      ],
      replies: {
        great: "Oh, that's a lovely question — it's a long story! I actually started out in policy.",
        good: 'Ah, good question. I started out in policy, actually.',
        okay: 'Well, I work in partnerships, as I said.',
      },
      retry: "Sorry — I didn't catch your name?",
      ladder: {
        b1: 'Hello, I am {name}. I am nutritionist. What is your job?',
        b2: "Nice to meet you — I'm {name}, a public health nutritionist. What kind of projects does the foundation focus on?",
        c2: "Lovely to meet you — I'm {name}; I work in public health nutrition. I've been following Lumen's work on school meals — what drew you to partnerships in the first place?",
        why: "Jobs need 'a/an': 'I'm A nutritionist'. Showing you know their work ('I've been following…') and asking 'What drew you to…?' builds rapport fast.",
      },
    },
    {
      id: 'pitch',
      npc: "But tell me about you — what's the most exciting thing you're working on right now?",
      npcAdvanced: "Enough about me, though — what's keeping you up at night, work-wise? The good kind of sleepless, I mean.",
      task: {
        en: "Describe a project with nuance: hedge your claims ('arguably', 'it's early days, but…', 'so far') and use at least one idiom naturally.",
        es: "Describe un proyecto con matices: suaviza tus afirmaciones ('arguably', 'it's early days, but…', 'so far') y usa al menos una expresión idiomática con naturalidad.",
      },
      targets: ['early-days', 'arguably', 'move-the-needle', 'iron-out'],
      checks: [
        { kind: 'phrases', any: [...HEDGES, 'might', 'may', 'could', 'quite'], label: 'Hedged your claims', tip: "Add a hedge: 'It's early days, but…' or 'arguably'." },
        { kind: 'phrases', any: IDIOMS, label: 'Used an idiom naturally', tip: "Try an idiom: 'it's early days', 'move the needle', 'iron out the kinks'." },
        { kind: 'length', min: 15, required: true, label: 'Developed your answer', tip: "Develop it: what it is, results so far, what's next (15+ words)." },
        {
          kind: 'phrases',
          any: ['project', 'program', 'programme', 'pilot', 'initiative', 'study', 'working on', 'research', 'startup', 'campaign', 'platform', 'trial', 'app', 'business'],
          weight: 1,
          label: 'Described a project',
          tip: "Name the project: 'We're piloting a…'",
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Structure: what it is → early results (hedged!) → what's next. Hedges: 'arguably', 'so far', 'it's early days, but…'.",
          es: "Estructura: qué es → primeros resultados (¡con matices!) → qué sigue. Matizadores: 'arguably', 'so far', 'it's early days, but…'.",
        },
        {
          en: 'Frame: "It\'s early days, but we\'re piloting a ___ that\'s arguably starting to move the needle on ___."',
          es: 'Estructura: "It\'s early days, but we\'re piloting a ___ that\'s arguably starting to move the needle on ___." (Es pronto, pero…)',
        },
      ],
      replies: {
        great: "Now that's genuinely interesting.",
        good: 'Interesting.',
        okay: 'I see.',
      },
      retry: 'Sorry, could you tell me a bit more about it?',
      ladder: {
        b1: 'I work in a project of nutrition for children. It is very good.',
        b2: "I'm working on a school nutrition project that's showing really promising results so far.",
        c2: "It's early days, but we're piloting a school-meals programme that's arguably starting to move the needle on childhood anaemia — though we're still ironing out a few kinks.",
        why: "You work ON a project (not 'in'). Hedging ('arguably', 'early days') sounds credible rather than arrogant — key at C1/C2. Idioms like 'move the needle' signal fluency.",
      },
    },
    {
      id: 'curveball',
      npc: "Hmm. Forgive me for being blunt, but haven't programmes like that been tried before — without much success?",
      npcAdvanced: "Let me play devil's advocate for a second: haven't we seen a dozen programmes like that come and go without much to show for it?",
      task: {
        en: "The curveball! Concede her point gracefully, then push back with nuance — explain what makes your project different. Don't get defensive.",
        es: '¡La pregunta trampa! Concede su punto con elegancia y luego rebate con matices: explica qué hace diferente tu proyecto. No te pongas a la defensiva.',
      },
      targets: ['fair-point', 'admittedly', 'sets-apart'],
      checks: [
        { kind: 'phrases', any: CONCESSIONS, required: true, weight: 3, label: 'Conceded the point', tip: "Concede first: 'That's a fair point…' / 'Admittedly…'" },
        {
          kind: 'phrases',
          any: ['but', 'however', 'that said', 'having said that', 'the difference', 'sets', 'apart', 'unlike', 'whereas', 'what makes', 'differs', 'different', 'though', 'yet'],
          required: true,
          label: 'Pushed back with nuance',
          tip: "Then pivot: '…but what sets this one apart is…'",
        },
        {
          kind: 'avoid',
          any: ['you are wrong', 'that is not true', 'you do not understand', 'obviously', 'of course not', 'that is wrong', 'nonsense', 'you clearly'],
          label: 'Stayed gracious, not defensive',
          tip: "Avoid sounding defensive ('You're wrong', 'Obviously…').",
          penalty: 20,
        },
        { kind: 'length', min: 15, label: 'Developed your argument', tip: "Explain what's different in one or two sentences." },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Concede → pivot → evidence. 'That's a fair point — admittedly… What sets ours apart, though, is…'",
          es: "Concede → gira → evidencia. 'That's a fair point — admittedly… What sets ours apart, though, is…'",
        },
        {
          en: 'Frame: "That\'s a fair point, and admittedly the track record isn\'t great. What sets this one apart, though, is that ___."',
          es: 'Estructura: "That\'s a fair point… What sets this one apart, though, is that ___." (Lo que lo diferencia es…)',
        },
      ],
      branches: [
        {
          any: ['families', 'family', 'parents', 'community', 'communities', 'co designed', 'co design', 'local'],
          reply: 'Involving the community from day one… now that is interesting.',
        },
      ],
      replies: {
        great: "That's a thoughtful answer — I like that you didn't dodge it.",
        good: 'Hm. Fair enough — I can see the difference.',
        okay: 'Right. Well, maybe.',
      },
      retry: 'Sorry — so what would you say to the critics?',
      ladder: {
        b1: 'No, our project is different.',
        b2: "That's a fair point, but our approach is different because we involve families from the start.",
        c2: "That's a fair point — and admittedly, the track record isn't great. What sets this one apart, though, is that it's co-designed with the families themselves.",
        why: "Conceding first ('That's a fair point…', 'admittedly') makes you sound confident, not defensive. 'What sets X apart is…' highlights your difference elegantly.",
      },
    },
    {
      id: 'scale',
      npc: 'So what would you actually need to scale it up?',
      npcAdvanced: "Fair enough. So, hypothetically — what would it actually take to scale it up?",
      task: {
        en: 'Answer briefly, then turn the question around with a sharp, strategic follow-up about her priorities, criteria or challenges.',
        es: 'Responde brevemente y luego dale la vuelta con una pregunta estratégica y aguda sobre sus prioridades, criterios o desafíos.',
      },
      targets: ['from-where-youre-sitting', 'make-or-break', 'scale-up'],
      checks: [
        {
          kind: 'phrases',
          any: ['funding', 'partners', 'partner', 'partnership', 'partnerships', 'data', 'support', 'resources', 'evidence', 'money', 'investment', 'staff', 'team', 'time', 'capacity', 'infrastructure', 'buy in'],
          weight: 1,
          label: 'Answered what you need',
          tip: "Answer first: 'Mainly the right partners and some funding.'",
        },
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: 'Turn it around with a question of your own.' },
        {
          kind: 'question',
          types: ['follow-up', 'wh', 'indirect', 'hypothetical'],
          label: 'Open, strategic question',
          tip: "Ask 'What…' or 'How…' — e.g. 'From where you're sitting, what makes or breaks a partnership?'",
        },
        {
          kind: 'phrases',
          any: ['priority', 'priorities', 'criteria', 'looking for', 'challenge', 'challenges', 'biggest', 'decide', 'measure', 'success', 'impact', 'make or break', 'where you are sitting', 'in your experience', 'tends to', 'top of', 'agenda', 'focus', 'strategy', 'look for', 'value', 'matters', 'hoping to'],
          label: 'Strategic angle',
          tip: 'Probe her side: priorities, criteria, what makes partnerships succeed.',
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: 'Short answer, then flip it: ask about HER perspective — priorities, criteria, what makes or breaks a partnership.',
          es: 'Respuesta corta y luego dale la vuelta: pregunta por SU perspectiva — prioridades, criterios, qué hace que una alianza funcione o fracase.',
        },
        {
          en: 'Frame: "Mainly the right partners. From where you\'re sitting, what tends to ___ a partnership like that?"',
          es: 'Estructura: "Mainly the right partners. From where you\'re sitting, what tends to ___ a partnership like that?" (Desde tu perspectiva…)',
        },
      ],
      replies: {
        great: 'Ha — good question. Trust, mostly. And data we can actually use.',
        good: 'Good question. Trust, mostly.',
        okay: 'Well… it depends.',
      },
      retry: "Sorry, what is it you'd like to know?",
      ladder: {
        b1: 'We need money. What do you like to fund?',
        b2: 'Mainly funding and the right data partners. What kind of projects is the foundation hoping to support next year?',
        c2: "Honestly, the right partners more than money. From where you're sitting, what tends to make or break a partnership like that?",
        why: "Turning the question around shows strategic thinking. 'From where you're sitting…' invites her perspective; 'make or break' = what decides success or failure.",
      },
    },
    {
      id: 'close',
      npc: "Look, I have to dash — but I'd love to continue this conversation.",
      npcAdvanced: "Ah — I'm being waved at, so I'm afraid I have to dash. But I'd genuinely like to pick this up again.",
      task: {
        en: 'Close smoothly: suggest a concrete next step and ask for her contact details or a follow-up meeting — natural and professional, not pushy.',
        es: 'Cierra con naturalidad: sugiere un siguiente paso concreto y pide su contacto o una reunión de seguimiento, de forma profesional y sin presionar.',
      },
      targets: ['drop-a-line', 'pick-this-up'],
      checks: [
        {
          kind: 'phrases',
          any: ['email', 'card', 'coffee', 'call', 'follow up', 'touch base', 'meeting', 'catch up', 'connect', 'linkedin', 'contact', 'in touch', 'drop you a line', 'drop you a note', 'number', 'details', 'pick this up', 'continue', 'next week', 'schedule', 'arrange', 'set up'],
          required: true,
          label: 'Proposed a next step',
          tip: 'Suggest something concrete: an email, a call next week, a coffee.',
        },
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Ask permission: 'Would you mind if I emailed you?'" },
        {
          kind: 'question',
          types: ['polite-request', 'indirect'],
          label: 'Polite request',
          tip: "Ask permission politely: 'Would you mind if I emailed you next week?'",
        },
        {
          kind: 'phrases',
          any: ['pleasure', 'lovely', 'great to meet', 'nice to meet', 'nice talking', 'great talking', 'enjoyed', 'thank you', 'thanks'],
          weight: 1,
          label: 'Warm close',
          tip: "Add a warm close: 'It's been a real pleasure.'",
        },
        {
          kind: 'avoid',
          any: ['give me your', 'i need your', 'you must'],
          label: 'Not pushy',
          tip: "Avoid 'Give me your email' — it sounds like an order.",
          penalty: 15,
        },
        { kind: 'formal' },
      ],
      hints: [
        {
          en: "Warm close + concrete next step + permission question ('Would you mind if I…?' / 'Could I…?').",
          es: "Cierre cálido + siguiente paso concreto + pregunta de permiso ('Would you mind if I…?' / 'Could I…?').",
        },
        {
          en: 'Frame: "It\'s been a real pleasure. Would you mind if I dropped you a line next week so we can ___?"',
          es: 'Estructura: "It\'s been a real pleasure. Would you mind if I dropped you a line next week so we can ___?" (¿Le importaría si le escribo…?)',
        },
      ],
      replies: {
        great: "Not at all — here's my card. I'll look out for your email, {name}. Enjoy the rest of the evening!",
        good: "Of course — here's my card. Speak soon!",
        okay: "Sure. Here's my card.",
      },
      retry: 'Sorry, I really do have to run — how shall we stay in touch?',
      ladder: {
        b1: 'OK. Give me your email please.',
        b2: 'Of course. Could I get your email so we can arrange a call next week?',
        c2: "Absolutely — it's been a real pleasure. Would you mind if I dropped you a line next week so we can pick this up properly?",
        why: "'Give me…' sounds like an order. 'Would you mind if I + past tense…?' is the most polite way to ask permission. 'Drop someone a line' = send a short message.",
      },
    },
  ],

  lexicon: [
    { id: 'ive-been-following', term: "I've been following (your work)", meaning: "I've been paying attention to it for a while", meaningEs: 'llevo tiempo siguiendo (tu trabajo)', example: "I've been following your work on school meals.", forms: ['i have been following', 'been following'] },
    { id: 'early-days', term: "it's early days", meaning: "it's too soon to be sure about results", meaningEs: 'es pronto (para sacar conclusiones)', example: "It's early days, but the results look promising.", forms: ['early days'] },
    { id: 'arguably', term: 'arguably', meaning: 'you can reasonably say (a hedge)', meaningEs: 'se podría decir que', example: "It's arguably our most successful pilot.", forms: ['arguably'] },
    { id: 'move-the-needle', term: 'move the needle', meaning: 'make a noticeable difference', meaningEs: 'marcar una diferencia notable', example: 'Small changes can really move the needle.', forms: ['move the needle', 'moving the needle', 'moved the needle', 'moves the needle'] },
    { id: 'iron-out', term: 'iron out the kinks', meaning: 'fix the small problems', meaningEs: 'pulir los detalles, resolver fallos', example: "We're still ironing out a few kinks.", forms: ['iron out', 'ironing out', 'ironed out', 'kinks'] },
    { id: 'fair-point', term: "that's a fair point", meaning: "you accept part of someone's argument", meaningEs: 'tienes razón en eso', example: "That's a fair point, but…", forms: ['fair point', 'fair enough', 'point taken', 'valid point'] },
    { id: 'admittedly', term: 'admittedly', meaning: 'I accept this is true (a concession)', meaningEs: 'hay que reconocer que', example: 'Admittedly, the first pilot struggled.', forms: ['admittedly', 'granted'] },
    { id: 'sets-apart', term: 'what sets (it) apart', meaning: 'what makes it different and better', meaningEs: 'lo que lo distingue', example: 'What sets this project apart is its design.', forms: ['sets apart', 'set apart', 'sets it apart', 'sets this apart', 'sets this one apart', 'sets us apart', 'sets ours apart', 'sets this project apart', 'sets our project apart', 'sets our approach apart', 'sets the project apart'] },
    { id: 'scale-up', term: 'scale up', meaning: 'make bigger, reach more people', meaningEs: 'escalar, ampliar', example: 'We need partners to scale it up.', forms: ['scale up', 'scale it up', 'scaling up', 'scale this up'] },
    { id: 'from-where-youre-sitting', term: "from where you're sitting", meaning: 'from your point of view or position', meaningEs: 'desde tu posición / perspectiva', example: "From where you're sitting, what matters most?", forms: ['from where you are sitting'] },
    { id: 'make-or-break', term: 'make or break', meaning: 'decide whether something succeeds or fails', meaningEs: 'decisivo, lo que hace triunfar o fracasar', example: 'Trust can make or break a partnership.', forms: ['make or break', 'makes or breaks'] },
    { id: 'drop-a-line', term: 'drop someone a line', meaning: 'send someone a short message', meaningEs: 'escribirle unas líneas a alguien', example: "I'll drop you a line next week.", forms: ['drop you a line', 'drop you a note', 'dropped you a line', 'drop a line'] },
    { id: 'pick-this-up', term: 'pick this up (again)', meaning: 'continue a conversation later', meaningEs: 'retomar esto', example: "Let's pick this up next week.", forms: ['pick this up', 'pick it up', 'pick up where'] },
  ],

  patterns: [
    { id: 'what-drew-you-to', pattern: 'What drew you to …?', type: 'follow-up', use: "Ask about someone's motivation — great for rapport.", useEs: 'Pregunta por la motivación de alguien: ideal para conectar.', example: 'What drew you to public health?', forms: ['what drew you', 'what got you into', 'what led you to', 'what brought you to', 'what inspired you'] },
    { id: 'what-kind-of', pattern: 'What kind of … do you …?', type: 'wh', use: 'Ask an open question about preferences or focus.', useEs: 'Haz una pregunta abierta sobre preferencias o enfoque.', example: 'What kind of projects do you usually fund?', forms: ['what kind of', 'what sort of', 'what type of'] },
    { id: 'from-where-you-sit', pattern: "From where you're sitting, what …?", type: 'follow-up', use: "Invite someone's expert perspective.", useEs: 'Invita a alguien a dar su perspectiva experta.', example: "From where you're sitting, what's the biggest challenge?", forms: ['from where you are sitting', 'in your experience', 'from your perspective', 'in your view'] },
    { id: 'what-tends-to', pattern: 'What tends to make or break …?', type: 'follow-up', use: 'Probe for insider knowledge.', useEs: 'Indaga para obtener conocimiento interno.', example: 'What tends to make or break a partnership?', forms: ['what tends to', 'what usually', 'what makes or breaks'] },
    { id: 'would-you-mind-if', pattern: 'Would you mind if I + past …?', type: 'polite-request', use: 'Ask permission very politely (note the past tense!).', useEs: 'Pide permiso con mucha educación (¡ojo al pasado!).', example: 'Would you mind if I emailed you next week?', forms: ['would you mind if'] },
  ],
};
