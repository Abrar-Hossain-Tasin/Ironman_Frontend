/** A page of our own, also with what it was opened for: "/notifications?open=…". "//elsewhere" would lead to another website. */
const ownPage = /^\/[a-z][\w/-]*(\?[a-z]+=[\w-]+)?$/

export const isOwnPage = (page: string) => ownPage.test(page)

/** The page to come back to after the sign-in: with what it was opened for, if that is one plain wish. */
export const pageWithWish = (pathname: string, search: string) => (isOwnPage(pathname + search) ? pathname + search : pathname)
