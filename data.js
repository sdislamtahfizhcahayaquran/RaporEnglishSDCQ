// Data level, topik, dan bank penilaian — diambil dari Modul Ekskul English
// SD Islam Tahfizh Cahaya Qur'an (Starter, Beginner A, Elementary B, Pre-Intermediate C).

const SKILLS = [
  { id: 'listening', label: 'Listening' },
  { id: 'readwrite', label: 'Reading & Writing' },
  { id: 'speaking', label: 'Speaking' },
];

// Skala shield ala hasil ujian Cambridge YLE (1–5 per skill).
const SHIELD_LABELS = {
  5: 'Outstanding',
  4: 'Very good',
  3: 'Good',
  2: 'Developing',
  1: 'Beginning',
};

const ATTRIBUTES = ['Confident', 'Responsible', 'Reflective', 'Innovative', 'Engaged'];
const ATTRIBUTE_SCALE = ['Always', 'Usually', 'Sometimes', 'Not yet'];

const READINESS = {
  ready: 'Ready for the exam',
  nearly: 'Nearly ready — keep practising',
  notyet: 'Not yet — continue building foundations',
};

const READINESS_SHORT = { ready: 'Ready', nearly: 'Nearly ready', notyet: 'Not yet' };

const LEVELS = {
  starter: {
    name: 'Starter',
    score: 'Placement score 0–15',
    target: 'Foundation for Cambridge Starters',
    cefr: 'Pre-A1',
    exam: 'Pre A1 Starters',
    next: 'beginnerA',
    topics: [
      'Alphabet A–Z', 'Numbers 1–20', 'Colours', 'The classroom and toys',
      'The body and the face', 'Family', 'Food and drink', 'Greetings',
      'Days of the week', 'Weather and feelings', 'Speaking test practice (Part 1–4)',
    ],
    speaking: [
      'Part 1: points to and places objects following instructions',
      'Part 2: answers "What is this? What colour?"',
      'Part 3: answers "Have you got a…?"',
      'Part 4: answers personal questions (age, family, friends)',
    ],
    cando: {
      listening: [
        'Recognises letters, numbers 1–20 and colours when they are said.',
        'Understands most words from the Starters topics with some support.',
        'Is beginning to recognise familiar words when listening.',
      ],
      readwrite: [
        'Spells and copies Starters words accurately.',
        'Matches words to pictures and spells simple words.',
        'Is beginning to trace and copy letters and short words.',
      ],
      speaking: [
        'Names objects, colours and family members confidently.',
        'Answers simple questions with single words.',
        'Is beginning to respond to simple instructions and greetings.',
      ],
    },
    strengths: [
      'knows the alphabet and numbers 1–20 well',
      'recognises colours, classroom objects and toys',
      'uses greetings politely in class',
      'follows classroom instructions quickly',
      'joins every activity with enthusiasm',
    ],
    nextSteps: [
      'practise spelling the alphabet aloud at home',
      'count objects at home in English (1–20)',
      'name colours and food in English during daily routines',
      'answer simple personal questions in full: "I am seven."',
      'attend English Club regularly and sit both tests',
    ],
  },
  beginnerA: {
    name: 'Beginner A',
    score: 'Placement score 16–28',
    target: 'Cambridge Starters readiness',
    cefr: 'Pre-A1',
    exam: 'Pre A1 Starters',
    next: 'elementaryB',
    topics: [
      'Phonics A–Z and blending', '"This is a…"', '"I have / I like…"',
      'Describing family', 'Describing animals', 'Numbers and "How many…?"',
      'Writing words and short sentences', 'Classroom objects and instructions',
      'Present simple (positive, negative, questions)', 'Reading short sentences',
      'Writing about myself', 'Greetings and introducing myself', 'Starters mock test',
    ],
    speaking: [
      'Part 1: answers and places objects following instructions',
      'Part 2: answers "What is this? What colour?"',
      'Part 3: answers "Have you got a…?"',
      'Part 4: answers personal questions (name, age, family)',
    ],
    cando: {
      listening: [
        'Understands short instructions and writes names and numbers correctly.',
        'Understands simple questions and descriptions with some repetition.',
        'Understands familiar words; needs support with longer instructions.',
      ],
      readwrite: [
        'Reads short sentences and writes simple sentences about himself/herself.',
        'Spells common words and completes sentences with the right word.',
        'Is building spelling of common words and sentence patterns.',
      ],
      speaking: [
        'Describes family and animals in simple sentences.',
        'Answers questions using "I have…" and "I like…".',
        'Answers with single words and is building sentence patterns.',
      ],
    },
    strengths: [
      'reads short words using phonics',
      'makes sentences with "This is a…", "I have…" and "I like…"',
      'describes family and animals clearly',
      'answers "How many…?" questions correctly',
      'introduces himself/herself confidently',
    ],
    nextSteps: [
      'read short English picture books at home',
      'write 2–3 sentences about his/her day',
      'practise present simple questions: "Do you like…?"',
      'answer questions in full sentences, not single words',
      'attend English Club regularly and sit both tests',
    ],
  },
  elementaryB: {
    name: 'Elementary B',
    score: 'Placement score 29–42',
    target: 'Cambridge Movers readiness',
    cefr: 'A1',
    exam: 'A1 Movers',
    next: 'preIntermediateC',
    topics: [
      'Present simple and present continuous', 'Numbers 21–100',
      'There is / There are and prepositions of place', 'Adjectives and comparatives',
      'Past simple (regular and irregular verbs)', 'Reading short stories and odd one out',
      'Guided paragraph writing', 'Hobbies and daily activities',
      'Talking about daily routines', 'Movers mock test',
    ],
    speaking: [
      'Part 1: describes differences between two pictures',
      'Part 2: tells a story from a picture sequence',
      'Part 3: finds the odd one out and explains why',
      'Part 4: answers personal questions (school, hobbies, weekend)',
    ],
    cando: {
      listening: [
        'Understands conversations and writes key details accurately.',
        'Understands short dialogues and picks out most key details.',
        'Understands simple descriptions; needs support with details.',
      ],
      readwrite: [
        'Reads short stories and writes full answers using past simple.',
        'Matches definitions and answers questions about a short story.',
        'Is building reading of short texts and sentence writing.',
      ],
      speaking: [
        'Tells a story from pictures and gives reasons for answers.',
        'Describes pictures using present continuous and prepositions.',
        'Answers simple questions; is building longer answers.',
      ],
    },
    strengths: [
      'uses present continuous to describe pictures',
      'tells what happened using past simple',
      'uses comparatives correctly (bigger, taller)',
      'describes where things are with prepositions',
      'reads short stories with good understanding',
    ],
    nextSteps: [
      'practise irregular past simple verbs (went, ate, saw)',
      'write a short paragraph about the weekend',
      'tell a story from 3–4 pictures at home',
      'give reasons with "because" when answering',
      'attend English Club regularly and sit both tests',
    ],
  },
  preIntermediateC: {
    name: 'Pre-Intermediate C',
    score: 'Placement score 43–54',
    target: 'Cambridge Flyers readiness',
    cefr: 'A2',
    exam: 'A2 Flyers',
    next: null,
    topics: [
      'Review of tenses', 'Comparatives and superlatives', 'Reading longer texts',
      'Past continuous', 'Future (will / going to) and present perfect',
      'Descriptive paragraph writing', 'Presentation skills',
      'Flyers reading practice (Part 1–2)', 'Intensive listening and vocabulary',
      'Mixed tenses', 'Group project and presentation', 'Flyers mock test',
    ],
    speaking: [
      'Part 1: describes differences between two pictures',
      'Part 2: asks and answers questions from data',
      'Part 3: tells a story from a picture sequence',
      'Part 4: answers personal questions (school, hobbies, holidays)',
    ],
    cando: {
      listening: [
        'Understands longer conversations and notes detailed answers.',
        'Understands conversations and picks out key information.',
        'Understands the main idea; needs support with details.',
      ],
      readwrite: [
        'Reads longer texts and writes a short story using past tenses.',
        'Answers questions about longer texts and writes descriptive sentences.',
        'Is building reading stamina and mixed-tense writing.',
      ],
      speaking: [
        'Presents ideas clearly and tells stories with mixed tenses.',
        'Asks and answers questions and describes pictures in detail.',
        'Answers questions; is building fluency with past and future forms.',
      ],
    },
    strengths: [
      'uses comparatives and superlatives accurately',
      'writes descriptive paragraphs with good detail',
      'tells stories using past simple and past continuous',
      'talks about future plans with will and going to',
      'presents in front of the class with confidence',
    ],
    nextSteps: [
      'read one English story a week and retell it',
      'write a short diary using mixed tenses',
      'practise the present perfect (I have been…, I have never…)',
      'speak for one minute on a topic without stopping',
      'attend English Club regularly and sit both tests',
    ],
  },
};

const LEVEL_ORDER = ['starter', 'beginnerA', 'elementaryB', 'preIntermediateC'];

// Level tiap kelompok, dibaca dari materi pertemuan tutor di EkskulSDCQ.
// Bisa diubah lewat halaman Tutors bila kelompoknya berganti level.
const TUTOR_LEVELS = {
  'Ms. Khoerunnisa': 'starter',
  'Ms. Adek Afrisilia': 'beginnerA',
  'Ms. Najwa Azka Khairani': 'beginnerA',
  'Ms. Dila Nur Azizah': 'elementaryB',
  'Ms. Karina Vega Irawan': 'elementaryB',
  'Mr. Dimas Hudda': 'preIntermediateC',
};
