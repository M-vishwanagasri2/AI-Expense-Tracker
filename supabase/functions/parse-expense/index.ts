import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const CATEGORY_RULES: Record<string, string[]> = {
  "Food & Dining": [
    "restaurant", "cafe", "coffee", "pizza", "burger", "sushi", "bar", "pub",
    "starbucks", "mcdonald", "kfc", "chipotle", "taco", "diner", "bistro",
    "takeout", "delivery", "snack", "lunch", "dinner", "breakfast", "brunch",
    "meal", "domino", "subway",
    "swiggy", "zomato", "chai", "samosa", "biryani", "dosa", "idli",
    "tiffin", "haldiram", "bikaner", "cafe coffee day", "ccd",
    "barbeque", "behrouz", "faasos", "chaat", "pav bhaji", "vada pav",
    "pani puri", "thal", "thali",
  ],
  Groceries: [
    "grocery", "groceries", "supermarket", "walmart", "target", "costco",
    "kroger", "aldi", "whole foods", "trader joe", "safeway", "publix",
    "food", "market", "butcher", "bakery",
    "big bazaar", "bigbasket", "grofers", "blinkit", "zepto", "dmart",
    "reliance fresh", "reliance smart", "more store", "spencer",
    "kirana", "sabzi", "sabzi mandi", "vegetable market", "fruit market",
  ],
  Transport: [
    "uber", "lyft", "taxi", "cab", "gas", "fuel", "shell", "chevron",
    "parking", "toll", "bus", "train", "subway", "metro", "transit",
    "bike", "scooter", "car wash", "oil change", "auto", "vehicle",
    "ola", "rapido", "metro rail", "irctc", "railway", "auto rickshaw",
    "rickshaw", "petrol", "diesel", "indian oil", "bharat petroleum",
    "hp petrol", "fastag", "metro card", "bus pass", "dtc", "best bus",
  ],
  Shopping: [
    "amazon", "ebay", "etsy", "store", "shop", "mall", "clothing", "shoes",
    "nike", "adidas", "zara", "h&m", "gap", "macy", "nordstrom",
    "best buy", "apple store", "ikea", "home depot", "lowes",
    "purchase", "order", "retail",
    "flipkart", "myntra", "ajio", "meesho", "snapdeal", "tata cliq",
    "nykaa", "croma", "reliance digital", "vijay sales",
    "shoppers stop", "lifestyle", "pantaloons", "westside", "decathlon",
    "fabindia", "biba", "manyavar", "tanishq", "kalyan jewellers",
  ],
  Entertainment: [
    "movie", "cinema", "theater", "concert", "spotify", "netflix", "hulu",
    "disney", "game", "steam", "playstation", "xbox", "nintendo", "ticket",
    "event", "show", "festival", "amusement", "bowling", "arcade",
    "pvr", "inox", "bookmyshow", "hotstar", "jio cinema",
    "sony liv", "zee5", "voot", "mx player", "prime video",
  ],
  "Health & Fitness": [
    "gym", "fitness", "doctor", "dental", "dentist", "pharmacy",
    "hospital", "clinic", "therapy", "massage", "spa", "yoga",
    "pilates", "medication", "prescription", "vitamin", "supplement",
    "apollo pharmacy", "medplus", "pharmeasy", "netmeds", "1mg", "tata 1mg",
    "cult fit", "cure fit", "fortis", "aiims", "manipal", "max hospital",
    "medanta", "patanjali", "dabur", "himalaya",
  ],
  "Bills & Utilities": [
    "electric", "electricity", "water", "gas bill", "internet", "wifi",
    "phone bill", "rent", "mortgage", "insurance", "utility", "utilities",
    "cable",
    "mtnl", "bsnl", "airtel", "jio", "vodafone", "idea",
    "tata power", "adani electricity", "best electricity",
    "municipal", "property tax", "society maintenance", "water bill",
    "broadband", "dth", "tata sky", "d2h", "airtel xstream",
  ],
  Travel: [
    "flight", "airline", "hotel", "motel", "airbnb", "booking", "expedia",
    "kayak", "vacation", "trip", "travel", "airport", "car rental",
    "resort",
    "makemytrip", "goibibo", "cleartrip", "yatra", "redbus",
    "abhibus", "indigo", "spicejet", "air india", "vistara",
    "oyo", "treebo", "fabhotels", "ginger hotel",
  ],
  Education: [
    "tuition", "school", "college", "university", "course", "class",
    "udemy", "coursera", "edx", "khan academy", "book", "textbook",
    "workshop", "seminar", "training", "certification",
    "byju", "unacademy", "vedantu", "whitehat jr", "toppr",
    "fiitjee", "allen", "akash", "iit", "iim", "nit",
    "amity", "coaching", "entrance exam", "jee", "neet",
  ],
  Subscriptions: [
    "subscription", "monthly", "adobe", "icloud",
    "google one", "dropbox", "notion", "figma", "github", "patreon",
    "newspaper", "magazine", "duolingo", "headspace", "calm",
    "hotstar", "disney+ hotstar", "jio cinema", "sony liv", "zee5",
    "jio saavn", "gaana", "wynk", "amazon prime", "times prime",
  ],
  Income: [
    "salary", "paycheck", "deposit", "refund", "reimburse", "bonus",
    "dividend", "interest", "cashback", "rebate", "payment received",
    "invoice paid", "freelance", "consulting fee",
    "salary credited", "hike", "diwali bonus", "incentive", "stipend",
    "rent received", "gst refund", "income tax refund", "provident fund",
  ],
};

const PAYMENT_METHODS = [
  "upi", "gpay", "google pay", "phonepe", "paytm", "amazon pay",
  "bhim", "rupay", "paylater", "emi",
  "visa", "mastercard", "amex", "american express", "discover",
  "debit", "credit", "cash", "apple pay", "paypal",
];

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

function matchCategory(text: string): { category: string; confidence: number } {
  const lower = normalize(text);
  let bestMatch = { category: "Other", score: 0 };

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

  const confidence = bestMatch.score > 0
    ? Math.min(0.6 + bestMatch.score, 0.98)
    : 0.4;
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
    /₹\s*(\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?)/,
    /₹\s*(\d+(?:\.\d{1,2})?)/,
    /\b(\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:rupees|inr|rs\.?)/,
    /\b(\d+(?:\.\d{1,2})?)\s*(?:rupees|inr|rs\.?|₹)/,
    /\$(\d+(?:,\d{3})*(?:\.\d{2})?)/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const amount = parseFloat(match[1].replace(/,/g, ""));
      if (!isNaN(amount) && amount > 0) return amount;
    }
  }
  return null;
}

function extractDate(text: string): string | null {
  const today = new Date();
  const lower = normalize(text);

  if (/\btoday\b/.test(lower)) return today.toISOString().split("T")[0];
  if (/\byesterday\b/.test(lower)) {
    const d = new Date(today);
    d.setDate(d.getDate() - 1);
    return d.toISOString().split("T")[0];
  }

  const dayAgoMatch = lower.match(/(\d+)\s+days?\s+ago/);
  if (dayAgoMatch) {
    const d = new Date(today);
    d.setDate(d.getDate() - parseInt(dayAgoMatch[1], 10));
    return d.toISOString().split("T")[0];
  }

  const dateMatch = text.match(
    /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b|\b(\d{1,2})\/(\d{1,2})\b|(\d{4})-(\d{2})-(\d{2})/,
  );
  if (dateMatch) {
    if (dateMatch[6]) {
      return `${dateMatch[6]}-${dateMatch[7]}-${dateMatch[8]}`;
    }
    const month = parseInt(dateMatch[1] || dateMatch[4], 10);
    const day = parseInt(dateMatch[2] || dateMatch[5], 10);
    let year = dateMatch[3] ? parseInt(dateMatch[3], 10) : today.getFullYear();
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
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
    if (match) return match[1].trim();
  }
  return null;
}

function parseExpense(input: string) {
  const { category, confidence } = matchCategory(input);
  const amount = extractAmount(input);
  const paymentMethod = matchPaymentMethod(input);
  const expenseDate = extractDate(input) ?? new Date().toISOString().split("T")[0];
  const merchant = extractMerchant(input);

  const description = input
    .replace(/₹\s*\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?/g, "")
    .replace(/₹\s*\d+(?:\.\d{1,2})?/g, "")
    .replace(/\b\d{1,3}(?:,\d{2})*(?:,\d{3})*(?:\.\d{1,2})?\s*(?:rupees|inr|rs\.?)\b/gi, "")
    .replace(/\b\d+(?:\.\d{1,2})?\s*(?:rupees|inr|rs\.?|₹)\b/gi, "")
    .replace(/\$\d+(?:,\d{3})*(?:\.\d{2})?/g, "")
    .replace(/\b(today|yesterday)\b/gi, "")
    .replace(/\b\d+\s*days?\s*ago\b/gi, "")
    .replace(/\b(?:via|using|with)\s+\w+/gi, "")
    .replace(/\s+/g, " ")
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { input, save } = body;

    if (!input || typeof input !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing 'input' field" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const parsed = parseExpense(input);

    let saved = false;
    let savedId: string | null = null;

    if (save && parsed.amount && parsed.amount > 0) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { data, error } = await supabase
        .from("expenses")
        .insert({
          description: parsed.description,
          amount: parsed.amount,
          category: parsed.category,
          expense_date: parsed.expenseDate,
          merchant: parsed.merchant,
          payment_method: parsed.paymentMethod,
        })
        .select("id")
        .single();

      if (!error && data) {
        saved = true;
        savedId = data.id;
      }
    }

    return new Response(
      JSON.stringify({ parsed, saved, id: savedId }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
