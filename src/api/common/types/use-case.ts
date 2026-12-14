/**
 * P - use case params
 * R - use case result
 */
export interface UseCase<P = any, R = any> {
  execute(params: P): Promise<R> | R;
}