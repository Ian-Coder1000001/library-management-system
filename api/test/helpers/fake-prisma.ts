// A small in-memory stand-in for PrismaService, used by the e2e tests.
// The real app code (routes, guards, validation, services) runs for real.
// Only the database is replaced, so the tests are fast and never touch Neon.

type Row = Record<string, any>;

export type FakeDb = {
  users: Row[];
  books: Row[];
  genres: Row[];
  reviews: Row[];
  borrowRequests: Row[];
  spaces: Row[];
  bookings: Row[];
};

function matches(row: Row, where: Row = {}): boolean {
  return Object.entries(where).every(([key, value]: [string, any]) => {
    if (value && typeof value === "object" && !(value instanceof Date)) {
      if ("in" in value) return value.in.includes(row[key]);
      if ("gt" in value && !(row[key] > value.gt)) return false;
      if ("lt" in value && !(row[key] < value.lt)) return false;
      if ("not" in value && row[key] === value.not) return false;
      return true;
    }
    return row[key] === value;
  });
}

function applyData(row: Row, data: Row) {
  for (const [key, value] of Object.entries<any>(data)) {
    const isCounter = value && typeof value === "object" && !(value instanceof Date) &&
      ("increment" in value || "decrement" in value);
    if (isCounter) row[key] += (value.increment ?? 0) - (value.decrement ?? 0);
    else row[key] = value;
  }
}

// keeps only the fields asked for in "select"
function shape(row: Row, args: Row = {}) {
  if (!args.select) return { ...row };
  const picked: Row = {};
  for (const key of Object.keys(args.select)) picked[key] = row[key];
  return picked;
}

function table(rows: Row[], defaults: () => Row = () => ({})) {
  let lastId = rows.reduce((max, row) => Math.max(max, row.id ?? 0), 0);
  return {
    findUnique: async (args: Row) => {
      const row = rows.find((r) => matches(r, args.where));
      return row ? shape(row, args) : null;
    },
    findFirst: async (args: Row) => {
      const row = rows.find((r) => matches(r, args.where));
      return row ? shape(row, args) : null;
    },
    findMany: async (args: Row = {}) => rows.filter((r) => matches(r, args.where)).map((r) => shape(r, args)),
    count: async (args: Row = {}) => rows.filter((r) => matches(r, args.where)).length,
    create: async (args: Row) => {
      const row = { id: ++lastId, ...defaults(), ...args.data };
      rows.push(row);
      return shape(row, args);
    },
    update: async (args: Row) => {
      const row = rows.find((r) => matches(r, args.where))!;
      applyData(row, args.data);
      return shape(row, args);
    },
    updateMany: async (args: Row) => {
      const found = rows.filter((r) => matches(r, args.where));
      found.forEach((r) => applyData(r, args.data));
      return { count: found.length };
    },
    delete: async (args: Row) => {
      const index = rows.findIndex((r) => matches(r, args.where));
      return rows.splice(index, 1)[0];
    },
    deleteMany: async (args: Row = {}) => {
      const keep = rows.filter((r) => !matches(r, args.where));
      const count = rows.length - keep.length;
      rows.splice(0, rows.length, ...keep);
      return { count };
    },
  };
}

export function createFakePrisma(db: FakeDb) {
  const fake: any = {
    $connect: async () => {},
    $transaction: async (arg: any) => (typeof arg === "function" ? arg(fake) : Promise.all(arg)),
    user: table(db.users, () => ({ role: "PATRON" })),
    book: table(db.books),
    genre: table(db.genres),
    review: table(db.reviews, () => ({ createdAt: new Date() })),
    space: table(db.spaces),
    borrowRequest: table(db.borrowRequests, () => ({
      status: "REQUESTED",
      requestDate: new Date(),
      dueDate: null,
      returnDate: null,
      fineAmount: 0,
    })),
    booking: table(db.bookings, () => ({ status: "CONFIRMED" })),
  };
  return fake;
}
