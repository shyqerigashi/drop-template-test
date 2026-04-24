import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

import type { Db } from "./db";

// oxlint-disable no-await-in-loop - we need to await database insertions
// oxlint-disable no-explicit-any - we need to allow any type for the fixture generator

export const FIXTURE = Symbol("fixture");

// A fixture is an object of the table's select model and related fixtures
export type Fixture<T extends PgTable, R extends RelatedFixtures> = Partial<InferInsertModel<T>> &
  R & { [FIXTURE]: FixtureInternal<T> };

// Internal fixture state
interface FixtureInternal<T extends PgTable> {
  entry?: InferSelectModel<T>;
  related: Record<string, Fixture<any, any>>;
  // what to execute and in what order
  list: ({ [FIXTURE]: FixtureInternal<any> } | InferInsertModel<T>)[];
  execute: (db: Db) => Promise<void>;
  insert: (db: Db, entry: InferInsertModel<T>) => Promise<InferSelectModel<T>>;
  // if the fixture has been inserted into the database
  inserted: boolean;
}

// Either input or output of a FixtureGenerator
export type FixtureLike<G extends (...args: any) => any> = Parameters<G>[0] | ReturnType<G>;

// oxlint-disable-next-line no-redundant-type-constituents
export type RelatedFixtures = Record<string, FixtureLike<any> | FixtureLike<any>[]>;

interface ResolverCtx<T extends PgTable> {
  resolveEntry: (data: InferInsertModel<T>) => void;
  resolveFixture: <G extends ReturnType<typeof defineFixture<any, any>>>(
    gen: G,
    input?: Parameters<G>[0],
    defaults?: Partial<Parameters<G>[0]>
  ) => ReturnType<G>;
}

// Default function for inserting a fixture's entry into the database.
async function defaultInsert<T extends PgTable>(db: Db, table: T, entry: InferInsertModel<T>) {
  const [row] = await db.insert(table).values(entry).returning();
  return row as InferSelectModel<T>;
}

// Default function for executing a fixture's list of entries and related fixtures
async function defaultExecute<T extends PgTable>(db: Db, fixtureInternal: FixtureInternal<T>) {
  if (fixtureInternal.inserted) {
    return;
  }
  for (const item of fixtureInternal.list) {
    if ((item as any)[FIXTURE]) {
      await (item as any)[FIXTURE].execute(db);
    } else {
      fixtureInternal.entry = await fixtureInternal.insert(db, item as InferInsertModel<T>);
      fixtureInternal.inserted = true;
    }
  }
}

// Define a fixture for a given table and resolver function
export function defineFixture<R extends RelatedFixtures, T extends PgTable>(
  table: T,
  resolver: (input: Partial<InferInsertModel<T>> & Partial<R>, ctx: ResolverCtx<T>) => R,
  insert = defaultInsert<T>
) {
  return (input: Partial<InferInsertModel<T>> & Partial<R>, options?: { inserted?: boolean }) => {
    const internal: FixtureInternal<T> = {
      list: [],
      related: {},
      execute: (db) => defaultExecute(db, internal),
      insert: (db, entry) => insert(db, table, entry),
      inserted: options?.inserted ?? false,
    };

    // the passed in resolver can construct an ordered list that gets inserted at execution
    internal.related = resolver(input ?? {}, {
      resolveEntry: (payload: InferInsertModel<T>) => {
        internal.entry = payload as InferSelectModel<T>;
        internal.list.push(payload);
      },
      resolveFixture: (gen, inputOrFixture, defaults) => {
        if (inputOrFixture && (inputOrFixture as any)[FIXTURE]) {
          // existing fixture
          internal.list.push(inputOrFixture);
          return inputOrFixture;
        }
        const created = gen({ ...defaults, ...inputOrFixture });
        internal.list.push(created);
        return created;
      },
    });

    return new Proxy(internal, {
      get(target, key) {
        if (typeof key === "symbol") {
          if (key === FIXTURE) {
            return target;
          }
          if (key === Symbol.iterator) {
            return Object.values(target.entry as InferSelectModel<T>);
          }
          if (key === Symbol.toStringTag) {
            return "Fixture";
          }
          throw new Error(`Cannot access internal state with symbol: ${String(key)}`);
        }
        if (key in target.related) {
          return target.related[key];
        }
        return target.entry?.[key];
      },
    }) as unknown as InferSelectModel<T> &
      ReturnType<typeof resolver> & { [FIXTURE]: FixtureInternal<T> };
  };
}

// Return a structure with all fixtures executed
export async function executeFixture<T = any>(db: Db, tree: T): Promise<T> {
  if (!tree) {
    return tree;
  }
  if (typeof tree === "object") {
    if (Array.isArray(tree)) {
      for (const item of tree) {
        await executeFixture(db, item);
      }
      return tree;
    }
    if ((tree as any)[FIXTURE]) {
      return (await (tree as Fixture<any, any>)[FIXTURE].execute(db)) as T;
    }
    for (const value of Object.values(tree)) {
      await executeFixture(db, value);
    }
    return tree;
  }
  return tree;
}
