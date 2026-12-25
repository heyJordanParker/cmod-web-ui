/** The cookie that says who a browser is signed in as. With none, it reads as a guest. */
export const accountCookie = 'cmod-web-ui-account'

/** The account of the person the app belongs to, as the Board names it. */
export const person = 'person'

export const isTestUser = (account: string | undefined): account is string => account !== undefined && /^test\+[a-z0-9][a-z0-9_-]{0,63}$/.test(account)

/** Who a cookie signs in, or undefined for a guest. */
export const accountOf = (cookie: string | undefined): string | undefined => (cookie === person || isTestUser(cookie) ? cookie : undefined)

/** Who the cookies of a page sign in, as `document.cookie` holds them. */
export function accountIn(cookies: string): string | undefined {
  const found = cookies.split('; ').find((each) => each.startsWith(`${accountCookie}=`))
  return accountOf(found === undefined ? undefined : decodeURIComponent(found.slice(accountCookie.length + 1)))
}
