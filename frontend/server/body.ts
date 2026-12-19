import { InputError } from "./accounts.js";

// Content-Length is optional (chunked bodies), so the limit is enforced on the
// bytes actually read, not on the header.
export async function readBody(
  request: Request,
  limit: number,
  message: string,
) {
  if (Number(request.headers.get("content-length")) > limit)
    throw new InputError(message);
  const reader = request.body?.getReader();
  const blocks: Uint8Array[] = [];
  let length = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new InputError(message);
    }
    blocks.push(value);
  }
  return Buffer.concat(blocks);
}
