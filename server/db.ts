import pg from 'pg'

export interface Queryable {
  query<Row = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: Row[] }>
}

export interface Database extends Queryable {
  transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T>
  close(): Promise<void>
}

export function connect(connectionString: string): Database {
  const pool = new pg.Pool({ connectionString, max: 10 })

  return {
    query: async <Row>(sql: string, params?: unknown[]) => {
      const result = await pool.query(sql, params)
      return { rows: result.rows as Row[] }
    },
    async transaction(work) {
      const client = await pool.connect()
      const tx: Queryable = {
        query: async <Row>(sql: string, params?: unknown[]) => {
          const result = await client.query(sql, params)
          return { rows: result.rows as Row[] }
        },
      }
      try {
        await client.query('begin')
        const result = await work(tx)
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback')
        throw error
      } finally {
        client.release()
      }
    },
    close: () => pool.end(),
  }
}
