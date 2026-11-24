import { NextRequest, NextResponse } from 'next/server';
import { ScreenerQueryRequestSchema, ScreenerQueryRequest } from '@/lib/screener/query-ast';
import { compileScreenerQuery } from '@/lib/screener/sql-compiler';
import { executeScreenerQuery } from '@/lib/screener/query-service';

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parseResult = ScreenerQueryRequestSchema.safeParse(json);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          status: 'error',
          error: 'INVALID_QUERY_AST',
          details: parseResult.error.format(),
        },
        { status: 400 }
      );
    }

    const queryReq: ScreenerQueryRequest = parseResult.data;

    // 1. Compile to parameterized SQL (verifies query safety, AST semantics, and parameter bindings)
    const { sql, params } = compileScreenerQuery(queryReq);

    // 2. Execute query against multi-asset universe engine
    const result = executeScreenerQuery(queryReq);

    const limit = queryReq.limit || 50;
    const pageRecords = result.data.slice(0, limit);

    return NextResponse.json({
      status: 'success',
      queryExecutionTimeMs: result.executionTimeMs,
      totalMatchingRecords: result.totalMatching,
      limit,
      hasMore: result.hasMore,
      data: pageRecords,
      compiledSqlDebug: {
        sql,
        paramsCount: params.length,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        status: 'error',
        error: 'QUERY_EXECUTION_FAILED',
        message: err.message || 'An unexpected error occurred during screener query execution.',
      },
      { status: 500 }
    );
  }
}
