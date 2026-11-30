import { AppError, notFoundError } from '../utils/AppError.js';
import { serializeCluster } from '../utils/firestoreSerializers.js';
import { runPaginatedQuery } from './firestorePagination.js';

const COLLECTION = 'clusters';

export async function listClusters(db, queryOptions) {
  const { limit, cursor, department, severity } = queryOptions;

  return runPaginatedQuery({
    collectionRef: db.collection(COLLECTION),
    filters: [
      ['department', '==', department],
      ['severity', '==', severity],
    ],
    orderByField: 'occurrenceCount',
    orderDirection: 'desc',
    limit,
    cursor,
    serialize: serializeCluster,
  });
}

export async function getClusterById(db, id) {
  try {
    const docSnap = await db.collection(COLLECTION).doc(id).get();
    if (!docSnap.exists) {
      throw notFoundError('Cluster', id);
    }
    return serializeCluster(docSnap);
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      503,
      'DATABASE_QUERY_FAILED',
      'Unable to retrieve cluster from Firestore.'
    );
  }
}
