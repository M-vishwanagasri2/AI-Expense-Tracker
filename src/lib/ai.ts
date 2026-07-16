// Lightweight rule-based "AI" engine for expense parsing and categorization.
// No external API needed — runs entirely client-side.

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export const CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Transport',
  'Shopping',
  'Entertainment',
  'Health & Fitness',
  'Bills & Utilities',
  'Travel',
  'Education',
  'Subscriptions',
  'Income',
  'Other',
] as const;

export type Category = (typeof CATEGORIES)[number];

const CATEGORY_RULES: Record<string, string[]> = {
  'Food & Dining': [
    'restaurant', 'cafe', 'coffee', 'pizza', 'burger', 'sushi', 'bar', 'pub',
    'grubhub', 'uber eats', 'doordash', 'starbucks', 'mcdonald', 'kfc',
    'chipotle', 'taco', 'diner', 'bistro', 'takeout', 'delivery', 'snack',
    'lunch', 'dinner', 'breakfast', 'brunch', 'meal',
    "domino's", 'subway', 'wendy', 'panera', 'chick-fil-a',
    // Indian
    'swiggy', 'zomato', 'chai', 'samosa', 'biryani', 'dosa', 'idli',
    'tiffin', 'haldiram', 'bikaner', 'dominos india', 'pizza hut',
    'cafe coffee day', 'ccd', 'barbeque', 'behrouz', 'faasos',
    'chaat', 'pav bhaji', 'vada pav', 'pani puri', 'thal', 'thali',
  ],
  Groceries: [
    'grocery', 'groceries', 'supermarket', 'walmart', 'target', 'costco',
    'kroger', 'aldi', 'whole foods', 'trader joe', 'safeway', 'publix',
    'wegmans', 'sams club', 'food', 'market', 'butcher', 'bakery',
    // Indian
    'big bazaar', 'bigbasket', 'grofers', 'blinkit', 'zepto', 'dmart',
    'reliance fresh', 'reliance smart', 'more store', 'spencer',
    'kirana', 'sabzi', 'sabzi mandi', 'vegetable market', 'fruit market',
  ],
  Transport: [
    'uber', 'lyft', 'taxi', 'cab', 'gas', 'fuel', 'shell', 'chevron', 'exxon',
    'bp ', 'mobil', 'parking', 'toll', 'bus', 'train', 'subway', 'metro',
    'transit', 'bike', 'scooter', 'car wash', 'oil change', 'auto', 'vehicle',
    'tesla', 'ev charge', 'charging station',
    // Indian
    'ola', 'rapido', 'metro rail', 'irctc', 'railway', 'auto rickshaw',
    'rickshaw', 'autoric', 'petrol', 'diesel', 'indian oil', 'bharat petroleum',
    'hp petrol', 'fastag', 'metro card', 'bus pass', 'dtc', 'best bus',
  ],
  Shopping: [
    'amazon', 'ebay', 'etsy', 'store', 'shop', 'mall', 'clothing', 'shoes',
    'nike', 'adidas', 'zara', 'h&m', 'gap', 'old navy', 'macy', 'nordstrom',
    'best buy', 'apple store', 'ikea', 'home depot', 'lowes', 'target',
    'walmart', 'purchase', 'order', 'retail',
    // Indian
    'flipkart', 'myntra', 'ajio', 'meesho', 'snapdeal', 'tata cliq',
    'nykaa', 'nykaa fashion', 'croma', 'reliance digital', 'vijay sales',
    'shoppers stop', 'lifestyle', 'pantaloons', 'westside', 'decathlon',
    'fabindia', 'biba', 'manyavar', 'tanishq', 'kalyan jewellers',
  ],
  Entertainment: [
    'movie', 'cinema', 'theater', 'concert', 'spotify', 'netflix', 'hulu',
    'disney', 'game', 'steam', 'playstation', 'xbox', 'nintendo', 'ticket',
    'event', 'show', 'festival', 'amusement', 'bowling', 'arcade',
    // Indian
    'pvr', 'inox', 'bookmyshow', 'hotstar', 'disney+ hotstar', 'jio cinema',
    'sony liv', 'zee5', 'voot', 'mx player', 'amazon prime', 'prime video',
  ],
  'Health & Fitness': [
    'gym', 'fitness', 'doctor', 'dental', 'dentist', 'pharmacy', 'cvs',
    'walgreens', 'hospital', 'clinic', 'therapy', 'massage', 'spa', 'yoga',
    'pilates', 'medication', 'prescription', 'vitamin', 'supplement',
    // Indian
    'apollo pharmacy', 'medplus', 'pharmeasy', 'netmeds', '1mg', 'tata 1mg',
    'cult fit', 'cure fit', 'gold gym', 'anytime fitness', 'fortis',
    'aiims', 'manipal', 'max hospital', 'medanta', 'apollo hospital',
    'patanjali', 'dabur', 'himalaya',
  ],
  'Bills & Utilities': [
    'electric', 'electricity', 'water', 'gas bill', 'internet', 'wifi',
    'comcast', 'verizon', 'att', 't-mobile', 'sprint', 'phone bill',
    'rent', 'mortgage', 'insurance', 'utility', 'utilities', 'cable',
    'netflix', 'hulu',
    // Indian
    'electricity bill', 'mtnl', 'bsnl', 'airtel', 'jio', 'vi ', 'vodafone',
    'idea', 'tata power', 'adani electricity', 'best electricity',
    'municipal', 'property tax', 'society maintenance', 'water bill',
    'broadband', 'dth', 'tata sky', 'd2h', 'airtel xstream',
  ],
  Travel: [
    'flight', 'airline', 'hotel', 'motel', 'airbnb', 'booking', 'expedia',
    'kayak', 'vacation', 'trip', 'travel', 'airport', 'car rental',
    'hertz', 'avis', 'enterprise', 'resort',
    // Indian
    'makemytrip', 'mmt', 'goibibo', 'cleartrip', 'yatra', 'redbus',
    'abhibus', 'irctc', 'indigo', 'spicejet', 'air india', 'vistara',
    'air asia', 'oyo', 'treebo', 'fabhotels', 'ginger hotel',
  ],
  Education: [
    'tuition', 'school', 'college', 'university', 'course', 'class',
    'udemy', 'coursera', 'edx', 'khan academy', 'book', 'textbook',
    'workshop', 'seminar', 'training', 'certification',
    // Indian
    'byju', 'byjus', 'unacademy', 'vedantu', 'whitehat jr', 'toppr',
    'fiitjee', 'allen', 'akash', 'resonance', 'motion education',
    'nios', 'ignou', 'iit', 'iim', 'nit', 'bits pilani', 'amity',
    'manipal university', 'coaching', 'entrance exam', 'jee', 'neet',
  ],
  Subscriptions: [
    'subscription', 'monthly', 'netflix', 'spotify', 'adobe', 'icloud',
    'google one', 'dropbox', 'notion', 'figma', 'github', 'patreon',
    'newspaper', 'magazine', 'duolingo', 'headspace', 'calm',
    // Indian
    'hotstar', 'disney+ hotstar', 'jio cinema', 'sony liv', 'zee5', 'voot',
    'jio saavn', 'gaana', 'wynk', 'prime', 'amazon prime',
    'times prime', 'economic times', 'toi+', 'mint',
  ],
  Income: [
    'salary', 'paycheck', 'deposit', 'refund', 'reimburse', 'bonus',
    'dividend', 'interest', 'cashback', 'rebate', 'payment received',
    'invoice paid', 'freelance', 'consulting fee',
    // Indian
    'salary credited', 'hike', 'diwali bonus', 'incentive', 'stipend',
    'rent received', 'gst refund', 'income tax refund', 'pf', 'provident fund',
  ],
};

const PAYMENT_METHODS = [
  // Indian
  'upi', 'gpay', 'google pay', 'phonepe', 'phonepe', 'paytm', 'amazon pay',
  'bhim', 'rupee', 'rupay', 'paylater', 'emi',
  // International
  'visa', 'mastercard', 'amex', 'american express', 'discover',
  'debit', 'credit', 'cash', 'apple pay', 'paypal',
  'venmo', 'zelle', 'check', 'ach',
];

export type ParsedExpense = {
  description: string;
  amount: number | null;
  category: string;
  merchant: string | null;
  paymentMethod: string | null;
  expenseDate: string;
  confidence: number;
};

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

function matchCategory(text: string): { category: string; confidence: number } {
  const lower = normalize(text);
  let bestMatch: { category: string; score: number } = { category: 'Other', score: 0 };

  for (const [category, keywords] of Object.entries(CATEGORY_RULES)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        const score = keyword.length / lower.length;
        if (score > bestMatch.score) {
          bestMatch = { category, score };
        }
      }
    }
  }

  const confidence = bestMatch.score > 0 ? Math.min(0.6 + bestMatch.score, 0.98) : 0.4;
  return { category: bestMatch.category, confidence };
}

function matchPaymentMethod(text: string): string | null {
  const lower = normalize(text);
  for (const method of PAYMENT_METHODS) {
    if (lower.includes(method)) {
      return method.charAt(0).toUpperCase() + method.slice(1);
    }
  }
  return null;
}

function extractAmount(text: string): number | null {
  const patterns = [
    // ₹ symbol with Indian or standard grouping: ₹1,234.56 or ₹1,23,456.78 or ₹500
    /₹\s*(\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?)/,
    /₹\s*(\d+(?:\.\d{1,2})?)/,
    // Indian number format without symbol: 1,23,456.78
    /\b(\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:rupees|inr|rs\.?)/,
    // rs or rupees after number
    /\b(\d+(?:\.\d{1,2})?)\s*(?:rupees|inr|rs\.?|₹)/,
    // Dollar (fallback)
    /\$(\d+(?:,\d{3})*(?:\.\d{2})?)/,
    /(\d+(?:,\d{3})*\.\d{2})\s*(?:dollars|usd)?/,
    /\b(\d+(?:\.\d{2})?)\b\s*(?:dollars|usd|bucks)/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      if (!isNaN(amount) && amount > 0) return amount;
    }
  }
  return null;
}

function extractDate(text: string): string | null {
  const today = new Date();
  const lower = normalize(text);

  if (/\btoday\b/.test(lower)) return today.toISOString().split('T')[0];
  if (/\byesterday\b/.test(lower)) {
    const d = new Date(today);
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }

  const dayAgoMatch = lower.match(/(\d+)\s+days?\s+ago/);
  if (dayAgoMatch) {
    const d = new Date(today);
    d.setDate(d.getDate() - parseInt(dayAgoMatch[1], 10));
    return d.toISOString().split('T')[0];
  }

  const dateMatch = text.match(
    /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b|\b(\d{1,2})\/(\d{1,2})\b|(\d{4})-(\d{2})-(\d{2})/,
  );
  if (dateMatch) {
    if (dateMatch[6]) {
      return `${dateMatch[6]}-${dateMatch[7]}-${dateMatch[8]}`;
    }
    let month = parseInt(dateMatch[1] || dateMatch[4], 10);
    let day = parseInt(dateMatch[2] || dateMatch[5], 10);
    let year = dateMatch[3] ? parseInt(dateMatch[3], 10) : today.getFullYear();
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }
  return null;
}

function extractMerchant(text: string): string | null {
  const patterns = [
    /\bat\s+([A-Z][a-zA-Z0-9&'\s]{2,30})/,
    /\bfrom\s+([A-Z][a-zA-Z0-9&'\s]{2,30})/,
    /\bto\s+([A-Z][a-zA-Z0-9&'\s]{2,30})/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return null;
}

export function parseExpenseInput(input: string): ParsedExpense {
  const { category, confidence } = matchCategory(input);
  const amount = extractAmount(input);
  const paymentMethod = matchPaymentMethod(input);
  const expenseDate = extractDate(input) ?? new Date().toISOString().split('T')[0];
  const merchant = extractMerchant(input);

  const description = input
    .replace(/₹\s*\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?/g, '')
    .replace(/₹\s*\d+(?:\.\d{1,2})?/g, '')
    .replace(/\b\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?\s*(?:rupees|inr|rs\.?)\b/gi, '')
    .replace(/\b\d+(?:\.\d{1,2})?\s*(?:rupees|inr|rs\.?|₹)\b/gi, '')
    .replace(/\$\d+(?:,\d{3})*(?:\.\d{2})?/g, '')
    .replace(/\b(today|yesterday)\b/gi, '')
    .replace(/\b\d+\s*days?\s*ago\b/gi, '')
    .replace(/\b(?:via|using|with)\s+\w+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    description: description || input.trim(),
    amount,
    category,
    merchant,
    paymentMethod,
    expenseDate,
    confidence,
  };
}

export type Insight = {
  type: 'warning' | 'info' | 'positive';
  title: string;
  message: string;
};

export function generateInsights(expenses: Array<{ amount: number; category: string; description: string }>): Insight[] {
  if (expenses.length === 0) return [];

  const insights: Insight[] = [];
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const byCategory: Record<string, number> = {};
  for (const e of expenses) {
    byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
  }

  const topCategory = Object.entries(byCategory).sort(([, a], [, b]) => b - a)[0];
  const topPct = total > 0 ? (topCategory[1] / total) * 100 : 0;

  const fmt = formatINR;

  if (topPct > 40) {
    insights.push({
      type: 'warning',
      title: 'High category concentration',
      message: `${topCategory[0]} accounts for ${topPct.toFixed(0)}% of your spending. Consider diversifying your budget.`,
    });
  }

  const foodSpend = (byCategory['Food & Dining'] || 0) + (byCategory['Groceries'] || 0);
  if (foodSpend > total * 0.35 && total > 5000) {
    insights.push({
      type: 'info',
      title: 'Food spending',
      message: `You spent ${fmt(foodSpend)} on food — ${((foodSpend / total) * 100).toFixed(0)}% of total. Meal planning could help reduce this.`,
    });
  }

  const subscriptionSpend = byCategory['Subscriptions'] || 0;
  if (subscriptionSpend > 1000) {
    insights.push({
      type: 'info',
      title: 'Subscription audit',
      message: `You have ${fmt(subscriptionSpend)} in subscription charges. Review for unused services.`,
    });
  }

  const transportSpend = byCategory['Transport'] || 0;
  if (transportSpend > 0 && transportSpend < total * 0.1) {
    insights.push({
      type: 'positive',
      title: 'Low transport costs',
      message: `Transport is only ${((transportSpend / total) * 100).toFixed(0)}% of spending — great efficiency.`,
    });
  }

  const avgPerExpense = total / expenses.length;
  insights.push({
    type: 'info',
    title: 'Average expense',
    message: `Your average expense is ${fmt(avgPerExpense)} across ${expenses.length} transaction${expenses.length === 1 ? '' : 's'}.`,
  });

  return insights;
}
