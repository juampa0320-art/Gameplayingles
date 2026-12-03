import type { Scenario } from '../../types/scenario';

const SOFTENERS = [
  'i understand', 'i see', 'i appreciate', 'i am afraid', 'i am not sure', 'with respect', 'i hear you',
  'to be honest', 'unfortunately', 'i was hoping', 'i realize', 'i realise', 'i know', 'i get that',
  'i totally understand', 'i do understand', 'i am sorry but', 'that is a bit',
];

const CONDITIONALS = [
  'as long as', 'provided that', 'providing that', 'provided we', 'provided you', 'provided i', 'on condition that', 'in that case',
  'if you', 'if that', 'if i', 'if we', 'if your', 'only if', 'assuming', 'in return', 'in exchange',
  'on the condition', 'would it be possible',
];

export const apartmentNegotiation: Scenario = {
  id: 'apartment-negotiation',
  title: 'The Broken Heating',
  location: 'Phone call with your landlord',
  icon: '📞',
  tier: 'B2+',
  levelLabel: 'B2+/C1',
  register: 'neutral',
  premise: {
    en: "It's winter and your heating has been broken for three days. Call your landlord, push back on a two-week wait without burning bridges, and negotiate a fair deal.",
    es: 'Es invierno y la calefacción lleva tres días rota. Llama a tu casera, rechaza con tacto una espera de dos semanas y negocia un acuerdo justo.',
  },
  focus: ['Tactful disagreement', 'Conditional phrasing', 'Negotiating terms'],
  npc: { name: 'Mrs. Patel', role: 'Your landlord', avatar: '👩🏽‍💼' },
  reward: { coins: 95, bonusCoins: 75, xp: 170, bonusXp: 80 },

  objectives: [
    { id: 'softener', kind: 'marker', any: SOFTENERS, count: 1, label: 'Disagree tactfully (use a softener)' },
    { id: 'conditionals', kind: 'marker', any: CONDITIONALS, count: 2, label: 'Use 2 conditional structures' },
    { id: 'confirming', kind: 'questionType', type: 'clarifying', count: 1, label: 'Ask a confirming question' },
    { id: 'lexicon', kind: 'lexicon', count: 4, label: 'Use 4 target phrases' },
  ],

  steps: [
    {
      id: 'explain-problem',
      npc: 'Hello? Oh, hi! Is everything alright with the apartment?',
      npcAdvanced: "Hello? Oh, hi! Is everything alright over there? It's not like you to call.",
      task: {
        en: "Explain the problem clearly: the heating has been broken for three days. Use the present perfect ('has been…') and add one detail about how it affects you.",
        es: "Explica el problema con claridad: la calefacción lleva tres días rota. Usa el present perfect ('has been…') y añade un detalle sobre cómo te afecta.",
      },
      targets: ['out-of-action', 'freezing'],
      checks: [
        {
          kind: 'phrases',
          any: ['heating', 'heater', 'radiator', 'radiators', 'heat', 'boiler', 'furnace', 'hot water'],
          required: true,
          label: 'Named the problem',
          tip: "Say what's wrong: 'the heating'.",
        },
        {
          kind: 'pattern',
          regex: /\b(has|have) (not )?been\b|\bhas not (worked|been working)\b|\bhave not (had|been able)\b|\bhas (stopped|broken)\b/,
          weight: 3,
          label: 'Present perfect',
          tip: "Use the present perfect for something that started in the past and continues: 'It has been broken for three days.'",
        },
        {
          kind: 'pattern',
          regex: /\bfor (three|3|a few|several|two|2|four|4) days\b|\bsince (monday|tuesday|wednesday|thursday|friday|saturday|sunday|the weekend|last)\b/,
          label: "Correct 'for' / 'since'",
          tip: "'for three days' (a period) · 'since Monday' (a starting point).",
        },
        { kind: 'length', min: 12, label: 'Gave details', tip: "Add how it affects you: 'It's freezing at night.'" },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Present perfect = has / have + been. Use 'for' + a period of time and 'since' + a starting point.",
          es: "Present perfect = has / have + been. 'For' + un periodo de tiempo; 'since' + un punto de inicio. (¡No 'since three days'!)",
        },
        {
          en: 'Frame: "I\'m afraid the heating has been broken for three days, and it\'s ___ at night."',
          es: 'Estructura: "I\'m afraid the heating has been broken for three days, and it\'s ___ at night." (Me temo que la calefacción lleva tres días rota…)',
        },
      ],
      replies: {
        great: "Oh no, three days? I'm so sorry — that must be miserable.",
        good: "Oh dear, I'm sorry to hear that.",
        okay: 'Oh. The heating. Right.',
      },
      retry: "Sorry, I'm not following — what's wrong with the apartment?",
      ladder: {
        b1: 'The heating is broken since three days.',
        b2: "The heating has been broken for three days, and it's really cold at night.",
        c2: "Sorry to bother you, but I'm afraid the heating's been out of action since Monday — the apartment is absolutely freezing at night.",
        why: "Spanish 'lleva tres días roto' = present perfect in English: 'has been broken FOR three days'. 'Out of action' and 'absolutely freezing' sound natural and vivid.",
      },
    },
    {
      id: 'disagree',
      npc: 'The thing is, my usual technician is fully booked — the earliest he can come is in two weeks.',
      npcAdvanced: "The thing is, my regular guy is booked solid — the soonest he can squeeze you in is a fortnight from now.",
      task: {
        en: "Disagree tactfully: two weeks is too long. Start with a softener (I understand, but… / I'm afraid… / I appreciate that, but…).",
        es: "Muestra tu desacuerdo con tacto: dos semanas es demasiado. Empieza con un suavizador (I understand, but… / I'm afraid… / I appreciate that, but…).",
      },
      targets: ['im-afraid', 'workable', 'urgent'],
      checks: [
        { kind: 'phrases', any: SOFTENERS, required: true, weight: 3, label: 'Tactful softener', tip: "Open with a softener: 'I understand, but…' or 'I'm afraid…'" },
        {
          kind: 'phrases',
          any: ['two weeks', 'too long', 'wait', 'long', 'cold', 'freezing', 'sooner', 'earlier', 'urgent', 'can not', 'not possible', 'not workable', 'difficult', 'not ideal', 'workable'],
          required: true,
          label: "Explained why it doesn't work",
          tip: "Say why: 'two weeks is too long without heating.'",
        },
        { kind: 'phrases', any: ['but', 'however', 'though', 'that said'], weight: 1, label: 'Contrast (but / however)', tip: "Link your ideas with 'but' or 'however'." },
        {
          kind: 'avoid',
          any: ['no way', 'ridiculous', 'are you kidding', 'you must', 'stupid', 'joke', 'unacceptable', 'you have to', 'i demand'],
          label: 'Kept it tactful',
          tip: "Strong words like 'ridiculous' or 'you must' can make the other person defensive.",
          penalty: 15,
        },
      ],
      hints: [
        {
          en: "Acknowledge her problem first, THEN disagree: 'I understand…, but…'.",
          es: "Primero reconoce su problema y LUEGO muestra desacuerdo: 'I understand…, but…'.",
        },
        {
          en: 'Frame: "I understand he\'s busy, but I\'m afraid two weeks is too long to ___ without heating."',
          es: 'Estructura: "I understand he\'s busy, but I\'m afraid two weeks is too long to ___ without heating." (Entiendo…, pero me temo que…)',
        },
      ],
      replies: {
        great: "I hear you. Honestly, I'm not sure what else I can do, though.",
        good: "I know, I know. But I'm not sure what else I can do.",
        okay: "Well, I don't know what else I can do.",
      },
      retry: 'Sorry — so is two weeks okay for you, or not?',
      ladder: {
        b1: 'No, two weeks is too long.',
        b2: "I understand he's busy, but two weeks is too long to wait without heating.",
        c2: "I appreciate he's fully booked, but I'm afraid two weeks without heating just isn't workable — especially in this weather.",
        why: "Acknowledge, then disagree: 'I appreciate…, but…'. 'Isn't workable' is a diplomatic way to say 'impossible'.",
      },
    },
    {
      id: 'propose',
      npc: 'Do you have any suggestions?',
      npcAdvanced: "Well, I'm a bit stumped, to be honest. Any bright ideas?",
      task: {
        en: "Propose a solution with conditional or very polite phrasing: ask whether she could call another company for an emergency repair. Try 'Would it be possible to…?' or 'If…, would you…?'",
        es: "Propón una solución con una estructura condicional o muy educada: pregunta si podría llamar a otra empresa para una reparación urgente. Prueba 'Would it be possible to…?' o 'If…, would you…?'",
      },
      targets: ['emergency-call-out'],
      checks: [
        {
          kind: 'pattern',
          regex: /\bwould it be possible\b|\bis (it )?possible\b|\bwould you be (open|willing|able)\b|\bif\b.*\b(would|could)\b|\b(would|could)\b.*\bif\b|\bwould you consider\b|\bcould you (possibly )?(call|ask|get|find|contact)\b|\bis there any (way|chance)\b|\bhow about\b|\bwhat about\b|\bcould we\b|\bwould you mind\b/,
          required: true,
          weight: 3,
          label: 'Conditional / polite proposal',
          tip: "Use 'Would it be possible to…?' or 'If…, would you…?'",
        },
        {
          kind: 'phrases',
          any: ['technician', 'repair', 'fix', 'plumber', 'engineer', 'someone', 'somebody', 'emergency', 'another', 'other company', 'company', 'contractor', 'service', 'repairman', 'professional'],
          required: true,
          label: 'Suggested a repair solution',
          tip: 'Suggest a fix: another company or an emergency repair.',
        },
        { kind: 'question', weight: 1, label: 'Framed it as a question', tip: 'Turn your idea into a question — it feels less demanding.' },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Make your idea a soft question: 'Would it be possible to + verb?' or 'Would you be open to + -ing?'",
          es: "Convierte tu idea en una pregunta suave: 'Would it be possible to + verbo?' o 'Would you be open to + -ing?'",
        },
        {
          en: 'Frame: "Would it be possible to call another company for an emergency ___?"',
          es: 'Estructura: "Would it be possible to call another company for an emergency ___?" (¿Sería posible…?)',
        },
      ],
      replies: {
        great: "Hmm… that's a fair suggestion. An emergency call-out is expensive, though.",
        good: "I suppose so. It's expensive, though.",
        okay: 'That costs a lot of money, you know.',
      },
      retry: 'Sorry, what exactly are you suggesting?',
      ladder: {
        b1: 'Can you call other technician?',
        b2: 'Would it be possible to call another company for an emergency repair?',
        c2: "If your usual technician can't make it, would you be open to bringing in an emergency contractor? I'm happy to be flexible on timing.",
        why: "'Would it be possible to…?' turns a demand into an invitation. 'Would you be open to + -ing' is a classic negotiation phrase. Note: 'another technician' (singular).",
      },
    },
    {
      id: 'negotiate',
      npc: "Alright — if I book an emergency call-out, you'd need to be home all day Thursday to let them in.",
      npcAdvanced: "Fine — but if I fork out for an emergency call-out, I'd need you at home all day Thursday to let them in.",
      task: {
        en: "Negotiate: accept her condition, but ask for something in return — a space heater in the meantime and/or a partial rent reduction. Use 'as long as', 'provided that' or 'in that case'.",
        es: "Negocia: acepta su condición, pero pide algo a cambio: un calefactor mientras tanto y/o una reducción parcial del alquiler. Usa 'as long as', 'provided that' o 'in that case'.",
      },
      targets: ['as-long-as', 'in-the-meantime', 'partial-rent-reduction'],
      checks: [
        {
          kind: 'phrases',
          any: ['as long as', 'provided that', 'providing that', 'provided we', 'provided you', 'provided i', 'on condition that', 'in that case', 'if you', 'if that', 'only if', 'assuming', 'in return', 'in exchange', 'on the condition'],
          required: true,
          weight: 3,
          label: 'Set conditional terms',
          tip: "Set a condition: 'That's fine, as long as…'",
        },
        {
          kind: 'phrases',
          any: ['heater', 'space heater', 'rent', 'discount', 'reduction', 'compensation', 'refund', 'partial', 'credit', 'percent', 'money off', 'lower'],
          required: true,
          label: 'Asked for something in return',
          tip: 'Ask for a heater or a rent reduction in return.',
        },
        {
          kind: 'phrases',
          any: ['fine', 'okay', 'ok', 'sure', 'that works', 'no problem', 'i can', 'deal', 'happy to', 'agree', 'works'],
          weight: 1,
          label: 'Accepted her condition',
          tip: "Accept first: 'Thursday's fine…'",
        },
        {
          kind: 'phrases',
          any: ['in the meantime', 'meanwhile', 'until then', 'until it is fixed', 'for now'],
          weight: 1,
          label: "Used 'in the meantime'",
          tip: "Add 'in the meantime' for the temporary solution.",
        },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Yes + condition: 'Thursday's fine, as long as…'. Then name what you want in return.",
          es: "Sí + condición: 'Thursday's fine, as long as…'. Luego di qué quieres a cambio.",
        },
        {
          en: 'Frame: "Thursday works, as long as I can have a space heater in the meantime. I\'d also appreciate a ___ for the days without heating."',
          es: 'Estructura: "Thursday works, as long as I can have a space heater in the meantime…" (siempre y cuando… mientras tanto)',
        },
      ],
      replies: {
        great: "Hmm… that's fair enough.",
        good: "Okay, I suppose that's fair.",
        okay: 'Fine, fine.',
      },
      retry: 'Sorry, so is Thursday okay for you?',
      ladder: {
        b1: 'OK, but I want less rent.',
        b2: "Thursday's fine, as long as I can have a space heater in the meantime.",
        c2: "Thursday works, provided we can sort out a heater in the meantime — and I'd appreciate a partial rent reduction for the days without heating.",
        why: "'As long as' / 'provided (that)' make your acceptance conditional — the core of negotiation. 'I'd appreciate…' asks for compensation without sounding demanding.",
      },
    },
    {
      id: 'confirm',
      npc: "Alright. I'll drop off a heater tonight and take ten percent off this month's rent. Deal?",
      npcAdvanced: "Right then: I'll drop a heater round tonight and knock ten percent off this month's rent. Do we have a deal?",
      task: {
        en: "Accept the deal and ask a confirming question to lock in the details (in writing, what time…). Try 'Just to confirm…'.",
        es: "Acepta el trato y haz una pregunta de confirmación para cerrar los detalles (por escrito, a qué hora…). Prueba 'Just to confirm…'.",
      },
      targets: ['put-it-in-writing', 'on-the-same-page'],
      checks: [
        {
          kind: 'phrases',
          any: ['deal', 'sounds good', 'that works', 'agreed', 'great', 'perfect', 'thank', 'thanks', 'fair', 'appreciate', 'okay', 'ok', 'brilliant', 'wonderful', 'lovely'],
          weight: 1,
          label: 'Accepted the deal',
          tip: "Accept clearly: 'Deal — thank you!'",
        },
        { kind: 'question', required: true, weight: 1, label: 'Asked a question', tip: "Ask to confirm: 'Could you put that in writing?'" },
        {
          kind: 'phrases',
          any: ['writing', 'email', 'confirm', 'time', 'tonight', 'thursday', 'text', 'message', 'when', 'what time', 'receipt', 'written'],
          required: true,
          label: 'Locked in the details',
          tip: 'Ask about the details: the time, or getting it in writing.',
        },
        {
          kind: 'question',
          types: ['clarifying', 'polite-request', 'indirect'],
          label: 'Confirming question',
          tip: "Try: 'Just to confirm — could you put that in writing?'",
        },
        { kind: 'polite' },
      ],
      hints: [
        {
          en: "Accept → 'Just to confirm…' → a polite request about the details (time / in writing).",
          es: "Acepta → 'Just to confirm…' → una petición educada sobre los detalles (hora / por escrito).",
        },
        {
          en: 'Frame: "Deal, thank you! Just to confirm — could you put the rent reduction in ___, and roughly what time ___?"',
          es: 'Estructura: "Deal, thank you! Just to confirm — could you put the rent reduction in ___…?" (Solo para confirmar…)',
        },
      ],
      replies: {
        great: "Of course — I'll email you tonight with everything in writing. Thanks for being so reasonable!",
        good: "Sure, I'll send you an email. Thanks!",
        okay: "Yes, yes. I'll email you.",
      },
      retry: 'Sorry — so do we have a deal?',
      ladder: {
        b1: 'OK. You send email?',
        b2: "Deal, thank you! Could you send me that in an email, just so we're on the same page?",
        c2: 'That sounds fair — thank you. Just to confirm, could you put the rent reduction in writing? And roughly what time should I expect you tonight?',
        why: "'Just to confirm…' politely locks in details. Getting agreements 'in writing' protects both sides, and 'on the same page' means agreeing on the details.",
      },
    },
  ],

  lexicon: [
    { id: 'out-of-action', term: 'out of action / out of order', meaning: 'not working', meaningEs: 'averiado, fuera de servicio', example: "The heating's been out of action since Monday.", forms: ['out of action', 'out of order', 'broken down'] },
    { id: 'freezing', term: '(absolutely) freezing', meaning: 'extremely cold', meaningEs: 'helado (muchísimo frío)', example: "It's absolutely freezing at night.", forms: ['freezing'] },
    { id: 'im-afraid', term: "I'm afraid…", meaning: 'a polite way to give bad news or disagree', meaningEs: 'me temo que…', example: "I'm afraid that won't work for me.", forms: ['i am afraid'] },
    { id: 'workable', term: '(not) workable', meaning: 'practical; possible to make work', meaningEs: 'viable', example: "Two weeks just isn't workable.", forms: ['workable'] },
    { id: 'urgent', term: 'urgent', meaning: 'needs attention immediately', meaningEs: 'urgente', example: "It's quite urgent, I'm afraid.", forms: ['urgent', 'urgently', 'as soon as possible', 'asap'] },
    { id: 'emergency-call-out', term: 'emergency call-out', meaning: 'a repair visit at very short notice', meaningEs: 'visita / servicio de urgencia', example: 'Could we book an emergency call-out?', forms: ['emergency call out', 'emergency repair', 'emergency service', 'emergency contractor', 'emergency technician'] },
    { id: 'as-long-as', term: 'as long as / provided that', meaning: 'only if this condition is met', meaningEs: 'siempre y cuando / con tal de que', example: "That's fine, as long as it's fixed by Friday.", forms: ['as long as', 'provided that', 'providing that', 'provided we', 'provided you', 'provided i'] },
    { id: 'in-the-meantime', term: 'in the meantime', meaning: 'until something else happens', meaningEs: 'mientras tanto', example: 'Could I have a heater in the meantime?', forms: ['in the meantime', 'meanwhile', 'until then'] },
    { id: 'partial-rent-reduction', term: 'a partial rent reduction', meaning: 'paying less rent for a period', meaningEs: 'una rebaja parcial del alquiler', example: "I'd appreciate a partial rent reduction.", forms: ['rent reduction', 'partial rent', 'reduction', 'discount on the rent', 'off the rent', 'off this month'] },
    { id: 'meet-halfway', term: 'meet (someone) halfway', meaning: 'compromise; each side gives something', meaningEs: 'llegar a un punto medio', example: 'Could we meet halfway on this?', forms: ['meet halfway', 'meet me halfway', 'meet you halfway', 'compromise'] },
    { id: 'put-it-in-writing', term: 'put it in writing', meaning: 'write it down officially (email, contract)', meaningEs: 'ponerlo por escrito', example: 'Could you put that in writing?', forms: ['in writing', 'written confirmation'] },
    { id: 'on-the-same-page', term: 'on the same page', meaning: 'agreeing; understanding things the same way', meaningEs: 'estar en sintonía / de acuerdo', example: "Just so we're on the same page…", forms: ['on the same page'] },
  ],

  patterns: [
    { id: 'would-it-be-possible', pattern: 'Would it be possible to …?', type: 'polite-request', use: 'Suggest something without sounding demanding.', useEs: 'Sugiere algo sin sonar exigente.', example: 'Would it be possible to send someone tomorrow?', forms: ['would it be possible'] },
    { id: 'would-you-be-open-to', pattern: 'Would you be open to + -ing …?', type: 'polite-request', use: 'Invite someone to consider an idea in a negotiation.', useEs: 'Invita a considerar una idea en una negociación.', example: 'Would you be open to splitting the cost?', forms: ['would you be open to', 'would you be willing to', 'would you consider'] },
    { id: 'if-would-you', pattern: 'If …, would you …?', type: 'conditional', use: 'Propose a deal or a condition.', useEs: 'Propón un trato o una condición.', example: "If I'm home on Thursday, would you cover the cost?", detect: /\bif\b.*\bwould you\b|\bwould you\b.*\bif\b/ },
    { id: 'just-to-confirm', pattern: 'Just to confirm, could you …?', type: 'clarifying', use: 'Lock in details at the end of an agreement.', useEs: 'Cierra los detalles al final de un acuerdo.', example: 'Just to confirm, could you email me the details?', forms: ['just to confirm', 'just to be clear', 'just to clarify', 'just so we are on the same page'] },
    { id: 'how-soon-could', pattern: 'How soon could …?', type: 'wh', use: 'Push for a faster timeline politely.', useEs: 'Presiona con educación para acortar plazos.', example: 'How soon could someone come out?', forms: ['how soon', 'how quickly', 'what is the earliest'] },
  ],
};
