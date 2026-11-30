import { AppError, validationError } from '../utils/AppError.js';

export async function runPaginatedQuery({
  collectionRef,
  filters = [],
  orderByField,
  orderDirection = 'desc',
  limit,
  cursor,
  serialize,
}) {
  try {
    let query = collectionRef;

    for (const [field, op, value] of filters) {
      if (value !== null && value !== undefined) {
        query = query.where(field, op, value);
      }
    }

    query = query.orderBy(orderByField, orderDirection);

    if (cursor) {
      const cursorSnap = await collectionRef.doc(cursor).get();
      if (!cursorSnap.exists) {
        throw validationError(`Pagination cursor "${cursor}" does not exist.`);
      }
      query = query.startAfter(cursorSnap);
    }

    // Fetch one extra document to determine accurately whether more pages exist
    const snapshot = await query.limit(limit + 1).get();
    const hasMore = snapshot.docs.length > limit;
    const pageDocs = hasMore ? snapshot.docs.slice(0, limit) : snapshot.docs;
    const items = pageDocs.map(serialize);
    const nextCursor = hasMore ? pageDocs[pageDocs.length - 1].id : null;

    return {
      items,
      pagination: {
        limit,
        count: items.length,
        nextCursor,
        hasMore,
      },
    };
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(
      503,
      'DATABASE_QUERY_FAILED',
      'Unable to fetch records from Firestore at this time.'
    );
  }
}
