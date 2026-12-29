type QueryResult = {
  data?: unknown;
  error?: unknown;
  count?: number | null;
};

export function mockQuery(result: QueryResult = {}) {
  const builder: Record<string, unknown> = {};
  const methods = [
    'select',
    'insert',
    'update',
    'upsert',
    'delete',
    'eq',
    'neq',
    'or',
    'ilike',
    'gte',
    'lte',
    'order',
    'limit',
    'in',
    'filter',
    'match',
  ];

  for (const method of methods) {
    builder[method] = jest.fn(() => builder);
  }

  const resolved = {
    data: result.data ?? null,
    error: result.error ?? null,
    count: result.count ?? null,
  };

  builder.single = jest.fn(async () => resolved);
  builder.maybeSingle = jest.fn(async () => resolved);
  builder.then = (
    onFulfilled?: (value: typeof resolved) => unknown,
    onRejected?: (reason: unknown) => unknown
  ) => Promise.resolve(resolved).then(onFulfilled, onRejected);

  return builder;
}

export const mockSupabase = {
  from: jest.fn(),
  auth: {
    getSession: jest.fn(),
    onAuthStateChange: jest.fn(),
    signInWithPassword: jest.fn(),
    signUp: jest.fn(),
    signOut: jest.fn(),
    resetPasswordForEmail: jest.fn(),
    signInWithOtp: jest.fn(),
    verifyOtp: jest.fn(),
    updateUser: jest.fn(),
  },
  functions: {
    invoke: jest.fn(),
  },
  channel: jest.fn(),
  removeChannel: jest.fn(),
  storage: {
    from: jest.fn(),
  },
};

export function resetMockSupabase() {
  mockSupabase.from.mockReset();
  mockSupabase.functions.invoke.mockReset();
  mockSupabase.channel.mockReset();
  mockSupabase.removeChannel.mockReset();
  mockSupabase.storage.from.mockReset();
  Object.values(mockSupabase.auth).forEach((fn) => fn.mockReset());
}
