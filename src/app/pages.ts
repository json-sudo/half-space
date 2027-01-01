export const normalModePage = { name: 'Normal mode', shortName: 'Normal', href: '/', pattern: /^\/$/ }
export const fmModePage = { name: 'FM mode', shortName: 'FM', href: '/fm', pattern: /^\/fm\/?$/ }

export type ModePage = typeof normalModePage
