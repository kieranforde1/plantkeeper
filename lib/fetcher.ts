// For useSWR. Throws on an error response, so pages never treat an error message
// as data. If the login has expired, goes back to the login page.
export async function fetcher(url: string) {
  const res = await fetch(url);
  if (res.status === 401) window.location.href = '/login';
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}
