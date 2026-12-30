export const normalModePage = { name: 'Normal mode', href: '/', pattern: /^\/$/ }
export const fmModePage = { name: 'FM mode', href: '/fm', pattern: /^\/fm\/?$/ }

export type ModePage = typeof normalModePage
